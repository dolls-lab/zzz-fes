import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { normalizeCharacters } from '../dist/characters.js';
import { cartStateFromBackup } from '../dist/cart.js';
import { createXhsStorage, XHS_STATE_KEY as KEY } from '../scripts/xhs-storage.js';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
// Load the real application state validation, persistence and refresh functions,
// stopping before DOM startup rather than replacing their behavior with mocks.
const startup = source.indexOf("$('all-view').addEventListener(");
assert.ok(startup > 0);
const program = source.slice(0, startup).replace(/^import .*;\n/gm, '') + `
globalThis.app = {
  refreshPage, saveState, loadState,
  get state() { return state; },
  get refreshInProgress() { return refreshInProgress; },
  setState(raw) { state = validateState(JSON.parse(raw)); }
};`;
const clone = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const records = () => ({
  version: 1,
  favorites: ['a01', 'b02'],
  productStates: { 'a01/badge': 'wanted', 'b02/card': 'owned' },
  notes: { a01: '下午去拿，保留这条备注✨' },
  customBooths: [], customProducts: {},
  cart: { 'a01/badge': { quantity: 3 } },
  randomDraws: { 'b02/blind': { quantity: 5 } },
});

function localStorageFixture(raw = JSON.stringify(records())) {
  let stored = raw;
  const writes = [];
  return {
    writes,
    get raw() { return stored; },
    storage: {
      getItem(key) { assert.equal(key, KEY); return stored; },
      setItem(key, value) { assert.equal(key, KEY); writes.push(value); stored = value; },
    },
  };
}

function setup({ platform, local = localStorageFixture(), onReload } = {}) {
  const nodes = Object.fromEntries(['refresh-home', 'storage-warning', 'toast'].map(id => [id, { textContent: id === 'refresh-home' ? '刷新' : '', hidden: true, disabled: false }]));
  const reloads = [];
  const context = vm.createContext({
    // JSON creates host objects, so use the same Object prototype for the app's
    // actual plain-object validator and the imported cart backup validator.
    JSON, Object, URL, normalizeCharacters, cartStateFromBackup,
    booths: [], FESPlatform: platform || null,
    document: { getElementById(id) { assert.ok(nodes[id], `Unexpected DOM access: ${id}`); return nodes[id]; } },
    localStorage: platform ? { getItem() { assert.fail('No browser storage fallback in XHS'); }, setItem() { assert.fail('No browser storage fallback in XHS'); } } : local.storage,
    window: { location: { reload() { reloads.push(true); onReload?.(); } } },
    queueMicrotask, setTimeout: () => 1, clearTimeout() {},
  });
  vm.runInContext(program, context, { filename: 'dist/app.js' });
  return { ...context.app, app: context.app, nodes, reloads, local };
}

async function nativeStorage({ read, write, raw = JSON.stringify(records()) } = {}) {
  let stored = raw;
  let timerId = 0;
  const timers = new Map();
  const writes = [];
  const storage = await createXhsStorage({ xhs: {
    launchOptions: { miniToolEnv: { buildVersion: 9460000 } },
    miniTool: {
      async getStorage({ key }) { assert.equal(key, KEY); return read ? read() : { data: stored, errMsg: 'getStorage:ok' }; },
      async setStorage({ key, data }) {
        assert.equal(key, KEY); writes.push(data);
        const result = write ? await write(data, writes.length) : { errMsg: 'setStorage:ok' };
        if (result?.errMsg === 'setStorage:ok') stored = data;
        return result;
      },
    },
  } }, {
    setTimeout(callback) { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  return {
    storage, writes,
    get raw() { return stored; },
    expire() { const pending = [...timers.values()]; timers.clear(); for (const callback of pending) callback(); },
  };
}

test('real page refresh preserves complete local records through a fresh application load', async () => {
  const local = localStorageFixture();
  const scene = setup({ local });
  scene.app.state.favorites.push('c03');
  scene.app.state.productStates['c03/stand'] = 'wanted';
  scene.app.state.cart['a01/badge'].quantity = 7;
  const expected = clone(scene.app.state);
  await scene.app.refreshPage();
  assert.equal(scene.reloads.length, 1);
  assert.deepEqual(JSON.parse(local.raw), expected);
  assert.deepEqual(clone(setup({ local }).app.state), expected);
});

test('XHS refresh and repeated clicks wait for the actual native storage acknowledgement', async () => {
  const ack = deferred();
  const native = await nativeStorage({ write: () => ack.promise });
  const scene = setup({ platform: { storage: native.storage }, onReload() {
    assert.deepEqual(JSON.parse(native.raw), clone(scene.app.state));
  } });
  scene.app.state.cart['a01/badge'].quantity = 8;
  const refreshing = scene.app.refreshPage();
  await scene.app.refreshPage();
  await tick();
  assert.equal(native.writes.length, 1);
  assert.equal(scene.reloads.length, 0);
  assert.equal(scene.nodes['refresh-home'].disabled, true);
  ack.resolve({ errMsg: 'setStorage:ok' });
  await refreshing;
  assert.equal(scene.reloads.length, 1);
  assert.deepEqual(clone(setup({ platform: { storage: native.storage } }).app.state), clone(scene.app.state));
});

test('changes during a pending XHS refresh persist the newest complete snapshot before reload', async () => {
  const acks = [deferred(), deferred(), deferred()];
  const native = await nativeStorage({ write: (_, index) => acks[index - 1].promise });
  const scene = setup({ platform: { storage: native.storage } });
  const refreshing = scene.app.refreshPage();
  await tick();
  scene.app.state.favorites.push('d04');
  scene.app.state.productStates['d04/new'] = 'wanted';
  scene.app.state.cart['a01/badge'].quantity = 9;
  scene.app.state.notes.d04 = '刷新等待期间的修改';
  const newerSave = scene.app.saveState();
  const expected = clone(scene.app.state);
  assert.equal(scene.reloads.length, 0);
  acks[0].resolve({ errMsg: 'setStorage:ok' });
  await tick();
  assert.equal(scene.reloads.length, 0, 'The first acknowledgement covers an older snapshot');
  acks[1].resolve({ errMsg: 'setStorage:ok' });
  await newerSave;
  await tick();
  assert.equal(scene.reloads.length, 0, 'The refresh must wait for its newest queued snapshot');
  assert.deepEqual(JSON.parse(native.writes.at(-1)), expected);
  acks[2].resolve({ errMsg: 'setStorage:ok' });
  await refreshing;
  assert.equal(scene.reloads.length, 1);
  assert.deepEqual(JSON.parse(native.raw), expected);
});

test('unconfirmed native writes keep the page and records, and the next refresh can retry', async () => {
  const native = await nativeStorage({ write: (_, index) => ({ errMsg: index === 1 ? 'setStorage:fail' : 'setStorage:ok' }) });
  const old = native.raw;
  const scene = setup({ platform: { storage: native.storage } });
  scene.app.state.favorites.push('new-booth');
  const expected = clone(scene.app.state);
  await scene.app.refreshPage();
  assert.equal(scene.reloads.length, 0);
  assert.equal(native.raw, old);
  assert.deepEqual(clone(scene.app.state), expected);
  assert.equal(scene.nodes['refresh-home'].disabled, false);
  assert.equal(scene.nodes['refresh-home'].textContent, '刷新');
  assert.match(scene.nodes.toast.textContent, /未保存成功/);
  await scene.app.refreshPage();
  assert.equal(scene.reloads.length, 1);
  assert.deepEqual(JSON.parse(native.raw), expected);
});

test('native write rejection prevents reload without discarding unsaved records', async () => {
  const native = await nativeStorage({ write() { throw new Error('Native storage rejected'); } });
  const scene = setup({ platform: { storage: native.storage } });
  scene.app.state.notes.a01 = '不能丢失';
  await scene.app.refreshPage();
  assert.equal(scene.reloads.length, 0);
  assert.equal(scene.app.state.notes.a01, '不能丢失');
  assert.equal(scene.app.refreshInProgress, false);
  assert.equal(scene.nodes['refresh-home'].disabled, false);
});

test('native write timeout cannot trigger reload, including after a late acknowledgement', async () => {
  const ack = deferred();
  const native = await nativeStorage({ write: () => ack.promise });
  const scene = setup({ platform: { storage: native.storage } });
  const refreshing = scene.app.refreshPage();
  await tick();
  native.expire();
  await refreshing;
  assert.equal(scene.reloads.length, 0);
  assert.equal(scene.nodes['refresh-home'].disabled, false);
  ack.resolve({ errMsg: 'setStorage:ok' });
  await tick();
  assert.equal(scene.reloads.length, 0);
});

test('failed or invalid reads prevent refresh from overwriting existing personal records', async () => {
  const native = await nativeStorage({ read() { throw new Error('Cannot read storage'); } });
  const fixtures = [
    { platform: { storage: native.storage } },
    { local: localStorageFixture('{broken saved data') },
  ];
  for (const fixture of fixtures) {
    const scene = setup(fixture);
    scene.app.state.notes.a01 = '当前页面新增记录';
    await scene.app.refreshPage();
    assert.equal(scene.reloads.length, 0);
    assert.equal(scene.app.state.notes.a01, '当前页面新增记录');
    assert.equal(scene.nodes['refresh-home'].disabled, false);
    if (fixture.local) assert.equal(fixture.local.writes.length, 0);
  }
  assert.equal(native.writes.length, 0);
});

test('browser quota failure keeps current records and does not reload', async () => {
  const local = localStorageFixture();
  local.storage.setItem = () => { throw new Error('Quota exceeded'); };
  const scene = setup({ local });
  scene.app.state.notes.a01 = '本地空间不足时保留';
  await scene.app.refreshPage();
  assert.equal(scene.reloads.length, 0);
  assert.equal(scene.app.state.notes.a01, '本地空间不足时保留');
  assert.equal(scene.nodes['refresh-home'].disabled, false);
});
