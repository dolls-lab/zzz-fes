import { eventInfo, booths } from './data.js?v=20261126-catalogue-review';
import { normalizeCharacters, characterTagsForProduct, characterGroupsFor, characterSearchText, normalizeSearchText } from './characters.js?v=20261126-catalogue-review';
import { factionsOf, charactersForFaction, matchesFactionCharacter, factionSearchText } from './factions.js?v=20261126-catalogue-review';
import { productTypeGroups, productTypeGroup } from './product-types.js?v=20261126-types';
import { productNoteText, productGroupKeys } from './product-notes.js?v=20261126-catalogue-review';
import { cartStateFromBackup, mergeCartBackups, calculateCart, evaluateGiftRules, formatMoney, randomOffer, isRandomTarget, isCombinationChoice, bundleHintsForLines } from './cart.js?v=20261126-catalogue-review';
import { getGiftRules } from './gift-rules.js';

const STORAGE_KEY = 'zzz-fes-pocket-guide-v1';
const PLATFORM = globalThis.FESPlatform || null;
const BUNDLED_POSTER_IMAGES = Object.freeze({});
const bundledPosterUrls = new Map();
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const AREAS = ['all', 'A', 'B', 'C', 'D', 'unknown'];
const ACQUISITIONS = { sale: '售卖', gift: '满赠 / 活动赠品', free: '无料', unknown: '待确认' };
const LEGACY_ACQUISITIONS = { '满赠': 'gift', '活动赠品': 'gift', '赠品': 'gift', '无料': 'free' };
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,100}$/;
const PRODUCT_KEY_PATTERN = /^[a-zA-Z0-9_-]{1,100}\/[a-zA-Z0-9_-]{1,100}$/;
const $ = id => document.getElementById(id);
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const makeEmptyState = () => ({ version: 1, favorites: [], productStates: {}, notes: {}, customBooths: [], customProducts: {}, cart: {}, randomDraws: {} });
let storageAvailable = true;
let storageReadFailed = false;
let saveRevision = 0;
let state = loadState();
let area = 'all';
let query = '';
let category = 'all';
let character = 'all';
let faction = 'all';
let acquisition = 'all';
let sort = 'booth';
let activeBooth = null;
let toastTimer;
let detailGrouping = 'category';
let detailAcquisition = 'all';
let visibleBoothLimit = 12;
let searchTimer;
const openSetOptions = new Set();
const detailGroupStates = new Map();
const detailGroupLimits = new Map();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function button(text, className, onClick, attrs = {}) {
  const node = el('button', className, text);
  node.type = 'button';
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.addEventListener('click', onClick);
  return node;
}
function uid(prefix) {
  const suffix = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}-${suffix}`;
}
function safeLink(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (!(host === 'xiaohongshu.com' || host.endsWith('.xiaohongshu.com') || host === 'xhslink.com' || host.endsWith('.xhslink.com'))) return '';
    return url.href;
  } catch { return ''; }
}
function safeSourceLink(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const domains = ['xiaohongshu.com', 'xhslink.com', 'sina.cn', 'sina.com.cn', 'miyoushe.com', 'mihoyo.com', 'weibo.com'];
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !domains.some(domain => host === domain || host.endsWith(`.${domain}`))) return '';
    return url.href;
  } catch { return ''; }
}
function localPosterPath(value) {
  if (typeof value !== 'string' || value.length > 300) return '';
  const normalized = value.startsWith('./') ? value.slice(2) : value;
  if (!normalized.startsWith('assets/') || !/\.(png|jpe?g|webp|gif)$/i.test(normalized)) return '';
  const segments = normalized.split('/');
  if (segments.some(segment => !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(segment) || segment === '.' || segment === '..')) return '';
  return normalized;
}
function validatePosterImages(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 30) throw new Error('摊宣图片列表格式不正确或超过 30 张');
  return value.map(poster => {
    if (!plain(poster) || !localPosterPath(poster.src)) throw new Error('摊宣图片只支持 assets/ 下的本地 PNG、JPG、WebP 或 GIF 路径');
    const alt = poster.alt === undefined ? '摊宣原图' : textField(poster.alt, 240, '图片说明');
    const sourceUrl = poster.sourceUrl === undefined ? '' : textField(poster.sourceUrl, 2048, '图片来源');
    if (sourceUrl && !safeSourceLink(sourceUrl)) throw new Error('摊宣图片来源链接不受支持');
    return { src: localPosterPath(poster.src), alt, sourceUrl };
  });
}
function posterSrc(poster) {
  const localPath = localPosterPath(poster.src);
  if (!localPath) return '';
  if (!Object.hasOwn(BUNDLED_POSTER_IMAGES, localPath)) return `./${localPath}`;
  if (bundledPosterUrls.has(localPath)) return bundledPosterUrls.get(localPath);
  const encoded = BUNDLED_POSTER_IMAGES[localPath];
  if (PLATFORM) return encoded;
  try {
    const separator = encoded.indexOf(',');
    const mime = encoded.slice(5, separator).replace(';base64', '');
    const binary = atob(encoded.slice(separator + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    bundledPosterUrls.set(localPath, url); return url;
  } catch {
    bundledPosterUrls.set(localPath, encoded); return encoded;
  }
}
function posterImage(poster, className) {
  const img = el('img', className);
  img.alt = poster.alt || '创作者摊宣原图';
  img.loading = 'lazy'; img.decoding = 'async';
  img.addEventListener('error', () => {
    if (PLATFORM) {
      const retry = button('图片暂不可用，点此重试', 'poster-unavailable', () => { retry.replaceWith(img); img.src = posterSrc(poster); });
      img.replaceWith(retry); return;
    }
    const message = el('span', 'poster-unavailable', '本地原图暂不可用，请使用包含图片的完整文件。');
    img.replaceWith(message);
  });
  img.src = posterSrc(poster);
  return img;
}
function textField(value, max, label, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`${label}格式不正确`);
  return value;
}
function validateProductImage(value) {
  if (value === undefined) return undefined;
  if (!plain(value) || !localPosterPath(value.src)) throw new Error('商品图片只支持 assets/ 下的本地图片路径');
  const image = { src: localPosterPath(value.src), alt: value.alt === undefined ? '' : textField(value.alt, 240, '商品图片说明') };
  if (value.sourcePoster !== undefined) {
    if (!localPosterPath(value.sourcePoster)) throw new Error('商品关联原摊宣只支持 assets/ 下的本地图片路径');
    image.sourcePoster = localPosterPath(value.sourcePoster);
  }
  const hasDimensions = value.sourceWidth !== undefined || value.sourceHeight !== undefined || value.crop !== undefined;
  if (hasDimensions) {
    if (![value.sourceWidth, value.sourceHeight].every(number => Number.isInteger(number) && number > 0 && number <= 30000)) throw new Error('商品图片原图宽高必须是 1 至 30000 的整数，并同时提供');
    image.sourceWidth = value.sourceWidth; image.sourceHeight = value.sourceHeight;
  }
  if (value.crop !== undefined) {
    const crop = value.crop;
    if (!plain(crop) || ![crop.x, crop.y, crop.width, crop.height].every(Number.isInteger) || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0 || crop.x + crop.width > image.sourceWidth || crop.y + crop.height > image.sourceHeight) throw new Error('商品图片裁剪坐标无效或超出原图边界');
    image.crop = { x: crop.x, y: crop.y, width: crop.width, height: crop.height };
  }
  return image;
}
function imageForProduct(product) {
  try { return validateProductImage(product.image) || null; } catch { return null; }
}
function productVisual(image, fallbackAlt) {
  const alt = image.alt || fallbackAlt || '制品原图';
  if (!image.crop) return posterImage({ ...image, alt }, 'product-full-photo');
  const namespace = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs = {}) => {
    const node = document.createElementNS(namespace, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  };
  const crop = image.crop;
  const svg = svgNode('svg', { viewBox: `${crop.x} ${crop.y} ${crop.width} ${crop.height}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': alt, class: 'product-crop-photo' });
  svg.style.aspectRatio = `${crop.width} / ${crop.height}`;
  const title = svgNode('title'); title.textContent = alt;
  const clipId = uid('product-clip');
  const defs = svgNode('defs'); const clip = svgNode('clipPath', { id: clipId, clipPathUnits: 'userSpaceOnUse' });
  clip.append(svgNode('rect', { x: crop.x, y: crop.y, width: crop.width, height: crop.height })); defs.append(clip);
  const original = svgNode('image', { href: posterSrc(image), x: 0, y: 0, width: image.sourceWidth, height: image.sourceHeight, preserveAspectRatio: 'none', 'clip-path': `url(#${clipId})` });
  original.addEventListener('error', () => svg.replaceWith(el('span', 'poster-unavailable', '本地商品图暂不可用，请使用包含图片的完整文件。')), { once: true });
  svg.append(title, defs, original); return svg;
}
function productThumbnail(product, booth, className = 'product-thumbnail') {
  const image = imageForProduct(product);
  if (!image) return null;
  const thumbnail = button('', className, () => openProductImage(product, booth), { 'aria-label': `查看商品图：${product.name}` });
  thumbnail.append(productVisual(image, product.name)); return thumbnail;
}
function openProductImage(product, booth) {
  const image = imageForProduct(product); if (!image) return;
  $('poster-title').textContent = product.name;
  const frame = el('div', 'product-viewer-frame'); frame.append(productVisual(image, product.name));
  $('poster-content').replaceChildren(frame, el('p', 'poster-caption', `${booth.name} · ${productPriceText(product)}`));
  if (!$('poster-dialog').open) $('poster-dialog').showModal();
}
function validateBooth(value) {
  if (!plain(value) || typeof value.id !== 'string' || !ID_PATTERN.test(value.id) || !value.id.startsWith('custom-')) throw new Error('个人摊位 ID 格式不正确');
  if (!['A', 'B', 'C', 'D', 'unknown'].includes(value.area)) throw new Error('摊位区域不正确');
  if (!plain(value.creator) || !Array.isArray(value.products) || value.products.length > 100) throw new Error('摊位资料格式不正确');
  const sourceUrl = textField(value.sourceUrl, 2048, '来源链接');
  const profileUrl = textField(value.creator.profileUrl, 2048, '主页链接');
  if ((sourceUrl && !safeLink(sourceUrl)) || (profileUrl && !safeLink(profileUrl))) throw new Error('链接只支持 HTTPS 小红书或 xhslink 链接');
  const products = value.products.map(validateProduct);
  if (new Set(products.map(p => p.id)).size !== products.length) throw new Error('存在重复制品 ID');
  const tags = Array.isArray(value.tags) ? value.tags.map(v => textField(v, 80, '标签')) : [];
  if (tags.length > 30) throw new Error('标签数量过多');
  return {
    id: value.id, event: textField(value.event, 120, '活动场次'), area: value.area,
    number: textField(value.number, 40, '摊位号'), name: textField(value.name, 120, '摊位名称', true),
    creator: { name: textField(value.creator.name, 120, '创作者昵称'), xhsId: textField(value.creator.xhsId, 100, '小红书 ID'), profileUrl },
    sourceUrl, verification: 'unverified', verifiedAt: null,
    description: textField(value.description, 1500, '摊位说明'), tags, products, posterImages: validatePosterImages(value.posterImages)
  };
}
function sourceProductCategory(product) {
  const value = product.category;
  return !value || Object.hasOwn(LEGACY_ACQUISITIONS, value) || value === '个人心愿' ? '待分类' : value;
}
function productCategory(product) { return productTypeGroup(product); }
function acquisitionOf(product) {
  if (product.acquisition !== undefined && Object.hasOwn(ACQUISITIONS, product.acquisition)) return product.acquisition;
  return Object.hasOwn(LEGACY_ACQUISITIONS, product.category) ? LEGACY_ACQUISITIONS[product.category] : 'unknown';
}
function charactersOf(product) { return characterGroupsFor(charactersForFaction(characterTagsForProduct(product))); }
function visibleCharacterGroups(product) {
  return characterGroupsFor(charactersForFaction(characterTagsForProduct(product), faction)).filter(value => character === 'all' || value === character);
}
function productPriceText(product) {
  const unit = typeof product.unit === 'string' ? product.unit.trim() : '';
  if (typeof product.priceLabel === 'string' && product.priceLabel.trim()) return product.priceLabel;
  if (typeof product.price === 'number' && Number.isFinite(product.price)) return `¥${product.price}${unit ? `/${unit}` : ''}`;
  if (acquisitionOf(product) === 'gift') return '赠品，非单独售价';
  if (acquisitionOf(product) === 'free') return '无料，领取条件见说明';
  return '价格待确认';
}
function productMatchesFilters(product) {
  return matchesFactionCharacter(product, faction, character) && (category === 'all' || productCategory(product) === category) && (acquisition === 'all' || acquisitionOf(product) === acquisition);
}
function validateProduct(value) {
  if (!plain(value) || typeof value.id !== 'string' || !ID_PATTERN.test(value.id)) throw new Error('制品格式不正确');
  if (value.price !== null && (typeof value.price !== 'number' || !Number.isFinite(value.price) || value.price < 0 || value.price > 1000000)) throw new Error('制品价格不正确');
  textField(value.category, 60, '制品类型');
  const unit = value.unit === undefined ? '' : textField(value.unit, 12, '价格单位').trim();
  if (value.acquisition !== undefined && (typeof value.acquisition !== 'string' || !Object.hasOwn(ACQUISITIONS, value.acquisition))) throw new Error('制品获取方式不正确');
  if (value.characters !== undefined && (!Array.isArray(value.characters) || value.characters.length > 30)) throw new Error('制品角色格式不正确');
  const characters = normalizeCharacters((value.characters || []).map(character => textField(character, 80, '角色名称', true).trim()));
  return { id: value.id, name: textField(value.name, 120, '制品名称', true), category: sourceProductCategory(value), acquisition: acquisitionOf(value), characters, price: value.price, unit, note: textField(value.note, 1000, '制品说明'), image: validateProductImage(value.image) };
}
function validateState(value) {
  if (!plain(value) || value.version !== 1 || !Array.isArray(value.favorites) || !Array.isArray(value.customBooths)) throw new Error('这不是本工具支持的备份文件（需要版本 1）');
  if (value.favorites.length > 5000 || value.customBooths.length > 1000 || !plain(value.productStates) || !plain(value.notes) || !plain(value.customProducts)) throw new Error('备份内容格式不正确或数量过多');
  const next = makeEmptyState();
  next.favorites = [...new Set(value.favorites.map(id => {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new Error('收藏 ID 格式不正确');
    return id;
  }))];
  next.customBooths = value.customBooths.map(validateBooth);
  if (new Set(next.customBooths.map(b => b.id)).size !== next.customBooths.length) throw new Error('存在重复摊位 ID');
  const products = Object.entries(value.productStates);
  if (products.length > 10000) throw new Error('制品标记过多');
  for (const [key, status] of products) {
    if (!PRODUCT_KEY_PATTERN.test(key) || !['wanted', 'owned'].includes(status)) throw new Error('制品标记格式不正确');
    Object.defineProperty(next.productStates, key, { value: status, enumerable: true, writable: true, configurable: true });
  }
  const notes = Object.entries(value.notes);
  if (notes.length > 5000) throw new Error('备注数量过多');
  for (const [key, note] of notes) {
    if (!ID_PATTERN.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('备注 ID 不正确');
    next.notes[key] = textField(note, 2000, '备注');
  }
  const extras = Object.entries(value.customProducts);
  if (extras.length > 5000) throw new Error('个人制品分组过多');
  let extraCount = 0;
  for (const [key, values] of extras) {
    if (!ID_PATTERN.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key) || !Array.isArray(values) || values.length > 100) throw new Error('个人制品格式不正确');
    const valid = values.map(validateProduct);
    if (new Set(valid.map(p => p.id)).size !== valid.length) throw new Error('存在重复个人制品 ID');
    next.customProducts[key] = valid;
    extraCount += valid.length;
  }
  if (extraCount > 10000) throw new Error('个人制品数量过多');
  Object.assign(next, cartStateFromBackup(value));
  return next;
}
function loadState() {
  try {
    const raw = PLATFORM ? PLATFORM.storage.getItem(STORAGE_KEY) : localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeEmptyState();
    if (raw.length > MAX_FILE_SIZE) throw new Error('本地资料过大');
    return validateState(JSON.parse(raw));
  } catch (error) {
    storageAvailable = false;
    storageReadFailed = true;
    queueMicrotask(() => showStorageWarning('当前本地存储无法读取，或已有资料格式异常。为保护原始备份，暂不覆盖旧资料；本次操作只保留在当前页面，请及时导出备份。'));
    return makeEmptyState();
  }
}
function showStorageWarning(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}
async function saveState() {
  if (storageReadFailed || (!PLATFORM && !storageAvailable)) return false;
  const revision = ++saveRevision;
  try {
    const raw = JSON.stringify(state);
    if (PLATFORM) await PLATFORM.storage.setItem(STORAGE_KEY, raw);
    else localStorage.setItem(STORAGE_KEY, raw);
    if (revision === saveRevision) { storageAvailable = true; $('storage-warning').hidden = true; }
    return true;
  } catch {
    if (revision === saveRevision) {
      storageAvailable = false;
      showStorageWarning('本机保存失败。本次标记仍在页面中，请先导出备份；下次修改时会重试保存。');
    }
    return false;
  }
}
async function requestConfirmation(message) {
  return PLATFORM ? PLATFORM.confirm(message) : window.confirm(message);
}
async function openImportBackup() {
  if (!PLATFORM) return $('import-file').click();
  const text = await PLATFORM.importText();
  if (text === null) return;
  await importBackup({ size: new Blob([text]).size, text: async () => text });
}
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
}
function refreshPlatformLayout(scope) {
  if (PLATFORM && globalThis.FESRefreshFlexGap) globalThis.FESRefreshFlexGap(scope);
}
const catalog = Array.isArray(booths) ? booths : [];
function allBooths() {
  const known = new Set(catalog.map(b => b.id));
  return [...catalog, ...state.customBooths.filter(b => !known.has(b.id))];
}
function allProductsFor(booth) {
  const base = booth.products || [];
  const known = new Set(base.map(p => p.id));
  return [...base, ...(state.customProducts[booth.id] || []).filter(p => !known.has(p.id)).map(p => ({ ...p, personalRecord:true }))];
}
function productsFor(booth) { return allProductsFor(booth).filter(product => !product.parentProductId); }
function productKey(boothId, productId) { return `${boothId}/${productId}`; }
function areaName(value) { return value === 'unknown' ? '待确认区域' : value === 'all' ? '全部区域' : `${value} 区`; }
function isFavorite(id) { return state.favorites.includes(id); }
function inMyList(booth) { return isFavorite(booth.id) || Boolean(state.notes[booth.id]?.trim()) || allProductsFor(booth).some(p => state.productStates[productKey(booth.id, p.id)] || state.cart[productKey(booth.id, p.id)] || state.randomDraws[productKey(booth.id, p.id)]); }
function toggleFavorite(boothId) {
  state.favorites = isFavorite(boothId) ? state.favorites.filter(id => id !== boothId) : [...state.favorites, boothId];
  saveState(); render();
  if (activeBooth === boothId) renderDetail(boothId);
}
function setProduct(boothId, productId, status) {
  const key = productKey(boothId, productId);
  if (state.productStates[key] === status) delete state.productStates[key];
  else state.productStates[key] = status;
  saveState(); render(); renderDetail(boothId);
}
function updateSelect(id, values, selected, defaultLabel) {
  const select = $(id);
  select.replaceChildren(new Option(defaultLabel, 'all'));
  for (const value of values) select.add(new Option(value, value));
  select.value = values.includes(selected) ? selected : 'all';
  return select.value;
}
function matchesQuery(booth) {
  if (!query.trim()) return true;
  const terms = normalizeSearchText(query).split(/\s+/);
  const haystack = normalizeSearchText([booth.name, booth.number, booth.area, booth.event, booth.creator?.name, booth.creator?.xhsId, ...(booth.creators || []).flatMap(c=>[c.name,c.xhsId]), booth.description, ...(booth.tags || []), ...productsFor(booth).flatMap(p => [p.name, p.category, productCategory(p), ACQUISITIONS[acquisitionOf(p)], characterSearchText(characterTagsForProduct(p)), factionSearchText(p)])].join(' '));
  return terms.every(term => haystack.includes(term));
}
function filteredBooths() {
  return allBooths().filter(b => (area === 'all' || b.area === area) && ((category === 'all' && acquisition === 'all' && character === 'all' && faction === 'all') || productsFor(b).some(productMatchesFilters)) && matchesQuery(b)).sort((a, b) => {
    if (sort === 'saved' && isFavorite(a.id) !== isFavorite(b.id)) return isFavorite(a.id) ? -1 : 1;
    if (sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
    return AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || (a.number || '').localeCompare(b.number || '', 'zh-CN', { numeric: true }) || a.name.localeCompare(b.name, 'zh-CN');
  });
}
function render() {
  const all = allBooths();
  const knownProductStates = all.flatMap(b => allProductsFor(b).map(p => state.productStates[productKey(b.id, p.id)]));
  $('total-count').textContent = all.length;
  $('favorite-count').textContent = all.filter(b => isFavorite(b.id)).length;
  $('wanted-count').textContent = knownProductStates.filter(s => s === 'wanted').length;
  $('owned-count').textContent = knownProductStates.filter(s => s === 'owned').length;
  const availableTypes = new Set(all.flatMap(b => productsFor(b).map(productCategory)));
  category = updateSelect('category-filter', productTypeGroups.filter(value => availableTypes.has(value)), category, '所有制品');
  faction = updateSelect('faction-filter', [...new Set(all.flatMap(b => productsFor(b).flatMap(factionsOf)))].sort((a,b)=>a.localeCompare(b,'zh-CN')), faction, '所有阵营');
  const availableCharacters = characterGroupsFor(all.flatMap(b => productsFor(b).flatMap(product => charactersForFaction(characterTagsForProduct(product), faction))));
  character = updateSelect('character-filter', availableCharacters.sort((a,b)=>a.localeCompare(b,'zh-CN')), character, '所有角色（含多人图）');
  $('acquisition-filter').value = acquisition;
  $('area-filters').replaceChildren(...AREAS.map(value => {
    const count = all.filter(b => value === 'all' || b.area === value).length;
    const node = button('', `area-button${area === value ? ' active' : ''}`, () => { area = value; render(); }, { 'aria-pressed': String(area === value) });
    const countLabel = el('span', 'area-count', String(count));
    node.setAttribute('aria-label', `${areaName(value)}，${count} 个摊位`);
    node.append(el('span', 'area-symbol', value === 'all' ? '▦' : value === 'unknown' ? '?' : value), el('span', '', areaName(value)), countLabel);
    return node;
  }));
  const filtered = filteredBooths();
  $('results-count').textContent = filtered.length;
  $('active-filter-summary').textContent = [areaName(area), category !== 'all' ? category : '', faction !== 'all' ? faction : '', character !== 'all' ? character : '', acquisition !== 'all' ? ACQUISITIONS[acquisition] : '', query.trim() ? `搜索「${query.trim()}」` : '', `共 ${filtered.length} 个摊位`].filter(Boolean).join(' · ');
  renderAreaAtlas(filtered);
  $('empty-state').hidden = filtered.length > 0;
  if (!filtered.length) renderEmpty(all.length);
  renderCartCount();
  let mobileTools = $('mobile-backup-tools');
  if (!mobileTools) {
    mobileTools = el('div', 'privacy-tools'); mobileTools.id = 'mobile-backup-tools';
    mobileTools.append(button('导出本机备份', 'text-button', exportBackup), button('导入备份', 'text-button', openImportBackup));
    $('booth-grid').parentElement.insertBefore(mobileTools, $('booth-grid'));
  }
  mobileTools.hidden = false;
  refreshPlatformLayout();
}
function countProducts(products) {
  return products.reduce((counts, product) => { counts[acquisitionOf(product)] += 1; return counts; }, { sale: 0, gift: 0, free: 0, unknown: 0 });
}
function renderAreaAtlas(filtered) {
  const nodes = [];
  const visible = PLATFORM ? filtered.slice(0, visibleBoothLimit) : filtered;
  for (const value of AREAS.filter(value => value !== 'all')) {
    const grouped = visible.filter(booth => booth.area === value);
    if (!grouped.length) continue;
    const heading = el('div', 'area-group-heading');
    const badge = el('span', 'area-badge', areaName(value)); badge.dataset.area = value;
    heading.append(badge, el('span', '', `${grouped.length} 个摊位`));
    nodes.push(heading, ...grouped.map(renderCard));
  }
  if (PLATFORM && visible.length < filtered.length) nodes.push(button('加载更多摊位', 'button button-outline', () => { visibleBoothLimit += 12; renderAreaAtlas(filtered); }));
  $('booth-grid').replaceChildren(...nodes);
  refreshPlatformLayout($('booth-grid'));
}
function renderCard(booth) {
  const card = el('article', 'booth-card');
  const top = el('div', 'card-top');
  const location = el('div', 'booth-number');
  const badge = el('span', 'area-badge', areaName(booth.area)); badge.dataset.area = booth.area;
  location.append(badge, el('span', 'number-value', booth.number || '摊位号待确认'));
  top.append(location, button(isFavorite(booth.id) ? '★ 已想去' : '☆ 想去', 'favorite-button', () => toggleFavorite(booth.id), { 'aria-pressed': String(isFavorite(booth.id)), 'aria-label': `${isFavorite(booth.id) ? '取消想去' : '标记想去'}：${booth.name}` }));
  const title = el('h3'); title.append(button(booth.name, 'card-title-button', () => openDetail(booth.id)));
  const creator = [booth.creator?.name || '创作者待确认', booth.creator?.xhsId ? `ID ${booth.creator.xhsId}` : ''].filter(Boolean).join(' · ');
  const products = productsFor(booth);
  const kinds = [...new Set(products.map(productCategory))];
  const tags = el('div', 'tag-list');
  kinds.slice(0, 4).forEach(kind => tags.append(el('span', 'tag', kind)));
  if (kinds.length > 4) tags.append(el('span', 'tag', `另 ${kinds.length - 4} 类`));
  if (!tags.childElementCount) tags.append(el('span', 'tag', '制品信息待补充'));
  const representatives = el('div', 'card-products');
  const representativeProducts = [];
  for (const product of [...products].sort((a, b) => Number(productMatchesFilters(b)) - Number(productMatchesFilters(a)))) {
    if (!representativeProducts.some(selected => productCategory(selected) === productCategory(product))) representativeProducts.push(product);
    if (representativeProducts.length === 3) break;
  }
  if (representativeProducts.length) {
    representatives.append(el('span', 'card-products-label', '制品一览'));
    for (const product of representativeProducts) {
      const row = el('div', 'card-product-preview');
      const thumbnail = productThumbnail(product, booth, 'card-product-thumb');
      if (thumbnail) { row.classList.add('has-product-image'); row.append(thumbnail); }
      row.append(el('span', 'card-preview-name', product.name), el('span', 'card-preview-price', typeof product.price === 'number' ? productPriceText(product) : ACQUISITIONS[acquisitionOf(product)])); representatives.append(row);
    }
    const counts = countProducts(products);
    representatives.append(el('p', 'card-product-counts', [`${products.length} 条制品`, counts.sale ? `${counts.sale} 售卖` : '', counts.gift + counts.free ? `${counts.gift + counts.free} 赠品/无料` : ''].filter(Boolean).join(' · ')));
  }
  const footer = el('div', 'card-footer');
  footer.append(button('查看制品与备注', 'text-button', () => openDetail(booth.id)));
  card.append(top, title, el('p', 'creator-line', creator));
  const description = booth.description;
  if (description) card.append(el('p', 'card-description', description));
  card.append(tags, representatives, footer);
  const count = allProductsFor(booth).filter(p => state.productStates[productKey(booth.id, p.id)] === 'wanted').length;
  if (count || state.notes[booth.id]) card.append(el('p', 'card-note', [count ? `${count} 款心愿制品` : '', state.notes[booth.id] ? '已记备注' : ''].filter(Boolean).join(' · ')));
  return card;
}
function renderEmpty(total) {
  const node = $('empty-state');
  node.replaceChildren(el('div', 'empty-art', '▦'));
  const noData = !total;
  const title = noData ? '你的逛展地图，等第一枚坐标' : '还没有符合条件的摊位';
  const text = noData ? '当前还没有已核实的摊位资料。可以前往小红书查看创作者官宣，再把摊位、账号和制品记在这里。' : '试试其他区域、制品类型、获取方式或更短的关键词，也可以重置筛选查看全部摊位。';
  node.append(el('h3', '', title), el('p', '', text));
  const actions = el('div', 'empty-actions');
  if (noData) {
    actions.append(button('＋ 添加已找到的摊位', 'button button-dark', openAdd));
    const searchLink = el('a', 'button button-outline', '去小红书搜索');
    searchLink.href = 'https://www.xiaohongshu.com/search_result?keyword=%E7%BB%9D%E5%8C%BA%E9%9B%B6fes';
    searchLink.target = '_blank'; searchLink.rel = 'noopener noreferrer';
    actions.append(searchLink);
  } else actions.append(button('重置筛选', 'button button-dark', resetFilters));
  node.append(actions);
  if (noData) node.append(el('p', 'empty-footnote', '不使用虚构摊位填充 · 个人添加的内容不会上传'));
}
function openDetail(boothId) {
  activeBooth = boothId;
  detailAcquisition = acquisition;
  renderDetail(boothId);
  $('booth-dialog').showModal();
}
function renderProductRow(boothId, product) {
  const row = el('div', 'product-row');
  const information = el('div', 'product-information');
  information.append(el('div', 'product-name', product.name));
  const attributes = el('div', 'product-attributes');
  const acquisitionBadge = el('span', 'acquisition-badge', ACQUISITIONS[acquisitionOf(product)]); acquisitionBadge.dataset.acquisition = acquisitionOf(product);
  attributes.append(el('span', 'tag', productCategory(product)), acquisitionBadge);
  if ((category !== 'all' || acquisition !== 'all') && productMatchesFilters(product)) attributes.append(el('span', 'filter-match-badge', '符合图鉴筛选'));
  const characterLabel = charactersOf(product).join('、') || (product.characterIdentification === 'not-applicable' ? '无角色图案' : product.characterIdentification === 'not-shown' ? '待公开' : '待确认');
  const remainingCharacters = product.characterIdentification === 'partial' ? '（其余角色待确认）' : '';
  information.append(attributes, el('div', 'product-meta product-price', product.parentProductId ? '套组内款式' : productPriceText(product)), el('div', 'product-meta', `${product.optionsCharacters?.length ? product.optionsMode === 'random' ? '可能角色' : '可选角色' : '角色'}：${characterLabel}${remainingCharacters}`));
  if (product.creatorName) information.append(el('div', 'product-meta', `来源作者：${product.creatorName}`));
  if (product.imageStatus === 'placeholder') information.append(el('div', 'product-meta', '原帖仅示意占位，实际样式待公开'));
  const note = productNoteText(product);
  if (note) information.append(el('div', 'product-meta product-note', note));
  const productSource = sourceAnchor(product.sourceUrl, '商品原帖来源');
  if (productSource) information.append(productSource);
  const actions = el('div', 'product-actions');
  const status = state.productStates[productKey(boothId, product.id)];
  actions.append(button(status === 'wanted' ? '♥ 想要' : '♡ 想要', 'product-toggle', () => setProduct(boothId, product.id, 'wanted'), { 'aria-pressed': String(status === 'wanted'), 'aria-label': `想要：${product.name}` }), button(status === 'owned' ? '✓ 已入手' : '已入手', 'product-toggle owned', () => setProduct(boothId, product.id, 'owned'), { 'aria-pressed': String(status === 'owned'), 'aria-label': `已入手：${product.name}` }));
  if (!product.parentProductId) actions.append(productQuantityControl(boothId, product));
  else if (state.cart[productKey(boothId, product.id)]) actions.append(button('移出清单', 'product-toggle', () => removeCartLine(productKey(boothId, product.id), 'item')));
  if (!product.parentProductId && randomOffer(product) && acquisitionOf(product) === 'sale') actions.append(productQuantityControl(boothId, product, 'draw'));
  const booth = allBooths().find(value => value.id === boothId);
  const thumbnail = booth ? productThumbnail(product, booth) : null;
  if (thumbnail) { row.classList.add('has-product-image'); row.append(thumbnail); }
  row.append(information, actions);
  if (booth && !product.parentProductId) {
    const components = allProductsFor(booth).filter(option => option.parentProductId === product.id);
    if (components.length) {
      const options = el('details', 'set-options');
      const optionsKey = productKey(boothId, product.id);
      options.open = openSetOptions.has(optionsKey);
      options.addEventListener('toggle', () => { if (!options.isConnected) return; if (options.open) openSetOptions.add(optionsKey); else openSetOptions.delete(optionsKey); });
      const wanted = components.filter(option => state.productStates[productKey(boothId, option.id)] === 'wanted').length;
      options.append(el('summary', '', `套组款式 · ${components.length}${wanted ? ` · ${wanted} 款想要` : ''}`));
      for (const option of components) options.append(renderProductRow(boothId, option));
      row.append(options);
    }
  }
  return row;
}
function productQuantityControl(boothId, product, mode = 'item') {
  const key = productKey(boothId, product.id);
  const quantity = (mode === 'draw' ? state.randomDraws : state.cart)[key]?.quantity || 0;
  const offer = mode === 'draw' ? randomOffer(product) : null;
  const target = isRandomTarget(product) || isCombinationChoice(product);
  const label = mode === 'draw' ? (offer.drawsPerUnit > 1 ? '随机组数' : '随机抽次') : target ? '目标数量' : '清单数量';
  const groupHint = offer?.drawsPerUnit > 1 ? `（${offer.drawsPerUnit}抽/组）` : '';
  const addLabel = mode === 'draw' ? `规划${label}${groupHint}` : target ? '记录目标款' : acquisitionOf(product) === 'sale' ? '加入购物清单' : '记录领取意向';
  const add = () => addToCart(boothId, product.id, mode);
  if (!quantity) return button(`＋ ${addLabel}`, `product-toggle${mode === 'item' ? ' cart-add' : ''}`, add, { 'aria-label': `${addLabel}：${product.name}` });
  const controls = el('div', `product-quantity${mode === 'item' ? ' cart-add' : ''}`);
  controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', `${label}：${product.name}`);
  const decrease = button('−', 'product-quantity-button', () => {
    const current = (mode === 'draw' ? state.randomDraws : state.cart)[key]?.quantity || 0;
    if (current <= 1) removeCartLine(key, mode);
    else changeCartQuantity(key, mode, current - 1);
  }, { 'aria-label': `减少${label}：${product.name}`, title: quantity === 1 ? '减至0，移出清单' : '减少1' });
  const count = el('span', 'product-quantity-count', `${mode === 'item' ? target ? '目标' : '清单' : label} ×${quantity}${groupHint}`);
  const increase = button('＋', 'product-quantity-button', add, { 'aria-label': `增加${label}：${product.name}`, title: '增加1' });
  increase.disabled = quantity >= 999;
  controls.append(decrease, count, increase);
  return controls;
}
function renderProductBrowser(boothId, products) {
  const browser = el('div', 'product-browser');
  const matchingCharacters = products.filter(product => matchesFactionCharacter(product, faction, character));
  const controls = el('div', 'product-browse-controls');
  const grouping = el('label', 'grouping-label', '浏览方式');
  const select = el('select'); select.setAttribute('aria-label', '制品分组方式');
  select.add(new Option('按制品类型分组', 'category')); select.add(new Option('按角色分组', 'character')); select.value = detailGrouping;
  select.addEventListener('change', () => { detailGrouping = select.value; renderDetail(boothId); }); grouping.append(select);
  controls.append(grouping); browser.append(controls);
  const filters = el('div', 'detail-acquisition-filters'); filters.setAttribute('aria-label', '详情获取方式筛选');
  for (const value of ['all', ...Object.keys(ACQUISITIONS)]) {
    const count = matchingCharacters.filter(product => value === 'all' || acquisitionOf(product) === value).length;
    if (!count && value !== 'all' && detailAcquisition !== value) continue;
    filters.append(button(`${value === 'all' ? '全部' : ACQUISITIONS[value]} ${count}`, `detail-filter-button${detailAcquisition === value ? ' active' : ''}`, () => { detailAcquisition = value; renderDetail(boothId); }, { 'aria-pressed': String(detailAcquisition === value) }));
  }
  browser.append(filters);
  const selectedNames = [faction, character].filter(value => value !== 'all');
  if (selectedNames.length) browser.append(el('p', 'product-meta', `当前筛选：${selectedNames.join(' · ')}`));
  const selected = matchingCharacters.filter(product => detailAcquisition === 'all' || acquisitionOf(product) === detailAcquisition);
  if (!selected.length) { browser.append(el('p', 'product-empty', '暂无符合当前筛选的制品。')); return browser; }
  const groups = new Map();
  for (const product of selected) {
    const characters = visibleCharacterGroups(product);
    const groupKeys = productGroupKeys(product, detailGrouping, characters, productCategory(product));
    for (const key of groupKeys) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(product);
    }
  }
  const entries = [...groups.entries()].sort((a, b) => {
    if (detailGrouping === 'character') {
      const unknownOrder = Number(a[0] === '角色待确认') - Number(b[0] === '角色待确认');
      if (unknownOrder) return unknownOrder;
    }
    const matchOrder = Number(b[1].some(productMatchesFilters)) - Number(a[1].some(productMatchesFilters));
    return matchOrder || (detailGrouping === 'character' ? a[0].localeCompare(b[0], 'zh-CN') : productTypeGroups.indexOf(a[0]) - productTypeGroups.indexOf(b[0]));
  });
  const groupNodes = [];
  const keys = [];
  entries.forEach(([key, values], index) => {
    const stateKey = `${boothId}/${detailGrouping}/${key}`; keys.push(stateKey);
    const group = el('details', 'product-group');
    group.open = detailGroupStates.has(stateKey) ? detailGroupStates.get(stateKey) : index === 0;
    const summary = el('summary');
    summary.append(el('span', '', key), el('span', 'group-count', `${values.length} 条制品`));
    const groupProductIds = new Set(values.map(product => product.id));
    const wanted = allProductsFor(allBooths().find(booth => booth.id === boothId)).filter(product => (groupProductIds.has(product.id) || groupProductIds.has(product.parentProductId)) && state.productStates[productKey(boothId, product.id)] === 'wanted').length;
    if (wanted) summary.append(el('span', 'group-wanted-count', `${wanted} 想要`));
    group.append(summary);
    const ordered = [...values].sort((a, b) => Number(productMatchesFilters(b)) - Number(productMatchesFilters(a)));
    let shown = 0;
    let more = null;
    const appendPage = () => {
      if (more) more.remove();
      const end = PLATFORM ? Math.min(shown ? shown + 24 : detailGroupLimits.get(stateKey) || 24, ordered.length) : ordered.length;
      for (; shown < end; shown += 1) group.append(renderProductRow(boothId, ordered[shown]));
      detailGroupLimits.set(stateKey, shown);
      if (shown < ordered.length) { more = button(`继续查看（剩余 ${ordered.length - shown} 条）`, 'button button-outline', appendPage); group.append(more); }
      refreshPlatformLayout(group);
    };
    if (!PLATFORM || group.open) appendPage();
    group.addEventListener('toggle', () => { if (group.isConnected) detailGroupStates.set(stateKey, group.open); if (group.open && !shown) appendPage(); });
    groupNodes.push(group);
  });
  const tools = el('div', 'group-tools');
  tools.append(el('span', '', `${selected.length} 条制品 · ${entries.length} 组`), button('展开全部', 'text-button', () => groupNodes.forEach((node, index) => { node.open = true; detailGroupStates.set(keys[index], true); })), button('收起全部', 'text-button', () => groupNodes.forEach((node, index) => { node.open = false; detailGroupStates.set(keys[index], false); })));
  browser.append(tools, ...groupNodes); return browser;
}
function xhsCreatorsFor(booth) {
  const creators = new Map();
  for (const creator of [booth.creator, ...(booth.creators || [])].filter(Boolean)) {
    const previous = creators.get(creator.name);
    if (!previous || (!previous.xhsId && creator.xhsId)) creators.set(creator.name, creator);
  }
  const authorName = booth.xhsNote?.authorName;
  if (authorName && !creators.has(authorName)) creators.set(authorName, { name: authorName, xhsId: '' });
  if (creators.size > 1 && !creators.get('摊宣账号待核')?.xhsId) creators.delete('摊宣账号待核');
  return [...creators.values()];
}
function xhsCreatorLabel(creator) {
  return `小红书：${creator?.name || '昵称待确认'}（${creator?.xhsId || 'ID 待核对'}）`;
}
function renderDetail(boothId) {
  const booth = allBooths().find(b => b.id === boothId);
  if (!booth) return;
  const root = $('booth-detail');
  const head = el('div', 'detail-header');
  const headText = el('div');
  const badge = el('span', 'area-badge', `${areaName(booth.area)} · ${booth.number || '摊位号待确认'}`); badge.dataset.area = booth.area;
  const detailTitle = el('h2', '', booth.name); detailTitle.id = 'detail-title';
  headText.append(badge, detailTitle);
  head.append(headText, button(isFavorite(boothId) ? '★ 已想去' : '☆ 想去', 'favorite-button', () => toggleFavorite(boothId), { 'aria-pressed': String(isFavorite(boothId)) }));
  const meta = el('div', 'detail-meta');
  for (const creator of xhsCreatorsFor(booth)) meta.append(el('p', '', xhsCreatorLabel(creator)));
  meta.append(el('p', '', `活动：${booth.event || '场次待确认'}`));
  root.replaceChildren(head, meta);
  const links = el('div', 'detail-links');
  for (const [label, url] of [['小红书摊宣原文', booth.xhsNote?.url], ['查看摊宣来源', booth.sourceUrl], ['创作者小红书主页', booth.creator?.profileUrl]]) {
    const safe = label === '查看摊宣来源' ? safeSourceLink(url) : safeLink(url);
    if (safe) { const link = el('a', '', label); link.href = safe; link.target = '_blank'; link.rel = 'noopener noreferrer'; links.append(link); }
  }
  if (links.childElementCount) root.append(links);
  if (booth.sources?.length) {
    const sources = el('div', 'detail-links');
    for (const source of booth.sources) {
      const safe = safeSourceLink(source.url);
      if (safe) { const link = el('a', '', `${source.authorName} · 原摊宣（${source.imageCount} 图）`); link.href = safe; link.target = '_blank'; link.rel = 'noopener noreferrer'; sources.append(link); }
    }
    root.append(sources);
  }
  const description = booth.description;
  if (description) root.append(el('p', 'detail-description', description));
  const section = el('section', 'detail-section');
  section.append(el('h3', '', '制品心愿单'), el('p', '', '「想要 / 已入手」用于标记；「加入购物清单」可设置数量并估算预算、满赠。'), button('查看购物清单与满赠', 'button button-outline', openCart));
  const products = productsFor(booth);
  if (!products.length) section.append(el('div', 'product-empty', '还没有收录制品。可以先记下想要的名称，购买前以创作者官宣为准。'));
  else section.append(renderProductBrowser(boothId, products));
  const form = el('form', 'add-product-form');
  const input = el('input'); input.placeholder = '再记一款想要的制品'; input.maxLength = 120; input.required = true; input.setAttribute('aria-label', '添加个人心愿制品名称');
  const add = el('button', 'button button-outline', '＋ 记一款'); add.type = 'submit';
  const mainFields = el('div', 'add-product-main'); mainFields.append(input, add);
  form.append(mainFields);
  form.addEventListener('submit', e => {
    e.preventDefault(); const name = input.value.trim(); if (!name) return;
    if ((state.customProducts[boothId] || []).length >= 100) return toast('每个摊位最多记录 100 款个人制品');
    let product;
    try {
      product = validateProduct({ id: uid('wish'), name, category: '待分类', acquisition: 'unknown', characters: [], price: null, note: '个人记录，制品信息待核实' });
    } catch (error) { return toast(error.message); }
    state.customProducts[boothId] = [...(state.customProducts[boothId] || []), product];
    state.productStates[productKey(boothId, product.id)] = 'wanted';
    saveState(); render(); renderDetail(boothId); toast('已记入心愿清单，仅保存在本机');
  });
  section.append(form);
  const notes = el('section', 'detail-section');
  const label = el('label', 'note-label', '给现场的自己留个提醒'); label.htmlFor = 'detail-note';
  const textarea = el('textarea', 'note-textarea'); textarea.id = 'detail-note'; textarea.placeholder = '例如：先确认余量、想问的款式、和朋友约好的领取时间…'; textarea.maxLength = 2000; textarea.value = state.notes[boothId] || '';
  const noteStatus = el('span', 'note-status', storageAvailable ? '自动保存在本机，不上传服务器' : '当前无法持久保存，请导出备份');
  textarea.addEventListener('input', async () => {
    state.notes[boothId] = textarea.value;
    if (!textarea.value) delete state.notes[boothId];
    noteStatus.textContent = '正在保存…';
    const revision = saveRevision + 1;
    const saved = await saveState();
    if (revision === saveRevision || storageReadFailed) noteStatus.textContent = saved ? '已保存在本机' : '当前页面已记录，请导出备份';
    render();
  });
  notes.append(label, textarea, noteStatus);
  root.append(section, notes, el('p', 'detail-disclaimer', '心愿与标记不会同步到小红书，也不代表预订或购买成功。价格、库存和出摊安排以创作者最新信息为准。'));
  if (booth.id.startsWith('custom-')) root.append(button('删除这个个人摊位', 'danger-button', () => deleteCustomBooth(booth)));
  refreshPlatformLayout(root);
}
async function deleteCustomBooth(booth) {
  if (!await requestConfirmation(`删除「${booth.name}」以及它的本机标记、个人制品和备注？此操作无法撤销。`)) return;
  state.customBooths = state.customBooths.filter(b => b.id !== booth.id);
  state.favorites = state.favorites.filter(id => id !== booth.id);
  delete state.notes[booth.id]; delete state.customProducts[booth.id];
  for (const collection of [state.productStates, state.cart, state.randomDraws]) for (const key of Object.keys(collection)) if (key.startsWith(`${booth.id}/`)) delete collection[key];
  saveState(); $('booth-dialog').close(); activeBooth = null; render(); toast('已删除个人摊位');
}
function openAdd() {
  $('add-form').reset(); $('form-error').textContent = '';
  $('add-form').elements.namedItem('event').value = [eventInfo.edition, eventInfo.city, eventInfo.title].filter(Boolean).join(' · ');
  $('add-dialog').showModal();
}
function resetFilters() {
  area = 'all'; query = ''; category = 'all'; character = 'all'; faction = 'all'; acquisition = 'all'; $('search').value = ''; render();
}
function download(filename, content, type) {
  if (PLATFORM) return PLATFORM.exportText(filename, content);
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = el('a'); link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function dateStamp() { return new Date().toLocaleDateString('sv-SE'); }
function exportBackup() {
  download(`绝区零FES-本机备份-${dateStamp()}.json`, JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2), 'application/json;charset=utf-8');
  toast(PLATFORM ? '长按复制备份文字，保存后可粘贴恢复' : '已导出备份，包含个人摊位、标记、备注、购物数量与随机抽次');
}
function exportList() {
  const selected = allBooths().filter(inMyList).sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || (a.number || '').localeCompare(b.number || '', 'zh-CN', { numeric: true }));
  if (!selected.length) return toast('先收藏一个摊位或记下心愿制品，再导出逛展清单');
  const lines = ['绝区零 FES · 我的逛展清单', `导出日期：${dateStamp()}`, '仅为个人备忘，摊位与制品请以创作者最新官宣为准。', ''];
  for (const booth of selected) {
    lines.push(`${isFavorite(booth.id) ? '★ ' : ''}${areaName(booth.area)} · ${booth.number || '摊位号待确认'} · ${booth.name}`, `活动：${booth.event || '待确认'}`, `创作者：${booth.creator?.name || '待确认'}${booth.creator?.xhsId ? `（小红书 ID：${booth.creator.xhsId}）` : ''}`);
    for (const p of allProductsFor(booth)) {
      const status = state.productStates[productKey(booth.id, p.id)];
      if (status) {
        lines.push(`${status === 'owned' ? '[已入手]' : '[想要]'} ${p.name} · ${productCategory(p)} · ${ACQUISITIONS[acquisitionOf(p)]} · ${productPriceText(p)}`);
        if (charactersOf(p).length) lines.push(`  角色：${charactersOf(p).join('、')}`);
        if (productNoteText(p)) lines.push(`  说明：${productNoteText(p)}`);
      }
    }
    if (state.notes[booth.id]) lines.push(`备注：${state.notes[booth.id]}`);
    if (safeSourceLink(booth.sourceUrl)) lines.push(`摊宣来源：${booth.sourceUrl}`);
    lines.push('');
  }
  lines.push(...shoppingTextLines());
  download(`绝区零FES-逛展清单-${dateStamp()}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
  toast(PLATFORM ? `清单已生成，共 ${selected.length} 个摊位，长按复制` : `已导出完整清单，共 ${selected.length} 个摊位`);
}
async function importBackup(file) {
  if (!file) return;
  if (file.size > MAX_FILE_SIZE) return toast('备份文件不能超过 5 MB');
  try {
    const imported = validateState(JSON.parse(await file.text()));
    const boothMap = new Map(state.customBooths.map(b => [b.id, b]));
    for (const booth of imported.customBooths) boothMap.set(booth.id, booth);
    const mergedProducts = { ...state.customProducts };
    for (const [boothId, products] of Object.entries(imported.customProducts)) {
      const map = new Map((mergedProducts[boothId] || []).map(p => [p.id, p]));
      for (const product of products) map.set(product.id, product);
      mergedProducts[boothId] = [...map.values()];
    }
    const merged = validateState({ version: 1, favorites: [...new Set([...state.favorites, ...imported.favorites])], notes: { ...state.notes, ...imported.notes }, productStates: { ...state.productStates, ...imported.productStates }, customBooths: [...boothMap.values()], customProducts: mergedProducts, ...mergeCartBackups(state, imported) });
    if (!await requestConfirmation(`将合并 ${imported.favorites.length} 个想去标记、${Object.keys(imported.productStates).length} 个制品标记、${imported.customBooths.length} 个个人摊位、${Object.keys(imported.cart).length} 个购物条目和 ${Object.keys(imported.randomDraws).length} 个抽次计划。相同 ID 的内容和备注以导入文件为准，其他本机内容保留。继续导入？`)) return;
    state = merged; const saved = await saveState(); render();
    if (activeBooth) renderDetail(activeBooth);
    if ($('cart-dialog').open) renderCart();
    toast(saved ? '备份已合并，并保存在本机' : '备份已合并到当前页面，请及时重新导出');
  } catch (error) { toast(`导入失败：${error instanceof SyntaxError ? '文件不是有效的 JSON' : error.message}`); }
}

function sourceAnchor(url, label = '核对原帖条件') {
  const safe = safeSourceLink(url);
  if (!safe) return null;
  const link = el('a', 'source-link', label); link.href = safe; link.target = '_blank'; link.rel = 'noopener noreferrer'; return link;
}
function cartCatalogue() { return allBooths().map(booth => { const original = catalog.find(item=>item.id === booth.id); const originalIds = new Set((original?.products || []).map(product=>product.id)); return { ...booth, products: allProductsFor(booth).map(product=>originalIds.has(product.id) ? product : { ...product, personalRecord:true }) }; }); }
function currentShopping() { const collection = cartCatalogue(); const cart = calculateCart(collection, state); return { cart, gifts: evaluateGiftRules(cart, getGiftRules(collection)) }; }
function renderCartCount() { $('cart-count').textContent = Object.keys(state.cart).length + Object.keys(state.randomDraws).length; }
function addToCart(boothId, productId, mode = 'item') {
  const key = productKey(boothId, productId), collection = mode === 'draw' ? state.randomDraws : state.cart;
  if ((collection[key]?.quantity || 0) >= 999) return toast('每项最多记录999份 / 次');
  collection[key] = { quantity: (collection[key]?.quantity || 0) + 1 };
  saveState(); render(); if ($('cart-dialog').open) renderCart(); if (activeBooth === boothId) renderDetail(boothId);
  toast(mode === 'draw' ? '已加1份随机购买预算；整组抽取按原定组价，不保证参考目标款' : '已加入本机购物清单，可用 − / ＋ 调整数量；减至0移除');
}
function openCart() { renderCart(); if (!$('cart-dialog').open) $('cart-dialog').showModal(); }
function changeCartQuantity(key, mode, quantity) {
  const target = mode === 'draw' ? state.randomDraws : state.cart;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) { toast('数量请输入1至999的整数'); renderCart(); return; }
  target[key] = { quantity }; saveState(); render(); renderCart();
  if (activeBooth) renderDetail(activeBooth);
}
function removeCartLine(key, mode) {
  delete (mode === 'draw' ? state.randomDraws : state.cart)[key];
  saveState(); render(); renderCart(); if (activeBooth) renderDetail(activeBooth);
}
function giftStatusText(row) {
  if (row.status === 'pending') return '待核实 · 不计作可领取';
  if (row.status === 'superseded') return '已达低档 · 按最高档领取，不重复计算';
  if (row.status === 'choice') return `可选其中此项 ×${row.quantity}${row.unit || '份'} · 本组二选一`;
  if (row.status === 'estimate') return `预计符合 ×${row.quantity}${row.unit || '份'} · 现场确认余量`;
  if (row.status === 'threshold') return `本档达到 ×${row.quantity}${row.unit || '份'} · 与其他档同领待核`;
  if (row.missing > 0) return `已计入 ${formatMoney(row.amount)}，距本档差 ${formatMoney(row.missing)}`;
  return '当前清单未满足此购买条件';
}
function renderGiftPrograms(programs) {
  const root = el('section', 'cart-gifts');
  root.append(el('h3', '', '满赠与随购赠品'), el('p', 'cart-footnote', '按一次现场结算估算。未计价条目不参与金额；数量、库存、合摊范围和叠加有疑问时只列待核。显示「预计符合」不表示已领取。'));
  if (!programs.length) { root.append(el('p', 'cart-footnote', '这些条目尚无可核对的满赠规则，不能据此认定没有赠品。')); return root; }
  for (const program of programs) {
    const detail = el('details', 'gift-program'); detail.open = true;
    const summary = el('summary'); summary.append(el('strong', '', `${program.boothNumber} · ${program.authorLabel || '作者待核'}`), el('span', 'gift-policy', ({stack:'规则可计算',highest:'不叠加 · 最高档',choice:'二选一',unknown:'叠加 / 条件待核'})[program.policy] || '待核'));
    detail.append(summary);
    if (program.note) detail.append(el('p', 'cart-footnote', program.note));
    for (const reward of program.rows) {
      const line = el('div', 'gift-row'); line.dataset.status = reward.status;
      line.append(el('strong', '', reward.label), el('span', 'gift-result', giftStatusText(reward)));
      if (reward.condition) line.append(el('p', 'cart-footnote', reward.condition));
      if (reward.priceConditional) line.append(el('p', 'cart-footnote', '清单可能适用组合优惠；满赠按实际付款计算，折扣未确认前不承诺可领取数量。'));
      if (reward.unpriced) line.append(el('p', 'cart-footnote', `此范围还有${reward.unpriced}项未计价或仅领取意向，未加入消费金额。`));
      const link = sourceAnchor(reward.sourceUrl || program.sourceUrl); if (link) line.append(link);
      detail.append(line);
    }
    root.append(detail);
  }
  return root;
}
function renderCart() {
  const { cart, gifts } = currentShopping(); const root = $('cart-content');
  const summary = el('div', 'cart-summary');
  const total = el('div'); total.append(el('span', '', cart.unpriced ? '已知价格合计（尚非完整预算）' : '计划预算合计'), el('strong', '', formatMoney(cart.total)));
  summary.append(total, el('p', '', `${cart.lines.length}条计划 · ${cart.unpriced}条未计价 / 领取意向${cart.drawTotal ? ` · 其中随机抽次预算${formatMoney(cart.drawTotal)}` : ''}`));
  root.replaceChildren(summary);
  if (!cart.lines.length) { root.append(el('p', 'cart-empty', '还没有购物计划。打开摊位详情，在单品旁点「加入购物清单」；随机目标款可另设抽次预算。')); return; }
  root.append(el('p', 'cart-footnote', '预算按摊位、作者分组；只有原帖明确允许全摊累计的活动才跨作者合计。标价冲突、加购前提、随机款及库存均以现场为准；本清单不会下单。'));
  for (const group of cart.groups) {
    const section = el('section', 'cart-group');
    const head = el('div', 'cart-group-head'); head.append(el('h3', '', `${group.booth?.number || '待核摊位'} · ${group.author}`), el('strong', '', `${group.unpriced ? '已知小计 ' : '小计 '}${formatMoney(group.subtotal)}`));
    section.append(head);
    for (const offer of bundleHintsForLines(group.lines)) section.append(el('p','cart-bundle-note',`组合优惠待确认：${offer.quantity}件${formatMoney(Math.round(offer.price*100))}；本组已选${offer.quantitySelected}件${offer.possibleTotal !== null ? `，若全部适用则本组参考${formatMoney(offer.possibleTotal)}` : ''}。混选和配对范围未核，预算暂按单价，满赠需按实际付款重核。`));
    for (const line of group.lines) {
      const row = el('div', 'cart-line');
      if (line.product && line.booth) { const thumbnail = productThumbnail(line.product, line.booth); if (thumbnail) row.append(thumbnail); }
      const info = el('div', 'cart-line-info');
      info.append(el('strong', '', line.mode === 'draw' ? `随机抽取预算 · 参考${line.product?.name || line.key}` : line.product?.name || line.key));
      info.append(el('p', 'product-meta', line.mode === 'draw' ? `${line.offer?.label || '抽价待核'}；${line.offer?.drawsPerUnit > 1 ? `已选${line.quantity}组，共${line.quantity * line.offer.drawsPerUnit}抽；数量表示组数` : '数量表示随机购买次数'}` : line.product ? productPriceText(line.product) : '来源条目待恢复'));
      if (line.reason) info.append(el('p', 'cart-line-warning', line.reason));
      if (line.product && productNoteText(line.product)) { const note = el('details', 'cart-line-condition'); note.append(el('summary', '', '购买 / 领取条件'), el('p', 'product-meta', productNoteText(line.product))); const source = sourceAnchor(line.product.sourceUrl || line.booth?.sourceUrl,'打开来源原帖'); if (source) note.append(source); info.append(note); }
      row.append(info);
      const controls = el('div', 'cart-line-controls');
      const quantityLabel = el('label', '', line.mode === 'draw' ? (line.offer?.drawsPerUnit > 1 ? '组数' : '抽次') : isRandomTarget(line.product || {}) || isCombinationChoice(line.product || {}) ? '目标数量' : '数量');
      const input = el('input'); input.type = 'number'; input.min = '1'; input.max = '999'; input.step = '1'; input.value = line.quantity; input.inputMode = 'numeric'; input.setAttribute('aria-label', `${line.mode === 'draw' ? '随机抽次' : '购物数量'}：${line.product?.name || line.key}`);
      input.addEventListener('change', () => changeCartQuantity(line.key, line.mode, Number(input.value))); quantityLabel.append(input);
      controls.append(quantityLabel, el('strong', '', line.subtotal === null ? '未计价' : formatMoney(line.subtotal)), button('移除', 'text-button', () => removeCartLine(line.key,line.mode), {'aria-label':`移除${line.mode === 'draw' ? '随机抽次' : ''}：${line.product?.name || line.key}`}));
      row.append(controls); section.append(row);
    }
    root.append(section);
  }
  root.append(renderGiftPrograms(gifts));
  refreshPlatformLayout(root);
}
function shoppingTextLines() {
  const { cart, gifts } = currentShopping();
  if (!cart.lines.length) return [];
  const lines = ['','购物清单与满赠估算',`已知价格合计：${formatMoney(cart.total)}；未计价 / 领取意向${cart.unpriced}条。随机预算${formatMoney(cart.drawTotal)}。`,'每位作者按一次结算估算，库存和条件现场核实。'];
  for (const group of cart.groups) {
    lines.push('',`${group.booth?.number || '摊位待核'} · ${group.author} · 已知小计${formatMoney(group.subtotal)}`);
    for (const line of group.lines) { lines.push(`${line.mode === 'draw' ? '[随机抽次预算，不保证目标款]' : '[购物 / 领取计划]'} ${line.product?.name || line.key} ×${line.quantity}${line.mode === 'draw' ? line.offer?.drawsPerUnit > 1 ? `组（共${line.quantity * line.offer.drawsPerUnit}抽）` : '次' : ''} · ${line.subtotal === null ? '未计价' : formatMoney(line.subtotal)}`); if (line.product && productNoteText(line.product)) lines.push(`  条件：${productNoteText(line.product)}`); if (line.product?.sourceUrl || line.booth?.sourceUrl) lines.push(`  来源：${line.product?.sourceUrl || line.booth.sourceUrl}`); }
  }
  lines.push('','满赠估算（不代表已领取）');
  for (const program of gifts) { lines.push(`${program.boothNumber} · ${program.authorLabel}：${program.note || ''}`); for (const row of program.rows) lines.push(`  ${row.label}：${giftStatusText(row)}\n  ${row.condition}\n  来源：${row.sourceUrl || program.sourceUrl || '待核'}`); }
  return lines;
}
function exportShoppingList() {
  const lines = shoppingTextLines(); if (!lines.length) return toast('购物清单还是空的');
  download(`绝区零FES-购物清单-${dateStamp()}.txt`,lines.join('\n'),'text/plain;charset=utf-8'); toast(PLATFORM ? '清单已生成，长按复制' : '已导出购物数量、预算与满赠来源');
}

$('event-status').textContent = [eventInfo.edition, eventInfo.city, eventInfo.date].filter(Boolean).join(' · ') || eventInfo.status || '活动场次待确认';
$('all-view').addEventListener('click', resetFilters);
$('open-add').addEventListener('click', openAdd);
$('reset-filters').addEventListener('click', resetFilters);
$('search').addEventListener('input', e => { query = e.target.value; visibleBoothLimit = 12; clearTimeout(searchTimer); if (PLATFORM) searchTimer = setTimeout(render, 160); else render(); });
$('open-cart').addEventListener('click', openCart);
$('cart-export').addEventListener('click', exportShoppingList);
$('character-filter').addEventListener('change', e => { character = e.target.value; render(); });
$('faction-filter').addEventListener('change', e => { faction = e.target.value; render(); });
$('category-filter').addEventListener('change', e => { category = e.target.value; render(); });
$('acquisition-filter').addEventListener('change', e => { acquisition = e.target.value; render(); });
$('sort').addEventListener('change', e => { sort = e.target.value; render(); });
$('backup-export').addEventListener('click', exportBackup);
$('backup-import').addEventListener('click', openImportBackup);
$('list-export').addEventListener('click', exportList);
$('import-file').addEventListener('change', async e => { await importBackup(e.target.files[0]); e.target.value = ''; });
for (const node of document.querySelectorAll('[data-close]')) node.addEventListener('click', () => $(node.dataset.close).close());
$('booth-dialog').addEventListener('close', () => { activeBooth = null; });
$('add-form').addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(e.target);
  const value = key => String(data.get(key) || '').trim();
  $('form-error').textContent = '';
  if (!value('name')) { $('form-error').textContent = '请填写摊位名称。'; return; }
  if (state.customBooths.length >= 1000) { $('form-error').textContent = '个人摊位已达到 1000 个上限，请先整理资料。'; return; }
  const sourceUrl = value('sourceUrl');
  if (sourceUrl && !safeLink(sourceUrl)) { $('form-error').textContent = '请使用 HTTPS 小红书或 xhslink 分享链接，或先留空。'; return; }
  const productNames = [...new Set(value('products').split(/\r?\n/).map(v => v.trim()).filter(Boolean))];
  if (productNames.length > 100 || productNames.some(v => v.length > 120)) { $('form-error').textContent = '最多添加 100 款制品，每款名称不超过 120 字。'; return; }
  const booth = { id: uid('custom'), event: value('event'), area: value('area'), number: value('number'), name: value('name'), creator: { name: value('creator'), xhsId: value('xhsId'), profileUrl: '' }, sourceUrl, verifiedAt: null, verification: 'unverified', description: value('description'), tags: [], products: productNames.map(name => ({ id: uid('product'), name, category: '待分类', acquisition: 'unknown', characters: [], price: null, note: '' })) };
  try { validateBooth(booth); } catch (error) { $('form-error').textContent = error.message; return; }
  state.customBooths.push(booth);
  if (data.get('favorite')) state.favorites.push(booth.id);
  saveState(); $('add-dialog').close(); resetFilters(); toast('已添加到本机，摊位资料标记为未核实');
});
document.addEventListener('keydown', e => {
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); $('search').focus(); }
});
window.addEventListener('storage', e => {
  if (PLATFORM) return;
  if (e.key !== STORAGE_KEY || !e.newValue || !storageAvailable) return;
  try { state = validateState(JSON.parse(e.newValue)); render(); if ($('cart-dialog').open && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) renderCart(); if (activeBooth && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) renderDetail(activeBooth); } catch { /* Keep the last valid local state. */ }
});
render();
