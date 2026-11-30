// 无依赖离线构建。默认图片独立存放，避免大图鉴一次加载全部图片。
// --inline-images 可生成图片全部内联的单文件（受 80 MB 上限保护）。
import { readFile, mkdir, writeFile, realpath, stat, copyFile, readdir, unlink } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const inlineImages = process.argv.includes('--inline-images');
const outputDirectory = path.join(root, 'minitool');
const MAX_POSTER_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_POSTER_BYTES = 80 * 1024 * 1024;
const POSTER_DECLARATION = 'const BUNDLED_POSTER_IMAGES = Object.freeze({});';
const IMAGE_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

function posterPath(value) {
  if (typeof value !== 'string' || value.length > 300) throw new Error('摊宣图路径必须是 assets/ 下的相对图片路径。');
  const normalized = value.startsWith('./') ? value.slice(2) : value;
  const segments = normalized.split('/');
  if (segments[0] !== 'assets' || segments.length < 2 || segments.some(segment => !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(segment) || segment === '.' || segment === '..') || !Object.hasOwn(IMAGE_MIME, path.extname(normalized).toLowerCase())) {
    throw new Error(`不安全或不支持的摊宣图路径：${value}`);
  }
  return normalized;
}

function productImagePath(image, productLabel) {
  if (!image || typeof image !== 'object' || Array.isArray(image)) throw new Error(`商品 ${productLabel} 的 image 必须是包含 src 的对象。`);
  const source = posterPath(image.src);
  if (image.alt !== undefined && typeof image.alt !== 'string') throw new Error(`商品 ${productLabel} 的图片 alt 必须是字符串。`);
  const hasDimensions = image.sourceWidth !== undefined || image.sourceHeight !== undefined;
  const hasCrop = image.crop !== undefined;
  if (hasDimensions || hasCrop) {
    if (![image.sourceWidth, image.sourceHeight].every(value => Number.isInteger(value) && value > 0 && value <= 30000)) {
      throw new Error(`商品 ${productLabel} 的 sourceWidth / sourceHeight 必须成对提供，且为 1–30000 的整数。`);
    }
  }
  if (hasCrop) {
    const crop = image.crop;
    if (!crop || typeof crop !== 'object' || Array.isArray(crop) || ![crop.x, crop.y].every(value => Number.isInteger(value) && value >= 0) || ![crop.width, crop.height].every(value => Number.isInteger(value) && value > 0)) {
      throw new Error(`商品 ${productLabel} 的 crop 必须含非负整数 x / y 和正整数 width / height。`);
    }
    if (crop.x + crop.width > image.sourceWidth || crop.y + crop.height > image.sourceHeight) throw new Error(`商品 ${productLabel} 的裁剪区域超出原图尺寸。`);
  }
  return source;
}

function imageMime(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'image/jpeg';
  if (buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'image/gif';
  if (buffer.length >= 16 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(buffer.toString('ascii', 12, 16))) return 'image/webp';
  return '';
}

// Only prune generated image files under minitool/assets, never the source archives.
async function pruneGeneratedImages(directory, keep) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`离线图片目录不能包含符号链接：${target}`);
    if (entry.isDirectory()) await pruneGeneratedImages(target, keep);
    else if (entry.isFile() && Object.hasOwn(IMAGE_MIME, path.extname(entry.name).toLowerCase())) {
      const relative = path.relative(outputDirectory, target).split(path.sep).join('/');
      if (!keep.has(relative)) await unlink(target);
    }
  }
}

execFileSync('python3', ['scripts/build-photo-references.py', '--from-crops', '--web-only'], { cwd: root, stdio: 'inherit' });
const [html, css, app, data, cartModule, giftModule, charactersModule, factionsModule, productTypesModule, productNotesModule, productNamesModule, photoReferencesModule] = await Promise.all(
  ['index.html', 'style.css', 'app.js', 'data.js', 'cart.js', 'gift-rules.js', 'characters.js', 'factions.js', 'product-types.js', 'product-notes.js', 'product-names.js', 'photo-references.js'].map(name => readFile(path.join(dist, name), 'utf8')),
);
const importLine = /import\s*\{\s*eventInfo\s*,\s*booths\s*\}\s*from\s*['"]\.\/data\.js(?:\?v=[\w-]+)?['"];?/;
if (!importLine.test(app)) throw new Error('未找到数据模块导入，停止打包以免产生不可用的离线文件。');

// data.js 是项目自身的受信任模块。个人备份中的图片路径不会在构建阶段执行或读取。
const { booths, eventInfo } = await import(pathToFileURL(path.join(dist, 'data.js')).href);
if (!Array.isArray(booths)) throw new Error('data.js 必须导出摊位数组 booths。');
if (await readFile(path.join(dist, 'data.js'), 'utf8') !== data) throw new Error('构建期间 data.js 已改变，请保存数据后重新构建。');
const sources = new Set();
const { photoReferences } = await import(pathToFileURL(path.join(dist, 'photo-references.js')).href);
for (const [key, photos] of Object.entries(photoReferences)) for (const image of photos) sources.add(productImagePath(image, key));
for (const booth of booths) {
  if (booth.products === undefined) continue;
  if (!Array.isArray(booth.products)) throw new Error(`摊位 ${booth.id || booth.name || '未知'} 的 products 必须是数组。`);
  for (const product of booth.products) {
    if (!product || typeof product !== 'object' || Array.isArray(product)) throw new Error('商品配置必须是对象。');
    if (product.image !== undefined) {
      sources.add(productImagePath(product.image, product.id || product.name || '未知'));
    }
  }
}
const declarationCount = app.split(POSTER_DECLARATION).length - 1;
if (declarationCount > 1 || (sources.size && declarationCount !== 1)) throw new Error('未找到唯一的 BUNDLED_POSTER_IMAGES 声明，无法安全内联摊宣图。');

// Keep traceable poster metadata in dist/data.js; the offline tool only needs product images.
const offlineBooths = booths.map(({ posterImages, ...booth }) => ({
  ...booth,
  products: booth.products?.map(product => {
    if (!product.image) return product;
    const { sourcePoster, ...image } = product.image;
    return { ...product, image };
  }),
}));
const offlineData = `const eventInfo = ${JSON.stringify(eventInfo)};\nconst booths = ${JSON.stringify(offlineBooths)};`;

await mkdir(outputDirectory, { recursive: true });
if (await realpath(outputDirectory) !== outputDirectory) throw new Error('minitool 不能是指向其他目录的符号链接。');
const generatedAssetRoot = path.join(outputDirectory, 'assets');
try {
  if (await realpath(generatedAssetRoot) !== generatedAssetRoot) throw new Error('minitool/assets 不能是指向其他目录的符号链接。');
} catch (error) { if (error.code !== 'ENOENT') throw error; }

const bundledPosters = Object.create(null);
let totalPosterBytes = 0;
if (sources.size) {
  const realDist = await realpath(dist);
  const assetRoot = path.join(realDist, 'assets');
  let realAssetRoot;
  try { realAssetRoot = await realpath(assetRoot); } catch { throw new Error('存在摊宣图引用，但 dist/assets 目录不存在。'); }
  if (realAssetRoot !== assetRoot) throw new Error('dist/assets 不能是指向其他目录的符号链接。');
  for (const source of sources) {
    let realImage;
    try { realImage = await realpath(path.join(realDist, source)); } catch { throw new Error(`缺少本地摊宣图：${source}`); }
    const relative = path.relative(realAssetRoot, realImage);
    if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`摊宣图的真实路径超出 dist/assets：${source}`);
    const info = await stat(realImage);
    if (!info.isFile()) throw new Error(`摊宣图不是普通文件：${source}`);
    if (info.size > MAX_POSTER_BYTES) throw new Error(`摊宣图超过 15 MB：${source}`);
    if (inlineImages && totalPosterBytes + info.size > MAX_TOTAL_POSTER_BYTES) throw new Error('单文件图片总量超过 80 MB；请运行默认的 npm run build 生成图片独立存放的离线包。');
    const buffer = await readFile(realImage);
    // 再检查实际读取长度，避免构建时图片变更绕过大小限制。
    if (buffer.length > MAX_POSTER_BYTES || (inlineImages && totalPosterBytes + buffer.length > MAX_TOTAL_POSTER_BYTES)) throw new Error(`摊宣图读取后超过大小限制：${source}`);
    const expectedMime = IMAGE_MIME[path.extname(source).toLowerCase()];
    if (imageMime(buffer) !== expectedMime) throw new Error(`摊宣图内容与图片后缀不匹配：${source}`);
    if (inlineImages) bundledPosters[source] = `data:${expectedMime};base64,${buffer.toString('base64')}`;
    else {
      const target = path.join(outputDirectory, source);
      await mkdir(path.dirname(target), {recursive:true});
      await copyFile(realImage, target);
    }
    totalPosterBytes += buffer.length;
  }
}

let bundledApp = app.replace(importLine, '').replace(/import\s*\{[^}]+\}\s*from\s*['"]\.\/(?:cart|gift-rules|characters|factions|product-types|product-notes|product-names|photo-references)\.js(?:\?v=[\w-]+)?['"];?/g, '');
if (/^import\s/m.test(bundledApp)) throw new Error('仍有未打包模块导入，停止生成离线文件。');
if (declarationCount) bundledApp = bundledApp.replace(POSTER_DECLARATION, () => `const BUNDLED_POSTER_IMAGES = Object.freeze(${JSON.stringify(bundledPosters)});`);
const localModules = [offlineData, charactersModule, factionsModule, productTypesModule, productNotesModule, productNamesModule, cartModule, giftModule, photoReferencesModule].map(source => source.replace(/import\s*\{[^}]+\}\s*from\s*['"]\.\/characters\.js(?:\?v=[\w-]+)?['"];?/g, '').replace(/export\s+(?=(?:const|function)\s)/g, '')).join('\n');
if (/^import\s/m.test(localModules)) throw new Error('本地模块仍有未打包依赖，停止生成离线文件。');
const js = localModules + '\n' + bundledApp;
const result = html
  .replace(/<link\b(?=[^>]*\bhref=["'](?:\.\/)?style\.css(?:\?v=[\w-]+)?["'])[^>]*>/, () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`)
  .replace(/<script\b(?=[^>]*\bsrc=["'](?:\.\/)?app\.js(?:\?v=[\w-]+)?["'])[^>]*>\s*<\/script>/, () => `<script>\n(() => {\n${js.replace(/<\/script/gi, '<\\/script')}\n})();\n</script>`);
if (result === html || /(?:src|href)=["'](?:\.\/)?(?:app\.js|style\.css)(?:\?v=[\w-]+)?["']/.test(result)) {
  throw new Error('未完全内联资源，请检查 HTML 引用。');
}
await pruneGeneratedImages(generatedAssetRoot, inlineImages ? new Set() : sources);
await writeFile(path.join(outputDirectory, 'index.html'), result);
console.log(`离线${inlineImages ? '单文件' : '文件夹'}已生成：minitool/index.html（${inlineImages ? '内联' : '附带'} ${sources.size} 张本地图片，${(totalPosterBytes / 1024 / 1024).toFixed(2)} MB）`);
