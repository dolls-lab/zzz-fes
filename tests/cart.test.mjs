import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { normalizeCart, cartStateFromBackup, mergeCartBackups, calculateCart, evaluateGiftRules, formatMoney, randomOffer, charactersMatch, bundleHintsForLines } from '../dist/cart.js';
import { booths } from '../dist/data.js';
import { getGiftRules, giftPrograms } from '../dist/gift-rules.js';
const product = (id, price, extra={}) => ({id,name:id,price,acquisition:'sale',creatorName:'Alice',sourceKey:'alice',characters:[],...extra});
const booth = (products, extra={}) => ({id:'a01',number:'A01',creator:{name:'Alice'},products,...extra});
const plan = (products,cart,randomDraws={}) => calculateCart([booth(products)],{cart,randomDraws});
const rule = extra => ({id:'rule',boothNumber:'A01',sourceKeys:['alice'],policy:'stack',rewards:[{id:'gift',label:'卡',threshold:10,quantity:1}],...extra});
const realPlan = (number, quantities,draws={}) => {
  const b=booths.find(b=>b.number===number);
  const cart=Object.fromEntries(Object.entries(quantities).map(([id,q])=>[`${b.id}/${id}`,{quantity:q}]));
  const randomDraws=Object.fromEntries(Object.entries(draws).map(([id,q])=>[`${b.id}/${id}`,{quantity:q}]));
  const calc=calculateCart(booths,{cart,randomDraws});
  return {calc,gifts:evaluateGiftRules(calc,getGiftRules(booths))};
};
test('old v1 backups migrate without converting wishlist flags into purchases',()=>{
  const old={version:1,favorites:['a01'],productStates:{'a01/a':'wanted'},notes:{a01:'hello'},customBooths:[],customProducts:{}};
  assert.deepEqual(cartStateFromBackup(old),{cart:{},randomDraws:{}});assert.equal(old.productStates['a01/a'],'wanted');
});
test('backup roundtrip and merge preserve quantities; same ID uses imported value, not addition',()=>{
  const left={cart:{'a01/a':{quantity:2},'a01/b':{quantity:3}},randomDraws:{'a01/r':{quantity:4}}};
  const right=JSON.parse(JSON.stringify({version:1,cart:{'a01/a':{quantity:7}},randomDraws:{'a01/r':{quantity:1}}}));
  assert.deepEqual(mergeCartBackups(left,right),{cart:{'a01/a':{quantity:7},'a01/b':{quantity:3}},randomDraws:{'a01/r':{quantity:1}}});
  assert.deepEqual(mergeCartBackups(left,{version:1}),left);
});
test('reject malformed quantities and keys without prototype mutation',()=>{
  for(const q of [-1,0,1.5,1000,'2',NaN]) assert.throws(()=>normalizeCart({'a01/a':{quantity:q}}));
  assert.throws(()=>normalizeCart(JSON.parse('{"__proto__":{"quantity":1}}')));
  assert.throws(()=>normalizeCart({'a01/a':null}));assert.equal({}.quantity,undefined);
});
test('decimal prices and quantities use cents exactly',()=>{
  const calc=plan([product('a',0.1),product('b',19.99)],{'a01/a':{quantity:3},'a01/b':{quantity:7}});
  assert.equal(calc.total,14023);assert.equal(formatMoney(calc.total),'¥140.23');
});
test('unknown prices and gift wishes stay unpriced rather than zero-price merchandise',()=>{
  const calc=plan([product('a',null),product('gift',0,{acquisition:'gift'})],{'a01/a':{quantity:2},'a01/gift':{quantity:1}});
  assert.equal(calc.unpriced,2);assert.equal(calc.total,0);assert.equal(calc.lines[0].subtotal,null);
  assert.equal(evaluateGiftRules(calc,[rule()])[0].rows[0].quantity,0);
});
test('random target quantity and explicitly chosen draw count are separate',()=>{
  const random=product('r',null,{priceLabel:'18元/抽（随机，非自选）'});
  const calc=plan([random],{'a01/r':{quantity:5}},{'a01/r':{quantity:2}});
  assert.equal(calc.lines[0].subtotal,null);assert.equal(calc.total,3600);assert.equal(calc.drawTotal,3600);assert.equal(calc.lines[1].quantity,2);
  assert.equal(randomOffer(product('x',null,{priceLabel:'30/个（原帖；单只或整对待确认）'})),null);
});
test('legacy missing product survives as unpriced record',()=>{
  const calc=plan([],{'a01/removed':{quantity:4}});assert.equal(calc.unpriced,1);assert.equal(calc.lines[0].quantity,4);
});
test('different creators never pool money even inside one booth',()=>{
  const calc=plan([product('a',8),product('b',8,{creatorName:'Bob',sourceKey:'bob'})],{'a01/a':{quantity:1},'a01/b':{quantity:1}});
  assert.equal(calc.groups.length,2);assert.equal(calc.total,1600);assert.equal(evaluateGiftRules(calc,[rule()])[0].rows[0].qualified,false);
});
test('same creator money from different booths stays separate',()=>{
  const calc=calculateCart([booth([product('a',6)]),booth([product('b',6)],{id:'a02',number:'A02'})],{cart:{'a01/a':{quantity:1},'a02/b':{quantity:1}}});
  assert.equal(calc.groups.length,2);assert.equal(evaluateGiftRules(calc,[rule()])[0].rows[0].amount,600);
});
test('highest nonstacked tier never sums lower rewards',()=>{
  const calc=plan([product('a',99)],{'a01/a':{quantity:1}});
  const result=evaluateGiftRules(calc,[rule({policy:'highest',rewards:[{threshold:1,quantity:1},{threshold:30,quantity:2},{threshold:60,quantity:3}]})])[0];
  assert.equal(result.estimated,3);assert.deepEqual(result.rows.map(x=>x.status),['superseded','superseded','estimate']);
});
test('choose-one offers two eligible choices but one entitlement',()=>{
  const calc=plan([product('a',60)],{'a01/a':{quantity:1}});
  const result=evaluateGiftRules(calc,[rule({policy:'choice',rewards:[{threshold:20},{threshold:60}]})])[0];
  assert.equal(result.estimated,1);assert.equal(result.rows.filter(x=>x.status==='choice').length,2);
});
test('repeat thresholds floor at exact cents and honor limits',()=>{
  const calc=plan([product('a',19.99)],{'a01/a':{quantity:10}});
  assert.equal(evaluateGiftRules(calc,[rule({rewards:[{threshold:10,repeat:true,cap:13}]})])[0].rows[0].quantity,13);
  assert.equal(evaluateGiftRules(calc,[rule({rewards:[{threshold:100,repeat:true}]})])[0].rows[0].quantity,1);
});
test('unknown stacking lists thresholds without summing gifts',()=>{
  const calc=plan([product('a',100)],{'a01/a':{quantity:1}});
  const result=evaluateGiftRules(calc,[rule({policy:'unknown',rewards:[{threshold:10},{threshold:20}]})])[0];
  assert.equal(result.estimated,0);assert.deepEqual(result.rows.map(x=>x.status),['threshold','threshold']);
});
test('fixed set gifts trigger only for specified set, not loose equivalents',()=>{
  const r=rule({rewards:[{trigger:'product',scope:{ids:['set']},repeat:true,quantity:1}]});
  assert.equal(evaluateGiftRules(plan([product('set',28),product('loose',8)],{'a01/loose':{quantity:4}}),[r])[0].rows[0].quantity,0);
  assert.equal(evaluateGiftRules(plan([product('set',28)],{'a01/set':{quantity:3}}),[r])[0].rows[0].quantity,3);
});
test('product count conditions use bought quantity, not draws',()=>{
  const p=product('set',null,{priceLabel:'10元/袋（3张随机）'});
  const calc=plan([p],{}, {'a01/set':{quantity:9}});
  assert.equal(evaluateGiftRules(calc,[rule({rewards:[{trigger:'product',scope:{ids:['set']},quantity:3,repeat:true}]})])[0].rows[0].quantity,0);
});
test('every character in a multi-character image matches exact character filter',()=>{
  const p=product('duo',10,{characters:['哲','铃']});assert.ok(charactersMatch(p,'哲'));assert.ok(charactersMatch(p,'铃'));assert.ok(!charactersMatch(p,'雨果'));
});
test('bundle discount remains optional evidence and blocks definitive gift estimate',()=>{
  const bundlePricing={group:'acrylic',quantity:2,price:25};
  const calc=plan([product('a',15,{bundlePricing}),product('b',15,{bundlePricing})],{'a01/a':{quantity:1},'a01/b':{quantity:1}});
  assert.equal(calc.total,3000);assert.equal(bundleHintsForLines(calc.lines)[0].possibleTotal,2500);
  const result=evaluateGiftRules(calc,[rule({rewards:[{threshold:30}]})])[0];assert.equal(result.rows[0].status,'pending');assert.equal(result.estimated,0);
});
test('A03 author-specific three tiers explicitly stack',()=>{
  const b=booths.find(b=>b.number==='A03'),p=b.products.find(p=>p.sourceKey==='a03-4cfantasy'&&p.price>0&&p.acquisition==='sale');
  const q=Math.ceil(360/p.price);const r=realPlan('A03',{[p.id]:q}).gifts.find(r=>r.id==='a03-4c');assert.equal(r.estimated,3);
});
test('A04 PVC purchases are excluded from gift amounts',()=>{
  const r=realPlan('A04',{'a04-fp-p3-pvc-01':10});assert.equal(r.gifts.find(r=>r.id==='a04-fp'),undefined);
});
test('D01 99 yuan alternating cycle is 2 bags and 1 poster at 297',()=>{
  const base=giftPrograms.find(r=>r.id==='d01-ym');
  const calc=calculateCart([booth([product('a',297,{sourceKey:'d01-yunmiao'})],{number:'D01'})],{cart:{'a01/a':{quantity:1}}});
  const r=evaluateGiftRules(calc,[base])[0];assert.deepEqual(r.rows.map(x=>x.quantity),[2,1]);assert.equal(r.estimated,3);
});
test('D01 alternating gifts measure the first bag at 99 and first poster at 198',()=>{
  const base=giftPrograms.find(r=>r.id==='d01-ym');
  for(const [amount,bagMissing,posterMissing,bagQuantity,posterQuantity] of [
    [98.99,1,9901,0,0],
    [99,0,9900,1,0],
    [197.99,0,1,1,0],
    [198,0,0,1,1]
  ]){
    const calc=calculateCart([booth([product('a',amount,{sourceKey:'d01-yunmiao'})],{number:'D01'})],{cart:{'a01/a':{quantity:1}}});
    const rows=evaluateGiftRules(calc,[base])[0].rows;
    assert.deepEqual(rows.map(row=>row.missing),[bagMissing,posterMissing],`${amount} yuan shortfalls`);
    assert.deepEqual(rows.map(row=>row.quantity),[bagQuantity,posterQuantity],`${amount} yuan quantities`);
    assert.deepEqual(rows.map(row=>row.status),[bagQuantity?'estimate':'unmet',posterQuantity?'estimate':'unmet'],`${amount} yuan eligibility`);
  }
});
test('C02 every 10 gives draw counts and every 100 gives one selected bag, not every pictured bag',()=>{
  const b=booths.find(b=>b.number==='C02'),p=b.products.find(p=>p.sourceKey==='c02-kawaii'&&p.acquisition==='sale'&&p.price>0);
  const {calc,gifts}=realPlan('C02',{[p.id]:20});const r=gifts.find(r=>r.id==='c02-kawaii');assert.equal(r.rows[0].quantity,Math.floor(calc.total/1000));assert.equal(r.rows[1].quantity,1);
});
test('C08 145 loose purchases do not auto-trigger conditional set gift',()=>{
  const b=booths.find(b=>b.number==='C08'),p=b.products.find(p=>p.acquisition==='sale'&&p.price>0&&!p.id.endsWith('-set'));
  const r=realPlan('C08',{[p.id]:Math.ceil(145/p.price)}).gifts.find(r=>r.id==='c08-hj-set');assert.equal(r.estimated,0);
});
test('D04 both explicit projects may combine at 50',()=>{
  const b=booths.find(b=>b.number==='D04');if(!b)return;
  const p=b.products.find(p=>p.acquisition==='sale'&&p.price>0);const r=realPlan('D04',{[p.id]:Math.ceil(50/p.price)}).gifts.find(r=>r.id==='d04-sevenhz');assert.equal(r.rows[0].quantity,1);
});
test('structured rules are grounded in existing catalogue IDs and sources',()=>{
  const ids=new Set(booths.flatMap(b=>b.products.map(p=>p.id)));
  for(const r of giftPrograms)for(const g of r.rewards)for(const id of g.evidenceIds) assert.ok(ids.has(id),`missing evidence ${id}`);
  for(const r of getGiftRules(booths))for(const g of r.rewards)assert.match(g.sourceUrl || r.sourceUrl,/^https:\/\//,`${r.id} source`);
});
test('offline bundle contains all modules and parses as a classic script',async()=>{
  const html=await readFile(new URL('../minitool/index.html',import.meta.url),'utf8');
  const script=html.match(/<script>\s*([\s\S]+?)<\/script>/)?.[1];assert.ok(script);assert.doesNotMatch(script,/^import\s/m);new Script(script);assert.match(script,/function calculateCart/);assert.match(script,/function getGiftRules/);
});
test('personal price notes cannot masquerade as creator-confirmed gift spending',()=>{
  const calc=plan([product('personal',100,{personalRecord:true})],{'a01/personal':{quantity:1}});assert.equal(calc.total,10000);assert.equal(evaluateGiftRules(calc,[rule()]).length,0);
});
test('A06 specified SKU remains priced; optional 3-draw bundle stays a separate whole bundle',()=>{
  const b=booths.find(b=>b.number==='A06'),p=b.products.find(p=>p.id==='a06-maomaotou-p6-all-01-stand');
  assert.equal(randomOffer(p).drawsPerUnit,3);assert.equal(randomOffer(p).cents,2000);
  const {calc}=realPlan('A06',{[p.id]:2},{[p.id]:2});assert.equal(calc.total,5600);assert.equal(calc.drawTotal,4000);assert.equal(calc.lines[0].subtotal,1600);assert.equal(calc.lines[1].quantity*calc.lines[1].offer.drawsPerUnit,6);
});
test('A06 10-yuan 4-draw card offer does not invent 2.5-yuan standalone draw sale',()=>{
  const p=booths.find(b=>b.number==='A06').products.find(p=>p.id==='a06-maomaotou-p6-all-01-card');
  assert.equal(randomOffer(p).cents,1000);assert.equal(randomOffer(p).drawsPerUnit,4);
  const {calc}=realPlan('A06',{}, {[p.id]:1});assert.equal(calc.total,1000);
});
test('A06 single-character SET grants only that character ticket; loose items do not',()=>{
  const {gifts}=realPlan('A06',{'a06-maomaotou-p2-game-set-1':2,'a06-maomaotou-p2-game-stand-1':3});
  const r=gifts.find(r=>r.id==='a06-game');assert.deepEqual(r.rows.map(row=>row.quantity),[2,0,0]);
});
test('A07 authors stay separate and mat variants are one random entitlement per 88',()=>{
  const b=booths.find(b=>b.number==='A07'),s=b.products.find(p=>p.sourceKey==='a07-santian'&&p.acquisition==='sale'&&p.price>0),m=b.products.find(p=>p.sourceKey==='a07-youmaobing'&&p.acquisition==='sale'&&p.price>0&&!p.id.includes('addon'));
  const {gifts}=realPlan('A07',{[s.id]:1,[m.id]:20});const r=gifts.find(r=>r.id==='a07-youmaobing');assert.equal(r.rows[1].quantity,Math.floor(m.price*20/88));assert.equal(r.rows[1].status,'threshold');assert.equal(gifts.find(r=>r.id==='a07-santian').rows[0].amount,Math.round(s.price*100));
});
test('A07 15-yuan mat is conditional on same-author normal order, not another author',()=>{
  const b=booths.find(b=>b.number==='A07'),addon=b.products.find(p=>p.id==='a07-youmaobing-addon-mat-01'),main=b.products.find(p=>p.sourceKey==='a07-youmaobing'&&p.acquisition==='sale'&&p.price>0&&!p.id.includes('addon')),other=b.products.find(p=>p.sourceKey==='a07-santian'&&p.acquisition==='sale'&&p.price>0);
  assert.equal(realPlan('A07',{[addon.id]:2}).calc.lines[0].subtotal,null);
  assert.equal(realPlan('A07',{[addon.id]:2,[other.id]:1}).calc.lines[0].subtotal,null);
  assert.equal(realPlan('A07',{[addon.id]:2,[main.id]:1}).calc.lines[0].subtotal,3000);
});
test('C09 110 tier gives two towels total, not 1+2 or two of each pictured design',()=>{
  const {gifts}=realPlan('C09',{'c09-harumasa-cry':10});const r=gifts.find(r=>r.id==='c09-noon-towels');assert.equal(r.estimated,2);assert.deepEqual(r.rows.map(x=>x.status),['superseded','estimate']);
  const purchase=gifts.find(r=>r.id==='c09-noon-buygift');assert.equal(purchase.rows[0].quantity,1);assert.equal(purchase.rewards.length,1);
});
test('C09 combination choices stay unpriced and cannot meet gifts as 35 yuan per bead',()=>{
  const {calc,gifts}=realPlan('C09',{'c09-film-1-1':5});assert.equal(calc.total,0);assert.equal(calc.lines[0].subtotal,null);assert.match(calc.lines[0].reason,/套组内款式，不单独计价/);assert.equal(gifts.find(r=>r.id==='c09-noon-towels').estimated,0);
});
test('C09 four-part stamp gift is tied to two listed badges only',()=>{
  let r=realPlan('C09',{'c09-harumasa-cry':2,'c09-harumasa-smile':2}).gifts.find(r=>r.id==='c09-harumasa');assert.equal(r.estimated,1);
  r=realPlan('C09',{'c09-zhao-stand':5}).gifts.find(r=>r.id==='c09-harumasa');assert.equal(r.estimated,0);
});
test('B09 sticker count is 1 + floor(spend/10) below 100, then exactly 12 at/above 100',()=>{
  const program=giftPrograms.find(r=>r.id==='b09-xmm-stickers');
  for(const [amount,count] of [[0,0],[0.01,1],[9.99,1],[10,2],[59.99,6],[60,7],[99.99,10],[100,12],[110,12],[200,12]]) {
    const calc=calculateCart([booth([product('buy',amount,{sourceKey:'b09-xumengmeng',creatorName:'徐萌萌'})],{number:'B09'})],{cart:{'a01/buy':{quantity:1}}});
    assert.equal(evaluateGiftRules(calc,[program])[0].rows[0].quantity,count,`spend ${amount}`);
  }
});
test('B09 at 100 includes lower tiers, each double-sided pouch counted once',()=>{
  const {gifts}=realPlan('B09',{'b09-xmm-clear0':20});const program=gifts.find(r=>r.id==='b09-xmm-tiers');
  assert.equal(program.estimated,6);assert.equal(program.rows.filter(r=>r.status==='estimate').length,6);assert.equal(program.rows.filter(r=>r.pending).length,1);
  assert.equal(program.rows.find(r=>r.evidenceIds.includes('b09-xmm-gift-pouch60-0')).quantity,1);
  assert.equal(program.rows.find(r=>r.evidenceIds.includes('b09-xmm-gift-pouch100-0')).quantity,1);
  assert.equal(gifts.find(r=>r.id==='b09-xmm-stickers').estimated,12);
  assert.equal(gifts.find(r=>r.id==='b09-xmm-sketch').estimated,0);
});
test('B09 possible mixed-pair discount leaves gift quantities pending',()=>{
  const b=booths.find(b=>b.number==='B09'),p=b.products.find(p=>p.bundlePricing?.group==='b09-acrylic');assert.ok(p);
  const {calc,gifts}=realPlan('B09',{[p.id]:2});assert.equal(calc.total,3000);assert.equal(bundleHintsForLines(calc.lines)[0].possibleTotal,2500);
  assert.equal(gifts.find(r=>r.id==='b09-xmm-stickers').rows[0].status,'pending');assert.equal(gifts.find(r=>r.id==='b09-xmm-tiers').estimated,0);
});
test('A07 hamburger gifts exclude consignment sharing same source key',()=>{
  const b=booths.find(b=>b.number==='A07'),consigned=b.products.find(p=>p.creatorName==='黄发带温水手洗红围巾（寄售）');assert.ok(consigned);
  const {gifts}=realPlan('A07',{[consigned.id]:20});assert.equal(gifts.find(r=>r.id==='a07-hamburger-order'),undefined);assert.equal(gifts.find(r=>r.id==='a07-hamburger-tiers'),undefined);
});
test('A07 hamburger 50-tier choice is one card set per 50, not three pictured sets',()=>{
  const b=booths.find(b=>b.number==='A07'),p=b.products.find(p=>p.creatorName==='麦O劳美味大汉堡'&&p.acquisition==='sale'&&p.price>0);
  const q=Math.ceil(100/p.price),{gifts}=realPlan('A07',{[p.id]:q});const r=gifts.find(r=>r.id==='a07-hamburger-tiers');
  assert.equal(r.rows[0].quantity,Math.floor(q*p.price/50));assert.equal(r.rows[1].quantity,1);assert.equal(gifts.find(r=>r.id==='a07-hamburger-order').estimated,1);
});
test('C09 complete shaker set is 35 each while five selected beads add no duplicate cost',()=>{
  const {calc,gifts}=realPlan('C09',{'c09-film-complete-set':2,'c09-film-1-1':1,'c09-film-1-2':1,'c09-film-1-3':1,'c09-film-1-4':1,'c09-film-1-5':1});
  assert.equal(calc.total,7000);assert.equal(calc.unpriced,5);assert.equal(gifts.find(r=>r.id==='c09-noon-towels').estimated,1);
});
test('C05 explicit full-booth gifts may combine listed authors while budget groups stay separate',()=>{
  const b=booths.find(b=>b.number==='C05');const a=b.products.find(p=>p.creatorName==='高山娃娃菜'&&p.acquisition==='sale'&&p.price>0);const c=b.products.find(p=>p.creatorName==='阿粥（无糖多冰版）'&&p.acquisition==='sale'&&p.price>0);assert.ok(a&&c);
  const {calc,gifts}=realPlan('C05',{[a.id]:2,[c.id]:3});assert.equal(calc.groups.length,2);assert.equal(gifts.find(r=>r.id==='c05-wwc').rows[0].amount,Math.round((a.price*2+c.price*3)*100));
});
