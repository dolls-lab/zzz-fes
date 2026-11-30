import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';
import { characterGroupsFor, characterTagsForProduct, characterSearchText, normalizeSearchText } from '../dist/characters.js';
import { charactersForFaction } from '../dist/factions.js';
import { productGroupKeys } from '../dist/product-notes.js';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const syntax = parse(source, {ecmaVersion:'latest',sourceType:'module'});
const functions = names => syntax.body.filter(node=>node.type==='FunctionDeclaration' && names.includes(node.id.name)).map(node=>source.slice(node.start,node.end)).join('\n');
const fixtures = [
  {id:'jane',name:'午后',characters:['简'],category:'徽章',acquisition:'sale'},
  {id:'duo',name:'同行',characters:['Jane Doe','赛斯'],category:'纸片',acquisition:'sale'},
  {id:'anby',name:'夜行',characters:['零号·安比'],category:'徽章',acquisition:'sale'},
  {id:'random',name:'随机款',characters:[],optionsCharacters:['简·杜','安比'],optionsMode:'random',category:'徽章',acquisition:'sale'},
  {id:'gift',name:'赠品',characters:['简·杜'],category:'纸片',acquisition:'gift'},
  {id:'unknown',name:'未知图案',characters:[],category:'其他',acquisition:'sale'},
  {id:'set',name:'兄妹 set',characters:['哲','铃'],saleUnit:'set',category:'套组',acquisition:'sale'},
];
function setup() {
  const document = {activeElement:null};
  class Node {
    constructor(tag) { this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.dataset={};this.attributes={};this.listeners={};this.className='';this.style={};this._text='';this.value='';this.scrollTop=0;this.scrollLeft=0;this.replacements=0; }
    get isConnected() {return Boolean(this.root || this.parentNode?.isConnected);}
    get childElementCount() {return this.children.length;}
    get textContent() {return this._text+this.children.map(child=>child.textContent).join('');}
    set textContent(value) {this._text=String(value);for(const child of [...this.children])child.remove();}
    setAttribute(name,value) {this.attributes[name]=String(value);}
    getAttribute(name) {return this.attributes[name]??null;}
    append(...children) {for(const child of children){if(child.tagName==='#FRAGMENT'){this.append(...[...child.children]);continue;}child.remove();child.parentNode=this;this.children.push(child);}}
    add(child) {this.append(child);}
    remove() {if(this.parentNode)this.parentNode.children.splice(this.parentNode.children.indexOf(this),1);this.parentNode=null;}
    replaceChildren(...children) {this.replacements++;for(const child of [...this.children])child.remove();this._text='';this.append(...children);}
    addEventListener(type,callback) {(this.listeners[type] ||= []).push(callback);}
    emit(type,extra={}) {for(const callback of this.listeners[type]||[])callback({target:this,...extra});}
    click() {this.focus();this.emit('click');}
    focus() {document.activeElement=this;}
    showModal() {this.open=true;}
    contains(node) {return node===this || this.children.some(child=>child.contains(node));}
    querySelectorAll(selector) {const match=node=>selector.startsWith('.') && node.className.split(' ').includes(selector.slice(1));return this.children.flatMap(child=>[...(match(child)?[child]:[]),...child.querySelectorAll(selector)]);}
  }
  document.createElement=tag=>new Node(tag);
  document.createDocumentFragment=()=>new Node('#fragment');
  const nodes=Object.fromEntries(['booth-dialog','booth-detail'].map(id=>[id,new Node('div')]));
  for(const node of Object.values(nodes))node.root=true;
  nodes['booth-dialog'].open=true;nodes['booth-dialog'].scrollTop=1200;
  const booth={id:'b',products:fixtures};
  const state={favorites:['b'],productStates:{'b/jane':'wanted'},cart:{'b/jane':{quantity:2}},randomDraws:{}};
  const saved=JSON.stringify(state);
  const context=vm.createContext({
    document,state,PLATFORM:null,activeBooth:'b',detailSelectionUpdaters:[],
    detailCharacter:'all',detailCharacterQuery:'',detailGrouping:'category',detailAcquisition:'all',
    // Deliberately conflicting homepage filters: booth-local browsing must still work.
    character:'艾莲',faction:'维多利亚家政',category:'all',acquisition:'all',
    detailGroupStates:new Map(),detailGroupLimits:new Map(),
    ACQUISITIONS:{sale:'售卖',gift:'赠品'},productTypeGroups:['徽章','纸片','套组','其他'],
    characterGroupsFor,characterTagsForProduct,characterSearchText,normalizeSearchText,charactersForFaction,productGroupKeys,
    $:id=>nodes[id],Option:function(text,value){const node=new Node('option');node.textContent=text;node.value=value;return node;},
    acquisitionOf:product=>product.acquisition,productCategory:product=>product.category,productMatchesFilters:()=>false,
    allProductsFor:booth=>booth.products,allBooths:()=>[booth],
    renderProductRow:(boothId,product)=>{const node=new Node('div');node.className='product-row';node.dataset.productId=product.id;node.textContent=product.name;return node;},
    refreshPlatformLayout:()=>{},renderDetail:()=>{},
  });
  vm.runInContext(functions(['el','button','productKey','charactersOf','detailCharactersFor','matchesDetailCharacter','registerDetailSelectionUpdater','renderProductBrowser','renderProductResults','openDetail']),context);
  const browser=context.renderProductBrowser('b',fixtures);nodes['booth-detail'].append(browser);
  const descendants=node=>node.children.flatMap(child=>[child,...descendants(child)]);
  const control=name=>descendants(browser).find(node=>node.getAttribute('aria-label')===name);
  const input=control('摊位内角色搜索'),select=control('摊位内角色筛选'),grouping=control('制品分组方式');
  const rows=()=>browser.querySelectorAll('.product-row').map(node=>node.dataset.productId);
  const groups=()=>browser.querySelectorAll('.product-group').map(node=>node.children[0].children[0].textContent);
  const search=value=>{input.focus();input.value=value;input.emit('input');};
  const choose=value=>{select.value=value;select.emit('change');};
  return {context,document,nodes,browser,input,select,grouping,rows,groups,search,choose,state,saved,buttons:()=>descendants(browser).filter(node=>node.tagName==='BUTTON')};
}

test('booth character search uses canonical tags and aliases, including multi-character and random products',()=>{
  const s=setup();
  for(const alias of ['简','简杜','Jane Doe','janedoe']){
    s.search(alias);
    assert.deepEqual(s.rows().sort(),['duo','gift','jane','random']);
  }
  s.search('安比');assert.deepEqual(s.rows().sort(),['anby','random']);
  s.search('Soldier 0 - Anby');assert.deepEqual(s.rows().sort(),['anby','random']);
  s.search('午后');assert.deepEqual(s.rows(),[],'Product titles must not masquerade as character names');
});

test('character choices are booth-local, merge forms, and can be cleared without changing homepage filters',()=>{
  const s=setup();
  const options=s.select.children.map(option=>option.value);
  assert.ok(options.includes('简·杜'));assert.ok(options.includes('安比'));
  assert.ok(!options.includes('简'));assert.ok(!options.includes('零号·安比'));
  s.choose('赛斯');assert.deepEqual(s.rows(),['duo']);
  s.choose('all');assert.equal(new Set(s.rows()).size,fixtures.length);
  assert.equal(s.context.character,'艾莲');assert.equal(s.context.faction,'维多利亚家政');
  assert.equal(JSON.stringify(s.state),s.saved);
});

test('typing and switching grouping preserves input focus and character filter while only updating results',()=>{
  const s=setup();s.search('简');
  assert.equal(s.document.activeElement,s.input);assert.equal(s.input.isConnected,true);
  assert.equal(s.nodes['booth-detail'].replacements,0);assert.equal(s.nodes['booth-dialog'].scrollTop,1200);
  s.grouping.value='character';s.grouping.emit('change');
  assert.deepEqual(s.groups(),['简·杜']);
  assert.equal(s.input.value,'简');assert.equal(s.input.isConnected,true);
  s.grouping.value='category';s.grouping.emit('change');
  assert.deepEqual(s.groups(),['徽章','纸片']);
  assert.equal(JSON.stringify(s.state),s.saved);
});

test('unmatched character searches display an empty state and clearing restores all products',()=>{
  const s=setup();s.search('不存在的人');
  assert.deepEqual(s.rows(),[]);assert.match(s.browser.textContent,/暂无符合当前筛选的制品/);
  s.search('');assert.equal(new Set(s.rows()).size,fixtures.length);
});

test('whole sets remain a single product during character grouping and individual role filtering',()=>{
  const s=setup();s.grouping.value='character';s.grouping.emit('change');
  assert.equal(s.rows().filter(id=>id==='set').length,1);
  assert.ok(s.groups().includes('多人套组'));
  s.choose('铃');assert.deepEqual(s.rows(),['set']);
});

test('opening another booth resets only the booth character search and selection',()=>{
  const s=setup();s.search('简');s.choose('简·杜');
  let rendered;
  s.context.renderDetail=id=>{rendered=id;};
  s.context.openDetail('next');
  assert.equal(rendered,'next');assert.equal(s.context.detailCharacter,'all');assert.equal(s.context.detailCharacterQuery,'');
  assert.equal(s.context.character,'艾莲');assert.equal(s.context.faction,'维多利亚家政');
  assert.equal(JSON.stringify(s.state),s.saved);
});


test('acquisition filters count and filter the current role without losing its search',()=>{
  const s=setup();s.search('简');
  const gift=s.buttons().find(button=>button.textContent==='赠品 1');
  assert.ok(gift);gift.click();
  assert.deepEqual(s.rows(),['gift']);assert.equal(s.input.value,'简');assert.equal(s.input.isConnected,true);
  const all=s.buttons().find(button=>button.textContent==='全部 4');
  assert.ok(all);all.click();
  assert.deepEqual(s.rows().sort(),['duo','gift','jane','random']);
  assert.equal(JSON.stringify(s.state),s.saved);
});

test('choosing a role replaces the previous query and clear removes both filters',()=>{
  const s=setup();s.search('简');s.choose('赛斯');
  assert.equal(s.input.value,'');assert.equal(s.context.detailCharacterQuery,'');
  assert.deepEqual(s.rows(),['duo']);
  s.search('简');assert.deepEqual(s.rows(),[],'Role query must match the selected person, not a different person on the same image');
  s.buttons().find(button=>button.textContent==='清除角色筛选').click();
  assert.equal(s.select.value,'all');assert.equal(s.input.value,'');
  assert.equal(new Set(s.rows()).size,fixtures.length);
});

test('Chinese IME input does not update the product tree until composition finishes',()=>{
  const s=setup();s.input.focus();s.input.emit('compositionstart');
  s.input.value='jian';s.input.emit('input');
  assert.equal(new Set(s.rows()).size,fixtures.length);
  s.input.value='简';s.input.emit('compositionend');
  assert.deepEqual(s.rows().sort(),['duo','gift','jane','random']);
  assert.equal(s.input.isConnected,true);assert.equal(s.document.activeElement,s.input);
});
