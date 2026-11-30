import { readFile, writeFile, readdir } from 'node:fs/promises';
import { booths, eventInfo } from '../dist/data.js';
import { applyRoleRereview } from './apply-role-rereview.mjs';
import { applySaleUnitReview } from './apply-sale-unit-review.mjs';
import { productNoteText } from '../dist/product-notes.js';
import { applyProductNames, recordProductNameCorrections } from './apply-product-names.mjs';
const root=new URL('../',import.meta.url);
const roles=await applyRoleRereview(booths);
const changed=await applySaleUnitReview(booths);
const nameChanges=applyProductNames(booths);
for(const entry of nameChanges) changed.add(entry.id);
await recordProductNameCorrections(booths,nameChanges);
for(const region of ['ab','cd']) {
  const report=JSON.parse(await readFile(new URL(`evidence/role-rereview-${region}-20261126.json`,root),'utf8'));
  for(const entry of report.reviews) changed.add(entry.id || entry.reviewedId);
}
const products=booths.flatMap(b=>b.products), byId=new Map(products.map(p=>[p.id,p]));

// Keep the reviewed source catalogues in sync; the import overlays also ensure
// future transcription regeneration cannot restore the incorrect splitting.
for(const directory of await readdir(new URL('evidence/',root),{withFileTypes:true})) {
  if(!directory.isDirectory()) continue;
  const folder=new URL(`evidence/${directory.name}/`,root);
  const names=(await readdir(folder)).filter(name=>/^catalogue(?:-\d-\d)?\.json$/.test(name)).sort();
  if(!names.length) continue;
  const entries=await Promise.all(names.map(async name=>({name,data:JSON.parse(await readFile(new URL(name,folder),'utf8'))})));
  const known=new Set(entries.flatMap(entry=>(entry.data.products || []).map(p=>p.id)));
  for(const entry of entries) {
    let updated=false;
    entry.data.products=(entry.data.products || []).map(product=>{
      if(!changed.has(product.id)) return product;
      updated=true;
      return {...byId.get(product.id)};
    });
    if(entry===entries[0]) for(const product of products.filter(p=>changed.has(p.id)&&p.sourceKey===directory.name&&!known.has(p.id)&&p.saleUnit==='set')) {
      entry.data.products.push({...product}); updated=true;
    }
    if(updated) await writeFile(new URL(entry.name,folder),JSON.stringify(entry.data,null,2)+'\n');
  }
}
await writeFile(new URL('dist/data.js',root),'// 公开摊宣目录；商品名按已核实角色与作者系列整理。\nexport const eventInfo = '+JSON.stringify(eventInfo,null,2)+';\n\nexport const booths = '+JSON.stringify(booths,null,2)+';\n');
const visible=products.filter(p=>!p.parentProductId);
const summary={date:'2026-11-26',roles,booths:booths.length,visibleProducts:visible.length,componentOptions:products.length-visible.length,images:products.filter(p=>p.image).length,withoutImage:products.filter(p=>!p.image).length,productNamesNormalized:nameChanges.length,identification:visible.reduce((a,p)=>{const status=p.characterIdentification || ((p.characters?.length || p.optionsCharacters?.length)?'previously-tagged':'unconfirmed');a[status]=(a[status]||0)+1;return a;},{}),priceCurrencyCorrection:'14 B02 items use stated Denny prices as CNY',setGroupsCorrected:10};
await writeFile(new URL('evidence/catalogue-review-summary-20261126.json',root),JSON.stringify(summary,null,2)+'\n');
await writeFile(new URL('evidence/product-note-display-review-20261126.json',root),JSON.stringify(products.filter(p=>(p.note||'')!==productNoteText(p)).map(p=>({id:p.id,source:p.note,display:productNoteText(p)})),null,2)+'\n');
console.log(JSON.stringify(summary));
