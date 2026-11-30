import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from 'acorn';

const source = await readFile(new URL('../dist/app.js', import.meta.url), 'utf8');
const names = ['el', 'button', 'productReferences', 'openProductImage'];
const program = parse(source, {ecmaVersion:'latest', sourceType:'module'}).body
  .filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name))
  .map(node => source.slice(node.start,node.end)).join('\n');
function scene() {
  class Node {
    constructor() { this.children=[];this.attributes={};this.listeners={};this.scrollTop=0; }
    append(...nodes) { this.children.push(...nodes); }
    prepend(...nodes) { this.children.unshift(...nodes); }
    replaceChildren(...nodes) { this.children=nodes; }
    setAttribute(name,value) { this.attributes[name]=value; }
    addEventListener(name,callback) { this.listeners[name]=callback; }
    click() { this.listeners.click(); }
    showModal() { this.open=true; }
  }
  const nodes = Object.fromEntries(['poster-content','poster-dialog','poster-title'].map(id=>[id,new Node()]));
  const loaded=[];
  const context=vm.createContext({
    $:id=>nodes[id], document:{createElement:()=>new Node()},
    photoReferences:{'a/p1':[{src:'photo-1.webp'},{src:'photo-2.webp'}]},
    productKey:(booth,product)=>`${booth}/${product}`,
    imageForProduct:product=>product.image, productDisplayName:product=>product.name,
    productPriceText:()=> '¥10', validateProductImage:image=>{if(image.invalid)throw new Error('Invalid image');return image;},
    productVisual:image=>{loaded.push(image.src);return {...image};},
  });
  vm.runInContext(program,context);
  const booth={id:'a',name:'甲摊位'};
  const product={id:'p1',name:'甲徽章',image:{src:'preview.webp'}};
  return {context,nodes,loaded,booth,product,open:(p=product,b=booth,initialView='preview')=>context.openProductImage(p,b,initialView)};
}

test('viewer opens the original preview and loads references only on selection',()=>{
  const s=scene();s.open();
  assert.deepEqual(s.loaded,['preview.webp']);
  const [controls,frame]=s.nodes['poster-content'].children;
  assert.deepEqual(controls.children.map(n=>n.textContent),['预览图','实拍参考 1','实拍参考 2']);
  controls.children[1].click();
  assert.equal(frame.children[0].src,'photo-1.webp');
  assert.equal(controls.children[1].attributes['aria-pressed'],'true');
  assert.equal(controls.children[0].attributes['aria-pressed'],'false');
  controls.children[2].click();
  assert.equal(frame.children[0].src,'photo-2.webp');
  controls.children[0].click();
  assert.equal(frame.children[0].src,'preview.webp');
  assert.deepEqual(s.product.image,{src:'preview.webp'});
});

test('products without a confirmed reference never show other products photos',()=>{
  const s=scene();s.open({...s.product,id:'unmatched'});
  assert.equal(s.nodes['poster-content'].children.length,2);
  assert.deepEqual(s.loaded,['preview.webp']);
  s.open(s.product,{id:'another-booth',name:'另一摊位'});
  assert.equal(s.nodes['poster-content'].children.length,2);
});

test('opening a new product removes the previous gallery and resets to its preview',()=>{
  const s=scene();s.open();
  s.nodes['poster-content'].children[0].children[1].click();
  s.open({...s.product,id:'p2',name:'另一个制品',image:{src:'second-preview.webp'}});
  assert.equal(s.nodes['poster-title'].textContent,'另一个制品');
  assert.equal(s.nodes['poster-content'].children[0].children[0].src,'second-preview.webp');
  assert.equal(s.nodes['poster-content'].children.length,2);
});


test('explicit reference entry loads the first real photo directly and preserves the preview choice',()=>{
  const s=scene();s.open(s.product,s.booth,'reference');
  assert.deepEqual(s.loaded,['photo-1.webp'],'Do not flash or fetch the preview before the requested real photo');
  const [controls,frame]=s.nodes['poster-content'].children;
  assert.equal(frame.children[0].src,'photo-1.webp');
  assert.equal(controls.children[0].attributes['aria-pressed'],'false');
  assert.equal(controls.children[1].attributes['aria-pressed'],'true');
  controls.children[0].click();
  assert.equal(frame.children[0].src,'preview.webp');
  assert.equal(controls.children[0].attributes['aria-pressed'],'true');
  assert.deepEqual(s.product.image,{src:'preview.webp'});
  s.open();
  assert.equal(s.nodes['poster-content'].children[0].children[0].attributes['aria-pressed'],'true','A later ordinary open still starts on the original preview');
});

test('explicit reference entry falls back to its own preview when matching photos are absent',()=>{
  const s=scene();
  s.open({...s.product,id:'unmatched'},s.booth,'reference');
  assert.deepEqual(s.loaded,['preview.webp']);
  assert.equal(s.nodes['poster-content'].children.length,2);
  s.open(s.product,{id:'another-booth',name:'另一摊位'},'reference');
  assert.deepEqual(s.loaded,['preview.webp','preview.webp']);
  assert.equal(s.nodes['poster-content'].children.length,2);
});

test('invalid photo references are excluded from direct entry and gallery options',()=>{
  const s=scene();
  s.context.photoReferences['a/p1']=[{src:'bad.webp',invalid:true},{src:'valid.webp'}];
  s.open(s.product,s.booth,'reference');
  assert.deepEqual(s.loaded,['valid.webp']);
  assert.equal(s.nodes['poster-content'].children[0].children.length,2);
  s.context.photoReferences['a/p1']=[{src:'bad.webp',invalid:true}];
  s.open(s.product,s.booth,'reference');
  assert.deepEqual(s.loaded,['valid.webp','preview.webp']);
  assert.equal(s.nodes['poster-content'].children.length,2);
});
