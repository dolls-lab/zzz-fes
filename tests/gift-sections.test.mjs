import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const syntax = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
const names = ['giftSections', 'giftStatusText', 'giftProgramLabels', 'renderGiftPrograms', 'shoppingTextLines'];
const code = syntax.body.filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name)).map(node => source.slice(node.start, node.end)).join('\n');
const plain = value => JSON.parse(JSON.stringify(value));
const reward = (id, status, extra = {}) => ({ id, label: id, status, quantity: 1, ...extra });
const programs = [
  { id: 'tiers', boothNumber: 'A01', authorLabel: '作者甲', policy: 'stack', rows: [reward('已达档', 'estimate'), reward('差额档', 'unmet', { missing: 2500 })] },
  { id: 'choice', boothNumber: 'B01', authorLabel: '作者乙', policy: 'choice', rows: [reward('可选甲', 'choice'), reward('可选乙', 'choice')] },
  { id: 'highest', boothNumber: 'C01', authorLabel: '作者丙', policy: 'highest', rows: [reward('低档', 'superseded'), reward('最高档', 'estimate')] },
  { id: 'unknown', boothNumber: 'D01', authorLabel: '作者丁', policy: 'unknown', rows: [reward('叠加未知', 'threshold'), reward('价格未知', 'pending', { missing: 1000 }), reward('指定商品未购', 'unmet', { missing: null })] },
];

class Node {
  constructor(tag, className = '', text = '') { this.tag = tag; this.className = className; this.text = text; this.children = []; this.dataset = {}; }
  append(...nodes) { this.children.push(...nodes); }
  get textContent() { return this.text + this.children.map(node => node.textContent).join(''); }
}
function setup(gifts = programs) {
  const context = vm.createContext({
    el: (tag, className, text) => new Node(tag, className, text),
    sourceAnchor: () => null, giftDisplayLabel: row => row.label, giftDisplayConditions: () => '',
    formatMoney: cents => `¥${cents / 100}`, state: { notes: {} },
    currentShopping: () => ({ cart: { lines: [{}], groups: [], total: 10000, unpriced: 0 }, gifts }),
  });
  vm.runInContext(code, context);
  return context;
}

test('gift sections keep earned, unmet and uncertain rewards disjoint without counting replaced tiers', () => {
  const before = plain(programs);
  const groups = plain(setup().giftSections(programs));
  const ids = group => group.programs.flatMap(program => program.rows.map(row => row.id));
  assert.deepEqual(groups.map(ids), [
    ['已达档', '可选甲', '可选乙', '最高档'],
    ['差额档', '指定商品未购'],
    ['叠加未知', '价格未知'],
  ]);
  assert.equal(new Set(groups.flatMap(ids)).size, 8);
  assert.deepEqual(programs, before, 'Presentation must not change evaluator output');
});

test('rendered gift headings contain only their matching rewards and retain source policy labels', () => {
  const root = setup().renderGiftPrograms(programs);
  const sections = root.children.filter(node => node.dataset.giftSection);
  assert.deepEqual(sections.map(node => node.children[0].textContent), ['预计可获得', '尚未达到', '待确认']);
  assert.match(sections[0].textContent, /已达档.*档位可叠加|档位可叠加.*已达档/);
  assert.match(sections[0].textContent, /二选一/);
  assert.match(sections[0].textContent, /仅领最高档/);
  assert.doesNotMatch(sections[0].textContent, /差额档|指定商品未购|叠加未知|价格未知|低档/);
  assert.match(sections[1].textContent, /差额档还差 ¥25/);
  assert.match(sections[1].textContent, /指定商品未购未满足/);
  assert.match(sections[2].textContent, /本档已达.*叠加待确认/);
});

test('no earned rewards shows an empty available section rather than putting unmet rewards there', () => {
  const root = setup().renderGiftPrograms([{ ...programs[0], rows: [programs[0].rows[1]] }]);
  const sections = root.children.filter(node => node.dataset.giftSection);
  assert.equal(sections[0].textContent, '预计可获得暂无');
  assert.equal(sections[1].dataset.giftSection, 'remaining');
  assert.equal(setup().renderGiftPrograms([]).textContent, '满赠与随购赠品暂无满赠记录');
});

test('shopping text export uses the same separated reward sections', () => {
  const lines = setup().shoppingTextLines().join('\n');
  const available = lines.split('预计可获得')[1].split('尚未达到')[0];
  const remaining = lines.split('尚未达到')[1].split('\n待确认\n')[0];
  const pending = lines.split('\n待确认\n')[1];
  assert.match(available, /已达档/);
  assert.match(available, /二选一/);
  assert.doesNotMatch(available, /差额档|价格未知|低档/);
  assert.match(remaining, /差额档 · 还差 ¥25/);
  assert.doesNotMatch(remaining, /叠加未知|价格未知/);
  assert.match(pending, /叠加未知/);
  assert.match(pending, /价格未知/);
});
