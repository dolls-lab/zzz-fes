import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const sha256 = data => createHash('sha256').update(data).digest('hex');
const crop = execFileSync('python3', ['-c', 'from PIL import Image; import sys; Image.new("RGB",(32,32),(95,132,84)).save(sys.stdout.buffer,"WEBP",quality=76)']);

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'fes-reviewed-crops-'));
  t.after(() => rmSync(root, {recursive:true,force:true}));
  const write = (name, data) => { const target=path.join(root,name);mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,data); };
  const json = (name, data) => write(name, JSON.stringify(data));
  write('package.json', '{"type":"module"}');
  mkdirSync(path.join(root,'scripts'));
  for (const name of ['build-photo-references.py','build-xhs-images.py']) copyFileSync(path.join(project,'scripts',name),path.join(root,'scripts',name));
  write('dist/data.js', 'export const booths=[{id:"b",products:[{id:"p",name:"角色徽章",image:{src:"assets/preview.webp"}}]}];');
  const sourceHash='0'.repeat(64), box=[0,0,32,32], photo='images/local-only.jpg';
  const src=`assets/reference-photos/photo-${sha256(`${sourceHash}:${box.join(',')}`).slice(0,16)}.webp`;
  const refs={'b/p':[{src}]};
  write(`dist/${src}`,crop);
  write('dist/photo-references.js',`export const photoReferences=${JSON.stringify(refs)};`);
  const evidence='evidence/real-photos-20261127';
  json(`${evidence}/sources.json`,[{file:photo,sha256:sourceHash,width:32,height:32}]);
  json(`${evidence}/matches-01-18.json`,{sources:[{file:photo,status:'matched'}],matches:[{boothId:'b',productId:'p',photo,box,evidence:'Fixture matching artwork'}]});
  for (const part of ['19-36','37-54']) json(`${evidence}/matches-${part}.json`,{sources:[],matches:[]});
  json(`${evidence}/review-summary.json`,{webReferences:refs,webHashes:{[src]:sha256(crop)}});
  const run=(...args)=>spawnSync('python3',['-B','scripts/build-photo-references.py','--from-crops',...args],{cwd:root,encoding:'utf8'});
  return {root,src,refs,write,json,run};
}

test('reviewed crops validate and build without the original camera archive',t=>{
  const f=fixture(t);
  const before=readFileSync(path.join(f.root,'dist/photo-references.js'));
  assert.equal(existsSync(path.join(f.root,'images')),false);
  const web=f.run('--web-only');
  assert.equal(web.status,0,web.stderr);
  assert.equal(JSON.parse(web.stdout).uniqueCrops,1);
  assert.deepEqual(readFileSync(path.join(f.root,'dist/photo-references.js')),before);
  const packed=f.run('--budget','100000','--max-atlases','2');
  assert.equal(packed.status,0,packed.stderr);
  const report=JSON.parse(readFileSync(path.join(f.root,'test-results/photo-reference-build-report.json'),'utf8'));
  assert.equal(report.inputMode,'reviewed-crops');
  assert.equal(report.originalPhotoHashesVerified,false);
  assert.equal(report.sourcePhotosUnchanged,null);
  assert.equal(report.webHashes[f.src],sha256(crop));
  assert.equal(report.uniqueCrops,1);
  assert.deepEqual(report.packedReferences['b/p'],[report.manifest[f.src]]);
  assert.ok(existsSync(path.join(f.root,'xhs-upload',report.manifest[f.src].src)));
  assert.deepEqual(readFileSync(path.join(f.root,'dist',f.src)),crop);
  assert.equal(existsSync(path.join(f.root,'images')),false);
});

test('crop-only builds reject a changed published product mapping',t=>{
  const f=fixture(t);
  f.write('dist/photo-references.js',`export const photoReferences=${JSON.stringify({'other/product':f.refs['b/p']})};`);
  const result=f.run('--web-only');
  assert.notEqual(result.status,0);assert.match(result.stderr,/mapping differs from reviewed/);
});

test('crop-only builds reject missing or changed reviewed assets before touching output',t=>{
  const f=fixture(t);
  f.write('xhs-upload/assets/reference-photos/photo-atlas-001.webp','previous-output');
  f.write(`dist/${f.src}`,Buffer.concat([crop,Buffer.from('changed')]));
  let result=f.run();
  assert.notEqual(result.status,0);assert.match(result.stderr,/Reviewed crop changed/);
  rmSync(path.join(f.root,'dist',f.src));
  result=f.run();
  assert.notEqual(result.status,0);assert.match(result.stderr,/Missing or redirected reviewed crop/);
  assert.equal(readFileSync(path.join(f.root,'xhs-upload/assets/reference-photos/photo-atlas-001.webp'),'utf8'),'previous-output');
});

test('crop-only builds reject review hashes that omit referenced images',t=>{
  const f=fixture(t);
  f.json('evidence/real-photos-20261127/review-summary.json',{webReferences:f.refs,webHashes:{}});
  const result=f.run('--web-only');
  assert.notEqual(result.status,0);assert.match(result.stderr,/hashes do not cover the exact reference mapping/);
});
