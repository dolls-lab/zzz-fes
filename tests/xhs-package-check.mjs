// Run after `npm run build:xhs`:
//   node --test tests/xhs-package-check.mjs
// These are artifact/data checks, not a substitute for container/device tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { parse } from 'acorn';
import { booths as sourceBooths, eventInfo } from '../dist/data.js';
import { calculateCart, evaluateGiftRules, randomOffer, bundleHintsForLines } from '../dist/cart.js';
import { getGiftRules } from '../dist/gift-rules.js';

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
      assert.equal(uploaded.image && uploaded.image.src, product.image && product.image.src, `Image changed: ${product.id}`);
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

test('all 4211 independent product images and referenced entry resources are included', async () => {
  const imagePaths = [...new Set(packedProducts.map(product => product.image && product.image.src).filter(Boolean))];
  assert.equal(imagePaths.length, 4211);
  assert.equal(packedProducts.filter(product => !product.image).length, 14);
  const actualImages = files.filter(file => /\.(?:webp|png|jpe?g|gif|svg)$/i.test(file));
  assert.deepEqual(actualImages, imagePaths.slice().sort(), 'Image directory must match the shipped catalogue');
  for (const imagePath of imagePaths) {
    assert.match(imagePath, /^assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|gif|svg)$/);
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
  assert.doesNotMatch(app, /\b(?:saved-view|nav-count)\b/, 'Removed navigation must not leave DOM listeners behind');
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
