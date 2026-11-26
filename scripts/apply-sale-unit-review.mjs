import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));

// Source records and their IDs remain available for old local preferences.
// Only confirmed whole-set relationships change the purchase catalogue.
export async function applySaleUnitReview(booths) {
  const review = JSON.parse(await readFile(path.join(root, 'evidence/set-sales-rereview-20261126.json'), 'utf8'));
  const affected = new Set();
  for (const group of review.mergeGroups.filter(group => group.confidence === 'high')) {
    const booth = booths.find(booth => booth.products.some(product => product.id === group.componentIds[0]));
    if (!booth) throw new Error(`Missing set source: ${group.groupId}`);
    const components = group.componentIds.map(id => {
      const product = booth.products.find(product => product.id === id);
      if (!product) throw new Error(`Missing component: ${id}`);
      return product;
    });
    let parent = booth.products.find(product => product.id === group.keepOrCreateId);
    if (!parent) {
      if (group.existingParent) throw new Error(`Missing set: ${group.keepOrCreateId}`);
      const first = components[0], [x,y,right,bottom] = group.recommendedCropXYXY;
      parent = {
        id:group.keepOrCreateId, name:group.name, category:'套组', acquisition:'sale',
        characters:[...group.characters], price:group.price, priceCurrency:group.currency, unit:group.unit,
        creatorName:first.creatorName, sourceKey:first.sourceKey, sourceUrl:first.sourceUrl,
        sourceImage:first.sourceImage, note:'',
        image:{src:`assets/${first.sourceKey}/products/${group.keepOrCreateId}.webp`,alt:group.name,sourceWidth:right-x,sourceHeight:bottom-y,sourcePoster:group.sourcePoster},
      };
      booth.products.push(parent);
    }
    parent.saleUnit = 'set';
    parent.componentIds = [...group.componentIds];
    parent.saleUnitEvidence = {file:'evidence/set-sales-rereview-20261126.json',groupId:group.groupId};
    if (group.groupId === 'c09-film') {
      parent.characters = [];
      parent.optionsCharacters = [...new Set(components.flatMap(product => product.characters || []))];
      parent.selectionCount = 5;
      parent.note = '外壳约8×7cm；每套自选5粒。';
    } else {
      parent.characters = [...new Set([...group.characters,...components.flatMap(product => product.characters || [])])];
    }
    affected.add(parent.id);
    for (const product of components) {
      if (!product.parentProductId) {
        product.sourcePrice = product.price;
        if (product.priceLabel) product.sourcePriceLabel = product.priceLabel;
      }
      product.parentProductId = parent.id;
      product.saleUnit = 'component';
      product.price = null;
      delete product.priceLabel;
      affected.add(product.id);
    }
  }
  return affected;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { booths, eventInfo } = await import('../dist/data.js');
  const affected = await applySaleUnitReview(booths);
  await writeFile(path.join(root,'dist/data.js'), '// 公开摊宣目录；商品原名与角色标签分别保留。\nexport const eventInfo = '+JSON.stringify(eventInfo,null,2)+';\n\nexport const booths = '+JSON.stringify(booths,null,2)+';\n');
  console.log(JSON.stringify({affected:affected.size, visible:booths.flatMap(booth=>booth.products).filter(product=>!product.parentProductId).length}));
}
