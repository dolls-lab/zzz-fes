import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script, createContext } from 'node:vm';
import { factionDefinitions, normalizeFaction, isFactionLabel, officialFactionsForCharacters, factionsOf, charactersForFaction, matchesFactionCharacter } from '../dist/factions.js';
import { characterGroupsFor } from '../dist/characters.js';
import { booths, eventInfo } from '../dist/data.js';

test('factions have sources and unambiguous Chinese and English aliases', () => {
  const names = new Set();
  for (const faction of factionDefinitions) {
    assert.ok(!names.has(faction.name), faction.name);
    names.add(faction.name);
    assert.ok(faction.members.length && faction.evidence.length, faction.name);
    for (const alias of [faction.name, ...faction.aliases]) {
      assert.equal(normalizeFaction(alias), faction.name);
      assert.equal(normalizeFaction(alias.toUpperCase()), faction.name);
      assert.ok(isFactionLabel(alias));
    }
  }
  assert.equal(normalizeFaction('aobolesi小队'), '防卫军·奥波勒斯小队');
});

test('Obol source members retain affiliation and faction labels never invent pictured members', () => {
  for (const character of ['11号', '扳机', '席德', '奥菲丝', '鬼火']) {
    assert.ok(matchesFactionCharacter({characters:[character]}, '奥波勒斯小队', character));
  }
  for (const character of ['安比', '零号·安比']) assert.ok(!matchesFactionCharacter({characters:[character]}, '奥波勒斯小队'));
  const logo = {characters:['aobolesi小队']};
  assert.ok(!matchesFactionCharacter(logo, '奥波勒斯小队'));
  assert.ok(matchesFactionCharacter(logo, '其他'));
  assert.ok(!matchesFactionCharacter(logo, '奥波勒斯小队', '11号'));
  assert.deepEqual(charactersForFaction(logo.characters), []);
  assert.deepEqual(charactersForFaction(['妄想天使','千夏']), ['千夏']);
  assert.deepEqual(factionsOf({characters:['KRAMPUS']}), ['其他']);
  const paired={characters:['奥菲丝','鬼火']};
  assert.deepEqual(characterGroupsFor(charactersForFaction(paired.characters,'奥波勒斯小队')),['奥菲丝＆鬼火']);
  assert.ok(matchesFactionCharacter(paired,'奥波勒斯小队','奥菲丝＆鬼火'));
  for(const sourceName of paired.characters) {
    assert.deepEqual(officialFactionsForCharacters([sourceName]),['防卫军·奥波勒斯小队']);
    assert.ok(matchesFactionCharacter({characters:[sourceName]},'奥波勒斯小队','奥菲丝＆鬼火'));
    assert.ok(!matchesFactionCharacter({characters:[sourceName]},'狡兔屋','奥菲丝＆鬼火'));
  }
});

test('merged person filters preserve each agent form affiliation and hide the requested choice', () => {
  assert.deepEqual(officialFactionsForCharacters(['安比']), ['狡兔屋']);
  assert.ok(matchesFactionCharacter({characters:['安比']}, '狡兔屋', '安比'));
  for (const name of ['零号·安比','Soldier 0 - Anby']) {
    const product = {characters:[name]};
    assert.deepEqual(officialFactionsForCharacters([name]), ['防卫军·白银小队']);
    assert.deepEqual(factionsOf(product), ['其他']);
    assert.ok(matchesFactionCharacter(product, 'all', '安比'));
    assert.ok(!matchesFactionCharacter(product, '狡兔屋', '安比'));
    assert.ok(!matchesFactionCharacter(product, '防卫军·白银小队', '安比'));
  }
  assert.deepEqual(factionsOf({characters:['白银小队'], factions:['防卫军·白银小队']}), ['其他']);
  for (const name of ['比利', '星徽·比利']) assert.ok(matchesFactionCharacter({characters:[name]}, '狡兔屋', '比利'));
  const choices = characterGroupsFor(charactersForFaction(['安比','零号·安比','比利','星徽·比利','11号','妄想天使'], '狡兔屋'));
  assert.deepEqual(choices, ['安比','比利']);
  assert.ok(matchesFactionCharacter({characters:['薇薇安·白裙']}, '反舌鸟', '薇薇安'));
  assert.ok(matchesFactionCharacter({characters:['铃·制服']}, '其他', '铃'));
});

test('combined filters must match the same depicted participant', () => {
  const brothers = {characters:['赛斯','赛维里安']};
  assert.ok(matchesFactionCharacter(brothers, '治安局·刑侦特勤组', '赛斯'));
  assert.ok(matchesFactionCharacter(brothers, '都市秩序部', '赛维里安'));
  assert.ok(!matchesFactionCharacter(brothers, '都市秩序部', '赛斯'));
  assert.ok(!matchesFactionCharacter(brothers, '治安局·刑侦特勤组', '赛维里安'));
  const mixed = {characters:['丽娜','佩洛伊斯']};
  assert.ok(matchesFactionCharacter(mixed, '维多利亚家政', '丽娜'));
  assert.ok(matchesFactionCharacter(mixed, '法厄同', '佩洛伊斯'));
  assert.ok(!matchesFactionCharacter(mixed, '维多利亚家政', '佩洛伊斯'));
});

test('named Bangboo and unknown characters do not inherit broad or guessed factions', () => {
  for (const name of ['哲','铃','伊埃斯','邦布','鲨鱼布','狮耶','瘦长邦影','叶释渊','星期日','未知角色']) {
    assert.deepEqual(factionsOf({characters:[name]}), ['其他'], name);
    assert.ok(matchesFactionCharacter({characters:[name]}, 'all', name));
  }
  for(const label of ['可可','Fairy']) {
    assert.deepEqual(factionsOf({characters:[label]}),['其他']);
    assert.ok(!matchesFactionCharacter({characters:[label]},'all',label));
  }
  assert.deepEqual(factionsOf({characters:[]}), ['其他']);
  assert.ok(matchesFactionCharacter({characters:[]}));
});

// Evaluate actual application filtering in a JavaScript-only context.
const modules = await Promise.all(['characters.js','factions.js','product-types.js','product-notes.js','product-names.js','cart.js','gift-rules.js','app.js'].map(file=>readFile(new URL(`../dist/${file}`,import.meta.url),'utf8')));
const unmodule = source=>source.replace(/^import[^\n]+\n/gm,'').replace(/export\s+(?=(?:const|function)\s)/g,'');
const appPrefix = modules.at(-1).split("$('all-view').addEventListener(")[0];
const context = createContext({booths,eventInfo,localStorage:{getItem:()=>null},queueMicrotask,URL,setTimeout,clearTimeout});
new Script([...modules.slice(0,-1),appPrefix].map(unmodule).join('\n') + `
  globalThis.factionTestAPI = {
    filter: (f,c='all') => { faction=f; character=c; return JSON.stringify(filteredBooths().map(b=>({id:b.id, products:productsFor(b).filter(productMatchesFilters).map(p=>p.id)}))); },
    search: (raw,text) => { query=text; const result=matchesQuery(JSON.parse(raw)); query=''; return result; },
    characters: raw => JSON.stringify(charactersOf(JSON.parse(raw))),
    groups: (raw,f,c='all') => { faction=f; character=c; return JSON.stringify(visibleCharacterGroups(JSON.parse(raw))); }
  };`).runInContext(context);
const api = context.factionTestAPI;

test('character grouping only opens participants selected by the active filters', () => {
  const multi = JSON.stringify({characters:['安比','零号·安比','比利','星徽·比利','11号','伊埃斯']});
  assert.deepEqual(JSON.parse(api.groups(multi,'all')), ['安比','比利','11号','邦布']);
  assert.deepEqual(JSON.parse(api.groups(multi,'狡兔屋')), ['安比','比利']);
  assert.deepEqual(JSON.parse(api.groups(multi,'狡兔屋','安比')), ['安比']);
  assert.deepEqual(JSON.parse(api.groups(multi,'法厄同','邦布')), []);
});

test('actual catalogue filters find matching products and deduplicate base/SP labels', () => {
  const before = JSON.stringify(booths);
  for (const name of ['奥波勒斯小队','妄想天使','狡兔屋']) {
    const results = JSON.parse(api.filter(name));
    assert.ok(results.length > 0, name);
    for (const result of results) {
      const booth = booths.find(b=>b.id===result.id);
      for (const id of result.products) assert.ok(factionsOf(booth.products.find(p=>p.id===id)).includes(normalizeFaction(name)), id);
    }
  }
  const anbyResults = JSON.parse(api.filter('all','安比')).flatMap(result=>{
    const booth=booths.find(b=>b.id===result.id);
    return result.products.map(id=>booth.products.find(p=>p.id===id));
  });
  for (const form of ['安比','零号·安比']) assert.ok(anbyResults.some(p=>p.characters.includes(form)), form);
  assert.ok(booths.flatMap(b=>b.products || []).flatMap(factionsOf).every(name=>name !== '防卫军·白银小队'));
  assert.deepEqual(JSON.parse(api.characters(JSON.stringify({characters:['安比','零号·安比','比利','星徽·比利']}))), ['安比','比利']);
  assert.equal(JSON.parse(api.filter('all')).length, booths.length);
  assert.equal(JSON.stringify(booths), before, 'filtering must not rewrite source IDs, names, prices or images');
});

test('actual catalogue search recognizes faction names and aliases without character names in titles', () => {
  const raw=JSON.stringify({id:'example',name:'测试摊',number:'Z01',products:[{id:'p',name:'挂件',category:'挂件',characters:['11号'],acquisition:'sale'}]});
  for (const query of ['奥波勒斯小队','aobolesi','AOBOLESI小队','Obol Squad']) assert.ok(api.search(raw,query),query);
  assert.ok(!api.search(raw,'妄想天使'));
});

test('offline version contains the same faction and person identity behavior', async () => {
  const html=await readFile(new URL('../minitool/index.html',import.meta.url),'utf8');
  const source=html.match(/<script>\s*([\s\S]+?)<\/script>/)?.[1];
  assert.ok(source);
  new Script(source);
  assert.match(source,/function matchesFactionCharacter/);
  assert.match(source,/function officialFactionsForCharacters/);
  assert.match(source,/function characterIdentityFor/);
  assert.match(html,/id="faction-filter"/);
  assert.match(html,/for="faction-filter">所属阵营/);
  assert.doesNotMatch(source,/^import\s/m);
});

test('only agent attribute affiliations appear and other participants remain filterable', () => {
  assert.deepEqual(factionDefinitions.find(f=>f.name==='罗斯凯利法').members,['挽昼','艾尔妲','林德薇恩','德蕾琪娜']);
  assert.deepEqual(factionsOf({characters:['哲','铃'],factions:['法厄同']}),['其他']);
  const mixed={characters:['丽娜','红豆']};
  assert.deepEqual(factionsOf(mixed),['维多利亚家政','其他']);
  assert.ok(matchesFactionCharacter(mixed,'其他','红豆'));
  assert.ok(!matchesFactionCharacter(mixed,'其他','丽娜'));
});
