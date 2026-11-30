import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { booths } from '../dist/data.js';
import { applyRoleRereview } from '../scripts/apply-role-rereview.mjs';
import { applyProductNames } from '../scripts/apply-product-names.mjs';
import { normalizeCharacters, matchesCharacterGroup } from '../dist/characters.js';
import { productDisplayName } from '../dist/product-names.js';
import { productGroupKeys } from '../dist/product-notes.js';

test('the numbered user review preserves uncertainty and survives historical imports', async () => {
  const review = JSON.parse(await readFile(new URL('../evidence/user-character-review-20261126.json', import.meta.url), 'utf8'));
  assert.equal(review.reviews.length, 27);
  const products = new Map(booths.flatMap(booth => booth.products).map(product => [product.id, product]));
  const expected = new Map([
    ['a04-fp-p3-one-polaroid-02', '浅羽悠真'],
    ['a06-maomaotou-p7-city-card-4', '星见雅'],
    ['b05-tn-secret-9', '赛维里安'],
    ['b05-tn-secret-15', '叶瞬光'],
    ['c05-wwc-mini-human-04', '照'],
    ['c05-wwc-stamp-04', '诺姆'],
    ['c05-wwc-gift-paper-01', '希希芙'],
    ['c06-electronic-p1-bagel-gacha-1', '赛维里安'],
    ['c07-via-free-instax-3', '狛野真斗'],
    ['c09-film-5-10', '简·杜'],
    ['d02-apple-soft-charm-3', '诺姆'],
  ]);
  const replay = structuredClone(booths);
  const replayProducts = new Map(replay.flatMap(booth => booth.products).map(product => [product.id, product]));
  for (const entry of review.reviews) {
    const product = products.get(entry.id);
    const character = expected.get(entry.id);
    assert.ok(product, entry.id);
    assert.deepEqual(product.characters, character ? [character] : [], entry.id);
    assert.ok(product.name.includes(character || '没认出来'), product.name);
    assert.equal(productDisplayName(product), product.name);
    if (character) assert.ok(matchesCharacterGroup(product, character));
    const source = JSON.parse(await readFile(new URL(`../evidence/${product.sourceKey}/catalogue.json`, import.meta.url), 'utf8'));
    const original = source.products.find(item => item.id === entry.id);
    assert.equal(original.name, product.name);
    assert.deepEqual(original.characters, product.characters);
    replayProducts.get(entry.id).characters = [];
    replayProducts.get(entry.id).name = product.name.replace(character || '没认出来', '角色待确认');
  }
  assert.equal(matchesCharacterGroup(products.get('b05-tn-secret-4'), '爱丽丝'), false, 'A question-mark suggestion is not a confirmed identification');
  await applyRoleRereview(replay);
  applyProductNames(replay);
  for (const entry of review.reviews) {
    const restored = replayProducts.get(entry.id), product = products.get(entry.id);
    for (const field of ['name', 'characters', 'id', 'price', 'unit', 'image', 'saleUnit', 'componentIds', 'parentProductId', 'priceLabel']) {
      assert.deepEqual(restored[field], product[field], `${entry.id}/${field}`);
    }
  }
});

test('unrecognized is a display label, never a character or a random-pool identification', () => {
  assert.deepEqual(normalizeCharacters(['没认出来', '简杜']), ['简·杜']);
  assert.deepEqual(productGroupKeys({ name: '挂件' }, 'character', [], '挂件'), ['没认出来']);
  assert.equal(productDisplayName({ name: '挂件·角色待确认', characters: [], optionsCharacters: ['赛维里安'] }), '挂件·没认出来');
  assert.equal(productDisplayName({ name: '挂件·没认出来', characters: ['赛维里安'] }), '挂件·赛维里安');
});
