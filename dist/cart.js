import { normalizeCharacter, normalizeCharacters } from './characters.js?v=20261126-catalogue-review';
// Pure local shopping calculations. Currency uses integer cents; no network calls.
const CART_KEY = /^[a-zA-Z0-9_-]{1,100}\/[a-zA-Z0-9_-]{1,100}$/;
const ownObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
export function normalizeCart(value = {}) {
  if (!ownObject(value) || Object.keys(value).length > 10000) throw new Error('购物清单格式不正确或条目过多');
  const result = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!CART_KEY.test(key) || !ownObject(entry) || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 999) throw new Error('购物数量必须是 1 至 999 的整数');
    result[key] = { quantity: entry.quantity };
  }
  return result;
}
export function cartStateFromBackup(value) {
  return { cart: normalizeCart(value.cart), randomDraws: normalizeCart(value.randomDraws) };
}
export function mergeCartBackups(current, imported) {
  const left = cartStateFromBackup(current), right = cartStateFromBackup(imported);
  return { cart: { ...left.cart, ...right.cart }, randomDraws: { ...left.randomDraws, ...right.randomDraws } };
}
export function toCents(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1000000 ? Math.round((value + Number.EPSILON) * 100) : null;
}
export function formatMoney(cents) { return `¥${(cents / 100).toFixed(2)}`; }
export function authorForProduct(booth, product) { return product.creatorName || booth.creator?.name || '作者待核'; }
export function randomOffer(product) {
  // Explicit random bundle offers retain the whole paid bundle; never divide into invented single-draw prices.
  if (product.parentProductId) return null;
  const label = product.priceLabel || '';
  const match = label.match(/(\d+(?:\.\d{1,2})?)\s*元\s*\/\s*(抽|袋|次(?:调频)?)/);
  if (match && /随机|盲|抽|调频/.test(label + ' ' + (product.note || ''))) return { cents: toCents(Number(match[1])), unit: match[2], label, drawsPerUnit:1 };
  const batch = (product.note || '').match(/随机另为\s*(\d+(?:\.\d{1,2})?)\s*元\s*(\d+)\s*抽/);
  if (batch) return { cents:toCents(Number(batch[1])), unit:'组', drawsPerUnit:Number(batch[2]), label:`${batch[1]}元/${batch[2]}抽（整组随机）` };
  return null;
}
export function isRandomTarget(product) {
  return (product.price === null && Boolean(randomOffer(product))) || /目标款|不保证.*[款图]|非自选|随机.*非.*自选/.test(`${product.name} ${product.priceLabel || ''}`);
}
export function isCombinationChoice(product) {
  return product.price === null && /组合选项|选粒目标/.test(`${product.name} ${product.note || ''}`);
}
export function isAddon(product) { return /加购/.test(`${product?.name || ''} ${product?.priceLabel || ''}`); }
export function charactersMatch(product, character) {
  return character === 'all' || normalizeCharacters(product.characters).some(value => normalizeCharacter(value).toLocaleLowerCase() === normalizeCharacter(character).toLocaleLowerCase());
}
export function calculateCart(booths, localState) {
  const validated = cartStateFromBackup(localState);
  const productMap = new Map();
  for (const booth of booths) for (const product of booth.products || []) productMap.set(`${booth.id}/${product.id}`, { booth, product });
  const lines = [];
  for (const [mode, entries] of [['item', validated.cart], ['draw', validated.randomDraws]]) {
    for (const [key, entry] of Object.entries(entries)) {
      const found = productMap.get(key), product = found?.product, booth = found?.booth;
      const offer = product && randomOffer(product);
      const isSale = product?.acquisition === 'sale' && !product?.parentProductId;
      const cents = mode === 'draw' ? (isSale ? offer?.cents ?? null : null) : (isSale && !isRandomTarget(product) ? toCents(product.price) : null);
      const reason = !product ? '原条目已不在当前目录，请核对备份' : product.parentProductId ? '套组内款式，不单独计价；购买请选整套' : mode === 'draw' ? '随机抽取预算，不保证获得参考目标款' : isRandomTarget(product) ? '目标款心愿，不计购买金额；抽次请另行规划' : isCombinationChoice(product) ? '套组内的角色选择偏好，不是单粒商品；套组预算请另加完整套组选项' : !isSale ? '领取 / 获取条件待确认，不作为购买金额' : cents === null ? '价格待确认，未计入合计' : /加购/.test(product.name + product.note) ? '含加购选项，购买前提请现场确认' : '';
      lines.push({ key, mode, quantity: entry.quantity, booth, product, author: product ? authorForProduct(booth, product) : '资料待核', cents, subtotal: cents === null ? null : cents * entry.quantity, reason, offer });
    }
  }
  for (const line of lines) {
    if (line.mode !== 'item' || !isAddon(line.product) || line.subtotal === null) continue;
    const explicitWithOrder = /随单加购/.test(`${line.product.priceLabel || ''} ${line.product.note || ''}`);
    const mainOrder = lines.some(other => other !== line && other.booth?.id === line.booth?.id && other.author === line.author && other.subtotal !== null && other.subtotal > 0 && !isAddon(other.product));
    if (!explicitWithOrder || !mainOrder) {
      line.quotedCents = line.cents; line.cents = null; line.subtotal = null;
      line.reason = explicitWithOrder ? '随单加购：尚无同作者常规购买项，暂不计入可购买金额' : '加购前提尚不明确，暂不计入可购买金额；请核对来源';
    } else line.reason = '随单加购：已配同作者常规购买项，实际加购余量请现场确认';
  }
  const groups = new Map();
  for (const line of lines) {
    const groupKey = `${line.booth?.id || line.key.split('/')[0]}|${line.author}`;
    if (!groups.has(groupKey)) groups.set(groupKey, { id: groupKey, booth: line.booth, author: line.author, lines: [], subtotal: 0, unpriced: 0 });
    const group = groups.get(groupKey); group.lines.push(line);
    if (line.subtotal === null) group.unpriced += 1; else group.subtotal += line.subtotal;
  }
  return { lines, groups: [...groups.values()].sort((a, b) => (a.booth?.number || '').localeCompare(b.booth?.number || '', 'zh-CN', { numeric: true }) || a.author.localeCompare(b.author, 'zh-CN')), total: lines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0), unpriced: lines.filter(line => line.subtotal === null).length, drawTotal: lines.filter(line => line.mode === 'draw').reduce((sum, line) => sum + (line.subtotal ?? 0), 0) };
}
export function bundleHintsForLines(lines) {
  const offers = new Map();
  for (const line of lines) {
    const offer = line.product?.bundlePricing;
    if (line.mode !== 'item' || line.subtotal === null || !offer || typeof offer.group !== 'string' || !Number.isInteger(offer.quantity) || offer.quantity < 2 || toCents(offer.price) === null) continue;
    const key = `${line.booth.id}|${line.author}|${offer.group}`;
    if (!offers.has(key)) offers.set(key,{...offer,quantitySelected:0,subtotal:0,prices:new Set()});
    const entry = offers.get(key); entry.quantitySelected += line.quantity; entry.subtotal += line.subtotal; entry.prices.add(line.cents);
  }
  return [...offers.values()].filter(offer=>offer.quantitySelected >= offer.quantity).map(offer=>({...offer, possibleTotal:offer.prices.size === 1 ? Math.floor(offer.quantitySelected/offer.quantity)*toCents(offer.price)+(offer.quantitySelected%offer.quantity)*[...offer.prices][0] : null}));
}
function matchesGiftScope(line, rule, scope = {}) {
  const p = line.product;
  if (!p || p.personalRecord || p.id.startsWith('wish-') || line.booth.id.startsWith('custom-') || line.booth.number !== rule.boothNumber) return false;
  if (rule.creatorName && line.author !== rule.creatorName) return false;
  if (rule.sourceKeys?.length && !rule.sourceKeys.includes(p.sourceKey || '')) return false;
  if (rule.excludeIds?.includes(p.id) || rule.excludePrefixes?.some(prefix => p.id.startsWith(prefix))) return false;
  if (scope.ids?.length && !scope.ids.includes(p.id)) return false;
  if (scope.prefixes?.length && !scope.prefixes.some(prefix => p.id.startsWith(prefix))) return false;
  if (scope.characters?.length && !scope.characters.some(character => charactersMatch(p, character))) return false;
  if (scope.nameIncludes?.length && !scope.nameIncludes.some(term => p.name.includes(term))) return false;
  return true;
}
export function evaluateGiftRules(cart, rules) {
  const results = [];
  for (const rule of rules) {
    const scopeLines = cart.lines.filter(line => matchesGiftScope(line, rule));
    if (!scopeLines.length) continue;
    const rows = rule.rewards.map(reward => {
      const lines = scopeLines.filter(line => matchesGiftScope(line, rule, reward.scope));
      const eligibleLines = lines.filter(line => line.subtotal !== null);
      const amount = eligibleLines.reduce((sum, line) => sum + line.subtotal, 0);
      let times = 0;
      if (reward.trigger === 'purchaseSteps') {
        if (amount > 0) times = amount >= toCents(reward.fullSetThreshold) ? reward.fullSetQuantity : (reward.baseQuantity || 1) + Math.floor(amount / toCents(reward.step));
      } else if (reward.trigger === 'product') {
        const count = eligibleLines.filter(line => line.mode === 'item').reduce((sum, line) => sum + line.quantity, 0);
        times = Math.floor(count / (reward.minimumQuantity || 1));
        if (!reward.repeat) times = Math.min(1, times);
      } else if (reward.trigger === 'characters') {
        times = (reward.requiredCharacters || []).every(character => eligibleLines.some(line => line.mode === 'item' && charactersMatch(line.product, character))) ? 1 : 0;
      } else if (reward.trigger === 'purchase') times = eligibleLines.length ? 1 : 0;
      else if (typeof reward.threshold === 'number' && reward.threshold > 0) {
        const threshold = toCents(reward.threshold);
        times = reward.repeat ? Math.floor(amount / threshold) : Number(amount >= threshold);
        if (reward.alternate) times = reward.alternate === 'odd' ? Math.ceil(times / 2) : Math.floor(times / 2);
      }
      let quantity = times * (reward.quantity || 1);
      if (Number.isInteger(reward.cap)) quantity = Math.min(quantity, reward.cap);
      const firstThreshold = typeof reward.threshold === 'number' ? toCents(reward.threshold) * (reward.alternate === 'even' ? 2 : 1) : null;
      return { ...reward, amount, quantity, qualified: quantity > 0, missing: firstThreshold === null ? null : Math.max(0, firstThreshold - amount), unpriced: lines.filter(line => line.subtotal === null).length, priceConditional: bundleHintsForLines(lines).length > 0, pending: Boolean(rule.pending || reward.pending || bundleHintsForLines(lines).length), status: 'unmet' };
    });
    let selected = rows.filter(row => row.qualified);
    if (rule.policy === 'highest' && selected.length) selected = [selected.at(-1)];
    for (const row of rows) {
      row.status = row.pending ? 'pending' : !row.qualified ? 'unmet' : !selected.includes(row) ? 'superseded' : rule.policy === 'unknown' ? 'threshold' : rule.policy === 'choice' ? 'choice' : 'estimate';
    }
    // A choice is a single entitlement, never the sum of every pictured option.
    const estimated = rule.policy === 'choice' ? Number(selected.some(row => !row.pending)) : rule.policy === 'unknown' ? 0 : selected.filter(row => !row.pending).reduce((sum, row) => sum + row.quantity, 0);
    results.push({ ...rule, rows, estimated, qualified: selected.length > 0 });
  }
  return results;
}
