import {readFile,writeFile,readdir} from 'node:fs/promises';
import {booths} from '../dist/data.js';
const root=new URL('../',import.meta.url);
const state=JSON.parse(await readFile(new URL('evidence/collection-state.json',root),'utf8'));
const directories=(await readdir(new URL('evidence/',root),{withFileTypes:true})).filter(d=>d.isDirectory());
const sources=[];
for(const directory of directories){
  let source;
  try{source=JSON.parse(await readFile(new URL(`evidence/${directory.name}/source.json`,root),'utf8'));}catch{continue;}
  const files=await readdir(new URL(`evidence/${directory.name}/`,root));
  const catalogued=files.some(f=>/^catalogue(?:-\d-\d)?\.json$/.test(f));
  sources.push({...source,folder:directory.name,catalogued,savedImages:files.filter(f=>/^menu-\d+\.webp$/.test(f)).length});
}
const canonical=url=>(url||'').split('?')[0];
for(const entry of state.queue){
  for(const creator of entry.creators){
    const matches=sources.filter(s=>s.boothNumber===entry.boothNumber && canonical(s.profileUrl)===canonical(creator.profileUrl)&&creator.profileUrl);
    const published=sources.filter(s=>s.boothNumber===entry.boothNumber && (s.creators||[]).some(c=>c.profileUrl && canonical(c.profileUrl)===canonical(creator.profileUrl)));
    if(!matches.length && !published.length)continue;
    const identity=matches.find(s=>s.xhsId) || published.flatMap(s=>s.creators||[]).find(c=>canonical(c.profileUrl)===canonical(creator.profileUrl));
    if(identity)creator.xhsId=identity.xhsId;
    const announcements=[...matches,...published];
    creator.originalAnnouncements=announcements.map(s=>({url:s.url,title:s.title,folder:s.folder,savedImages:s.savedImages,catalogued:s.catalogued}));
    creator.originalAnnouncementUrl=announcements[0].url;
    creator.status=announcements.some(s=>s.catalogued)?'catalogued_sources':announcements.some(s=>s.savedImages)?'originals_saved':'primary_note_read';
    creator.associationStatus='primary_source_read';
  }
  const booth=booths.find(b=>b.number===entry.boothNumber&&b.verification==='verified');
  const namedBooth=booths.find(b=>b.number===entry.boothNumber);
  if(namedBooth?.boothNameSource)entry.officialBoothName=namedBooth.name;
  if(booth){entry.status=booth.products.length?'partially_catalogued':'booth_confirmed_menu_pending';entry.displayName=booth.name;entry.products=booth.products.length;}
  else if(entry.creators.some(c=>c.status==='originals_saved'))entry.status='originals_saved';
}
const counts={};
for(const q of state.queue)for(const c of q.creators)counts[c.status]=(counts[c.status]||0)+1;
state.progress={boothSlots:state.queue.length,creatorLeads:state.queue.reduce((n,q)=>n+q.creators.length,0),profileLinks:state.queue.reduce((n,q)=>n+q.creators.filter(c=>c.profileUrl).length,0),cataloguedBooths:booths.filter(b=>b.verification==='verified'&&b.products.length).length,sourceFolders:sources.length,originalImages:sources.reduce((n,s)=>n+s.savedImages,0),creatorStatuses:counts};
state.updatedDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
await writeFile(new URL('evidence/collection-state.json',root),JSON.stringify(state,null,2));
await writeFile(new URL('evidence/source-inventory.json',root),JSON.stringify(sources.map(({images,body,...s})=>s),null,2));
console.log(JSON.stringify(state.progress));
