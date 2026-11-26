import { createXhsStorage } from './xhs-storage.js';

// This entry is used only by the uploaded MiniTool, never by the browser edition.
export async function createXhsPlatform() {
  const storage = await createXhsStorage(window);
  function panel(title, message, editable, confirmLabel) {
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.className = 'xhs-text-dialog';
      const heading = document.createElement('h2');
      heading.textContent = title;
      const text = document.createElement(editable === null ? 'p' : 'textarea');
      if (editable === null) text.textContent = message;
      else {
        text.value = message;
        text.readOnly = !editable;
        text.rows = 12;
        text.setAttribute('aria-label', title);
        text.spellcheck = false;
      }
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      function action(label, result, className) {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = label; button.className = className;
        button.addEventListener('click', () => {
          resolve(result === 'text' ? text.value : result);
          dialog.close();
        });
        actions.appendChild(button);
      }
      if (editable === false) {
        const select = document.createElement('button');
        select.type = 'button'; select.className = 'button button-outline'; select.textContent = '全选文字';
        select.addEventListener('click', () => { text.focus(); text.select(); text.setSelectionRange(0, text.value.length); });
        actions.appendChild(select);
      }
      action(confirmLabel ? '取消' : '关闭', null, 'button button-outline');
      if (confirmLabel) action(confirmLabel, editable ? 'text' : true, 'button button-dark');
      dialog.append(heading, text, actions);
      dialog.addEventListener('close', () => { resolve(null); dialog.remove(); });
      document.body.appendChild(dialog);
      dialog.showModal();
      if (window.FESRefreshFlexGap) window.FESRefreshFlexGap(dialog);
    });
  }
  // The container cannot open arbitrary web pages. Preserve the original source
  // as selectable text instead of sending users to a broken external tab.
  document.addEventListener('click', event => {
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link || !/^https:\/\//.test(link.href)) return;
    event.preventDefault();
    panel('来源链接（长按复制）', link.href, false);
  });
  return {
    storage,
    confirm: message => panel('确认操作', message, null, '确认'),
    importText: () => panel('粘贴备份文字', '', true, '导入备份'),
    exportText: (filename, content) => panel(`${filename.endsWith('.json') ? '备份' : '清单'}（长按复制）`, content, false),
  };
}
