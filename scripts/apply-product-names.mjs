import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { productDisplayName } from '../dist/product-names.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const PRODUCT_NAME_REVIEW = 'evidence/product-name-corrections-20261126.json';
const dump = value => JSON.stringify(value, null, 2) + '\n';

function correctionReason(product, oldName, newName) {
  const reasons = [];
  if (/^a09-xm-(?:bookmark-\d+|brick-\d+|shikishi-(?:\d+|e))$|^b05-tn-bed-(?:badge|card|mahjong)[01]$/.test(product.id)) {
    reasons.push('已查看原菜单，字母或数字是作者真实款式编号：保留编号，并补充本条已确认的中文角色。');
  }
  if (/^b05-tn-secret-\d+$|^b05-55-click[0-3]$|^a09-xm-resin-[01]$/.test(product.id)) {
    reasons.push('已查看原菜单，此处数字或字母是整理时添加的定位编号：改用本条已确认角色，未识别款仍待确认。仅按商品 ID 处理，不把真实角色11号当编号。');
  }
  if (/^a06-maomaotou-p6-all-(?:17|18)-(?:stand|badge|card)$/.test(product.id)) {
    reasons.push('按复核后的相邻两款图片纠正简与赛斯的转录错位，仅限这六个商品 ID。');
  }
  if (/原图|图示|(?:人物|邦布)?款\s*\d|[· ]\d+款|待确认|待核|[发衣衫瞳眸].*(?:角色|款)|[上中下]排/.test(oldName)) {
    reasons.push(/角色待确认|没认出来/.test(newName)
      ? '删除整理时添加的编号或外观占位；缺少可靠角色的商品仍标记没认出来，不借用随机选项池。'
      : '用本条已有图像核对角色替换整理时添加的编号或外观占位，保留系列、品类、尺寸及售卖限制。');
  }
  if (/[a-z]/i.test(oldName) && oldName !== newName) {
    reasons.push(/KRAMPIS|KRAMPUS|Sariel|Johiel|Remiel|Rosemary/i.test(oldName)
      ? '有歧义的英文企划字样保持原文，附上本条已确认的中文角色；不视作全局人名翻译。'
      : '已核实的英文角色名使用中文，其他英文系列、工艺及原有命名保留。');
  }
  return reasons.length ? reasons : ['统一已核实商品名称，保留作者已命名的系列与品类。'];
}

// Mutate name and an alt that is exactly the same title; preserve image coordinates / paths.
// Call after character and sale-unit reviews during imports.
export function applyProductNames(booths) {
  const changes = [];
  const ids = new Set();
  for (const booth of booths) for (const product of booth.products || []) {
    if (ids.has(product.id)) throw new Error(`Duplicate product ID: ${product.id}`);
    ids.add(product.id);
    const oldName = product.name;
    const newName = productDisplayName(product);
    if (newName === oldName) continue;
    if (!newName || productDisplayName({ ...product, name: newName }) !== newName) {
      throw new Error(`Non-idempotent product name: ${product.id}`);
    }
    changes.push({
      id: product.id, boothNumber: booth.number, sourceKey: product.sourceKey || '',
      oldName, newName, reasons: correctionReason(product, oldName, newName),
      characters: [...(product.characters || [])],
      basis: product.characterReviewEvidence || {
        type: 'existing-image-reviewed-character-tags',
        image: product.image?.src || '', sourcePoster: product.image?.sourcePoster || '',
      },
      imageAltUpdated: Boolean(product.image && product.image.alt === oldName),
    });
    if (product.image && product.image.alt === oldName) product.image.alt = newName;
    product.name = newName;
  }
  return changes;
}

async function readIfExists(file) {
  try { return await readFile(file, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function writeChanged(file, before, after) {
  if (before === after) return false;
  if (await readIfExists(file) !== before) throw new Error(`File changed during naming review: ${file}`);
  await writeFile(file, after);
  return true;
}

// Keep the audit outside the app and preserve the first old name across repeated runs.
export async function recordProductNameCorrections(booths, changes, workspaceRoot = ROOT) {
  const auditPath = path.join(workspaceRoot, PRODUCT_NAME_REVIEW);
  const auditBefore = await readIfExists(auditPath);
  const audit = auditBefore ? JSON.parse(auditBefore) : {
    date: '2026-11-26',
    policy: '按已有图像核对角色更新商品名；保留作者系列词、品类、尺寸、价格单位和套组/随机限制。编号不作为认人依据。',
    preserved: '未证明是人名的英文企划字样、真实服装/表情差异、原作者商品代码及套组数量不擅改；不确定角色继续待确认。',
    reviews: [],
  };
  const reviews = new Map(audit.reviews.map(entry => [entry.id, entry]));
  for (const change of changes) {
    const previous = reviews.get(change.id);
    if (!previous) reviews.set(change.id, { ...change, evidenceFiles: [] });
    else if (previous.newName !== change.newName) {
      previous.revisions ||= [];
      previous.revisions.push({ oldName: change.oldName, newName: change.newName, reasons: change.reasons });
      previous.newName = change.newName;
      previous.characters = change.characters;
      previous.basis = change.basis;
    }
  }
  const products = new Map(booths.flatMap(booth => booth.products || []).map(product => [product.id, product]));
  const plans = [];
  let evidenceNamesChanged = 0;
  const folders = (await readdir(path.join(workspaceRoot, 'evidence'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  for (const folder of folders) {
    const files = (await readdir(path.join(workspaceRoot, 'evidence', folder)))
      .filter(file => /^catalogue(?:-\d-\d)?\.json$/.test(file)).sort();
    for (const file of files) {
      const relative = `evidence/${folder}/${file}`;
      const filename = path.join(workspaceRoot, relative);
      const before = await readFile(filename, 'utf8');
      const catalogue = JSON.parse(before);
      let updated = false;
      for (const section of ['products', 'activities']) for (const source of catalogue[section] || []) {
        const review = reviews.get(source.id), product = products.get(source.id);
        if (!review || !product) continue;
        if (product.name !== review.newName) throw new Error(`Reviewed name differs from catalogue: ${source.id}`);
        review.evidenceFiles ||= [];
        if (!review.evidenceFiles.includes(relative)) review.evidenceFiles.push(relative);
        const field = section === 'activities' && !Object.hasOwn(source, 'name') ? 'title' : 'name';
        if (source[field] === product.name) continue;
        review.evidenceOriginalNames ||= [];
        if (!review.evidenceOriginalNames.some(entry => entry.file === relative && entry.name === source[field])) {
          review.evidenceOriginalNames.push({ file: relative, name: source[field], imageAltUpdated: Boolean(source.image && source.image.alt === source[field]) });
        }
        if (source.image && source.image.alt === source[field]) source.image.alt = product.name;
        source[field] = product.name;
        updated = true;
        evidenceNamesChanged++;
      }
      if (updated) plans.push({ filename, before, after: dump(catalogue) });
    }
  }
  audit.reviews = [...reviews.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
  for (const entry of audit.reviews) entry.evidenceFiles.sort();
  // Record old names before applying any file edits; reruns recover interrupted synchronization.
  const auditChanged = await writeChanged(auditPath, auditBefore, dump(audit));
  for (const plan of plans) await writeChanged(plan.filename, plan.before, plan.after);
  return { reviewed: audit.reviews.length, evidenceFilesChanged: plans.length, evidenceNamesChanged, auditChanged };
}

export async function persistProductNames(workspaceRoot = ROOT) {
  const dataPath = path.join(workspaceRoot, 'dist/data.js');
  const before = await readFile(dataPath, 'utf8');
  const marker = 'export const booths = ';
  const offset = before.indexOf(marker);
  if (offset < 0) throw new Error('Missing booths declaration');
  const booths = JSON.parse(before.slice(offset + marker.length).trim().replace(/;$/, ''));
  const changes = applyProductNames(booths);
  const evidence = await recordProductNameCorrections(booths, changes, workspaceRoot);
  const after = changes.length
    ? before.slice(0, offset + marker.length).replace(/^\/\/[^\n]*/, '// 公开摊宣目录；商品名按已核实角色与作者系列整理。') + JSON.stringify(booths, null, 2) + ';\n'
    : before;
  const dataChanged = await writeChanged(dataPath, before, after);
  return { namesChanged: changes.length, ...evidence, dataChanged };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(JSON.stringify(await persistProductNames()));
}
