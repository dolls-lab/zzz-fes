import { readFile } from 'node:fs/promises';
import { normalizeCharacters } from '../dist/characters.js';

export async function applyRoleRereview(booths) {
  const products=new Map(booths.flatMap(booth=>booth.products).map(product=>[product.id,product]));
  let changed=0, reviewed=0;
  for (const region of ['ab','cd']) {
    const file=`evidence/role-rereview-${region}-20261126.json`;
    const review=JSON.parse(await readFile(new URL(`../${file}`,import.meta.url),'utf8'));
    for (const entry of review.reviews) {
      const id=entry.id || entry.reviewedId;
      const product=products.get(id);
      if (!product) throw new Error(`Missing reviewed product: ${id}`);
      const characters=normalizeCharacters(entry.newCharacters);
      if (JSON.stringify(product.characters)!==JSON.stringify(characters)) changed++;
      const optionsMode=entry.roleScope==='random-pool' ? 'random' : entry.roleScope==='offered-choices' ? 'choose' : null;
      if(optionsMode) {
        product.characters=[];
        product.optionsCharacters=characters;
        product.optionsMode=optionsMode;
      } else product.characters=characters;
      product.characterIdentification=['non-character','no-character-image'].includes(entry.status) ? 'not-applicable' : entry.status==='not-shown' ? 'not-shown' : entry.status==='partial' ? 'partial' : ['confirmed','confirmed-selectable'].includes(entry.status) ? 'confirmed' : 'unconfirmed';
      product.characterReviewEvidence={file,id};
      reviewed++;
    }
  }
  return {reviewed,changed};
}
