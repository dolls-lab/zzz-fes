import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build, transform } from 'esbuild';
import { parse } from 'acorn';
import { booths, eventInfo } from '../dist/data.js';
import { compatibleCss } from './xhs-css.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'xhs-upload');
await mkdir(output, { recursive: true });
// Delete only our generated text entries. Image builder maintains its own assets.
for (const name of await readdir(output)) if (/^(?:index\.html|app\.js|catalog\.js|style\.css|image-data-\d+\.js)$/.test(name)) await rm(path.join(output, name));
if (!process.argv.includes('--reuse-images')) execFileSync('python3', ['scripts/build-xhs-images.py'], { cwd: root, stdio: 'inherit' });

const fields = ['id','name','category','acquisition','characters','price','unit','note','sourceKey','sourceUrl','creatorName','imageStatus','bundlePricing','parentProductId','priceLabel','characterIdentification','saleUnit','optionsCharacters','optionsMode','componentIds','selectionCount','conditionalPrice','priceCurrency','purchaseCondition','promotionExclusion','giftCondition','priceSourceUrl'];
const packedBooths = booths.map(booth => {
  const result = {};
  for (const key of ['id','name','number','area','event','creator','creators','description','tags','sourceUrl','sources','xhsNote']) if (booth[key] !== undefined) result[key] = booth[key];
  result.products = (booth.products || []).map(product => {
    const value = {};
    for (const key of fields) if (product[key] !== undefined) value[key] = product[key];
    if (product.image) {
      if (product.image.crop) throw new Error('Crop coordinates require explicit image-size conversion before upload');
      value.image = { src: product.image.src };
    }
    return value;
  });
  return result;
});
// Only UI/pricing fields are shipped. Public URLs are interned as ordinary JS
// string constants; no runtime compression, encoded database or network fetch.
const sourceUrls = [...new Set(packedBooths.flatMap(booth => booth.products.map(product => product.sourceUrl)).filter(Boolean))];
let catalogJson = JSON.stringify({ eventInfo, booths: packedBooths });
sourceUrls.forEach((url, index) => { catalogJson = catalogJson.split(JSON.stringify(url)).join(`sources[${index}]`); });
const catalogSource = `(function(){const sources=${JSON.stringify(sourceUrls)};window.FES_CATALOG=${catalogJson};})();`;
const catalogue = await transform(catalogSource, { minify: true, target: ['es2017','chrome61'], charset: 'utf8', legalComments: 'none' });
await writeFile(path.join(output, 'catalog.js'), catalogue.code);

const unmodule = source => source.replace(/^import[^\n]+\n/gm, '').replace(/export\s+(?=(?:const|function)\s)/g, '');
let app = unmodule(await readFile(path.join(root, 'dist/app.js'), 'utf8'));
function replaceOnce(before, after) {
  if (!app.includes(before)) throw new Error(`App integration marker missing: ${before.slice(0,70)}`);
  app = app.replace(before, after);
}
replaceOnce('const raw = PLATFORM ? PLATFORM.storage.getItem(STORAGE_KEY) : localStorage.getItem(STORAGE_KEY);', 'const raw = PLATFORM.storage.getItem(STORAGE_KEY);');
replaceOnce('if (PLATFORM) await PLATFORM.storage.setItem(STORAGE_KEY, raw);\n    else localStorage.setItem(STORAGE_KEY, raw);', 'await PLATFORM.storage.setItem(STORAGE_KEY, raw);');
replaceOnce('return PLATFORM ? PLATFORM.confirm(message) : window.confirm(message);', 'return PLATFORM.confirm(message);');
replaceOnce("if (!PLATFORM) return $('import-file').click();", '');
replaceOnce("$('import-file').addEventListener('change', async e => { await importBackup(e.target.files[0]); e.target.value = ''; });", '');
app = app.replace(/function download\(filename, content, type\) \{[\s\S]*?\n\}/, 'function download(filename, content, type) { PLATFORM.exportText(filename, content); }');
app = app.replace(/window\.addEventListener\('storage', e => \{[\s\S]*?\n\}\);/, '');
app = app.replace(/\w+\.target = '_blank';/g, '');
const modules = await Promise.all(['characters.js','factions.js','product-types.js','product-notes.js','cart.js','gift-rules.js'].map(async name => unmodule(await readFile(path.join(root, 'dist', name), 'utf8'))));
const polyfills = await readFile(path.join(root, 'scripts/xhs-polyfills.js'), 'utf8');
const flexGap = await readFile(path.join(root, 'scripts/xhs-flex-gap.js'), 'utf8');
const entry = `import { createXhsPlatform } from './xhs-runtime.js';\n${polyfills}\n${flexGap}\nasync function boot(){
try { window.FESPlatform = await createXhsPlatform(); await new Promise(resolve => setTimeout(resolve, 0)); startApp();
document.getElementById('startup-status').hidden=true;
document.getElementById('tool-controls').disabled=false;
document.getElementById('tool-controls').setAttribute('aria-busy','false');
} catch(error) { document.getElementById('startup-status').textContent='图鉴加载失败，请退出后重新打开。'; }
}
function startApp(){ const {eventInfo, booths} = window.FES_CATALOG; ${modules.join('\n')}\n${app}\n}
boot();`;
const result = await build({ stdin: { contents: entry, resolveDir: path.join(root,'scripts'), sourcefile: 'xhs-entry.js', loader: 'js' }, bundle: true, format: 'iife', target: ['es2017','chrome61'], minify: true, charset: 'utf8', legalComments:'none', write:false });
const code = result.outputFiles[0].text;
for (const source of [code, catalogue.code]) parse(source, { ecmaVersion: 2017, sourceType: 'script' });
for (const forbidden of [/\blocalStorage\b/,/\bsessionStorage\b/,/\bfetch\s*\(/,/\bXMLHttpRequest\b/,/\beval\s*\(/,/\bnew Function\s*\(/,/\.download\s*=/,/target\s*=\s*["']_blank/]) if (forbidden.test(code)) throw new Error(`Forbidden runtime API remains: ${forbidden}`);
await writeFile(path.join(output,'app.js'), code);
const css = compatibleCss(await readFile(path.join(root,'dist/style.css'),'utf8') + '\n' + await readFile(path.join(root,'scripts/xhs-style.css'),'utf8'));
await writeFile(path.join(output,'style.css'), css);
let html = await readFile(path.join(root,'dist/index.html'),'utf8');
html = html.replace('width=device-width, initial-scale=1.0', 'width=device-width, initial-scale=1.0, viewport-fit=cover')
  .replace(/\.\/style\.css\?v=[\w-]+/, './style.css')
  .replace(/<input type="file"[^>]+>/, '')
  .replace(/<script type="module"[^>]+><\/script>/, '<script defer src="./catalog.js"></script>\n<script defer src="./app.js"></script>')
  .replace('<body>', '<body>\n<p id="startup-status" class="notice" role="status">正在准备图鉴；若长时间未就绪，请退出后重新打开。</p>\n<fieldset id="tool-controls" disabled aria-busy="true" style="border:0;margin:0;padding:0;min-width:0">')
  .replace('  <dialog id="booth-dialog"', '  </fieldset>\n  <dialog id="booth-dialog"');
await writeFile(path.join(output,'index.html'), html);
execFileSync('python3', ['scripts/package-xhs.py'], { cwd: root, stdio: 'inherit' });
