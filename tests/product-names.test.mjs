import test from 'node:test';
import assert from 'node:assert/strict';
import { productDisplayName } from '../dist/product-names.js';
import { booths } from '../dist/data.js';
import { calculateCart, evaluateGiftRules, randomOffer } from '../dist/cart.js';
import { getGiftRules } from '../dist/gift-rules.js';
import { applyProductNames, persistProductNames, PRODUCT_NAME_REVIEW } from '../scripts/apply-product-names.mjs';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const products = booths.flatMap(booth => booth.products || []);
const byId = id => {
  const product = products.find(item => item.id === id);
  assert.ok(product, id);
  return product;
};

test('the same placeholder number follows the depicted character of each product', () => {
  assert.equal(productDisplayName(byId('b03-ls-fashion-badge-1')), '新风尚·双闪吧唧·千夏');
  assert.equal(productDisplayName(byId('a01-p4-badge-01')), '迷你绝Q零·激推小吧唧·妮可');
  assert.equal(productDisplayName({ name: '夏日·立牌·款01', characters: ['铃'] }), '夏日·立牌·铃');
});

test('appearance placeholders become confirmed names without dropping product details', () => {
  const actual = byId('b03-ls-net-badge-2');
  assert.equal(productDisplayName(actual), '绳网精选·双闪透色吧唧·叶瞬光');
  assert.equal(productDisplayName({ name: '明暗目·三变光栅卡（5×8.5cm） · 原图款03（目标款）', characters: ['哲'] }), '明暗目·三变光栅卡（5×8.5cm）·哲（目标款）');
  assert.equal(productDisplayName(byId('c03-caisena-p11-gift-postcard-2')), '明信片·知更鸟');
  assert.equal(productDisplayName({ name: '金发角色盆栽图艺术微喷色纸', characters: ['橘福福', '潘引壶'] }), '橘福福、潘引壶盆栽图艺术微喷色纸');
  assert.equal(productDisplayName(byId('b09-xmm-paper21-4')), '14×21cm双闪色纸·哲');
  assert.equal(productDisplayName(byId('a06-maomaotou-p5-black-boo')), '雪景系列·黑色邦布');
});

test('unidentified merchandise never borrows a name from its random options pool', () => {
  assert.equal(productDisplayName({ name: '贝果计划·挂件扭蛋·图示款2', characters: [], optionsCharacters: ['爱芮', '千夏'] }), '贝果计划·挂件扭蛋·没认出来');
  assert.equal(productDisplayName({ name: '立牌·白发红衣款', characters: [] }), '立牌·没认出来');
  assert.equal(productDisplayName({ name: '合影·图示款2（其余角色待确认）', characters: ['哲', '铃', '其余角色待确认'], characterIdentification: 'partial' }), '合影·哲、铃');
});

test('sets remain a single title and retain quantities, sale restrictions and author naming', () => {
  const set = { id: 'set', name: '兄妹set·图示款01（两张一套，不拆卖）', characters: ['哲', '铃'], saleUnit: 'set', componentIds: ['ph', 'be'], price: 35, unit: '套' };
  const before = structuredClone(set);
  assert.equal(productDisplayName(set), '兄妹set·哲、铃（两张一套，不拆卖）');
  assert.deepEqual(set, before);
  for (const name of ['零号底片·名言条挂件全套12款', '38mm柯印双闪吧唧·38款全套', '全员·12款', '美食不可辜负·兄妹 set']) {
    assert.equal(productDisplayName({ name, characters: ['哲', '铃'], saleUnit: 'set' }), name);
  }
  assert.equal(productDisplayName({ name: '绿发角色小卡套组（图示4张）', characters: ['莱特'], saleUnit: 'set' }), '莱特小卡套组（4张）');
  const porcelainSet = byId('c02-kawaii-f03-pose-card-pair');
  assert.equal(productDisplayName(porcelainSet), porcelainSet.name, 'White porcelain is a material, not a character description');
});

test('named outfits, expressions, aliases, real 11号 and personal titles are preserved', () => {
  for (const [name, characters] of [
    ['蕾米埃尔·双闪烫色吧唧·白衣款', ['蕾米埃尔']],
    ['蕾米埃尔小立牌·白翼短发款', ['蕾米埃尔']],
    ['厚亚克力·笑眼款', ['浅羽悠真']],
    ['11号·金属徽章', ['11号']],
    ['简·午后茶会·吧唧', ['简·杜']],
  ]) assert.equal(productDisplayName({ name, characters }), name);
  assert.equal(productDisplayName({ name: '挽昼·38mm柯印双闪吧唧·06款', characters: ['艾尔妲'] }), '挽昼·38mm柯印双闪吧唧');
  assert.equal(productDisplayName({ id: 'wish-123', name: '我想买的白发红衣款', characters: ['叶瞬光'] }), '我想买的白发红衣款');
  assert.equal(productDisplayName({ name: '绘本·图示款1', characters: ['本'] }), '绘本·本');
});

test('evidenced English character names become Chinese while English series names remain', () => {
  assert.equal(productDisplayName({ name: '典藏徽章盲盒·SEVERIAN LOWELL（白发兽耳款）目标款', characters: ['赛维里安'] }), '典藏徽章盲盒·赛维里安（白发兽耳款）目标款');
  assert.equal(productDisplayName({ name: 'TOP SECRET FILE·Jane Doe·吧唧', characters: ['简·杜'] }), 'TOP SECRET FILE·简·杜·吧唧');
  assert.equal(productDisplayName({ name: 'ANOTHER YEAR·图示款1', characters: ['耀嘉音', '伊芙琳'] }), 'ANOTHER YEAR·耀嘉音、伊芙琳');
  assert.equal(productDisplayName({ name: '滚边色纸·Aria爱芮款（EX）', characters: ['爱芮'] }), '滚边色纸·爱芮款（EX）');
  assert.equal(productDisplayName({ name: 'SUNNA·杜邦袋', characters: ['千夏'] }), '千夏·杜邦袋');
  assert.equal(productDisplayName({ name: '烫金四联邮票·SEVERIAN蓝色款目标款', characters: ['赛维里安'] }), '烫金四联邮票·赛维里安蓝色款目标款');
  assert.equal(productDisplayName({ name: 'Unknown Artist·卡片', characters: [] }), 'Unknown Artist·卡片');
  assert.equal(productDisplayName({ name: '录像店·FAIRY·魔术贴', characters: ['Fairy'] }), '录像店·FAIRY·魔术贴');
});

test('ambiguous printed project names remain distinct from confirmed Chinese character labels', () => {
  assert.equal(productDisplayName({ name: '妄想天使·Remiel大椭圆徽章', characters: ['千夏'] }), '妄想天使·Remiel大椭圆徽章·千夏');
  assert.equal(productDisplayName({ name: '糖果系列·KRAMPIS·吧唧', characters: ['照'] }), '糖果系列·KRAMPIS·吧唧·照');
  assert.equal(productDisplayName({ name: '赤焰剧场·Rosemary&Claret·亚克力色纸', characters: ['洛克茜', '克拉蕾'] }), '赤焰剧场·Rosemary&克拉蕾·亚克力色纸·洛克茜');
  assert.equal(productDisplayName({ name: 'Rosemary·卡片', characters: [], optionsCharacters: ['洛克茜'] }), 'Rosemary·卡片');
});

test('only the six visually reviewed A06 items correct the swapped names', () => {
  for (const type of ['stand', 'badge', 'card']) {
    const seth = byId(`a06-maomaotou-p6-all-17-${type}`);
    const jane = byId(`a06-maomaotou-p6-all-18-${type}`);
    const ending = type === 'stand' ? '拼图立牌（指定）' : type === 'badge' ? '迷你吧唧' : '镭射小卡（指定）';
    assert.equal(productDisplayName({ ...seth, name: `全员盲抽系列·简（图示17）·${ending}` }), `全员盲抽系列·赛斯·${ending}`);
    assert.equal(productDisplayName({ ...jane, name: `全员盲抽系列·赛斯（图示18）·${ending}` }), `全员盲抽系列·简·杜·${ending}`);
  }
  assert.equal(productDisplayName({ id: 'elsewhere-17', name: '简·立牌', characters: ['赛斯'] }), '简·立牌');
});

test('reviewed author codes keep their identity while transcription numbers become characters', () => {
  assert.equal(productDisplayName({ id: 'b05-tn-secret-11', name: 'TOP SECRET FILE随机杯垫·11号', characters: ['星见雅'] }), 'TOP SECRET FILE随机杯垫·星见雅');
  assert.equal(productDisplayName({ id: 'b05-tn-secret-4', name: 'TOP SECRET FILE随机杯垫·4号', characters: [] }), 'TOP SECRET FILE随机杯垫·没认出来');
  assert.equal(productDisplayName({ id: 'a09-xm-bookmark-11', name: '书签·11号', characters: ['浅羽悠真'] }), '书签·11号·浅羽悠真');
  assert.equal(productDisplayName({ id: 'a09-xm-brick-0', name: '厚亚克力·A款', characters: ['浅羽悠真'] }), '厚亚克力·A款·浅羽悠真');
  assert.equal(productDisplayName({ id: 'b05-tn-bed-badge0', name: '睡前故事·吧唧·A款', characters: ['浅羽悠真'] }), '睡前故事·吧唧·A款·浅羽悠真');
  assert.equal(productDisplayName({ id: 'b05-55-click0', name: 'CLICK!!逆向拍立得·A', characters: ['浅羽悠真'] }), 'CLICK!!逆向拍立得·浅羽悠真');
  assert.equal(productDisplayName({ id: '11-agent', name: '11号·吧唧', characters: ['11号'] }), '11号·吧唧');
});

test('persisted catalogue names and evidence agree and a historical name replay is idempotent', async () => {
  const audit = JSON.parse(await readFile(new URL('../' + PRODUCT_NAME_REVIEW, import.meta.url), 'utf8'));
  assert.ok(audit.reviews.length > 1000);
  const expected = new Map(audit.reviews.map(entry => [entry.id, entry]));
  const replay = structuredClone(booths);
  const files = new Map();
  for (const product of replay.flatMap(booth => booth.products || [])) {
    const entry = expected.get(product.id);
    if (!entry) continue;
    assert.equal(product.name, entry.newName, product.id);
    product.name = entry.oldName;
    for (const file of entry.evidenceFiles) {
      if (!files.has(file)) files.set(file, JSON.parse(await readFile(new URL('../' + file, import.meta.url), 'utf8')));
      const source = files.get(file).products.find(item => item.id === product.id);
      assert.equal(source.name, entry.newName, `${file}/${product.id}`);
    }
  }
  assert.equal(applyProductNames(replay).length, audit.reviews.length);
  assert.deepEqual(replay, booths, 'Only the reviewed names change; IDs, prices, images and set relationships stay intact');
  assert.deepEqual(applyProductNames(replay), []);
});

test('name persistence synchronizes evidence and preserves its first audit without rewriting on a second run', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'zzz-product-names-'));
  try {
    await mkdir(path.join(root, 'dist'));
    await mkdir(path.join(root, 'evidence/menu'), { recursive: true });
    const product = { id: 'sample', name: '夜游·立牌·款01', characters: ['千夏'], price: 20, image: { src: 'assets/sample.webp', alt: '夜游·立牌·款01', sourceWidth: 240, sourceHeight: 320 }, saleUnit: 'set', componentIds: ['child'] };
    const dataPath = path.join(root, 'dist/data.js');
    const evidencePath = path.join(root, 'evidence/menu/catalogue.json');
    const localBooths = [{ id: 'a01', number: 'A01', products: [product] }];
    await writeFile(dataPath, 'export const eventInfo = {};\nexport const booths = ' + JSON.stringify(localBooths) + ';\n');
    await writeFile(evidencePath, JSON.stringify({ products: [product] }));
    const first = await persistProductNames(root);
    assert.equal(first.namesChanged, 1);
    assert.equal(first.evidenceNamesChanged, 1);
    const saved = JSON.parse(await readFile(evidencePath, 'utf8')).products[0];
    assert.deepEqual(saved, { ...product, name: '夜游·立牌·千夏', image: { ...product.image, alt: '夜游·立牌·千夏' } });
    const paths = [dataPath, evidencePath, path.join(root, PRODUCT_NAME_REVIEW)];
    const before = await Promise.all(paths.map(file => readFile(file, 'utf8')));
    assert.deepEqual(await persistProductNames(root), { namesChanged: 0, reviewed: 1, evidenceFilesChanged: 0, evidenceNamesChanged: 0, auditChanged: false, dataChanged: false });
    assert.deepEqual(await Promise.all(paths.map(file => readFile(file, 'utf8'))), before);
    assert.equal(JSON.parse(before[2]).reviews[0].oldName, product.name);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('persisting all reviewed names preserves purchasing and gift calculations', async () => {
  const audit = JSON.parse(await readFile(new URL('../' + PRODUCT_NAME_REVIEW, import.meta.url), 'utf8'));
  const originals = new Map(audit.reviews.map(entry => [entry.id, entry.oldName]));
  const oldCatalogue = structuredClone(booths);
  for (const product of oldCatalogue.flatMap(booth => booth.products || [])) if (originals.has(product.id)) product.name = originals.get(product.id);
  const state = { cart: {}, randomDraws: {} };
  for (const booth of booths) for (const product of booth.products || []) {
    const key = `${booth.id}/${product.id}`;
    state.cart[key] = { quantity: 2 };
    if (randomOffer(product)) state.randomDraws[key] = { quantity: 2 };
  }
  const economics = catalogue => {
    const cart = calculateCart(catalogue, state);
    return {
      total: cart.total, unpriced: cart.unpriced, drawTotal: cart.drawTotal,
      lines: cart.lines.map(({ key, mode, cents, subtotal, reason }) => ({ key, mode, cents, subtotal, reason })),
      gifts: evaluateGiftRules(cart, getGiftRules(catalogue)).map(program => ({
        id: program.id, estimated: program.estimated,
        rows: program.rows.map(({ id, amount, quantity, qualified, missing, pending, status }) => ({ id, amount, quantity, qualified, missing, pending, status })),
      })),
    };
  };
  assert.deepEqual(economics(booths), economics(oldCatalogue));
});

test('display cleanup does not mutate source records or change cart amounts', () => {
  const booth = booths.find(item => item.products.some(product => product.id === 'b03-ls-fashion-badge-1'));
  const selected = booth.products.filter(product => /^b03-ls-(?:fashion-badge-1|net-)/.test(product.id));
  const state = { cart: Object.fromEntries(selected.map(product => [`${booth.id}/${product.id}`, { quantity: 2 }])), randomDraws: {} };
  const before = JSON.stringify(booth);
  const allSources = JSON.stringify(products);
  const budget = calculateCart([booth], state);
  for (const product of products) {
    const displayName = productDisplayName(product);
    assert.ok(displayName.length > 0, product.id);
    for (const dimension of product.name.match(/\d+(?:\.\d+)?(?:[×x]\d+(?:\.\d+)?)*(?:cm|mm)/gi) || []) {
      assert.ok(displayName.includes(dimension), `${product.id} lost ${dimension}`);
    }
  }
  assert.equal(JSON.stringify(booth), before);
  assert.equal(JSON.stringify(products), allSources);
  assert.deepEqual(calculateCart([booth], state), budget);
});
