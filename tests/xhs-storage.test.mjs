import test from 'node:test';
import assert from 'node:assert/strict';
import { createXhsStorage, XHS_STATE_KEY as KEY } from '../scripts/xhs-storage.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
function environment(overrides = {}, buildVersion = 9460000) {
  const writes = [];
  const windowLike = {
    xhs: {
      launchOptions: buildVersion === undefined ? undefined : { miniToolEnv: { buildVersion } },
      miniTool: {
        async getStorage() { return { data: '' }; },
        async setStorage(args) { writes.push(args); return { errMsg: 'setStorage:ok' }; },
        ...overrides,
      },
    },
  };
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
    Object.defineProperty(windowLike, name, { get() { assert.fail(`Forbidden fallback: ${name}`); } });
  }
  return { windowLike, writes };
}

test('new storage accepts both iOS empty string and null without parsing them', async () => {
  for (const data of ['', null]) {
    const { windowLike, writes } = environment({ async getStorage(args) { assert.deepEqual(args, { key: KEY }); return { data }; } });
    const storage = await createXhsStorage(windowLike);
    assert.equal(storage.error, '');
    assert.equal(storage.getItem(KEY), null);
    assert.equal(await storage.setItem(KEY, '{"version":1}'), true);
    assert.deepEqual(writes, [{ key: KEY, data: '{"version":1}' }]);
    assert.equal(storage.getItem(KEY), '{"version":1}');
  }
});

test('existing JSON is loaded before UI reads it', async () => {
  const raw = JSON.stringify({ version: 1, notes: { booth: '已收藏✨' } });
  const { windowLike } = environment({ async getStorage() { return { data: raw, errMsg: 'getStorage:ok' }; } });
  const storage = await createXhsStorage(windowLike);
  assert.equal(storage.getItem(KEY), raw);
});

test('asynchronous launch parameters and build suffix are supported', async () => {
  const { windowLike } = environment({ async getLaunchOptions() { return { miniToolEnv: { buildVersion: '9462004' } }; } }, null);
  assert.equal((await createXhsStorage(windowLike)).error, '');
});

test('unknown and old versions never use browser storage or call Storage', async () => {
  for (const version of [null, '', 'n/a', 946, 9459999, Number.MAX_SAFE_INTEGER + 1]) {
    const { windowLike } = environment({ getStorage() { assert.fail('must not read native storage'); } }, version);
    const storage = await createXhsStorage(windowLike);
    assert.ok(storage.error);
    assert.throws(() => storage.getItem(KEY));
    await assert.rejects(storage.setItem(KEY, '{}'));
  }
});

test('missing SDK or method protects prior data', async () => {
  for (const missing of ['getStorage', 'setStorage', 'miniTool']) {
    const { windowLike } = environment();
    if (missing === 'miniTool') delete windowLike.xhs.miniTool;
    else delete windowLike.xhs.miniTool[missing];
    const storage = await createXhsStorage(windowLike);
    assert.ok(storage.error);
    await assert.rejects(storage.setItem(KEY, '{}'), { code: 'STORAGE_UNAVAILABLE' });
  }
  const storage = await createXhsStorage({});
  assert.ok(storage.error);
});

test('rejected, malformed, and corrupt reads block all writes', async () => {
  const results = [undefined, {}, { data: {} }, { data: 'not json' }, { data: '', errMsg: 'getStorage:fail' }];
  for (const result of results) {
    const { windowLike, writes } = environment({ async getStorage() { return result; } });
    const storage = await createXhsStorage(windowLike);
    assert.ok(storage.error);
    assert.throws(() => storage.getItem(KEY));
    await assert.rejects(storage.setItem(KEY, '{}'));
    assert.equal(writes.length, 0);
  }
  const { windowLike, writes } = environment({ async getStorage() { throw new Error('Permission denied'); } });
  const storage = await createXhsStorage(windowLike);
  assert.equal(storage.error, 'Permission denied');
  await assert.rejects(storage.setItem(KEY, '{}'));
  assert.equal(writes.length, 0);
});

test('a write must be explicitly confirmed; rejection preserves previous cached state', async () => {
  for (const response of [undefined, {}, { errMsg: 'setStorage:fail' }]) {
    const { windowLike } = environment({ async getStorage() { return { data: '{"old":true}' }; }, async setStorage() { return response; } });
    const storage = await createXhsStorage(windowLike);
    await assert.rejects(storage.setItem(KEY, '{"new":true}'), { code: 'SAVE_UNCONFIRMED' });
    assert.equal(storage.getItem(KEY), '{"old":true}');
    assert.ok(storage.lastError);
  }
});

test('an explicit subsequent save can retry after a failed write', async () => {
  let attempt = 0;
  const { windowLike } = environment({ async setStorage() { if (attempt++ === 0) throw new Error('Quota or transient failure'); return { errMsg: 'setStorage:ok' }; } });
  const storage = await createXhsStorage(windowLike);
  await assert.rejects(storage.setItem(KEY, '{"n":1}'));
  assert.equal(storage.getItem(KEY), null);
  assert.equal(await storage.setItem(KEY, '{"n":2}'), true);
  assert.equal(storage.error, '');
  assert.equal(storage.lastError, '');
  assert.equal(storage.getItem(KEY), '{"n":2}');
});

test('concurrent saves persist in request order', async () => {
  const first = deferred();
  const calls = [];
  const { windowLike } = environment({ async setStorage({ data }) { calls.push(data); if (calls.length === 1) await first.promise; return { errMsg: 'setStorage:ok' }; } });
  const storage = await createXhsStorage(windowLike);
  const one = storage.setItem(KEY, '{"n":1}');
  const two = storage.setItem(KEY, '{"n":2}');
  await wait(0);
  assert.deepEqual(calls, ['{"n":1}']);
  first.resolve();
  await Promise.all([one, two]);
  assert.deepEqual(calls, ['{"n":1}', '{"n":2}']);
  assert.equal(storage.getItem(KEY), '{"n":2}');
});

test('UTF-8 byte limit includes Chinese and emoji, with no oversized native writes', async () => {
  const { windowLike, writes } = environment();
  const storage = await createXhsStorage(windowLike, { maxBytes: 12 });
  await storage.setItem(KEY, '"中文✨"'); // 11 UTF-8 bytes.
  await assert.rejects(storage.setItem(KEY, '"中文✨🚀"'), { code: 'STATE_TOO_LARGE' });
  assert.equal(writes.length, 1);
  await assert.rejects(storage.setItem(KEY, {}), { code: 'INVALID_STATE' });
  await assert.rejects(storage.setItem(KEY, 'not json'), { code: 'INVALID_STATE' });
});

test('uninitialized keys are rejected', async () => {
  const { windowLike } = environment();
  const storage = await createXhsStorage(windowLike);
  assert.throws(() => storage.getItem('other'), { code: 'UNLOADED_KEY' });
  await assert.rejects(storage.setItem('other', '{}'), { code: 'UNLOADED_KEY' });
});

test('read and launch timeouts finish boot without authorizing writes', async () => {
  for (const overrides of [{ getStorage() { return new Promise(() => {}); } }, { getLaunchOptions() { return new Promise(() => {}); } }]) {
    const { windowLike, writes } = environment(overrides, overrides.getLaunchOptions ? null : 9460000);
    const storage = await createXhsStorage(windowLike, { timeoutMs: 10 });
    assert.ok(storage.error);
    await assert.rejects(storage.setItem(KEY, '{}'), { code: 'STORAGE_TIMEOUT' });
    assert.equal(writes.length, 0);
  }
});

test('a timed-out native write cannot be overtaken and canceled queued writes never run later', async () => {
  const first = deferred();
  const calls = [];
  const { windowLike } = environment({ async setStorage({ data }) { calls.push(data); if (calls.length === 1) await first.promise; return { errMsg: 'setStorage:ok' }; } });
  const storage = await createXhsStorage(windowLike, { timeoutMs: 15 });
  const one = assert.rejects(storage.setItem(KEY, '{"n":1}'), { code: 'STORAGE_TIMEOUT' });
  const two = assert.rejects(storage.setItem(KEY, '{"n":2}'), { code: 'STORAGE_TIMEOUT' });
  await Promise.all([one, two]);
  assert.deepEqual(calls, ['{"n":1}']);
  first.resolve();
  await wait(0);
  assert.deepEqual(calls, ['{"n":1}']);
  assert.equal(await storage.setItem(KEY, '{"n":3}'), true);
  assert.deepEqual(calls, ['{"n":1}', '{"n":3}']);
  assert.equal(storage.getItem(KEY), '{"n":3}');
});
