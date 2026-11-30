import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { booths } from '../dist/data.js';
import { normalizeCharacters, characterGroupsFor } from '../dist/characters.js';
import { productGroupKeys } from '../dist/product-notes.js';
import { factionsForCharacters } from '../dist/factions.js';
import { applyRoleRereview } from '../scripts/apply-role-rereview.mjs';
import { applyProductNames } from '../scripts/apply-product-names.mjs';

const review = JSON.parse(await readFile(new URL('../evidence/user-character-corrections-20261127.json', import.meta.url), 'utf8'));
const products = new Map(booths.flatMap(booth => booth.products).map(product => [product.id, product]));

test('user corrections persist in the catalogue and override older character/name imports', async () => {
  const replay = structuredClone(booths);
  const replayProducts = new Map(replay.flatMap(booth => booth.products).map(product => [product.id, product]));
  for (const entry of review.reviews) {
    const product = products.get(entry.id);
    assert.deepEqual(product.characters, entry.newCharacters, entry.id);
    assert.equal(product.name, entry.newName, entry.id);
    const source = JSON.parse(await readFile(new URL(`../evidence/${product.sourceKey}/catalogue.json`, import.meta.url), 'utf8')).products.find(item => item.id === product.id);
    assert.deepEqual(source.characters, product.characters, entry.id);
    assert.equal(source.name, product.name, entry.id);
    Object.assign(replayProducts.get(entry.id), { name: entry.oldName, characters: entry.oldCharacters });
  }
  await applyRoleRereview(replay);
  applyProductNames(replay);
  for (const entry of review.reviews) {
    const product = products.get(entry.id), restored = replayProducts.get(entry.id);
    for (const field of ['name', 'characters', 'characterIdentification', 'price', 'unit', 'image', 'saleUnit', 'componentIds', 'parentProductId']) {
      assert.deepEqual(restored[field], product[field], `${entry.id}/${field}`);
    }
  }
});

test('non-person tags do not create character options or mislabel known motifs as unrecognized', () => {
  assert.deepEqual(normalizeCharacters(['可可', 'Fairy', 'ＦＡＩＲＹ', '维琳娜']), ['维琳娜']);
  assert.deepEqual(characterGroupsFor(booths.flatMap(booth => booth.products.flatMap(product => product.characters))).filter(name => /fairy|可可/i.test(name)), []);
  const patch = products.get('a07-santian-patch-fairy');
  assert.equal(patch.name, '录像店的好朋友·FAIRY·魔术贴');
  assert.deepEqual(productGroupKeys(patch, 'character', [], '生活用品'), ['无角色图案']);
  const stamp = products.get('c05-wwc-stamp-05');
  assert.equal(stamp.name, '烫色邮票·维琳娜');
  assert.deepEqual(stamp.characters, ['维琳娜']);
  const unknown = products.get('a07-hamburger-milk-coaster-2');
  assert.deepEqual(productGroupKeys(unknown, 'character', [], '生活用品'), ['没认出来']);
});

test('merged Orphie and Magus source combination retains the official squad affiliation', () => {
  assert.deepEqual(factionsForCharacters(['奥菲丝＆鬼火']), ['防卫军·奥波勒斯小队']);
});

test('all Sunbringer forms use the evidenced faction while the three departments remain distinct', () => {
  for (const name of ['挽昼', 'Sunbringer', '艾尔妲', '林德薇恩', '德蕾琪娜']) {
    assert.deepEqual(factionsForCharacters([name]), ['罗斯凯利法'], name);
  }
  assert.deepEqual(factionsForCharacters(['克拉蕾']), ['罗斯凯利法·弗林特工坊']);
  assert.deepEqual(factionsForCharacters(['希格莉德']), ['罗斯凯利法·空域巡戍局']);
  assert.deepEqual(factionsForCharacters(['维琳娜']), ['罗斯凯利法·外务筹策局']);
});
