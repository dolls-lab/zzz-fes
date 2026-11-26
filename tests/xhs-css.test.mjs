import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { compatibleCss } from '../scripts/xhs-css.mjs';

test('old viewport, physical inset, Grid gaps and prefixed controls retain enhancement order', () => {
  const css = compatibleCss('.a{max-height:calc(100dvh - 20px);inset:1px 2px 3px;gap:8px 12px;appearance:none;overflow-wrap:anywhere}');
  assert.match(css, /max-height:calc\(100vh - 20px\);max-height:calc\(100dvh - 20px\)/);
  assert.match(css, /top:1px;right:2px;bottom:3px;left:2px;inset:1px 2px 3px/);
  assert.match(css, /grid-gap:8px 12px;--fes-gap-row:8px;--fes-gap-column:12px;--fes-gap-managed:1;gap:8px 12px/);
  assert.match(css, /-webkit-appearance:none;appearance:none/);
  assert.match(css, /overflow-wrap:break-word;overflow-wrap:anywhere/);
});

test('fallbacks preserve media scope and do not combine unsupported selectors with focus baseline', () => {
  const css = compatibleCss('@media(max-width:580px){.a:focus-visible,.b:focus-visible{outline:3px solid red}.a{gap:calc(2px + 1vw) 8px}}');
  assert.match(css, /@media\(max-width:580px\)\{\.a:focus,\.b:focus\{outline:3px solid red\}\.a:focus-visible,\.b:focus-visible/);
  assert.match(css, /--fes-gap-row:calc\(2px \+ 1vw\);--fes-gap-column:8px/);
  assert.equal((css.match(/@media/g) || []).length, 1);
});

test('quoted data URLs, comments and authored automatic margins are preserved', () => {
  const css = compatibleCss('/* pass { } */.a{background:url("data:image/svg+xml;a:{b}");margin:auto}.b{margin:0 2px;margin-left:auto}');
  assert.match(css, /background:url\("data:image\/svg\+xml;a:\{b\}"\)/);
  assert.match(css, /--fes-margin-right-auto:1/);
  assert.match(css, /--fes-margin-left-auto:0;margin:0 2px;--fes-margin-left-auto:1;margin-left:auto/);
});

test('complete current app stylesheet has no missing modern viewport fallbacks', async () => {
  const source = await readFile(new URL('../dist/style.css', import.meta.url), 'utf8');
  const css = compatibleCss(source);
  const modern = [...css.matchAll(/(?:max-height|height):([^;}]*dvh[^;}]*)/g)];
  assert.ok(modern.length > 0);
  for (const match of modern) assert.ok(css.includes(match[0].replaceAll('dvh', 'vh') + ';' + match[0]));
  assert.match(css, /grid-gap:12px 15px/);
  assert.match(css, /button:focus,a:focus,input:focus,select:focus,textarea:focus\{/);
  assert.match(css, /--shadow:0 16px 60px rgba\(23,35,36,0\.0784\);/);
  assert.ok(!css.includes('--shadow:0 16px 60px #17232414'));
});

function style(values = {}) {
  return { values: { ...values }, getPropertyValue(key) { return this.values[key] || ''; }, getPropertyPriority() { return ''; }, setProperty(key, value) { this.values[key] = value; }, removeProperty(key) { delete this.values[key]; } };
}

async function gapHarness(supported) {
  const frames = [], classes = [], counters = { queries: 0, measures: 0 };
  const child = (auto = false) => ({ style: style(), computed: Object.assign(style({ 'margin-right': '2px', '--fes-margin-right-auto': auto ? '1' : '0' }), { display: 'block', position: 'static' }) });
  const flexChildren = [child(), child(true), child()];
  const gridChildren = [child(), child()];
  const container = (display, children) => ({ style: style(), children, getClientRects() { return [{}]; }, computed: Object.assign(style({ '--fes-gap-row': '6px', '--fes-gap-column': '8px' }), { display, flexDirection: 'row', flexWrap: 'nowrap' }) });
  const nodes = [container('flex', flexChildren), container('grid', gridChildren)];
  const document = {
    createElement() { return { style: style(), appendChild() {}, get scrollHeight() { counters.measures += 1; return supported ? 1 : 0; } }; },
    body: { appendChild(node) { node.parentNode = { removeChild() {} }; } },
    documentElement: { classList: { add(value) { classes.push(value); } }, contains() { return true; } },
    styleSheets: [{ cssRules: [{ selectorText: '.flex,.grid', style: style({ '--fes-gap-managed': '1' }) }] }],
    querySelectorAll() { counters.queries += 1; return nodes; }
  };
  const window = { addEventListener() {} };
  const context = { document, window, getComputedStyle: element => element.computed, requestAnimationFrame: fn => frames.push(fn) };
  vm.runInNewContext(await readFile(new URL('../scripts/xhs-flex-gap.js', import.meta.url), 'utf8'), context);
  function flush() { while (frames.length) frames.shift()(); }
  return { window, flush, classes, counters, flexChildren, gridChildren };
}

test('modern flex gap runs one behavioral measurement and never scans rendered content', async () => {
  const h = await gapHarness(true);
  h.window.FESRefreshFlexGap(); h.flush();
  assert.deepEqual(h.classes, ['supports-flex-gap']);
  assert.equal(h.counters.measures, 1);
  assert.equal(h.counters.queries, 0);
});

test('old flex fallback excludes Grid, preserves automatic margins, coalesces refreshes and avoids accumulation', async () => {
  const h = await gapHarness(false);
  h.window.FESRefreshFlexGap(); h.window.FESRefreshFlexGap(); h.flush();
  assert.deepEqual(h.classes, ['no-flex-gap']);
  assert.equal(h.counters.measures, 1);
  assert.equal(h.counters.queries, 1);
  assert.equal(h.flexChildren[0].style.values['margin-right'], 'calc(2px + 8px)');
  assert.equal(h.flexChildren[1].style.values['margin-right'], undefined);
  assert.equal(h.flexChildren[2].style.values['margin-right'], undefined);
  assert.ok(h.gridChildren.every(child => Object.keys(child.style.values).length === 0));
  h.window.FESRefreshFlexGap(); h.flush();
  assert.equal(h.flexChildren[0].style.values['margin-right'], 'calc(2px + 8px)');
  assert.equal(h.counters.measures, 1);
});
