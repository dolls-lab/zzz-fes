import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';
import { characterGroupsFor, characterTagsForProduct, characterSearchText, normalizeSearchText } from '../dist/characters.js';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const syntax = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
const functions = names => syntax.body.filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name)).map(node => source.slice(node.start, node.end)).join('\n');

// The production handlers and renderers run against a minimal DOM substitute.
// This verifies which nodes survive a click, without accessing a browser or
// any real local records. Pixel/layout verification remains a UI check.
function setup({ shopping = false } = {}) {
  const document = { activeElement: null };
  class Node {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
      this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {};
      this.className = ''; this._text = ''; this.scrollTop = 0; this.scrollLeft = 0;
      this.replacements = 0; this.hidden = false;
      this.classList = { add: value => { this.className += ` ${value}`; } };
    }
    get isConnected() { return Boolean(this.root || this.parentNode?.isConnected); }
    get childElementCount() { return this.children.length; }
    get textContent() { return this._text + this.children.map(node => node.textContent).join(''); }
    set textContent(value) { this._text = String(value); for (const node of [...this.children]) node.remove(); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    append(...nodes) {
      for (const node of nodes) {
        if (node.tagName === '#FRAGMENT') { this.append(...[...node.children]); continue; }
        node.remove(); node.parentNode = this; this.children.push(node);
      }
    }
    add(node) { this.append(node); }
    remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
    replaceChildren(...nodes) { this.replacements += 1; for (const node of [...this.children]) node.remove(); this._text = ''; this.append(...nodes); }
    addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
    emit(type) { for (const callback of this.listeners[type] || []) callback({ target: this }); }
    click() { document.activeElement = this; this.emit('click'); }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    focus() { document.activeElement = this; }
    querySelectorAll(selector) {
      const matches = node => selector === '[data-cart-focus]' ? Boolean(node.dataset.cartFocus) : selector.startsWith('.') && node.className.split(' ').includes(selector.slice(1));
      return this.children.flatMap(child => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
    }
  }
  document.createElement = tag => new Node(tag);
  document.createDocumentFragment = () => new Node('#fragment');
  const nodes = Object.fromEntries(['booth-dialog', 'booth-detail', 'cart-dialog', 'cart-content'].map(id => [id, new Node('div')]));
  for (const node of Object.values(nodes)) node.root = true;
  nodes['booth-dialog'].open = true; nodes['booth-dialog'].scrollTop = 1800;
  nodes['cart-dialog'].open = shopping; nodes['cart-dialog'].scrollTop = 920;
  const products = Array.from({ length: 36 }, (_, index) => ({ id: `p${index}`, name: `商品${index}`, category: '徽章', acquisition: 'sale', characters: ['角色甲', '角色乙'], price: 10 }));
  products[0].random = true;
  products.push({ id: 'child', name: '套内款', parentProductId: 'p0', category: '徽章', characters: ['角色甲'], acquisition: 'sale' });
  const booth = { id: 'booth', name: '摊位', number: 'A01', products };
  const state = { favorites: [], productStates: {}, cart: {}, randomDraws: {} };
  const imageOpens = [];
  const context = vm.createContext({
    document, state, activeBooth: 'booth', PLATFORM: {}, detailSelectionUpdaters: [],
    category: 'all', acquisition: 'all', faction: 'all', character: 'all', detailGrouping: 'character', detailAcquisition: 'all', detailCharacter: 'all', detailCharacterQuery: '',
    detailGroupStates: new Map(), detailGroupLimits: new Map(), openSetOptions: new Set(),
    ACQUISITIONS: { sale: '售卖', gift: '赠品' }, productTypeGroups: ['徽章'],
    $: id => nodes[id], Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; },
    allBooths: () => [booth], allProductsFor: item => item.products,
    acquisitionOf: product => product.acquisition,
    productMatchesFilters: () => true, productCategory: product => product.category,
    characterGroupsFor, characterTagsForProduct, characterSearchText, normalizeSearchText,
    charactersOf: product => product.characters, productPriceText: () => '¥10', productDisplayName: product => product.name,
    productNoteText: product => product.note || '', sourceAnchor: () => null,
    randomOffer: product => product.random ? { drawsPerUnit: 1 } : null,
    isRandomTarget: product => Boolean(product.random), isCombinationChoice: () => false,
    matchesFactionCharacter: () => true, visibleCharacterGroups: product => product.characters,
    productGroupKeys: (product, grouping, characters) => characters,
    productThumbnail: () => new Node('img'),
    productReferences: (product, owner) => owner.id === booth.id && product.id === 'p1' ? [{ src: 'confirmed-reference.webp' }] : [],
    openProductImage: (...args) => imageOpens.push(args),
    refreshPlatformLayout: () => {}, saveState: () => {}, toast: () => {},
    render: () => {}, renderDetail: () => { throw new Error('An ordinary selection must not rebuild the detail'); },
    renderCart: () => {}, formatMoney: amount => `¥${amount / 100}`,
    renderGiftPrograms: () => new Node('section'),
  });
  vm.runInContext(functions(['el', 'button', 'productKey', 'isFavorite', 'toggleFavorite', 'setProduct', 'registerDetailSelectionUpdater', 'refreshDetailSelections', 'renderProductRow', 'productQuantityControl', 'renderProductBrowser', 'renderProductResults', 'detailCharactersFor', 'matchesDetailCharacter', 'addToCart', 'changeCartQuantity', 'removeCartLine']), context);
  const browser = context.renderProductBrowser('booth', products.filter(product => !product.parentProductId));
  nodes['booth-detail'].append(browser);
  const groups = browser.querySelectorAll('.product-group');
  const buttons = root => root.querySelectorAll('.product-actions').flatMap(actions => descendants(actions).filter(node => node.tagName === 'BUTTON'));
  const row = (group, name) => group.querySelectorAll('.product-row').find(node => node.children.some(child => child.className === 'product-information' && child.querySelectorAll('.product-name').some(label => label.textContent === name)));
  const buttonWith = (root, label) => buttons(root).find(node => node.getAttribute('aria-label') === label);
  return { context, document, nodes, products, booth, state, browser, groups, row, buttonWith, Node, imageOpens };
}
function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }

test('wish and quantity clicks retain expanded groups, loaded rows, images and the pressed controls', () => {
  const scene = setup();
  const [first, second] = scene.groups;
  first.children.find(node => node.tagName === 'BUTTON').click(); // Load the second product page.
  second.open = true; second.emit('toggle');
  const originalRows = first.querySelectorAll('.product-row');
  const row = scene.row(first, '商品0'), duplicate = scene.row(second, '商品0');
  const originalImage = row.children.find(node => node.tagName === 'IMG');
  const wish = scene.buttonWith(row, '想要：商品0');
  wish.click();
  assert.equal(scene.state.productStates['booth/p0'], 'wanted');
  assert.equal(scene.buttonWith(duplicate, '想要：商品0').getAttribute('aria-pressed'), 'true');
  scene.buttonWith(row, '已入手：商品0').click();
  assert.equal(wish.getAttribute('aria-pressed'), 'false');
  wish.click();
  assert.equal(scene.state.productStates['booth/p0'], 'wanted');
  const add = scene.buttonWith(row, '记录目标款：商品0');
  add.click(); add.click();
  assert.equal(scene.state.cart['booth/p0'].quantity, 2);
  scene.buttonWith(row, '减少目标数量：商品0').click();
  scene.buttonWith(row, '减少目标数量：商品0').click();
  assert.equal(scene.state.cart['booth/p0'], undefined);
  assert.equal(scene.buttonWith(row, '记录目标款：商品0'), add);
  const draw = scene.buttonWith(row, '规划随机抽次：商品0');
  draw.click(); draw.click();
  assert.equal(scene.state.randomDraws['booth/p0'].quantity, 2);
  assert.equal(scene.nodes['booth-dialog'].scrollTop, 1800);
  assert.equal(scene.nodes['booth-detail'].replacements, 0);
  assert.deepEqual(first.querySelectorAll('.product-row'), originalRows);
  assert.equal(row.children.find(node => node.tagName === 'IMG'), originalImage);
  assert.equal(scene.buttonWith(row, '想要：商品0'), wish);
  assert.equal(second.open, true);
  assert.equal(scene.context.detailGroupLimits.get('booth/character/角色甲'), 36);
});

test('a nested set selection updates every group and set count without closing the set', () => {
  const scene = setup();
  const [first, second] = scene.groups; second.open = true; second.emit('toggle');
  const set = scene.row(first, '商品0').querySelectorAll('.set-options')[0];
  set.open = true; set.emit('toggle');
  const child = scene.row(first, '套内款');
  scene.buttonWith(child, '想要：套内款').click();
  assert.match(set.children[0].textContent, /1 款想要/);
  assert.equal(set.open, true);
  for (const group of scene.groups) assert.equal(group.querySelectorAll('.group-wanted-count')[0].textContent, '1 想要');
  scene.buttonWith(child, '想要：套内款').click();
  assert.doesNotMatch(set.children[0].textContent, /款想要/);
  assert.equal(scene.nodes['booth-dialog'].scrollTop, 1800);
  assert.equal(scene.context.openSetOptions.has('booth/p0'), true);
  scene.context.toggleFavorite('booth');
  assert.deepEqual([...scene.state.favorites], ['booth']);
  assert.equal(scene.nodes['booth-detail'].replacements, 0);
});

test('shopping updates commit one complete tree and preserve the active quantity field and scroll', () => {
  const scene = setup({ shopping: true });
  const product = scene.products[1];
  scene.context.currentShopping = () => ({ cart: {
    total: 2000, unpriced: 0, drawTotal: 0,
    lines: [{}], groups: [{ booth: scene.booth, author: '作者', subtotal: 2000, unpriced: 0, lines: [{ key: 'booth/p1', mode: 'item', quantity: 2, product, booth: scene.booth, subtotal: 2000 }] }],
  }, gifts: [] });
  vm.runInContext(functions(['renderCart']), scene.context);
  scene.context.renderCart();
  const destination = scene.nodes['cart-content'];
  const input = destination.querySelectorAll('[data-cart-focus]')[0]; input.focus();
  scene.nodes['cart-dialog'].scrollTop = 920;
  scene.context.renderCart();
  assert.equal(destination.replacements, 2, 'Each rebuild must replace the complete tree only once');
  assert.equal(scene.nodes['cart-dialog'].scrollTop, 920);
  assert.equal(scene.document.activeElement.dataset.cartFocus, 'item/booth/p1');
  assert.notEqual(scene.document.activeElement, input);
});


test('only products with confirmed references expose a direct real-photo button',()=>{
  const s=setup();
  const first=s.groups[0];
  const matched=s.row(first,'商品1'),unmatched=s.row(first,'商品2');
  const entry=descendants(matched).find(node=>node.getAttribute('aria-label')==='查看实拍：商品1');
  assert.ok(entry);
  assert.equal(descendants(unmatched).some(node=>node.getAttribute('aria-label')==='查看实拍：商品2'),false);
  const originalImage=matched.children.find(node=>node.tagName==='IMG');
  entry.click();
  assert.equal(s.imageOpens.length,1);
  assert.equal(s.imageOpens[0][0],s.products[1]);
  assert.equal(s.imageOpens[0][1],s.booth);
  assert.equal(s.imageOpens[0][2],'reference');
  assert.equal(matched.children.find(node=>node.tagName==='IMG'),originalImage);
  assert.equal(s.nodes['booth-dialog'].scrollTop,1800);
});
