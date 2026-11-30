import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const syntax = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
const functionNames = ['el', 'button', 'allProductsFor', 'productsFor', 'productKey', 'isFavorite', 'setProduct', 'registerDetailSelectionUpdater', 'refreshDetailSelections', 'matchesQuery', 'isProductCollection', 'collectionProductsFor', 'filteredBooths', 'render', 'renderAreaAtlas', 'clearCollectionProducts', 'registerCollectionSelectionUpdater', 'renderCollectionProducts', 'renderEmpty', 'renderProductRow', 'productQuantityControl', 'showCollection', 'resetFilters', 'addToCart', 'changeCartQuantity', 'removeCartLine'];
const production = syntax.body.filter(node => node.type === 'FunctionDeclaration' && functionNames.includes(node.id.name)).map(node => source.slice(node.start, node.end)).join('\n');
const navigation = source.slice(source.indexOf("$('all-view').addEventListener("), source.indexOf("$('search').addEventListener("));

function setup() {
  const document = { activeElement: null };
  class Node {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
      this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {};
      this.className = ''; this._text = ''; this.value = ''; this.hidden = false;
      this.classList = { add: value => { this.className += ` ${value}`; } };
    }
    get isConnected() { return Boolean(this.root || this.parentNode?.isConnected); }
    get childElementCount() { return this.children.length; }
    get textContent() { return this._text + this.children.map(node => node.textContent).join(''); }
    set textContent(value) { this._text = String(value); for (const node of [...this.children]) node.remove(); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    append(...nodes) { for (const node of nodes) { node.remove(); node.parentNode = this; this.children.push(node); } }
    add(node) { this.append(node); }
    remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
    insertBefore(node, before) { node.remove(); node.parentNode = this; this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, node); }
    replaceChildren(...nodes) { for (const node of [...this.children]) node.remove(); this._text = ''; this.append(...nodes); }
    addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
    click() { document.activeElement = this; for (const callback of this.listeners.click || []) callback({ target: this }); }
    scrollIntoView() { this.scrollCalls = (this.scrollCalls || 0) + 1; }
    querySelectorAll(selector) { return this.children.flatMap(child => [...(selector.startsWith('.') && child.className.split(' ').includes(selector.slice(1)) ? [child] : []), ...child.querySelectorAll(selector)]); }
  }
  document.createElement = tag => new Node(tag);
  const ids = ['total-count', 'favorite-count', 'wanted-count', 'owned-count', 'summary-all', 'summary-favorites', 'summary-wanted', 'summary-owned', 'category-filter', 'character-filter', 'faction-filter', 'acquisition-filter', 'sort', 'area-filters', 'results-label', 'results-count', 'results-title', 'active-filter-summary', 'booth-grid', 'empty-state', 'mobile-backup-tools', 'search', 'all-view', 'reset-filters', 'refresh-home', 'booth-dialog', 'booth-detail', 'cart-dialog'];
  const nodes = Object.fromEntries(ids.map(id => [id, new Node('div')]));
  Object.values(nodes).forEach(node => { node.root = true; });
  const p = (id, extra = {}) => ({ id, name: `制品${id}`, category: '徽章', acquisition: 'sale', characters: ['角色甲'], price: 10, ...extra });
  const booths = [
    { id: 'a', name: '甲摊位', area: 'A', number: 'A01', tags: ['无关关键词'], products: [p('set'), p('child', { parentProductId: 'set', category: '卡片', characters: ['角色乙'] }), p('p2'), p('p3'), p('p4'), p('p5'), p('owned'), p('unselected'), p('cart')] },
    { id: 'b', name: '乙摊位', area: 'B', number: 'B01', products: [p('owned'), p('parent'), p('child', { parentProductId: 'parent', characters: ['角色乙'] })] },
    { id: 'c', name: '收藏但无心愿', area: 'C', number: 'C01', products: [p('plain')] },
  ];
  const state = { favorites: ['c'], productStates: { 'a/set': 'wanted', 'a/child': 'wanted', 'a/p2': 'wanted', 'a/p3': 'wanted', 'a/p4': 'wanted', 'a/p5': 'wanted', 'a/owned': 'owned', 'b/owned': 'owned', 'b/child': 'wanted' }, cart: { 'a/cart': { quantity: 3 } }, randomDraws: {}, notes: { a: '提醒' }, customProducts: {}, customBooths: [] };
  let saves = 0;
  const cancelledTimers = [];
  const context = vm.createContext({
    document, state, PLATFORM: null, activeBooth: null, collectionView: 'all',
    area: 'all', query: '', category: 'all', character: 'all', faction: 'all', acquisition: 'all', sort: 'booth',
    visibleBoothLimit: 12, boothListObserver: null, boothListRevision: 0, boothListFilterKey: '', searchTimer: undefined,
    detailSelectionUpdaters: [], collectionSelectionUpdaters: [], collectionRenderKey: '', collectionGroupNodes: new Map(), collectionProductNodes: new Map(), openSetOptions: new Set(),
    AREAS: ['all', 'A', 'B', 'C', 'D', 'unknown'], ACQUISITIONS: { sale: '售卖', gift: '赠品' }, productTypeGroups: ['徽章', '卡片'],
    $: id => nodes[id], allBooths: () => booths,
    areaName: value => value === 'all' ? '全部区域' : `${value} 区`,
    Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; },
    updateSelect: (id, values, selected) => { const value = values.includes(selected) ? selected : 'all'; nodes[id].value = value; return value; },
    acquisitionOf: product => product.acquisition, productCategory: product => product.category,
    productMatchesFilters: product => (context.category === 'all' || product.category === context.category) && (context.character === 'all' || product.characters.includes(context.character)) && (context.acquisition === 'all' || product.acquisition === context.acquisition) && (context.faction === 'all' || context.faction === '官方阵营'),
    charactersOf: product => product.characters, characterTagsForProduct: product => product.characters,
    factionsOf: () => ['官方阵营'], charactersForFaction: characters => characters, characterGroupsFor: characters => [...new Set(characters)],
    productDisplayName: product => product.name, productPriceText: () => '¥10', productNoteText: () => '',
    normalizeSearchText: value => value.toLowerCase(), characterSearchText: characters => characters.join(' '), factionSearchText: () => '官方阵营',
    sourceAnchor: () => null, randomOffer: () => null, isRandomTarget: () => false, isCombinationChoice: () => false,
    productThumbnail: () => new Node('img'), productReferences: () => [], refreshPlatformLayout: () => {},
    renderCard: booth => { const node = new Node('article'); node.className = 'booth-card'; node.id = booth.id; return node; },
    renderCartCount: () => {}, renderCart: () => {}, openDetail: () => {},
    exportBackup: () => {}, openImportBackup: () => {}, toast: () => {}, refreshPage: () => {},
    saveState: () => { saves += 1; }, clearTimeout: timer => cancelledTimers.push(timer),
  });
  vm.runInContext(production + '\n' + navigation, context);
  const rows = () => nodes['booth-grid'].querySelectorAll('.product-row');
  const productNames = () => rows().map(row => row.querySelectorAll('.product-name')[0].textContent);
  const rowButton = (row, label) => descendants(row).find(node => node.tagName === 'BUTTON' && node.getAttribute('aria-label') === label);
  return { context, nodes, state, booths, rows, productNames, rowButton, document, cancelledTimers, saves: () => saves };
}
function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }

test('summary navigation isolates favorites, actual wishes and owned products without changing personal records', () => {
  const scene = setup(), snapshot = JSON.stringify(scene.state);
  scene.nodes['summary-favorites'].click();
  assert.deepEqual([...scene.context.filteredBooths()].map(booth => booth.id), ['c']);
  assert.equal(scene.nodes['results-label'].textContent, '想去的摊位');
  scene.nodes['summary-wanted'].click();
  assert.equal(scene.rows().length, 7, 'Every selected product is visible, including set components and more than three products per booth');
  assert.equal(scene.nodes['results-count'].textContent, '7');
  assert.match(scene.nodes['active-filter-summary'].textContent, /共 7 条制品/);
  assert.equal(scene.nodes['booth-grid'].querySelectorAll('.collection-booth').length, 2);
  assert.equal(scene.nodes['booth-grid'].querySelectorAll('.set-options').length, 0, 'A selected parent does not repeat all its components');
  assert.equal(scene.productNames().filter(name => name === '制品child').length, 2, 'One selected component per booth appears once');
  assert.equal(scene.productNames().includes('制品parent'), false, 'Selecting a component does not add its unselected parent');
  assert.equal(scene.productNames().includes('制品cart'), false, 'Cart quantities are independent of wishes');
  assert.equal(scene.nodes['summary-wanted'].getAttribute('aria-pressed'), 'true');
  assert.equal(scene.nodes['summary-favorites'].getAttribute('aria-pressed'), 'false');
  scene.nodes['summary-owned'].click();
  assert.deepEqual(scene.productNames(), ['制品owned', '制品owned']);
  assert.equal(scene.nodes['results-count'].textContent, '2');
  assert.equal(scene.nodes['results-label'].textContent, '已入手的制品');
  assert.equal(JSON.stringify(scene.state), snapshot);
  assert.equal(scene.saves(), 0);
});

test('collection search and filters apply to the selected product, including set-only roles and types', () => {
  const scene = setup(); scene.context.showCollection('wanted');
  scene.context.category = '卡片'; scene.context.character = '角色乙'; scene.context.render();
  assert.deepEqual(scene.productNames(), ['制品child']);
  scene.context.showCollection('wanted'); scene.context.query = '制品owned'; scene.context.render();
  assert.equal(scene.rows().length, 0, 'An unselected product in the same booth must not match the collection search');
  scene.context.query = '无关关键词'; scene.context.render();
  assert.equal(scene.rows().length, 0, 'Booth catalogue tags must not masquerade as selected product metadata');
  scene.context.query = '乙摊位'; scene.context.render();
  assert.deepEqual(scene.productNames(), ['制品child']);
});

test('all, atlas navigation and all areas fully reset an empty filtered view while keeping records', () => {
  for (const entry of ['summary-all', 'all-view', 'reset-filters', 'all-areas']) {
    const scene = setup(), snapshot = JSON.stringify(scene.state);
    scene.context.showCollection('wanted');
    Object.assign(scene.context, { area: 'D', query: '不存在', category: '卡片', character: '角色乙', faction: '官方阵营', acquisition: 'gift', sort: 'name', visibleBoothLimit: 36, searchTimer: 42 });
    scene.nodes.search.value = '不存在'; scene.context.render();
    assert.equal(scene.nodes['empty-state'].hidden, false);
    if (entry === 'all-areas') scene.nodes['area-filters'].children[0].click(); else scene.nodes[entry].click();
    assert.equal(scene.context.collectionView, 'all');
    assert.equal(scene.context.area, 'all'); assert.equal(scene.context.query, '');
    assert.equal(scene.context.category, 'all'); assert.equal(scene.context.character, 'all');
    assert.equal(scene.context.faction, 'all'); assert.equal(scene.context.acquisition, 'all'); assert.equal(scene.context.sort, 'booth');
    assert.equal(scene.context.visibleBoothLimit, 12); assert.equal(scene.nodes.search.value, '');
    assert.equal(scene.nodes['results-count'].textContent, '3'); assert.equal(scene.nodes['empty-state'].hidden, true);
    assert.equal(scene.nodes['booth-grid'].querySelectorAll('.booth-card').length, 3);
    assert.equal(scene.nodes['summary-all'].getAttribute('aria-pressed'), 'true');
    assert.ok(scene.cancelledTimers.includes(42));
    assert.equal(JSON.stringify(scene.state), snapshot); assert.equal(scene.saves(), 0);
  }
});

test('zero-count collections remain clickable and show their own empty state', () => {
  const scene = setup(); scene.state.favorites = []; scene.state.productStates = {};
  for (const [view, title] of [['favorites', '还没有想去的摊位'], ['wanted', '还没有心愿制品'], ['owned', '还没有已入手的制品']]) {
    scene.nodes['summary-' + view].click();
    assert.equal(scene.nodes['empty-state'].hidden, false);
    assert.match(scene.nodes['empty-state'].textContent, new RegExp(title));
    assert.equal(scene.nodes['results-count'].textContent, '0');
    assert.equal(scene.nodes['summary-' + view].getAttribute('aria-pressed'), 'true');
  }
});

test('quantity changes preserve collection rows, images, focus and the independent detail updater registry', () => {
  const scene = setup(); scene.nodes['summary-wanted'].click();
  const originalRows = scene.rows(), row = originalRows[2];
  const image = row.children[0]; const detailMarker = { node: { isConnected: true }, update() {} };
  scene.context.detailSelectionUpdaters.push(detailMarker);
  const add = scene.rowButton(row, '加入购物清单：制品p2');
  const scrollCalls = scene.nodes['results-title'].scrollCalls;
  add.click(); add.click();
  assert.equal(scene.state.cart['a/p2'].quantity, 2);
  assert.deepEqual(scene.rows(), originalRows);
  assert.equal(scene.rows()[2].children[0], image);
  assert.equal(scene.document.activeElement, add);
  assert.equal(scene.nodes['results-title'].scrollCalls, scrollCalls);
  assert.equal(scene.context.detailSelectionUpdaters[0], detailMarker);
  assert.equal(scene.context.detailSelectionUpdaters.length, 1);
  scene.rowButton(row, '已入手：制品p2').click();
  assert.equal(scene.state.productStates['a/p2'], 'owned');
  assert.equal(scene.rows().length, 6);
  assert.equal(scene.productNames().includes('制品p2'), false);
  assert.equal(scene.rows()[0], originalRows[0]);
  assert.equal(scene.nodes['results-title'].scrollCalls, scrollCalls);
});
