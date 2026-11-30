// Merge reviewed transcriptions without changing existing booth or wish-list IDs.
import { readFile, writeFile, readdir, access, copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { booths, eventInfo } from '../dist/data.js';
import { normalizeCharacters } from '../dist/characters.js';
import { applyRoleRereview } from './apply-role-rereview.mjs';
import { applySaleUnitReview } from './apply-sale-unit-review.mjs';
import { applyProductNames, recordProductNameCorrections } from './apply-product-names.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = async name => JSON.parse(await readFile(path.join(root, name), 'utf8'));
const excluded = new Set(process.argv.slice(2).filter(a=>a.startsWith('--exclude=')).map(a=>a.slice(10)));
const folders = (await readdir(path.join(root, 'evidence'), {withFileTypes:true})).filter(d => d.isDirectory() && !excluded.has(d.name)).map(d => d.name);
const merged = [];
for (const folder of folders) {
  const files = (await readdir(path.join(root, 'evidence', folder))).filter(name => /^catalogue(?:-\d-\d)?\.json$/.test(name)).sort();
  if (!files.length) continue;
  const source = await read(`evidence/${folder}/source.json`);
  const catalogues = await Promise.all(files.map(file => read(`evidence/${folder}/${file}`)));
  const facts = catalogues[0].boothFacts;
  const number = facts.number || source.boothNumber;
  if (!/^[ABCD]0[1-9]$/.test(number)) throw new Error(`Invalid booth number: ${folder}`);
  const products = catalogues.flatMap(c => [...c.products, ...(c.activities || []).map(a => ({id:a.id,name:a.title,category:'活动',acquisition:'gift',characters:[],price:null,unit:'',note:[a.condition,a.note].filter(Boolean).join('；'),sourceImage:a.sourceImage,image:a.image}))]);
  if (new Set(products.map(p => p.id)).size !== products.length) throw new Error(`Duplicate product IDs: ${folder}`);
  for (const product of products) {
    if (product.image === null) delete product.image;
    if (product.image && /问号占位|只有.*问号|仅展示问号/.test(product.note || '')) product.imageStatus = 'placeholder';
    if (!product.name || !product.category || !['sale','gift','free','unknown'].includes(product.acquisition)) throw new Error(`Incomplete product: ${product.id}`);
    if (product.image) {
      if (product.image.crop || !product.image.src.startsWith(`assets/${folder}/products/`)) throw new Error(`Expected independent product image: ${product.id}`);
      await access(path.join(root, 'dist', product.image.src));
      await access(path.join(root, 'dist', product.image.sourcePoster));
    }
    product.sourceKey = folder;
    product.sourceUrl ||= source.url;
    product.creatorName ||= source.author;
  }
  let booth = booths.find(b => b.number === number);
  if (!booth) {
    booth = {id:`zzz-fes-2026-hangzhou-${number.toLowerCase()}`,event:eventInfo.status,area:number[0],number,products:[],posterImages:[]};
    booths.push(booth);
  }
  const creator = {name:source.author, xhsId:source.xhsId || facts.creator?.xhsId || '', profileUrl:source.profileUrl || facts.creator?.profileUrl || ''};
  booth.creators ||= [booth.creator].filter(Boolean);
  const upsertCreator = entry => {
    const index = booth.creators.findIndex(c => (entry.profileUrl && c.profileUrl?.split('?')[0] === entry.profileUrl.split('?')[0]) || c.name.toLowerCase() === entry.name.toLowerCase());
    if (index < 0) booth.creators.push(entry); else booth.creators[index] = {...booth.creators[index],...entry};
  };
  upsertCreator(creator);
  for (const extra of source.creators || []) upsertCreator(extra);
  for (const name of new Set(products.map(p=>p.creatorName))) {
    if (!booth.creators.some(c=>c.name.toLowerCase()===name.toLowerCase())) upsertCreator({name,xhsId:'',profileUrl:'',role:'原帖署名作者，个人账号待核'});
  }
  booth.creator ||= creator;
  if (booth.creator.name === creator.name) booth.creator = creator;
  booth.name = (number === 'D09' ? booth.name : facts.name || source.boothName || booth.name || source.author);
  if (!booth.sourceUrl || booth.verification !== 'verified' || (booth.creator.name === creator.name && products.length)) booth.sourceUrl = source.url;
  if (!booth.xhsNote || booth.verification !== 'verified' || (booth.xhsNote.authorName === creator.name && products.length)) booth.xhsNote = {title:source.title,authorName:source.author,noteId:source.noteId,url:source.url};
  delete booth.xhsNote.status;
  booth.sources ||= [];
  booth.sources = booth.sources.filter(s => s.key !== folder);
  booth.sources.push({key:folder,title:source.title,url:source.url,authorName:source.author,creator,checkedAt:source.checkedAt || source.capturedDate,imageCount:source.images.length});
  booth.products = booth.products.filter(p => p.sourceKey !== folder && !products.some(n => n.id === p.id));
  booth.products.push(...products);
  booth.posterImages = (booth.posterImages || []).filter(p => !p.src.startsWith(`assets/${folder}/`));
  await mkdir(path.join(root, 'dist/assets', folder), {recursive:true});
  for (let i=1; i<=source.images.length; i++) {
    await copyFile(path.join(root, `evidence/${folder}/menu-${i}.webp`), path.join(root, `dist/assets/${folder}/menu-${i}.webp`));
    booth.posterImages.push({src:`assets/${folder}/menu-${i}.webp`,alt:`${source.author} · 摊宣图 ${i}`,sourceUrl:source.url});
  }
  for (const product of products) {
    if (product.image?.sourcePoster && !booth.posterImages.some(p => p.src === product.image.sourcePoster)) booth.posterImages.push({src:product.image.sourcePoster,alt:`${product.creatorName} · 商品来源原图`,sourceUrl:product.sourceUrl});
  }
  booth.verification = 'verified';
  booth.verifiedAt = source.checkedAt || source.capturedDate;
  booth.event = eventInfo.status;
  const all = booth.products;
  booth.description = all.length ? '' : '商品菜单待补充。';
  booth.tags = [`${all.length} 条制品`, ...(all.length ? [] : ['商品菜单待补'])];
  merged.push({number,source:folder,products:products.length,images:products.filter(p=>p.image).length});
}
// A former B08 lead was a generic placeholder, superseded by the signed menus.
const b08 = booths.find(b=>b.number==='B08');
if (b08?.products.some(p=>p.sourceKey?.startsWith('b08-lvtu-'))) {
  b08.products = b08.products.filter(p=>!(p.id==='shikishi' && !p.sourceKey));
  b08.creators = b08.creators.filter(c=>c.name!=='yuyiosang杰衣' || c.xhsId);
  if (!b08.creator?.profileUrl) b08.creator = b08.creators.find(c=>c.name==='旅涂剧社');
}
const knownIdentities = new Map(booths.flatMap(b=>b.creators||[]).filter(c=>c.xhsId && c.profileUrl).map(c=>[c.name.toLowerCase(),c]));
for (const booth of booths) for (const creator of booth.creators||[]) {
  const known = knownIdentities.get(creator.name.toLowerCase());
  if (known && !creator.xhsId) Object.assign(creator,known);
}
// The official template embedded in a creator's post verifies booth names only.
const map = await read('evidence/official-booth-names.json');
for (const entry of map.booths.filter(e=>e.verified && e.name)) {
  let booth = booths.find(b=>b.number===entry.number);
  if (!booth) {
    booth = {id:`zzz-fes-2026-hangzhou-${entry.number.toLowerCase()}`,number:entry.number,area:entry.number[0],event:eventInfo.status,verification:'unverified',creator:{name:'摊宣账号待核',xhsId:'',profileUrl:''},products:[],posterImages:[],description:'小红书账号与商品菜单待补充。',tags:['账号与菜单待补'],sourceUrl:map.sourceUrl};
    booths.push(booth);
  }
  booth.name = entry.name;
  booth.boothNameSource = {url:map.sourceUrl,image:'assets/c09-noon/menu-2.webp',kind:'creator-attached-event-map'};
}
booths.sort((a,b) => a.number.localeCompare(b.number));
// Apply reviewed identity corrections separately from the literal source transcription.
// Stable IDs and the audit trail remain intact; reviewed name normalization runs last.
const characterAudit = await read('evidence/character-audit.json');
const characterPatches = new Map(characterAudit.productPatches.map(p=>[p.id,p]));
if (characterPatches.size !== characterAudit.productPatches.length) throw new Error('Duplicate character correction ID');
const englishAudit = await read('evidence/character-english-review.json');
const scopedCorrections = new Map();
for (const correction of englishAudit.scopedCorrections || []) for (const id of correction.productIds) {
  if (scopedCorrections.has(id)) throw new Error(`Duplicate scoped character correction: ${id}`);
  scopedCorrections.set(id,correction);
}
const appliedCharacterPatches = new Set();
const appliedScopedCorrections = new Set();
for (const booth of booths) for (const product of booth.products) {
  const literalCharacters = product.sourceCharacters || product.characters || [];
  const patch = characterPatches.get(product.id);
  if (patch) {
    if (patch.boothNumber !== booth.number || !Array.isArray(patch.afterCharacters)) throw new Error(`Invalid character correction: ${product.id}`);
    const current = JSON.stringify(product.characters || []);
    const allowed = [patch.beforeCharacters,patch.afterCharacters,normalizeCharacters(patch.beforeCharacters),normalizeCharacters(patch.afterCharacters)].map(c=>JSON.stringify(c));
    if (!allowed.includes(current)) throw new Error(`Character correction needs re-review after source change: ${product.id}`);
    product.characters = patch.afterCharacters;
    if (patch.afterName) {
      product.sourceName ||= product.name;
      product.name = patch.afterName;
      if (product.image?.alt) product.image.alt = `${patch.afterName} · 原摊宣独立裁图`;
    }
    if (patch.afterNote) {
      product.sourceNote ||= product.note;
      product.note = patch.afterNote;
    }
    product.characterReviewEvidence = {reason:patch.reason,evidence:patch.evidence};
    appliedCharacterPatches.add(product.id);
  }
  const scoped = scopedCorrections.get(product.id);
  if (scoped) {
    if (!product.characters.includes(scoped.from) && !product.characters.includes(scoped.canonical)) throw new Error(`Scoped character correction needs re-review: ${product.id}`);
    product.characters = product.characters.map(c=>c===scoped.from ? scoped.canonical : c);
    product.characterReviewEvidence = {reason:scoped.ambiguity,evidence:scoped.evidence};
    appliedScopedCorrections.add(product.id);
  }
  product.characters = normalizeCharacters(product.characters);
  if (JSON.stringify(literalCharacters) !== JSON.stringify(product.characters)) product.sourceCharacters = literalCharacters;
}
for (const id of characterPatches.keys()) if (!appliedCharacterPatches.has(id)) throw new Error(`Character correction refers to missing product: ${id}`);
for (const id of scopedCorrections.keys()) if (!appliedScopedCorrections.has(id)) throw new Error(`Scoped correction refers to missing product: ${id}`);
await applyRoleRereview(booths);
await applySaleUnitReview(booths);
await recordProductNameCorrections(booths, applyProductNames(booths));
const verified = booths.filter(b=>b.verification === 'verified');
delete eventInfo.coverageNote;
await writeFile(path.join(root,'dist/data.js'), '// 公开摊宣目录；核验状态逐条记录，未知字段不作猜测。\nexport const eventInfo = '+JSON.stringify(eventInfo,null,2)+';\n\nexport const booths = '+JSON.stringify(booths,null,2)+';\n');
await writeFile(path.join(root,'evidence/import-progress.json'),JSON.stringify({checkedAt:eventInfo.lastVerified,merged,verifiedBooths:verified.length,products:verified.reduce((n,b)=>n+b.products.length,0)},null,2));
console.log(JSON.stringify(merged));
