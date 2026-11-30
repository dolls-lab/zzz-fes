// Run after `npm run build:xhs`:
//   node --test tests/xhs-package-check.mjs
// These are artifact/data checks, not a substitute for container/device tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { parse } from 'acorn';
import { booths as sourceBooths, eventInfo } from '../dist/data.js';
import { calculateCart, evaluateGiftRules, randomOffer, bundleHintsForLines } from '../dist/cart.js';
import { getGiftRules } from '../dist/gift-rules.js';
import { photoReferences } from '../dist/photo-references.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'xhs-upload');
const plain = value => JSON.parse(JSON.stringify(value));
const catalogCode = await readFile(path.join(output, 'catalog.js'), 'utf8');
// Execute only the standalone data assignment, without DOM/browser globals.
const context = vm.createContext({ window: {} }, { codeGeneration: { strings: false, wasm: false } });
vm.runInContext(catalogCode, context, { filename: 'catalog.js', timeout: 2000 });
const packed = plain(context.window.FES_CATALOG);
const packedBooths = packed.booths;
const products = catalogue => catalogue.flatMap(booth => booth.products || []);
const sourceProducts = products(sourceBooths);
const packedProducts = products(packedBooths);
const imageReport = JSON.parse(await readFile(path.join(root, 'test-results/xhs-image-build-report.json'), 'utf8'));
const photoReport = JSON.parse(await readFile(path.join(root, 'test-results/photo-reference-build-report.json'), 'utf8'));

async function filesIn(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    assert.equal(entry.isSymbolicLink(), false, `Symlink in package: ${prefix}${entry.name}`);
    const relative = `${prefix}${entry.name}`;
    if (entry.isDirectory()) result.push(...await filesIn(path.join(directory, entry.name), `${relative}/`));
    else if (entry.isFile()) result.push(relative);
    else assert.fail(`Unsupported package entry: ${relative}`);
  }
  return result.sort();
}
const files = await filesIn(output);
const html = await readFile(path.join(output, 'index.html'), 'utf8');
const css = await readFile(path.join(output, 'style.css'), 'utf8');
const app = await readFile(path.join(output, 'app.js'), 'utf8');
const retainedProductFields = [
  'id', 'name', 'category', 'acquisition', 'characters', 'price', 'unit', 'note',
  'sourceKey', 'sourceUrl', 'creatorName', 'imageStatus', 'bundlePricing',
  'parentProductId', 'priceLabel', 'characterIdentification', 'saleUnit',
  'optionsCharacters', 'optionsMode', 'componentIds', 'selectionCount',
  'conditionalPrice', 'priceCurrency', 'purchaseCondition', 'promotionExclusion',
  'giftCondition', 'priceSourceUrl',
];
const pick = (record, fields) => Object.fromEntries(fields.filter(key => Object.hasOwn(record, key)).map(key => [key, record[key]]));

test('packed catalogue retains all products, names, roles, options and purchase semantics', () => {
  assert.equal(sourceBooths.length, 36);
  assert.equal(sourceProducts.length, 4225);
  assert.equal(sourceProducts.filter(product => !product.parentProductId).length, 4112);
  assert.equal(packedProducts.length, 4225);
  assert.equal(packedProducts.filter(product => !product.parentProductId).length, 4112);
  assert.deepEqual(packed.eventInfo, plain(eventInfo));
  assert.deepEqual(packedBooths.map(booth => booth.id), sourceBooths.map(booth => booth.id));
  for (const [index, source] of sourceBooths.entries()) {
    const target = packedBooths[index];
    const fields = ['id', 'name', 'number', 'area', 'event', 'creator', 'creators', 'description', 'tags', 'sourceUrl', 'sources', 'xhsNote'];
    assert.deepEqual(pick(target, fields), plain(pick(source, fields)), `Booth changed: ${source.id}`);
    assert.deepEqual(target.products.map(product => product.id), source.products.map(product => product.id), `Product order/IDs changed: ${source.id}`);
    for (const [productIndex, product] of source.products.entries()) {
      const uploaded = target.products[productIndex];
      assert.deepEqual(pick(uploaded, retainedProductFields), plain(pick(product, retainedProductFields)), `Product semantics changed: ${source.id}/${product.id}`);
      if (product.image) {
        assert.ok(imageReport.manifest[product.image.src], `Original image lacks an atlas mapping: ${product.id}`);
        assert.deepEqual(pick(uploaded.image, ['src', 'sourceWidth', 'sourceHeight', 'crop']), imageReport.manifest[product.image.src], `Image must retain its exact original-to-atlas mapping: ${product.id}`);
        assert.equal(uploaded.image.alt, product.image.alt, `Original image description changed: ${product.id}`);
      } else assert.equal(uploaded.image, undefined, `Unexpected image added: ${product.id}`);
    }
  }
});

function summarizeCart(cart) {
  const lineSummary = line => pick(line, ['key', 'mode', 'quantity', 'author', 'cents', 'quotedCents', 'subtotal', 'reason', 'offer']);
  return plain({
    total: cart.total, drawTotal: cart.drawTotal, unpriced: cart.unpriced,
    lines: cart.lines.map(lineSummary),
    groups: cart.groups.map(group => ({ id: group.id, booth: group.booth && group.booth.id, author: group.author, subtotal: group.subtotal, unpriced: group.unpriced, lines: group.lines.map(line => line.key) })),
    bundles: bundleHintsForLines(cart.lines).map(offer => ({ ...offer, prices: [...offer.prices] })),
  });
}

test('whole catalogue and deterministic random-draw samples calculate the same budgets and gifts', () => {
  const allItems = sourceBooths.flatMap(booth => booth.products.map(product => ({ key: `${booth.id}/${product.id}`, product })));
  const randomItems = allItems.filter(({ product }) => randomOffer(product));
  assert.ok(randomItems.length > 0, 'The random-draw sample must contain real random offers');
  // Fixed-seed shuffle gives repeatable coverage without picking only early booths.
  let seed = 20261126;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  const shuffled = randomItems.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  const drawSample = Object.fromEntries(shuffled.slice(0, 48).map(({ key }, index) => [key, { quantity: 1 + index % 7 }]));
  const allCart = Object.fromEntries(allItems.map(({ key }) => [key, { quantity: 1 }]));
  const mixedCart = Object.fromEntries(allItems.filter(({ product }, index) => index % 13 === 0 || product.parentProductId || product.conditionalPrice || product.bundlePricing || product.purchaseCondition).map(({ key }, index) => [key, { quantity: 1 + index % 5 }]));
  mixedCart['missing-booth/missing-product'] = { quantity: 2 };
  const sourceRules = getGiftRules(sourceBooths);
  const packedRules = getGiftRules(packedBooths);
  assert.deepEqual(plain(packedRules), plain(sourceRules), 'Gift definitions or conditions changed during packaging');
  for (const [name, localState] of [
    ['all products × 1', { cart: allCart, randomDraws: {} }],
    ['random draws', { cart: {}, randomDraws: drawSample }],
    ['mixed quantities, sets, conditional prices and stale references', { cart: mixedCart, randomDraws: drawSample }],
  ]) {
    const sourceCart = calculateCart(sourceBooths, localState);
    const packedCart = calculateCart(packedBooths, localState);
    assert.deepEqual(summarizeCart(packedCart), summarizeCart(sourceCart), `Shopping behavior changed: ${name}`);
    assert.deepEqual(plain(evaluateGiftRules(packedCart, packedRules)), plain(evaluateGiftRules(sourceCart, sourceRules)), `Gift behavior changed: ${name}`);
  }
});

async function assertLocalResource(reference) {
  assert.doesNotMatch(reference, /^(?:[a-z][a-z\d+.-]*:|\/\/)/i, `External resource: ${reference}`);
  const relative = reference.replace(/^\.\//, '').replace(/^\//, '').split(/[?#]/)[0];
  assert.ok(relative && !relative.split('/').includes('..'), `Unsafe resource path: ${reference}`);
  const target = await realpath(path.join(output, relative));
  assert.ok(target.startsWith(`${output}${path.sep}`), `Resource outside package: ${reference}`);
  assert.ok((await stat(target)).isFile(), `Missing resource: ${reference}`);
}

function runPackagerPython(code) {
  return execFileSync('python3', ['-B', '-c', `import importlib.util, json, sys\nfrom pathlib import Path\nspec = importlib.util.spec_from_file_location('package_xhs', sys.argv[1])\npackage = importlib.util.module_from_spec(spec)\nspec.loader.exec_module(package)\n${code}`, path.join(root, 'scripts/package-xhs.py')], { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
}

test('all 4211 product images map to valid atlas crops in a package of at most 200 files', async () => {
  const originalPaths = [...new Set(sourceProducts.map(product => product.image && product.image.src).filter(Boolean))];
  const imagePaths = [...new Set(packedProducts.map(product => product.image && product.image.src).filter(Boolean))];
  assert.equal(originalPaths.length, 4211);
  assert.deepEqual(Object.keys(imageReport.manifest).sort(), originalPaths.slice().sort(), 'Every original image must remain traceable, with no stale mappings');
  assert.equal(imageReport.images, 4211);
  assert.ok(imagePaths.length > 0 && imagePaths.length <= 180, 'Atlases must leave room for entry/code files');
  assert.equal(imageReport.assetFiles, imagePaths.length);
  assert.ok(files.length <= 200, `Platform file limit exceeded: ${files.length}`);
  assert.equal(packedProducts.filter(product => !product.image).length, 14);
  const actualImages = files.filter(file => /\.(?:webp|png|jpe?g|gif|svg)$/i.test(file));
  const referencePaths = [...new Set(Object.values(packed.photoReferences).flat().map(image => image.src))];
  assert.deepEqual(actualImages, [...imagePaths, ...referencePaths].sort(), 'Image directory must match previews and reference photos');
  const cropsByAtlas = new Map();
  for (const [original, image] of Object.entries(imageReport.manifest)) {
    assert.deepEqual(Object.keys(image).sort(), ['crop', 'sourceHeight', 'sourceWidth', 'src']);
    const { src, sourceWidth, sourceHeight, crop } = image;
    assert.ok([sourceWidth, sourceHeight, crop.x, crop.y, crop.width, crop.height].every(Number.isInteger), `Non-integer crop: ${original}`);
    assert.ok(sourceWidth > 0 && sourceHeight > 0 && sourceWidth <= 1024 && sourceHeight <= 1024, `Oversized atlas: ${src}`);
    assert.ok(crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0 && crop.x + crop.width <= sourceWidth && crop.y + crop.height <= sourceHeight, `Crop outside atlas: ${original}`);
    assert.equal(imageReport.dimensions[src].width, sourceWidth);
    assert.equal(imageReport.dimensions[src].height, sourceHeight);
    const prior = cropsByAtlas.get(src) || [];
    for (const other of prior) {
      assert.ok(crop.x + crop.width <= other.x || other.x + other.width <= crop.x || crop.y + crop.height <= other.y || other.y + other.height <= crop.y, `Overlapping product crop in ${src}: ${original}`);
    }
    prior.push(crop);
    cropsByAtlas.set(src, prior);
  }
  for (const imagePath of imagePaths) {
    assert.match(imagePath, /^assets\/atlases\/atlas-\d+\.webp$/);
    await assertLocalResource(imagePath);
  }
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    if (!match[1].startsWith('#')) await assertLocalResource(match[1]);
  }
  assert.doesNotMatch(css, /@import\b/i);
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    const reference = match[1].trim();
    if (!reference.startsWith('#') && !reference.startsWith('data:image/')) await assertLocalResource(reference);
  }
  // Inspect the final ZIP, rather than assuming it matches the unpacked folder.
  const finalArchive = JSON.parse(runPackagerPython(`
from zipfile import ZipFile
import hashlib
report = json.loads((package.ROOT / 'test-results/xhs-image-build-report.json').read_text())
images = {image['src'] for image in report['manifest'].values()}
package.validate_image_manifest(package.SOURCE, report['manifest'], images)
summary = package.validate_archive(package.OUTPUT)
with ZipFile(package.OUTPUT) as archive:
    summary['names'] = sorted(archive.namelist())
    for entry in archive.infolist():
        assert archive.read(entry) == (package.SOURCE / entry.filename).read_bytes(), entry.filename
summary['sha256'] = hashlib.sha256(package.OUTPUT.read_bytes()).hexdigest()
print(json.dumps(summary))
`));
  assert.deepEqual(finalArchive.names, files, 'Final ZIP differs from the generated output');
  const packageReport = JSON.parse(await readFile(path.join(root, 'test-results/xhs-package-check.json'), 'utf8'));
  for (const key of ['files', 'bytes', 'unpackedBytes', 'sha256']) assert.equal(packageReport[key], finalArchive[key], `Stale ZIP report: ${key}`);
  assert.equal(packageReport.maxFiles, 200);
  assert.equal(packageReport.productImages, 4211);
  assert.equal(packageReport.atlasFiles, imagePaths.length);
  assert.equal(packageReport.referenceAtlasFiles, referencePaths.length);
  assert.ok(packageReport.bytes < 10_000_000, 'Real photos must keep the final archive under 10 MB');
});

test('reference photos retain explicit product links and validated crops without replacing previews', async () => {
  const productKeys = new Set(sourceBooths.flatMap(booth => booth.products.map(product => `${booth.id}/${product.id}`)));
  assert.ok(Object.keys(photoReferences).length > 0);
  assert.deepEqual(Object.keys(packed.photoReferences).sort(), Object.keys(photoReferences).sort());
  if (photoReport.inputMode === 'reviewed-crops') {
    assert.equal(photoReport.sourcePhotosUnchanged, null, 'A crop-only build must not claim to inspect the original archive');
    assert.equal(photoReport.originalPhotoHashesVerified, false);
    const cropPaths = [...new Set(Object.values(photoReferences).flat().map(image => image.src))].sort();
    assert.deepEqual(Object.keys(photoReport.webHashes).sort(), cropPaths, 'Every shipped reference must have its reviewed source hash');
    for (const src of cropPaths) {
      const hash = createHash('sha256').update(await readFile(path.join(root, 'dist', src))).digest('hex');
      assert.equal(photoReport.webHashes[src], hash, `Reviewed crop changed during packaging: ${src}`);
    }
  } else assert.equal(photoReport.sourcePhotosUnchanged, true);
  assert.equal(photoReport.allCropsInBounds, true);
  assert.equal(photoReport.allCropsNonOverlapping, true);
  for (const [key, references] of Object.entries(photoReferences)) {
    assert.ok(productKeys.has(key), `Reference points to an unknown product: ${key}`);
    assert.deepEqual(packed.photoReferences[key], references.map(image => photoReport.manifest[image.src]));
    for (const image of packed.photoReferences[key]) {
      assert.match(image.src, /^assets\/reference-photos\/photo-atlas-\d+\.webp$/);
      const {crop, sourceWidth, sourceHeight} = image;
      assert.ok(crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0);
      assert.ok(crop.x + crop.width <= sourceWidth && crop.y + crop.height <= sourceHeight);
      await assertLocalResource(image.src);
    }
  }
  const result = JSON.parse(runPackagerPython(`
report = json.loads((package.ROOT / 'test-results/photo-reference-build-report.json').read_text())
images = {image['src'] for image in report['manifest'].values()}
package.validate_image_manifest(package.SOURCE, report['manifest'], images)
print(json.dumps({'crops':len(report['manifest'])}))
`));
  assert.equal(result.crops, photoReport.uniqueCrops);
});

test('only a validated current package removes prior project archives', () => {
  const result = runPackagerPython(`
from tempfile import TemporaryDirectory
with TemporaryDirectory(prefix='xhs-package-retention-') as temporary:
    root = Path(temporary)
    source = root / 'source'
    source.mkdir()
    (source / 'index.html').write_text('<!doctype html><title>Fixture</title>')
    output = root / package.OUTPUT.name
    previous = root / f'{output.stem}-old.zip'
    legacy = root / 'zzz-fes-minitool.zip'
    unrelated = root / 'another-project.zip'
    target = root / 'artwork.zip'
    link = root / f'{output.stem}-linked.zip'
    nested = root / 'archive'
    nested.mkdir()
    nested_archive = nested / previous.name
    for archive in [previous, legacy, unrelated, target, nested_archive]:
        archive.write_bytes(b'preserve-until-success')
    link.symlink_to(target)
    output.write_bytes(b'invalid')
    try:
        package.remove_previous_archives(output)
        raise AssertionError('Invalid current ZIP allowed cleanup')
    except Exception as error:
        assert not isinstance(error, AssertionError)
    assert previous.exists() and legacy.exists(), 'Validation failure removed prior deliverables'
    package.create_archive(source, output)
    assert set(package.remove_previous_archives(output)) == {previous.name, legacy.name}
    assert output.exists() and not previous.exists() and not legacy.exists()
    assert unrelated.exists() and target.exists() and link.is_symlink() and nested_archive.exists()
    assert package.remove_previous_archives(output) == []
print('validated current ZIP kept; old versions removed; unrelated and nested files preserved')
`);
  assert.match(result, /old versions removed; unrelated and nested files preserved/);
});

test('packager rejects the old 4215-file layout and never replaces a valid ZIP after validation fails', () => {
  const result = runPackagerPython(`
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
with TemporaryDirectory(prefix='xhs-package-regression-') as temporary:
    root = Path(temporary)
    source = root / 'source'
    assets = source / 'assets'
    assets.mkdir(parents=True)
    (source / 'index.html').write_text('<!doctype html><title>Fixture</title>')
    for index in range(199):
        (assets / f'{index}.js').write_text('')
    output = root / 'deliverable.zip'
    summary = package.create_archive(source, output)
    assert summary['files'] == 200
    with ZipFile(output) as archive:
        assert len(archive.infolist()) == 200
        assert all(not entry.is_dir() for entry in archive.infolist())
    original = output.read_bytes()
    try:
        package.create_archive(source, output, max_bytes=1)
        raise AssertionError('Invalid size was accepted')
    except ValueError as error:
        assert 'exceeds' in str(error)
    assert output.read_bytes() == original, 'Failed final validation replaced the good archive'
    assert not list(root.glob('.*.tmp')), 'Failed build leaked a temporary ZIP'
    for index in range(199, 4214):
        (assets / f'{index}.js').write_text('')
    try:
        package.create_archive(source, output)
        raise AssertionError('Old 4215-file layout was accepted')
    except ValueError as error:
        assert '4215' in str(error) and '200-file limit' in str(error)
    assert output.read_bytes() == original, 'Rejected source tree replaced the good archive'
    old_archive = root / 'old.zip'
    with ZipFile(old_archive, 'w', ZIP_DEFLATED) as archive:
        for entry in source.rglob('*'):
            if entry.is_file():
                archive.write(entry, entry.relative_to(source).as_posix())
    try:
        package.validate_archive(old_archive)
        raise AssertionError('Final ZIP count gate accepted 4215 files')
    except ValueError as error:
        assert '4215' in str(error) and '200-file limit' in str(error)
print('200 accepted; 4215 rejected; previous ZIP preserved; no directory entries or temporary leftovers')
`);
  assert.match(result, /200 accepted; 4215 rejected; previous ZIP preserved/);
});

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (node.type) visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) walk(child, visit);
    else if (value && typeof value === 'object') walk(value, visit);
  }
}
const calledMember = node => node.type === 'CallExpression' && node.callee.type === 'MemberExpression' ? node.callee.computed ? node.callee.property.value : node.callee.property.name : null;

test('root entry uses local classic scripts and every delivered JS parses as ES2017', async () => {
  assert.deepEqual(files.filter(file => /\.html$/i.test(file)), ['index.html']);
  assert.doesNotMatch(html, /\b(?:saved-view|nav-count)\b/, 'The removed duplicate list entry must not ship');
  for (const id of ['summary-all', 'summary-favorites', 'summary-wanted', 'summary-owned', 'refresh-home']) {
    assert.match(html, new RegExp(`<button\\b[^>]*id="${id}"`), `Collection and refresh controls must be real buttons: ${id}`);
  }
  assert.match(app, /预计可获得/);
  assert.match(app, /尚未达到/);
  assert.doesNotMatch(app, /\b(?:saved-view|nav-count)\b/, 'Removed navigation must not leave DOM listeners behind');
  assert.doesNotMatch(html, /\b(?:open-add|add-dialog|add-form|openAdd)\b/, 'The removed add-booth entry and form must not ship');
  assert.doesNotMatch(app, /\b(?:open-add|add-dialog|add-form|openAdd)\b/, 'Removed add-booth controls must not leave DOM listeners behind');
  for (const [label, source] of [['HTML', html], ['runtime', app]]) {
    assert.doesNotMatch(source, /\b(?:hero-title|event-status|add-product-form)\b/, `Removed landing/form controls remain in ${label}`);
    assert.doesNotMatch(source, /再记一款|其余角色待确认|加载更多摊位/, `Removed user-facing copy remains in ${label}`);
  }
  assert.match(html, /非官方逛展辅助工具/, 'The short unofficial-tool notice must remain visible');
  assert.match(css, /dialog\s*>\s*\.dialog-top\s*\{[^}]*\bposition\s*:\s*sticky\b[^}]*\btop\s*:\s*0\b/, 'Uploaded dialogs need a sticky top bar');
  assert.match(css, /dialog\s*>\s*\.dialog-top\s*>\s*\.icon-button\s*\{[^}]*\border\s*:\s*-1\b/, 'Uploaded close buttons must appear first, at the left of the sticky bar');
  assert.doesNotMatch(html, /\son[a-z]+\s*=|javascript:|target\s*=\s*["']_blank|<input\b[^>]*type\s*=\s*["']file/i);
  const scriptMatches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.equal(scriptMatches.length, 2);
  assert.deepEqual(scriptMatches.map(match => (match[1].match(/\bsrc\s*=\s*["']([^"']+)["']/) || [])[1]), ['./catalog.js', './app.js']);
  for (const [, attributes, content] of scriptMatches) {
    assert.equal(content.trim(), '', 'Inline scripts are prohibited');
    assert.doesNotMatch(attributes, /\btype\s*=\s*["']module/i);
    assert.match(attributes, /\bdefer\b/);
  }
  assert.match(html, /id="startup-status"[^>]*>[^<]+</);
  assert.match(html, /<fieldset\b[^>]*id="tool-controls"[^>]*disabled/);
  for (const file of files.filter(file => /\.js$/i.test(file))) {
    const source = await readFile(path.join(output, file), 'utf8');
    const ast = parse(source, { ecmaVersion: 2017, sourceType: 'script' });
    walk(ast, node => {
      if (node.type === 'Identifier') assert.ok(!['localStorage', 'sessionStorage', 'indexedDB', 'XMLHttpRequest', 'WebAssembly'].includes(node.name), `Forbidden API ${node.name} in ${file}`);
      if (node.type === 'CallExpression' && node.callee.type === 'Identifier') assert.ok(!['eval', 'fetch'].includes(node.callee.name), `Forbidden call in ${file}`);
      if (node.type === 'NewExpression' && node.callee.type === 'Identifier') assert.notEqual(node.callee.name, 'Function', `Dynamic code in ${file}`);
    });
  }
});

test('uploaded runtime retains the state key and acknowledged container Storage operations', () => {
  assert.ok(app.includes('zzz-fes-pocket-guide-v1'));
  assert.ok(app.includes('getStorage:ok'));
  assert.ok(app.includes('setStorage:ok'));
  const calls = new Set();
  const nativeWrites = [];
  walk(parse(app, { ecmaVersion: 2017, sourceType: 'script' }), node => {
    const member = calledMember(node);
    if (member) calls.add(member);
    if (member === 'setStorage') nativeWrites.push(node);
  });
  for (const method of ['getLaunchOptions', 'getStorage', 'setStorage', 'getItem', 'setItem']) assert.ok(calls.has(method), `Storage operation missing: ${method}`);
  assert.ok(nativeWrites.length > 0);
  for (const call of nativeWrites) {
    assert.equal(call.arguments[0].type, 'ObjectExpression');
    const fields = call.arguments[0].properties.map(property => property.key.name || property.key.value);
    assert.ok(fields.includes('key') && fields.includes('data'), 'Storage writes need the key and serialized data');
  }
  assert.doesNotMatch(app, /\bnavigator\.clipboard\b|\.download\s*=/);
});
