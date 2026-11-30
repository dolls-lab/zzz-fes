// 从已逐图核对的转录整理 D09；保持既有摊位与赠品 ID，避免影响本地心愿。
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { eventInfo, booths } from '../dist/data.js';
import { applyProductNames, recordProductNameCorrections } from './apply-product-names.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8').then(JSON.parse);
// Check the actual small files, dimensions and lossless pixel correspondence.
// Run crop-d09-products.py first when the reviewed crop coordinates change.
execFileSync('python3', [fileURLToPath(new URL('scripts/crop-d09-products.py', root)), '--verify'], {encoding: 'utf8'});
const [page2, page3, imagesManifest] = await Promise.all([
  read('evidence/d09/menu-2-transcription.json'),
  read('evidence/d09/menu-3-4-transcription.json'),
  read('evidence/d09/products-manifest.json'),
]);
const page2Types = ['明信片', '明信片', '卡片', '徽章', '日历', '生活用品', '色纸', '套装', '卡片', '生活用品'];
const page2Ids = ['freeze-frame-postcards', 'remember-light-postcards', 'remiel-feather-card', 'coffin-badges', '2027-calendar', 'coaster', 'angels-shikishi', 'angels-badge-card-set', 'perois-belle-ticket', 'eous-luggage-tag'];
const page3Types = ['挂件', '生活用品', '摆件', '徽章', '明信片', '生活用品', '抱枕', '摆件', '徽章', '手偶'];
const sale = [];
page2.products.forEach((p, index) => {
  const variants = p.variants?.length ? p.variants : [null];
  variants.forEach((variant, vi) => sale.push({
    id: `${page2Ids[index]}${variant ? `-${vi + 1}` : ''}`,
    name: p.name + (variant ? ` · ${variant}` : ''),
    category: page2Types[index], acquisition: 'sale',
    characters: variant ? [variant.replace(/款$/, '')] : (p.characters || []),
    price: p.price, unit: p.unit,
    note: [p.detail, '据正式摊宣图2标价；实际售卖产品以现场展示为主。'].filter(Boolean).join('；'),
    groupId: page2Ids[index], sourceImage: 2,
  }));
});
page3.products.forEach((p, index) => {
  const variants = p.variants.length ? p.variants : [null];
  variants.forEach((variant, vi) => sale.push({
    id: `${p.id}${variant ? `-${vi + 1}` : ''}`,
    name: p.title + (variant ? ` · ${variant.name}` : ''),
    category: page3Types[index], acquisition: 'sale',
    characters: variant ? [variant.character || variant.characterLabelInTitle].filter(Boolean) : (p.explicitCharacters || []),
    price: p.price, unit: p.unit,
    note: '据正式摊宣图3标价；实际售卖产品以现场展示为主。',
    groupId: p.id, sourceImage: 3,
  }));
});
const gifts = [
  { id: '2026-kv-poster', name: '2026生日会 KV 海报', category: '海报', note: '购物满100元：海报1张＋圆角方卡1张。满150元档另含角色棋子立牌印章1个。满赠赠完即止，原图未说明可循环叠加。' },
  { id: 'countdown-card', name: '倒计时圆角方卡', category: '卡片', note: '购物满100元：海报1张＋圆角方卡1张。满150元档另含角色棋子立牌印章1个。满赠赠完即止。' },
  { id: 'character-stamp', name: '角色棋子立牌印章', category: '印章', note: '购物满150元：海报1张＋圆角方卡1张＋棋子立牌印章1个，满赠赠完即止。展示4种图案，未说明随机或自选。' },
  { id: 'movie-card', name: '随机款式电影花絮卡', category: '卡片', note: '拍摄3张摊位及周边返图发布在任一社交平台，关注并@邦布帮，赠随机款式电影花絮卡1份；每人限一次。原图没有写购买门槛。' },
].map(p => ({ ...p, acquisition: 'gift', price: null, unit: '', characters: [], sourceImage: 4 }));
if (sale.length !== 44 || gifts.length !== 4) throw new Error('与视觉核对的44个售卖选项＋4种赠品数量不符');
const booth = booths.find(b => b.id === 'zzz-fes-2026-hangzhou-d09-bangbubang-kkomda');
if (!booth) throw new Error('D09摊位不存在；停止写入');
const sourceUrl = 'https://www.xiaohongshu.com/explore/6afd32aa000000002b0182ac?xsec_token=ABuZ6pRNiy--a04FXEmayWZ1p3S1aM4WkczERp8K4uopU=&xsec_source=pc_user';
const allProducts = [...sale, ...gifts];
if (!Array.isArray(imagesManifest) || imagesManifest.length !== allProducts.length) throw new Error('商品图片清单与48条制品记录未完全对应');
const images = new Map(imagesManifest.map(record => [record.productId, record]));
if (images.size !== allProducts.length) throw new Error('商品图片清单存在重复ID');
for (const product of allProducts) {
  const image = images.get(product.id);
  if (!image) throw new Error(`商品缺少独立小图：${product.id}`);
  const expectedOutput = `dist/assets/d09/products/${product.id}.webp`;
  const expectedPoster = `assets/d09/menu-${product.sourceImage}.webp`;
  if (image.output !== expectedOutput || image.sourcePoster !== expectedPoster || image.source !== `evidence/d09/menu-${product.sourceImage}.webp`) throw new Error(`商品图片路径或来源不符：${product.id}`);
  if (!Number.isInteger(image.dimensions?.width) || !Number.isInteger(image.dimensions?.height) || image.dimensions.width <= 0 || image.dimensions.height <= 0) throw new Error(`商品小图尺寸无效：${product.id}`);
  product.image = {
    src: expectedOutput.slice('dist/'.length),
    alt: `${product.name} · 摊宣商品图`,
    sourceWidth: image.dimensions.width,
    sourceHeight: image.dimensions.height,
    sourcePoster: image.sourcePoster,
  };
}
await mkdir(new URL('dist/assets/d09/', root), {recursive: true});
await Promise.all([1, 2, 3, 4].map(n => copyFile(new URL(`evidence/d09/menu-${n}.webp`, root), new URL(`dist/assets/d09/menu-${n}.webp`, root))));
Object.assign(booth, {
  creator: { name: '邦布帮', xhsId: '9855319759', profileUrl: 'https://www.xiaohongshu.com/user/profile/6551d9ff000000000202a20c' },
  xhsNote: { title: '邦布帮「绝区零 2026 FES」 参展来袭！', authorName: '邦布帮', noteId: '6afd32aa000000002b0182ac', url: sourceUrl, status: '已通过内置浏览器核对作者主页、笔记正文及4张原图（2026-11-25）' },
  sourceUrl,
  announcementUrl: 'https://www.xiaohongshu.com/discovery/item/6af2eb4b000000002501ea52?source=webshare&xhsshare=pc_web&xsec_token=AB0VLh0bHJaIq7-TL-TeUD_LUiJOPoHWDVLRx1H8efdKk=&xsec_source=pc_share',
  verifiedAt: '2026-11-25', verification: 'verified',
  description: '已核对摊主小红书正式摊宣、4张原图及作者主页：2026年11月27–29日，杭州大会展中心4号馆同人区D09，邦布帮 & KKOMDA。两张商品图共20组，按明确款式拆成44个售卖选项；另列4种活动赠品。类型为整理分类，名称、款式和价格按图转录；实际售卖产品以现场展示为主。',
  tags: ['小红书原帖已核对', '4号馆', '20组商品', '44个售卖选项', '满赠活动'],
  products: allProducts,
  posterImages: [1, 2, 3, 4].map(n => ({src:`assets/d09/menu-${n}.webp`, alt:`D09正式摊宣第${n}页`, sourceUrl})),
});
await recordProductNameCorrections(booths, applyProductNames(booths));
await writeFile(new URL('dist/data.js', root), '// 公开摊宣目录；核验状态逐条记录，未知字段不作猜测。\nexport const eventInfo = ' + JSON.stringify(eventInfo, null, 2) + ';\n\nexport const booths = ' + JSON.stringify(booths, null, 2) + ';\n');
console.log('D09已更新：20组商品、44个售卖选项、4种赠品，全部48条均使用独立WebP小图，原摊宣保留。');
