import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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

const imageReport = JSON.parse(await readFile(path.join(root, 'test-results/xhs-image-build-report.json'), 'utf8'));
const imageManifest = imageReport.manifest;
const imageSources = [...new Set(booths.flatMap(booth => booth.products || []).map(product => product.image?.src).filter(Boolean))];
if (!imageManifest || Object.keys(imageManifest).length !== imageSources.length) throw new Error('Image atlas manifest is missing or out of date; rebuild without --reuse-images');
const atlasPaths = new Set();
for (const src of imageSources) {
  const entry = imageManifest[src];
  if (!entry || !/^assets\/atlases\/atlas-\d+\.webp$/.test(entry.src)) throw new Error(`Missing atlas crop: ${src}`);
  const { sourceWidth, sourceHeight, crop } = entry;
  if (![sourceWidth, sourceHeight].every(value => Number.isInteger(value) && value > 0 && value <= 1024)
      || !crop || ![crop.x, crop.y, crop.width, crop.height].every(Number.isInteger)
      || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0
      || crop.x + crop.width > sourceWidth || crop.y + crop.height > sourceHeight) throw new Error(`Invalid atlas crop: ${src}`);
  const digest = createHash('sha256').update(await readFile(path.join(root, 'dist', src))).digest('hex');
  if (imageReport.sourceHashes?.[src] !== digest) throw new Error(`Source image changed; rebuild atlases: ${src}`);
  atlasPaths.add(entry.src);
}
if (atlasPaths.size > 180) throw new Error('Atlas count exceeds image budget of 180 files');
for (const src of atlasPaths) {
  const digest = createHash('sha256').update(await readFile(path.join(output, src))).digest('hex');
  if (imageReport.atlasHashes?.[src] !== digest) throw new Error(`Atlas changed or is incomplete; rebuild images: ${src}`);
}

const fields = ['id','name','category','acquisition','characters','price','unit','note','sourceKey','sourceUrl','creatorName','imageStatus','bundlePricing','parentProductId','priceLabel','characterIdentification','saleUnit','optionsCharacters','optionsMode','componentIds','selectionCount','conditionalPrice','priceCurrency','purchaseCondition','promotionExclusion','giftCondition','priceSourceUrl'];
const packedBooths = booths.map(booth => {
  const result = {};
  for (const key of ['id','name','number','area','event','creator','creators','description','tags','sourceUrl','sources','xhsNote']) if (booth[key] !== undefined) result[key] = booth[key];
  result.products = (booth.products || []).map(product => {
    const value = {};
    for (const key of fields) if (product[key] !== undefined) value[key] = product[key];
    if (product.image) {
      if (product.image.crop) throw new Error('Crop coordinates require explicit image-size conversion before upload');
      value.image = { ...imageManifest[product.image.src] };
      if (product.image.alt) value.image.alt = product.image.alt;
    }
    return value;
  });
  return result;
});
// Only UI/pricing fields are shipped. Public URLs are interned as ordinary JS
// string constants; no runtime compression, encoded database or network fetch.
const sourceUrls = [...new Set(packedBooths.flatMap(booth => booth.products.map(product => product.sourceUrl)).filter(Boolean))];
// Reserve code/catalogue headroom and stay below 10 million bytes, including references.
const photoBudget = 9_950_000 - imageReport.imageZipBytes - 310_000;
execFileSync('python3', ['scripts/build-photo-references.py', '--from-crops', '--budget', String(photoBudget), '--max-atlases', String(196 - atlasPaths.size)], { cwd: root, stdio: 'inherit' });
const photoReport = JSON.parse(await readFile(path.join(root, 'test-results/photo-reference-build-report.json'), 'utf8'));
let catalogJson = JSON.stringify({ eventInfo, booths: packedBooths, photoReferences: photoReport.packedReferences });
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
const modules = await Promise.all(['characters.js','factions.js','product-types.js','product-notes.js','product-names.js','cart.js','gift-rules.js'].map(async name => unmodule(await readFile(path.join(root, 'dist', name), 'utf8'))));
const polyfills = await readFile(path.join(root, 'scripts/xhs-polyfills.js'), 'utf8');
const flexGap = await readFile(path.join(root, 'scripts/xhs-flex-gap.js'), 'utf8');
const entry = `import { createXhsPlatform } from './xhs-runtime.js';\n${polyfills}\n${flexGap}\nasync function boot(){
try { window.FESPlatform = await createXhsPlatform(); await new Promise(resolve => setTimeout(resolve, 0)); startApp();
document.getElementById('startup-status').hidden=true;
document.getElementById('tool-controls').disabled=false;
document.getElementById('tool-controls').setAttribute('aria-busy','false');
} catch(error) { document.getElementById('startup-status').textContent='图鉴加载失败，请退出后重新打开。'; }
}
function startApp(){ const {eventInfo, booths, photoReferences} = window.FES_CATALOG; ${modules.join('\n')}\n${app}\n}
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
