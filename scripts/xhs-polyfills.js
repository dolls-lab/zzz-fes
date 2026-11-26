// WebView 61 / ES2017: syntax is transformed by esbuild; these APIs need shims.
(function () {
  if (typeof globalThis === 'undefined') window.globalThis = window;
  if (!window.queueMicrotask) window.queueMicrotask = callback => Promise.resolve().then(callback);
  if (!Object.hasOwn) Object.defineProperty(Object, 'hasOwn', { value: (object, key) => Object.prototype.hasOwnProperty.call(object, key) });
  if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', {
    value: function (callback, thisArg) {
      return this.reduce((result, item, index, array) => {
        const value = callback.call(thisArg, item, index, array);
        if (Array.isArray(value)) result.push.apply(result, value);
        else result.push(value);
        return result;
      }, []);
    },
  });
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {
    value: function (index) { const n = Math.trunc(index) || 0; return this[n < 0 ? this.length + n : n]; },
  });
  if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function () {
    while (this.firstChild) this.removeChild(this.firstChild);
    this.append.apply(this, arguments);
  };
  // Old iOS WebViews have no native dialog API. Keep close buttons and Esc usable.
  for (const dialog of document.querySelectorAll('dialog')) installDialog(dialog);
  const nativeCreate = document.createElement.bind(document);
  document.createElement = function (name, options) {
    const node = nativeCreate(name, options);
    if (name.toLowerCase() === 'dialog') installDialog(node);
    return node;
  };
  function installDialog(dialog) {
    if (typeof dialog.showModal === 'function') return;
    dialog.classList.add('xhs-fallback-dialog');
    Object.defineProperty(dialog, 'open', { get: () => dialog.hasAttribute('open') });
    dialog.showModal = function () { this.setAttribute('open', ''); this.setAttribute('role', 'dialog'); this.setAttribute('aria-modal', 'true'); };
    dialog.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const dialogs = document.querySelectorAll('.xhs-fallback-dialog[open]');
    if (dialogs.length) dialogs[dialogs.length - 1].close();
  });
})();
