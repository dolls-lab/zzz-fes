import test from 'node:test';
import assert from 'node:assert/strict';
import { productNoteText, productGroupKeys } from '../dist/product-notes.js';
import { booths } from '../dist/data.js';
import { calculateCart, randomOffer, charactersMatch } from '../dist/cart.js';
import { matchesFactionCharacter } from '../dist/factions.js';
import { readFile } from 'node:fs/promises';
import { characterGroupsFor, matchesCharacterGroup } from '../dist/characters.js';
import { applyRoleRereview } from '../scripts/apply-role-rereview.mjs';

test('reviewed character corrections survive historical imports without renaming or splitting merchandise', async () => {
  const expected = new Map([
    ['c03-caisena-p11-gift-postcard-2', ['知更鸟']],
    ['c03-caisena-p11-gift-postcard-set', ['卡芙卡', '知更鸟', '蕾米埃尔']],
    ['b03-ls-street-badge-5', ['狛野真斗']],
    ['b03-ls-street-photo-5', ['狛野真斗']],
  ]);
  const products = booths.flatMap(booth => booth.products);
  assert.ok(products.every(product => ![...(product.characters || []), ...(product.optionsCharacters || [])].includes('星期日')));
  const replay = structuredClone(booths);
  for (const product of replay.flatMap(booth => booth.products)) if (expected.has(product.id)) product.characters = product.characters.map(name => name === '知更鸟' ? '星期日' : name);
  await applyRoleRereview(replay);
  const replayed = replay.flatMap(booth => booth.products);
  for (const [id, names] of expected) {
    const product = products.find(item => item.id === id);
    const source = JSON.parse(await readFile(new URL(`../evidence/${product.sourceKey}/catalogue.json`, import.meta.url), 'utf8'));
    const restored = replayed.find(item => item.id === id);
    assert.deepEqual(product.characters, names);
    assert.deepEqual(source.products.find(item => item.id === id).characters, names);
    assert.deepEqual(restored.characters, names);
    for (const field of ['id', 'name', 'price', 'unit', 'acquisition', 'image', 'note', 'componentIds']) assert.deepEqual(restored[field], product[field]);
    assert.equal(matchesCharacterGroup(product, names[0]), true);
    assert.equal(matchesCharacterGroup(product, '星期日'), false);
    if (names.includes('知更鸟')) assert.equal(matchesFactionCharacter(product, '未明界域', '知更鸟'), true);
  }
  assert.deepEqual(characterGroupsFor(['星期日', '知更鸟']), ['星期日', '知更鸟'], 'Distinct people must not become global aliases');
});

test('recognition explanations are removed while useful conditions and personal notes remain', () => {
  const process = '原帖两件圆形制品作为兄妹 set 标价，未分别定价；不拆成两份售卖。照片可见圆形软面外观，未明示具体品类。定价见 menu-3。 原帖计价文字为丁尼，人民币售价及换算未经核实，不纳入人民币预算。';
  const category = '菜单明确哲 or 铃分款；未标具体品类、材质、尺寸，不根据白边外形推定为贴纸或亚克力。';
  assert.equal(productNoteText({ id:'sale', note:process }), '');
  assert.equal(productNoteText({ id:'sale', note:category }), '');
  assert.equal(productNoteText({ id:'sale', note:'58mm；高亮相纸。原摊宣独立裁图，示意图以现场实物为准。任意消费可自选1张。' }), '58mm；高亮相纸；任意消费可自选1张');
  assert.equal(productNoteText({ id:'wish-personal', note:category }), category);
});

test('note cleanup does not change source rules used for random pricing', () => {
  const p={id:'random',price:null,note:'原图列明随机价和指定价；随机另为20元3抽。',priceLabel:''};
  const before=JSON.stringify(p);
  assert.equal(productNoteText(p),'随机另为20元3抽');
  assert.equal(randomOffer(p).cents,2000);
  assert.equal(randomOffer(p).drawsPerUnit,3);
  assert.equal(JSON.stringify(p),before);
});

test('Denny-labelled merchandise is counted at the stated RMB price without renaming products', () => {
  const b=booths.find(b=>b.number==='B02');
  const p=b.products.filter(p=>p.id.startsWith('b02-anyu-') && p.acquisition==='sale');
  assert.equal(p.length,14);
  const cart=Object.fromEntries(p.map(p=>[`${b.id}/${p.id}`,{quantity:1}]));
  const result=calculateCart([b],{cart,randomDraws:{}});
  assert.equal(result.total,30900);
  assert.equal(result.unpriced,0);
  assert.equal(p.find(p=>p.id==='b02-anyu-food-pair').name,'美食不可辜负·兄妹 set');
  assert.ok(p.every(p=>p.price===p.rawPrice));
});

test('a whole set is displayed once but can be found by each depicted character', () => {
  const p=booths.flatMap(b=>b.products).find(p=>p.id==='b02-anyu-food-pair');
  const characters=characterGroupsFor(p.characters);
  assert.deepEqual(productGroupKeys(p,'character',characters,'套组'),['多人套组']);
  for(const c of ['哲','铃']) assert.ok(matchesCharacterGroup(p,c));
  assert.deepEqual(productGroupKeys(p,'character',['哲'],'套组'),['哲']);
  assert.deepEqual(productGroupKeys(p,'category',characters,'套组'),['套组']);
  const random={name:'盲抽目标款',saleUnit:'random',characters:['哲','铃']};
  assert.deepEqual(productGroupKeys(random,'character',characters,'徽章'),['哲','铃']);
});

test('old component quantities remain intact and never turn into whole-set purchases', () => {
  const booth=booths.find(b=>b.number==='B08');
  const component=booth.products.find(p=>p.id==='b08-yan-badge-set-0');
  const parent=booth.products.find(p=>p.id==='b08-yan-badge-set');
  const state={cart:{[`${booth.id}/${component.id}`]:{quantity:4},[`${booth.id}/${parent.id}`]:{quantity:1}},productStates:{[`${booth.id}/${component.id}`]:'wanted'}};
  const before=JSON.stringify(state);
  const result=calculateCart([booth],state);
  assert.equal(result.total,4500);
  assert.equal(result.lines.find(line=>line.product.id===component.id).quantity,4);
  assert.equal(result.lines.find(line=>line.product.id===component.id).subtotal,null);
  assert.equal(component.parentProductId,parent.id);
  assert.equal(component.name,'天琴组·伊芙琳·黑白烫色双闪徽章（套组选项）');
  assert.equal(JSON.stringify(state),before);
  const replaced=booths.flatMap(b=>b.products).filter(p=>p.parentProductId);
  assert.equal(replaced.length,113);
  assert.ok(replaced.every(p=>p.price===null && !randomOffer(p)));
});

test('selectable film characters are searchable without counting as all purchased characters', () => {
  const p=booths.flatMap(b=>b.products).find(p=>p.id==='c09-film-complete-set');
  assert.equal(p.selectionCount,5);
  assert.equal(p.componentIds.length,61);
  assert.ok(p.optionsCharacters.length>40);
  assert.deepEqual(p.characters,[]);
  assert.ok(matchesCharacterGroup(p,'11号'));
  assert.ok(matchesFactionCharacter(p,'防卫军·奥波勒斯小队','11号'));
  assert.ok(!charactersMatch(p,'11号'), 'possible options cannot satisfy a character-specific gift by themselves');
});

test('the removed event filter cannot reappear in source or offline UI', async () => {
  for(const file of ['dist/index.html','dist/app.js','minitool/index.html']) {
    const source=await readFile(new URL(`../${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/event-filter|eventFilter/);
  }
});
