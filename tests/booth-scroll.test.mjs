import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Exercise the actual list renderer with a small DOM/observer substitute. No
// browser session or user storage is accessed by these pagination checks.
const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const state = source.match(/let visibleBoothLimit = 12;[\s\S]*?let boothListFilterKey = '';/)[0];
const renderer = source.slice(source.indexOf('function renderAreaAtlas('), source.indexOf('function renderCard('));

class Node {
  constructor(tag, className = '', text = '') {
    this.tag = tag; this.className = className; this.textContent = text;
    this.children = []; this.parent = null; this.dataset = {}; this.style = {};
  }
  get isConnected() { return Boolean(this.root || this.parent?.isConnected); }
  setAttribute() {}
  append(...nodes) { for (const node of nodes) { node.remove(); node.parent = this; this.children.push(node); } }
  replaceChildren(...nodes) { for (const node of [...this.children]) node.remove(); this.append(...nodes); }
  remove() {
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
}

function setup({ platform = true, observer = true, brokenObserver = false } = {}) {
  const grid = new Node('div'); grid.root = true;
  const observers = [];
  class Observer {
    constructor(callback) {
      if (brokenObserver) throw new Error('Observer unavailable');
      this.callback = callback; this.disconnected = false; observers.push(this);
    }
    observe(target) { this.target = target; }
    unobserve() {}
    disconnect() { this.disconnected = true; }
    intersect(visible = true) { this.callback([{ target: this.target, isIntersecting: visible }]); }
  }
  const context = vm.createContext({
    PLATFORM: platform ? {} : null,
    AREAS: ['all', 'A', 'B', 'C', 'D', 'unknown'],
    collectionView: 'all', area: 'all', query: '', category: 'all', character: 'all', faction: 'all', acquisition: 'all', sort: 'booth',
    IntersectionObserver: observer ? Observer : undefined,
    $: () => grid,
    el: (tag, className, text) => new Node(tag, className, text),
    areaName: value => `${value} 区`,
    refreshPlatformLayout: () => {},
    renderCard: booth => { const node = new Node('article', 'booth-card'); node.id = booth.id; return node; },
  });
  vm.runInContext(`${state}\n${renderer}\nglobalThis.renderList = renderAreaAtlas;`, context);
  const booths = Array.from({ length: 36 }, (_, index) => ({ id: `booth-${index}`, area: ['A', 'B', 'C', 'D'][index % 4] }));
  const cards = () => grid.children.filter(node => node.className === 'booth-card');
  return { context, grid, observers, booths, cards, render: list => context.renderList(list || booths) };
}

test('scrolling appends every booth without replacing earlier cards or requiring a button', () => {
  const scene = setup(); scene.render();
  assert.equal(scene.cards().length, 12);
  const firstCards = scene.cards();
  const observer = scene.observers[0];
  observer.intersect(false);
  assert.equal(scene.cards().length, 12);
  observer.intersect();
  assert.equal(scene.cards().length, 24);
  assert.deepEqual(scene.cards().slice(0, 12), firstCards);
  observer.intersect();
  assert.equal(scene.cards().length, 36);
  assert.equal(new Set(scene.cards().map(card => card.id)).size, 36);
  assert.equal(observer.disconnected, true);
  observer.intersect();
  assert.equal(scene.cards().length, 36);
  assert.equal(scene.grid.children.some(node => node.tag === 'button'), false);
});

test('a changed search resets its page and ignores callbacks from the previous list', () => {
  const scene = setup(); scene.render();
  const stale = scene.observers[0]; stale.intersect();
  assert.equal(scene.cards().length, 24);
  scene.context.query = 'new search'; scene.render();
  assert.equal(scene.cards().length, 12);
  assert.equal(stale.disconnected, true);
  stale.intersect();
  assert.equal(scene.cards().length, 12);
  scene.observers.at(-1).intersect();
  assert.equal(scene.cards().length, 24);
  scene.render([]);
  assert.equal(scene.cards().length, 0);
  assert.equal(scene.observers.at(-1).disconnected, true);
});

test('ordinary Web and unsupported observer environments still expose every booth', () => {
  for (const options of [{ platform: false }, { observer: false }, { brokenObserver: true }]) {
    const scene = setup(options); scene.render();
    assert.equal(scene.cards().length, 36);
    assert.equal(scene.grid.children.some(node => node.tag === 'button'), false);
  }
});
