// Xiaohongshu MiniTool Storage, documented at:
// https://miniapp-sandbox.xiaohongshu.com/minitool/doc#storage
// The web edition owns its separate browser-storage implementation.
export const XHS_STATE_KEY = 'zzz-fes-pocket-guide-v1';
export const XHS_MAX_STATE_BYTES = 950 * 1024;

function storageError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function readBuildVersion(options) {
  const env = options && options.miniToolEnv;
  const value = env && env.buildVersion;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? Math.floor(version / 1000) : null;
}

// Count UTF-8 bytes without depending on a newer Web API or creating a Blob.
function utf8Bytes(text) {
  let size = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) size += 1;
    else if (code < 0x800) size += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) { size += 4; i += 1; }
    else size += 3;
  }
  return size;
}

/**
 * Load the app's single Storage key before booting the UI.
 * getItem is synchronous after this function resolves. setItem is asynchronous
 * and resolves only after the SDK explicitly confirms persistence.
 * Missing/failed SDK reads never authorize overwriting unknown saved data.
 */
export async function createXhsStorage(windowLike, options = {}) {
  const key = options.key || XHS_STATE_KEY;
  const timeoutMs = options.timeoutMs === undefined ? 8000 : options.timeoutMs;
  const maxBytes = options.maxBytes === undefined ? XHS_MAX_STATE_BYTES : options.maxBytes;
  const schedule = options.setTimeout || setTimeout;
  const unschedule = options.clearTimeout || clearTimeout;
  let initialError = null;
  let latestError = null;
  let cached = null;
  let sdk = null;
  let queue = Promise.resolve();

  function withTimeout(operation, onTimeout) {
    let timer;
    const timeout = new Promise((resolve, reject) => {
      timer = schedule(() => {
        const error = storageError('STORAGE_TIMEOUT', '本机保存响应超时，请保留当前页面并导出备份。');
        if (onTimeout) onTimeout(error);
        reject(error);
      }, timeoutMs);
    });
    return Promise.race([operation, timeout]).then(
      result => { unschedule(timer); return result; },
      error => { unschedule(timer); throw error; },
    );
  }

  try {
    const xhs = windowLike && windowLike.xhs;
    sdk = xhs && xhs.miniTool;
    let clientVersion = readBuildVersion(xhs && xhs.launchOptions);
    if (clientVersion === null && sdk && typeof sdk.getLaunchOptions === 'function') {
      const launchOptions = await withTimeout(Promise.resolve().then(() => sdk.getLaunchOptions()));
      clientVersion = readBuildVersion(launchOptions);
    }
    if (clientVersion === null) throw storageError('VERSION_UNKNOWN', '无法确认小红书版本，本次标记仅保留在当前页面，请导出备份。');
    if (clientVersion < 9460) throw storageError('VERSION_TOO_OLD', '请更新小红书至 9.46.0 或以上版本后使用本机保存。');
    if (!sdk || typeof sdk.getStorage !== 'function' || typeof sdk.setStorage !== 'function') throw storageError('STORAGE_UNAVAILABLE', '当前小红书未提供本机保存能力，请导出备份。');
    const result = await withTimeout(Promise.resolve().then(() => sdk.getStorage({ key })));
    if (!result || (result.errMsg !== undefined && result.errMsg !== 'getStorage:ok') || (result.data !== null && typeof result.data !== 'string')) {
      throw storageError('INVALID_STORAGE_RESPONSE', '无法读取已有备份，暂不覆盖原有资料。');
    }
    cached = result.data === null || result.data === '' ? null : result.data;
    if (cached !== null) {
      try { JSON.parse(cached); }
      catch { throw storageError('INVALID_STORED_JSON', '已有备份格式异常，暂不覆盖原有资料。'); }
    }
  } catch (error) {
    initialError = error instanceof Error ? error : storageError('STORAGE_READ_FAILED', '读取已有备份失败，暂不覆盖原有资料。');
    latestError = initialError;
  }

  function checkKey(requestedKey) {
    if (requestedKey !== key) throw storageError('UNLOADED_KEY', '不能读写未经初始化的保存位置。');
    if (initialError) throw initialError;
  }

  return {
    get error() { return initialError ? initialError.message : ''; },
    get lastError() { return latestError ? latestError.message : ''; },
    getItem(requestedKey) {
      checkKey(requestedKey);
      return cached;
    },
    async setItem(requestedKey, raw) {
      checkKey(requestedKey);
      if (typeof raw !== 'string') throw storageError('INVALID_STATE', '保存内容必须是 JSON 字符串。');
      try { JSON.parse(raw); }
      catch { throw storageError('INVALID_STATE', '保存内容不是有效的 JSON。'); }
      if (utf8Bytes(raw) > maxBytes) throw storageError('STATE_TOO_LARGE', '本机资料已超过保存容量，请先导出备份并减少个人备注或条目。');
      let canceled = null;
      const operation = queue.then(async () => {
        // An operation that timed out while queued must never start later.
        if (canceled) throw canceled;
        const result = await sdk.setStorage({ key, data: raw });
        if (!result || result.errMsg !== 'setStorage:ok') throw storageError('SAVE_UNCONFIRMED', '未确认保存成功，请保留当前页面并导出备份。');
        cached = raw;
        return true;
      });
      // Keep the *underlying* operation in this queue, not its timeout race.
      // A late old write therefore cannot overtake a newer write after timeout.
      queue = operation.then(() => undefined, () => undefined);
      try {
        const result = await withTimeout(operation, error => { canceled = error; });
        latestError = null;
        return result;
      } catch (error) {
        latestError = error instanceof Error ? error : storageError('STORAGE_WRITE_FAILED', '保存失败，请保留当前页面并导出备份。');
        throw latestError;
      }
    },
  };
}
