import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script, createContext } from 'node:vm';
import { characterAliasGroups, characterIdentityGroups, normalizeCharacter, normalizeCharacters, characterAliasesFor, characterIdentityFor, characterGroupsFor, characterSearchText, normalizeSearchText, matchesCharacterGroup } from '../dist/characters.js';
import { charactersMatch } from '../dist/cart.js';
import { productGroupKeys } from '../dist/product-notes.js';
import { booths, eventInfo } from '../dist/data.js';

test('explicit Jane aliases resolve to one canonical Chinese label',()=>{
  for(const alias of ['简','简杜','简·杜','Jane Doe','JANE DOE','jane doe','  Jane   Doe  ']) assert.equal(normalizeCharacter(alias),'简·杜');
  assert.deepEqual(normalizeCharacters(['简','Jane Doe','简杜','简·杜']),['简·杜']);
});
test('known aliases expose full and compact search spellings without changing titles',()=>{
  const product={name:'简（原菜单名）·双闪吧唧',characters:['简']};
  const searchable=characterSearchText(product.characters);for(const q of ['简','简杜','简·杜','Jane Doe','JANEDOE']) assert.ok(searchable.includes(normalizeSearchText(q)),q);
  assert.equal(product.name,'简（原菜单名）·双闪吧唧');assert.deepEqual(product.characters,['简']);
});
test('multi-character goods match every normalized participant',()=>{
  const p={characters:['简','Jane Doe','哲','铃']};
  assert.deepEqual(normalizeCharacters(p.characters),['简·杜','哲','铃']);
  for(const c of ['简杜','JANE DOE','哲','铃']) assert.ok(charactersMatch(p,c));assert.ok(!charactersMatch(p,'雨果'));
});
test('unknown names survive; a dangerous similar English name is not prefix-mapped',()=>{
  assert.equal(normalizeCharacter('Remiel'),'Remiel');assert.equal(normalizeCharacter('未知角色A'),'未知角色A');
  assert.equal(normalizeCharacter('编号11'),'编号11');assert.equal(normalizeCharacter('11'),'11');assert.equal(normalizeCharacter('11号'),'11号');
  assert.deepEqual(normalizeCharacters(['11号','哲','11号']),['11号','哲']);
});
test('unknown English labels deduplicate and match case without guessing Chinese identity',()=>{
  assert.deepEqual(normalizeCharacters(['Mystery Person','MYSTERY PERSON']),['Mystery Person']);assert.ok(charactersMatch({characters:['Mystery Person']},'mystery person'));
});
test('all declared mappings are idempotent, evidence-backed, and have no ambiguous normalized key',()=>{
  const seen=new Map();for(const group of characterAliasGroups){assert.ok(group.evidence?.length,group.canonical);for(const alias of [group.canonical,...group.aliases]){assert.equal(normalizeCharacter(alias),group.canonical);assert.equal(normalizeCharacter(normalizeCharacter(alias)),group.canonical);const key=normalizeSearchText(alias);assert.ok(!seen.has(key)||seen.get(key)===group.canonical,key);seen.set(key,group.canonical);}}
});

// Execute actual app functions in a JS-only context. No browser, CDP, or DOM automation is used.
const modules=await Promise.all(['characters.js','factions.js','product-types.js','product-notes.js','product-names.js','cart.js','gift-rules.js','app.js'].map(file=>readFile(new URL(`../dist/${file}`,import.meta.url),'utf8')));
const unmodule=source=>source.replace(/^import[^\n]+\n/gm,'').replace(/export\s+(?=(?:const|function)\s)/g,'');
const appPrefix=modules.at(-1).split("$('all-view').addEventListener(")[0];
const context=createContext({booths,eventInfo,localStorage:{getItem:()=>null},queueMicrotask,URL,setTimeout,clearTimeout});
new Script([...modules.slice(0,-1),appPrefix].map(unmodule).join('\n')+`\n globalThis.aliasTestAPI={
  validate:raw=>JSON.stringify(validateProduct(JSON.parse(raw))),
  validateBackup:raw=>JSON.stringify(validateState(JSON.parse(raw))),
  search:(raw,text)=>{query=text;return matchesQuery(JSON.parse(raw));},
  characters:raw=>JSON.stringify(charactersOf(JSON.parse(raw))),
  options:raw=>JSON.stringify(normalizeCharacters(JSON.parse(raw).flatMap(charactersOf)))
};`).runInContext(context);
const api=context.aliasTestAPI;
test('real app local product validation canonicalizes aliases and preserves product name',()=>{
  const p={id:'wish-test',name:'简 / Jane Doe 原商品标题',category:'徽章',acquisition:'sale',characters:['简','Jane Doe','简杜','哲','铃'],price:9.9,note:'个人记录'};
  const result=JSON.parse(api.validate(JSON.stringify(p)));assert.equal(result.name,p.name);assert.deepEqual(result.characters,['简·杜','哲','铃']);
});
test('real app search accepts canonical, short, compact, and English case variants',()=>{
  const b={id:'test',name:'测试摊位',number:'Z01',creator:{name:'测试作者'},products:[{id:'p',name:'无角色名称的商品',category:'徽章',acquisition:'sale',characters:['简'],price:10,note:''}]};
  for(const q of ['简','简杜','简·杜','Jane Doe','jane doe','JANE DOE','JaneDoe']) assert.equal(api.search(JSON.stringify(b),q),true,q);
  assert.equal(api.search(JSON.stringify(b),'不存在的角色'),false);
});
test('real app character filter choices deduplicate across different products',()=>{
  const products=[{characters:['简']},{characters:['Jane Doe','哲','铃']},{characters:['简杜','简·杜','11号']},{characters:['Mystery Person','MYSTERY PERSON']}];
  assert.deepEqual(JSON.parse(api.options(JSON.stringify(products))),['简·杜','哲','铃','11号','Mystery Person']);
});
test('evidence-backed English names, Chinese shorthand, and costume labels share canonical filters',()=>{
  for(const [alias,canonical] of [['REMlELLE','REMlELLE'],['Remielle','蕾米埃尔'],['Asaba','浅羽悠真'],['悠真','浅羽悠真'],['柳','月城柳'],['Miyabi','星见雅'],['雅','星见雅'],['Yuzuha Ukinami','浮波柚叶'],['Alice','爱丽丝'],['艾丽丝','爱丽丝'],['柏妮丝','柏妮思'],['Claret Flint','克拉蕾'],['ROXY','洛克茜'],['Dracaene','德蕾琪娜'],['Lindverne','林德薇恩'],['ELDREDA','艾尔妲'],['薇薇安·白裙','薇薇安'],['铃·制服','铃'],['Vivian','薇薇安'],['HUGO','雨果'],['Lighter','莱特'],['Belle','铃'],['Wise','哲'],['Lycaon','莱卡恩'],['ELLEN JOE','艾莲'],['艾莲·乔','艾莲'],['Yeshunguang','叶瞬光']])assert.equal(normalizeCharacter(alias),canonical,alias);
});
test('all audited alias variants are searchable through real app character fields',()=>{
  for(const group of characterAliasGroups){const raw=JSON.stringify({id:'test',name:'测试摊位',number:'Z01',creator:{name:'作者'},products:[{id:'p',name:'商品',category:'其他',acquisition:'sale',price:10,characters:[group.canonical]}]});for(const alias of group.aliases){assert.ok(api.search(raw,alias),`${group.canonical}/${alias}`);assert.ok(api.search(raw,alias.toUpperCase()),`${group.canonical}/${alias} upper`);}}
});
test('current catalogue returns the same booths for Jane full-name and compact aliases',()=>{
  const matching=q=>booths.filter(booth=>api.search(JSON.stringify(booth),q)).map(booth=>booth.id).sort();
  assert.ok(matching('简杜').length>0);assert.deepEqual(matching('简杜'),matching('Jane Doe'));assert.deepEqual(matching('简·杜'),matching('JANEDOE'));
});
test('canonical filter list contains 11号 once and no Jane alias duplicates',()=>{
  const options=normalizeCharacters(booths.flatMap(booth=>booth.products.flatMap(product=>product.characters || [])));
  assert.equal(options.filter(value=>value==='11号').length,1);assert.equal(options.filter(value=>value==='简·杜').length,1);assert.ok(!options.includes('简'));assert.ok(!options.includes('Jane Doe'));
});
test('official full names and English aliases share the audited canonical label',()=>{
  for(const [alias,canonical] of [['Seed','席德'],['Trigger','扳机'],['Yidhari','伊德海莉'],['Lucia','卢西娅'],['Orphie','奥菲丝'],['Velina Airgid','维琳娜'],['维琳娜·艾嘉德','维琳娜'],['Norma Hollowell','诺姆'],['诺姆·霍洛维尔','诺姆'],['Promeia','普罗米娅'],['SEVERIAN LOWELL','赛维里安'],['赛维里安·洛威尔','赛维里安'],['Alexandrina Sebastiane','丽娜'],['Rina','丽娜'],['Sunbringer','挽昼'],['Komano Manato','狛野真斗'],['Manato','狛野真斗'],['Soldier 11','11号'],['SOLDIER11','11号'],['ELEVEN','11号'],['JaneDoe','简·杜']])assert.equal(normalizeCharacter(alias),canonical,alias);
});
test('ambiguous English labels and different similar characters do not merge',()=>{
  assert.equal(normalizeCharacter('Remiel'),'Remiel');assert.equal(normalizeCharacter('KRAMPUS'),'KRAMPUS');assert.equal(normalizeCharacter('Rosemary'),'Rosemary');
  assert.notEqual(normalizeCharacter('Lucia'),normalizeCharacter('Lucy'));assert.deepEqual(normalizeCharacters(['Sunbringer']),['挽昼']);assert.deepEqual(normalizeCharacters(['Orphie']),['奥菲丝']);
  assert.notEqual(normalizeCharacter('11'),normalizeCharacter('11号'));
});
test('source normalization preserves Billy form labels for merchandise rules',()=>{
  assert.equal(normalizeCharacter('卢西亚'),'卢西娅');assert.equal(normalizeCharacter('诺玛'),'诺姆');assert.equal(normalizeCharacter('星辉·比利'),'星徽·比利');assert.equal(normalizeCharacter('Starlight - Billy'),'星徽·比利');assert.equal(normalizeCharacter('比利'),'比利');assert.notEqual(normalizeCharacter('比利'),normalizeCharacter('星徽·比利'));
  assert.equal(normalizeCharacter('Von Lycaon'),'莱卡恩');assert.equal(normalizeCharacter('Hoshimi Miyabi'),'星见雅');
});

test('verified forms share browsing identities and actual app options while keeping 11号 separate',()=>{
  for (const [alias, identity] of [['安比·德玛拉','安比'],['Anby Demara','安比'],['零号安比','安比'],['Soldier 0 - Anby','安比'],['比利·奇德','比利'],['Billy Kid','比利'],['星辉·比利','比利'],['Starlight - Billy','比利']]) assert.equal(characterIdentityFor(alias),identity,alias);
  assert.deepEqual(characterGroupsFor(['安比','零号·安比','比利','星徽·比利','11号']),['安比','比利','11号']);
  for (const group of characterIdentityGroups) {
    assert.ok(group.evidence.length);
    for (const form of group.forms) for (const selected of group.forms) assert.ok(matchesCharacterGroup({characters:[form]},selected),`${form}/${selected}`);
  }
  assert.ok(!matchesCharacterGroup({characters:['11号']},'安比'));
  assert.ok(!matchesCharacterGroup({characters:['零号·安比']},'11号'));
  const options=JSON.parse(api.options(JSON.stringify(booths.flatMap(booth=>booth.products))));
  for (const name of ['安比','比利','11号','挽昼']) assert.equal(options.filter(value=>value===name).length,1,name);
  for (const form of ['零号·安比','星徽·比利','艾尔妲','林德薇恩','德蕾琪娜']) assert.ok(!options.includes(form),form);
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify({characters:['艾尔妲','林德薇恩','德蕾琪娜','挽昼']}))),['挽昼']);
});

test('costumes share identity but distinct people and named Bangboo do not',()=>{
  for (const [name, identity] of [['薇薇安·白裙','薇薇安'],['薇薇安·外套','薇薇安'],['铃·制服','铃'],['Yeshunguang','叶瞬光']]) assert.equal(characterIdentityFor(name),identity,name);
  assert.equal(characterIdentityFor('伊埃斯'),'伊埃斯');
  assert.equal(characterIdentityFor('巴特勒'),'巴特勒');
  for (const form of ['Sunbringer','Eldreda','Lindverne','Dracaene','艾尔妲·挽昼','林德薇恩·挽昼','德蕾琪娜·挽昼']) assert.equal(characterIdentityFor(form),'挽昼',form);
  for (const unknown of ['安比·神秘姿态','11','编号11','未知角色·制服']) assert.equal(characterIdentityFor(unknown),unknown);
});

test('base and form search names find all forms without changing specific merchandise matching',()=>{
  for (const group of characterIdentityGroups) for (const form of group.forms) {
    const product={id:'p',name:`${form}原商品名`,category:'徽章',acquisition:'sale',characters:[form],price:10};
    const booth=JSON.stringify({id:'test',name:'测试摊',number:'Z01',products:[product]});
    for (const queryForm of group.forms) for (const alias of characterAliasesFor(queryForm)) assert.ok(api.search(booth,alias),`${form}/${alias}`);
    assert.ok(charactersMatch(product,form));
    for (const other of group.forms.filter(value=>value!==form)) assert.ok(!charactersMatch(product,other),`${form} must not satisfy ${other} rewards`);
    assert.equal(product.name,`${form}原商品名`);
    assert.deepEqual(product.characters,[form]);
  }
});

test('old form-specific backups retain source names and personal data while browsing by person',()=>{
  const backup={version:1,favorites:['a01'],productStates:{'a01/wish-anby':'wanted'},notes:{a01:'保留备注'},customBooths:[],customProducts:{a01:[{id:'wish-anby',name:'零号·安比原商品名',category:'徽章',acquisition:'sale',characters:['Soldier 0 - Anby','星辉·比利','11号'],price:10,note:'自建'}]},cart:{'a01/wish-anby':{quantity:2}},randomDraws:{}};
  const result=JSON.parse(api.validateBackup(JSON.stringify(backup)));
  const product=result.customProducts.a01[0];
  assert.deepEqual(product.characters,['零号·安比','星徽·比利','11号']);
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify(product))),['安比','比利','11号']);
  assert.equal(product.name,backup.customProducts.a01[0].name);
  for (const field of ['favorites','productStates','notes','cart']) assert.deepEqual(result[field],backup[field],field);
});
test('old local backups normalize custom character fields without losing marks or cart quantities',()=>{
  const backup={version:1,favorites:['a01'],productStates:{'a01/wish-jane':'wanted'},notes:{a01:'保留备注'},customBooths:[],customProducts:{a01:[{id:'wish-jane',name:'简原名自建',category:'徽章',acquisition:'sale',characters:['Jane Doe','简杜','Soldier 11'],price:9.9,note:'自建'}]},cart:{'a01/wish-jane':{quantity:2}},randomDraws:{}};
  const result=JSON.parse(api.validateBackup(JSON.stringify(backup)));assert.deepEqual(result.customProducts.a01[0].characters,['简·杜','11号']);assert.equal(result.customProducts.a01[0].name,'简原名自建');assert.deepEqual(result.favorites,backup.favorites);assert.deepEqual(result.productStates,backup.productStates);assert.deepEqual(result.notes,backup.notes);assert.deepEqual(result.cart,backup.cart);
});

test('catalogue browsing merges named Bangboo and keeps human characters separate',()=>{
  const named = ['伊埃斯','鲨鱼布','狮耶','瘦长邦影','巴特勒','加班布'];
  const options = JSON.parse(api.options(JSON.stringify(booths.flatMap(booth=>booth.products))));
  assert.equal(options.filter(value=>value==='邦布').length,1);
  for (const name of named) assert.ok(!options.includes(name),name);
  for (const name of ['红豆','达米安','奥菲丝＆鬼火','11号']) assert.ok(options.includes(name),name);
  for (const name of ['可可','Fairy','奥菲丝','鬼火']) assert.ok(!options.includes(name),name);
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify({characters:['伊埃斯','邦布','巴特勒','哲','铃']}))),['邦布','哲','铃']);
  for (const name of named) assert.ok(matchesCharacterGroup({characters:[name]},'邦布'),name);
  assert.ok(!matchesCharacterGroup({characters:['鬼火']},'邦布'));
});

test('Orphie and Magus share one browsing choice without changing depicted labels or precise gifts',()=>{
  const product={id:'orphie-magus',name:'双人原商品名',characters:['奥菲丝','鬼火'],category:'徽章',acquisition:'sale',price:15};
  const before=JSON.stringify(product);
  assert.equal(normalizeCharacter('奥菲斯'),'奥菲丝');
  assert.deepEqual(characterGroupsFor(['奥菲斯','鬼火','Orphie','Magus','奥菲丝＆鬼火']),['奥菲丝＆鬼火']);
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify(product))),['奥菲丝＆鬼火']);
  assert.deepEqual(productGroupKeys({...product,saleUnit:'set'},'character',characterGroupsFor(product.characters),'徽章'),['奥菲丝＆鬼火']);
  for(const depicted of ['奥菲丝','鬼火']) {
    const single={...product,characters:[depicted]};
    const booth=JSON.stringify({id:'test',name:'测试摊位',number:'Z01',products:[single]});
    for(const query of ['奥菲斯','奥菲丝','鬼火','Orphie','Magus','奥菲丝＆鬼火','Orphie & Magus']) assert.ok(api.search(booth,query),`${depicted}/${query}`);
    assert.ok(matchesCharacterGroup(single,'奥菲丝＆鬼火'));
    assert.ok(charactersMatch(single,depicted));
    assert.ok(!charactersMatch(single,depicted==='鬼火'?'奥菲丝':'鬼火'));
  }
  assert.equal(JSON.stringify(product),before);
});

test('non-person menu labels do not reappear through old custom-product backups',()=>{
  for(const label of ['可可','Fairy','FAIRY','ｆａｉｒｙ','  Fairy  ']) assert.equal(normalizeCharacter(label),'',label);
  const product={id:'wish-symbol',name:'录像店的好朋友·FAIRY·魔术贴',category:'生活用品',acquisition:'sale',characters:['FAIRY','可可','蕾米埃尔'],price:6,note:'保留'};
  const result=JSON.parse(api.validate(JSON.stringify(product)));
  assert.deepEqual(result.characters,['蕾米埃尔']);
  assert.equal(result.name,product.name);
  assert.equal(result.price,product.price);
  assert.equal(result.note,product.note);
});

test('Bangboo category search finds named goods without broadening specific-name searches',()=>{
  const booth = name=>JSON.stringify({id:'test',name:'测试摊',number:'Z01',products:[{id:'p',name:'无名称商品',category:'徽章',acquisition:'sale',price:10,characters:[name]}]});
  assert.ok(api.search(booth('伊埃斯'),'邦布'));
  assert.ok(api.search(booth('巴特勒'),'邦布'));
  assert.ok(api.search(booth('伊埃斯'),'伊埃斯'));
  assert.ok(!api.search(booth('狮耶'),'伊埃斯'));
  assert.ok(!api.search(booth('红豆'),'邦布'));
  // Gift rules match specific participants, not the broader browsing category.
  assert.ok(!charactersMatch({characters:['伊埃斯']},'巴特勒'));
  assert.ok(charactersMatch({characters:['伊埃斯']},'伊埃斯'));
});

test('old Bangboo backups keep names, quantities and marks while displaying the merged group',()=>{
  const backup={version:1,favorites:['a01'],productStates:{'a01/wish-eous':'wanted'},notes:{a01:'保留'},customBooths:[],customProducts:{a01:[{id:'wish-eous',name:'伊埃斯挂件',category:'挂件',acquisition:'sale',characters:['伊埃斯'],price:15,note:''}]},cart:{'a01/wish-eous':{quantity:2}},randomDraws:{}};
  const result=JSON.parse(api.validateBackup(JSON.stringify(backup)));
  const product=result.customProducts.a01[0];
  assert.deepEqual(product.characters,['伊埃斯']);
  assert.equal(product.name,'伊埃斯挂件');
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify(product))),['邦布']);
  assert.deepEqual(result.cart,backup.cart);
  assert.deepEqual(result.productStates,backup.productStates);
});
