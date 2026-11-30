import { eventInfo, booths } from './data.js?v=20261127-character-corrections';
import { normalizeCharacters, characterTagsForProduct, characterGroupsFor, characterSearchText, normalizeSearchText } from './characters.js?v=20261127-character-corrections';
import { factionsOf, charactersForFaction, matchesFactionCharacter, factionSearchText } from './factions.js?v=20261127-character-corrections';
import { productTypeGroups, productTypeGroup } from './product-types.js?v=20261126-types';
import { productNoteText, productGroupKeys } from './product-notes.js?v=20261127-character-corrections';
import { productDisplayName } from './product-names.js?v=20261127-character-corrections';
import { cartStateFromBackup, mergeCartBackups, calculateCart, evaluateGiftRules, formatMoney, randomOffer, isRandomTarget, isCombinationChoice, bundleHintsForLines } from './cart.js?v=20261127-character-corrections';
import { getGiftRules } from './gift-rules.js';
import { photoReferences } from './photo-references.js?v=20261127-real-photos';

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
let refreshInProgress = false;
let state = loadState();
let area = 'all';
let query = '';
let category = 'all';
let character = 'all';
let faction = 'all';
let acquisition = 'all';
let sort = 'booth';
let collectionView = 'all';
let activeBooth = null;
let toastTimer;
let detailGrouping = 'category';
let detailAcquisition = 'all';
let detailCharacter = 'all';
let detailCharacterQuery = '';
let visibleBoothLimit = 12;
let boothListObserver = null;
let boothListRevision = 0;
let boothListFilterKey = '';
let searchTimer;
const openSetOptions = new Set();
const detailGroupStates = new Map();
const detailGroupLimits = new Map();
let detailSelectionUpdaters = [];
let collectionSelectionUpdaters = [];
let collectionRenderKey = '';
const collectionGroupNodes = new Map();
const collectionProductNodes = new Map();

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
  const svg = svgNode('svg', { width: crop.width, height: crop.height, viewBox: `${crop.x} ${crop.y} ${crop.width} ${crop.height}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': alt, class: 'product-crop-photo' });
  svg.style.aspectRatio = `${crop.width} / ${crop.height}`;
  const title = svgNode('title'); title.textContent = alt;
  const clipId = uid('product-clip');
  const defs = svgNode('defs'); const clip = svgNode('clipPath', { id: clipId, clipPathUnits: 'userSpaceOnUse' });
  clip.append(svgNode('rect', { x: crop.x, y: crop.y, width: crop.width, height: crop.height })); defs.append(clip);
  const original = svgNode('image', { href: posterSrc(image), x: 0, y: 0, width: image.sourceWidth, height: image.sourceHeight, preserveAspectRatio: 'none', 'clip-path': `url(#${clipId})` });
  original.addEventListener('error', () => {
    if (PLATFORM) {
      const retry = button('图片暂不可用，点此重试', 'poster-unavailable', () => { retry.replaceWith(svg); original.setAttribute('href', posterSrc(image)); });
      svg.replaceWith(retry); return;
    }
    svg.replaceWith(el('span', 'poster-unavailable', '本地商品图暂不可用，请使用包含图片的完整文件。'));
  });
  svg.append(title, defs, original); return svg;
}
function productThumbnail(product, booth, className = 'product-thumbnail') {
  const image = imageForProduct(product);
  if (!image) return null;
  const name = productDisplayName(product);
  const thumbnail = button('', className, () => openProductImage(product, booth), { 'aria-label': `查看商品图：${name}` });
  thumbnail.append(productVisual({ ...image, alt: name }, name)); return thumbnail;
}
function productReferences(product, booth) {
  return (photoReferences[productKey(booth.id, product.id)] || []).map(reference => {
    try { return validateProductImage(reference); } catch { return null; }
  }).filter(Boolean);
}
function openProductImage(product, booth, initialView = 'preview') {
  const image = imageForProduct(product); if (!image) return;
  const name = productDisplayName(product);
  const references = productReferences(product, booth);
  const selectedIndex = initialView === 'reference' && references.length ? 1 : 0;
  const initialImage = selectedIndex ? references[0] : image;
  $('poster-title').textContent = name;
  const frame = el('div', 'product-viewer-frame');
  frame.append(productVisual({ ...initialImage, alt: selectedIndex ? `${name} · 实拍参考` : name }, name));
  $('poster-content').replaceChildren(frame, el('p', 'poster-caption', `${booth.name} · ${productPriceText(product)}`));
  if (references.length) {
    const choices = [{ image, label: '预览图' }, ...references.map((reference, index) => ({ image: reference, label: references.length === 1 ? '实拍参考' : `实拍参考 ${index + 1}` }))];
    const controls = el('div', 'product-image-choices');
    controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', '商品图片');
    choices.forEach((choice, index) => {
      const control = button(choice.label, 'product-image-choice', () => {
        frame.replaceChildren(productVisual({ ...choice.image, alt: `${name} · ${choice.label}` }, name));
        frame.scrollTop = 0;
        for (const sibling of controls.children) sibling.setAttribute('aria-pressed', String(sibling === control));
      }, { 'aria-pressed': String(index === selectedIndex) });
      controls.append(control);
    });
    $('poster-content').prepend(controls);
  }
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
  refreshDetailSelections(boothId);
}
function setProduct(boothId, productId, status) {
  const key = productKey(boothId, productId);
  if (state.productStates[key] === status) delete state.productStates[key];
  else state.productStates[key] = status;
  saveState(); render(); refreshDetailSelections(boothId);
}
function registerDetailSelectionUpdater(node, update) {
  update(); detailSelectionUpdaters.push({ node, update });
}
function refreshDetailSelections(boothId) {
  if (activeBooth !== boothId) return;
  const dialog = $('booth-dialog');
  const top = dialog.scrollTop, left = dialog.scrollLeft;
  // Update controls and counts in place. The product rows, images, expanded
  // groups and their already-loaded pages stay mounted throughout the click.
  detailSelectionUpdaters = detailSelectionUpdaters.filter(entry => entry.node.isConnected);
  for (const entry of detailSelectionUpdaters) entry.update();
  refreshPlatformLayout($('booth-detail'));
  dialog.scrollTop = top; dialog.scrollLeft = left;
}
function updateSelect(id, values, selected, defaultLabel) {
  const select = $(id);
  select.replaceChildren(new Option(defaultLabel, 'all'));
  for (const value of values) select.add(new Option(value, value));
  select.value = values.includes(selected) ? selected : 'all';
  return select.value;
}
function matchesQuery(booth, selectedProducts = null) {
  if (!query.trim()) return true;
  const terms = normalizeSearchText(query).split(/\s+/);
  const haystack = normalizeSearchText([booth.name, booth.number, booth.area, booth.event, booth.creator?.name, booth.creator?.xhsId, ...(booth.creators || []).flatMap(c=>[c.name,c.xhsId]), ...(!selectedProducts ? [booth.description, ...(booth.tags || [])] : []), ...(selectedProducts || productsFor(booth)).flatMap(p => [p.name, productDisplayName(p), p.category, productCategory(p), ACQUISITIONS[acquisitionOf(p)], characterSearchText(characterTagsForProduct(p)), factionSearchText(p)])].join(' '));
  return terms.every(term => haystack.includes(term));
}
function isProductCollection() { return collectionView === 'wanted' || collectionView === 'owned'; }
function collectionProductsFor(booth) {
  const seen = new Set();
  return allProductsFor(booth).filter(product => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return state.productStates[productKey(booth.id, product.id)] === collectionView && productMatchesFilters(product) && matchesQuery(booth, [product]);
  });
}
function filteredBooths() {
  return allBooths().filter(b => (area === 'all' || b.area === area) && (collectionView !== 'favorites' || isFavorite(b.id)) && (isProductCollection() ? collectionProductsFor(b).length > 0 : ((category === 'all' && acquisition === 'all' && character === 'all' && faction === 'all') || productsFor(b).some(productMatchesFilters)) && matchesQuery(b))).sort((a, b) => {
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
  for (const value of ['all', 'favorites', 'wanted', 'owned']) $('summary-' + value).setAttribute('aria-pressed', String(collectionView === value));
  const filterProducts = all.flatMap(b => isProductCollection() ? allProductsFor(b) : productsFor(b));
  const availableTypes = new Set(filterProducts.map(productCategory));
  category = updateSelect('category-filter', productTypeGroups.filter(value => availableTypes.has(value)), category, '所有制品');
  faction = updateSelect('faction-filter', [...new Set(filterProducts.flatMap(factionsOf))].sort((a,b)=>a.localeCompare(b,'zh-CN')), faction, '所有阵营');
  const availableCharacters = characterGroupsFor(filterProducts.flatMap(product => charactersForFaction(characterTagsForProduct(product), faction)));
  character = updateSelect('character-filter', availableCharacters.sort((a,b)=>a.localeCompare(b,'zh-CN')), character, '所有角色（含多人图）');
  $('acquisition-filter').value = acquisition;
  $('sort').value = sort;
  $('area-filters').replaceChildren(...AREAS.map(value => {
    const count = all.filter(b => value === 'all' || b.area === value).length;
    const node = button('', `area-button${area === value ? ' active' : ''}`, () => { if (value === 'all') resetFilters(); else { area = value; render(); } }, { 'aria-pressed': String(area === value) });
    const countLabel = el('span', 'area-count', String(count));
    node.setAttribute('aria-label', `${areaName(value)}，${count} 个摊位`);
    node.append(el('span', 'area-symbol', value === 'all' ? '▦' : value === 'unknown' ? '?' : value), el('span', '', areaName(value)), countLabel);
    return node;
  }));
  const filtered = filteredBooths();
  const productCollection = isProductCollection();
  const count = productCollection ? filtered.reduce((sum, booth) => sum + collectionProductsFor(booth).length, 0) : filtered.length;
  $('results-label').textContent = { all: '摊位图鉴', favorites: '想去的摊位', wanted: '心愿制品', owned: '已入手的制品' }[collectionView];
  $('results-count').textContent = count;
  $('active-filter-summary').textContent = [areaName(area), category !== 'all' ? category : '', faction !== 'all' ? faction : '', character !== 'all' ? character : '', acquisition !== 'all' ? ACQUISITIONS[acquisition] : '', query.trim() ? `搜索「${query.trim()}」` : '', `共 ${count} ${productCollection ? '条制品' : '个摊位'}`].filter(Boolean).join(' · ');
  if (productCollection) renderCollectionProducts(filtered);
  else { clearCollectionProducts(); renderAreaAtlas(filtered); }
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
  if (boothListObserver) { boothListObserver.disconnect(); boothListObserver = null; }
  const revision = ++boothListRevision;
  const filterKey = JSON.stringify([collectionView, area, query, category, character, faction, acquisition, sort]);
  if (filterKey !== boothListFilterKey) { visibleBoothLimit = 12; boothListFilterKey = filterKey; }
  const grid = $('booth-grid');
  // Keep area order stable before taking a page, so new cards only append below
  // existing cards and scrolling never moves an earlier area into view.
  const ordered = AREAS.filter(value => value !== 'all').flatMap(value => filtered.filter(booth => booth.area === value));
  const automatic = PLATFORM && typeof globalThis.IntersectionObserver === 'function';
  let rendered = 0;
  let currentArea = '';
  let areaCount = 0;
  let countLabel;
  function appendBooths(limit) {
    while (rendered < Math.min(limit, ordered.length)) {
      const booth = ordered[rendered++];
      if (booth.area !== currentArea) {
        currentArea = booth.area; areaCount = 0;
        const heading = el('div', 'area-group-heading');
        const badge = el('span', 'area-badge', areaName(currentArea)); badge.dataset.area = currentArea;
        countLabel = el('span', ''); heading.append(badge, countLabel); grid.append(heading);
      }
      areaCount += 1; countLabel.textContent = `${areaCount} 个摊位`;
      grid.append(renderCard(booth));
    }
    refreshPlatformLayout(grid);
  }
  grid.replaceChildren();
  appendBooths(automatic ? visibleBoothLimit : ordered.length);
  if (!automatic || rendered >= ordered.length) return;
  const sentinel = el('div', '');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.gridColumn = '1 / -1'; sentinel.style.height = '1px';
  grid.append(sentinel);
  try {
    const observer = new globalThis.IntersectionObserver(entries => {
      if (revision !== boothListRevision || !sentinel.isConnected || !entries.some(entry => entry.isIntersecting)) return;
      observer.unobserve(sentinel); sentinel.remove();
      visibleBoothLimit += 12; appendBooths(visibleBoothLimit);
      if (rendered < ordered.length) { grid.append(sentinel); observer.observe(sentinel); }
      else { observer.disconnect(); boothListObserver = null; }
    }, { rootMargin: '480px 0px' });
    boothListObserver = observer; observer.observe(sentinel);
  } catch {
    // An older or restricted WebView must still expose the complete catalogue.
    if (boothListObserver) { boothListObserver.disconnect(); boothListObserver = null; }
    sentinel.remove(); appendBooths(ordered.length);
  }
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
      row.append(el('span', 'card-preview-name', productDisplayName(product)), el('span', 'card-preview-price', typeof product.price === 'number' ? productPriceText(product) : ACQUISITIONS[acquisitionOf(product)])); representatives.append(row);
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
function clearCollectionProducts() {
  collectionRenderKey = ''; collectionSelectionUpdaters = [];
  collectionGroupNodes.clear(); collectionProductNodes.clear();
}
function registerCollectionSelectionUpdater(node, update) {
  update(); collectionSelectionUpdaters.push({ node, update });
}
function renderCollectionProducts(filtered) {
  if (boothListObserver) { boothListObserver.disconnect(); boothListObserver = null; }
  boothListRevision += 1;
  const grid = $('booth-grid');
  const key = JSON.stringify([collectionView, area, query, category, character, faction, acquisition, sort]);
  if (collectionRenderKey !== key) {
    clearCollectionProducts(); grid.replaceChildren(); collectionRenderKey = key;
  }
  boothListFilterKey = key;
  const groups = filtered.map(booth => ({ booth, products: collectionProductsFor(booth) }));
  const visibleBooths = new Set(groups.map(group => group.booth.id));
  const visibleProducts = new Set(groups.flatMap(group => group.products.map(product => productKey(group.booth.id, product.id))));
  for (const [id, entry] of collectionProductNodes) if (!visibleProducts.has(id)) { entry.node.remove(); collectionProductNodes.delete(id); }
  for (const [id, entry] of collectionGroupNodes) if (!visibleBooths.has(id)) { entry.node.remove(); collectionGroupNodes.delete(id); }
  groups.forEach(({ booth, products }, groupIndex) => {
    let group = collectionGroupNodes.get(booth.id);
    if (!group) {
      const node = el('article', 'collection-booth');
      const heading = el('div', 'collection-booth-header');
      const title = el('h3', '', [booth.number, booth.name].filter(Boolean).join(' · '));
      const count = el('span', '');
      heading.append(title, count, button('查看摊位', 'text-button', () => openDetail(booth.id)));
      const list = el('div', 'collection-product-list'); node.append(heading, list);
      group = { node, list, count }; collectionGroupNodes.set(booth.id, group);
    }
    group.count.textContent = `${products.length} 条制品`;
    if (grid.children[groupIndex] !== group.node) grid.insertBefore(group.node, grid.children[groupIndex] || null);
    products.forEach((product, index) => {
      const id = productKey(booth.id, product.id);
      const signature = JSON.stringify(product);
      let entry = collectionProductNodes.get(id);
      if (!entry || entry.signature !== signature) {
        if (entry) entry.node.remove();
        const node = renderProductRow(booth.id, product, { registerUpdate: registerCollectionSelectionUpdater, includeComponents: false });
        entry = { node, signature }; collectionProductNodes.set(id, entry);
      }
      if (group.list.children[index] !== entry.node) group.list.insertBefore(entry.node, group.list.children[index] || null);
    });
  });
  // Quantity changes refresh the existing controls without remounting images,
  // moving focus or touching the separate detail-dialog updater registry.
  collectionSelectionUpdaters = collectionSelectionUpdaters.filter(entry => entry.node.isConnected);
  for (const entry of collectionSelectionUpdaters) entry.update();
  refreshPlatformLayout(grid);
}
function renderEmpty(total) {
  const node = $('empty-state');
  node.replaceChildren(el('div', 'empty-art', '▦'));
  const noData = !total;
  const hasCollection = collectionView === 'favorites' ? allBooths().some(booth => isFavorite(booth.id)) : isProductCollection() ? allBooths().some(booth => allProductsFor(booth).some(product => state.productStates[productKey(booth.id, product.id)] === collectionView)) : true;
  const title = noData ? '暂无摊位资料' : !hasCollection ? { favorites: '还没有想去的摊位', wanted: '还没有心愿制品', owned: '还没有已入手的制品' }[collectionView] : `还没有符合条件的${isProductCollection() ? '制品' : '摊位'}`;
  const text = noData ? '当前还没有收录的摊位，可以前往小红书查看创作者官宣。' : !hasCollection ? { favorites: '点击摊位的「想去」即可收藏。', wanted: '点击制品的「想要」即可加入心愿。', owned: '点击制品的「已入手」即可记录。' }[collectionView] : '试试其他筛选，或重置查看全部摊位。';
  node.append(el('h3', '', title), el('p', '', text));
  const actions = el('div', 'empty-actions');
  if (noData) {
    const searchLink = el('a', 'button button-outline', '去小红书搜索');
    searchLink.href = 'https://www.xiaohongshu.com/search_result?keyword=%E7%BB%9D%E5%8C%BA%E9%9B%B6fes';
    searchLink.target = '_blank'; searchLink.rel = 'noopener noreferrer';
    actions.append(searchLink);
  } else actions.append(button('重置筛选', 'button button-dark', resetFilters));
  node.append(actions);
}
function openDetail(boothId) {
  activeBooth = boothId;
  detailAcquisition = acquisition;
  detailCharacter = 'all';
  detailCharacterQuery = '';
  renderDetail(boothId);
  $('booth-dialog').showModal();
}
function renderProductRow(boothId, product, rowOptions = {}) {
  const registerUpdate = rowOptions.registerUpdate || registerDetailSelectionUpdater;
  const row = el('div', 'product-row');
  const information = el('div', 'product-information');
  information.append(el('div', 'product-name', productDisplayName(product)));
  const attributes = el('div', 'product-attributes');
  const acquisitionBadge = el('span', 'acquisition-badge', ACQUISITIONS[acquisitionOf(product)]); acquisitionBadge.dataset.acquisition = acquisitionOf(product);
  attributes.append(el('span', 'tag', productCategory(product)), acquisitionBadge);
  if ((category !== 'all' || acquisition !== 'all') && productMatchesFilters(product)) attributes.append(el('span', 'filter-match-badge', '符合图鉴筛选'));
  const characterLabel = charactersOf(product).join('、') || (product.characterIdentification === 'not-applicable' ? '无角色图案' : product.characterIdentification === 'not-shown' ? '待公开' : '没认出来');
  information.append(attributes, el('div', 'product-meta product-price', product.parentProductId ? '套组内款式' : productPriceText(product)), el('div', 'product-meta', `${product.optionsCharacters?.length ? product.optionsMode === 'random' ? '可能角色' : '可选角色' : '角色'}：${characterLabel}`));
  if (product.creatorName) information.append(el('div', 'product-meta', `来源作者：${product.creatorName}`));
  if (product.imageStatus === 'placeholder') information.append(el('div', 'product-meta', '原帖仅示意占位，实际样式待公开'));
  const note = productNoteText(product);
  if (note) information.append(el('div', 'product-meta product-note', note));
  const productSource = sourceAnchor(product.sourceUrl, '商品原帖来源');
  if (productSource) information.append(productSource);
  const actions = el('div', 'product-actions');
  const key = productKey(boothId, product.id);
  const wantedButton = button('', 'product-toggle', () => setProduct(boothId, product.id, 'wanted'), { 'aria-label': `想要：${productDisplayName(product)}` });
  const ownedButton = button('', 'product-toggle owned', () => setProduct(boothId, product.id, 'owned'), { 'aria-label': `已入手：${productDisplayName(product)}` });
  actions.append(wantedButton, ownedButton);
  registerUpdate(actions, () => {
    const status = state.productStates[key];
    wantedButton.textContent = status === 'wanted' ? '♥ 想要' : '♡ 想要'; wantedButton.setAttribute('aria-pressed', String(status === 'wanted'));
    ownedButton.textContent = status === 'owned' ? '✓ 已入手' : '已入手'; ownedButton.setAttribute('aria-pressed', String(status === 'owned'));
  });
  if (!product.parentProductId) actions.append(productQuantityControl(boothId, product, 'item', registerUpdate));
  else {
    const remove = button('移出清单', 'product-toggle', () => removeCartLine(key, 'item'));
    actions.append(remove); registerUpdate(remove, () => { remove.hidden = !state.cart[key]; });
  }
  if (!product.parentProductId && randomOffer(product) && acquisitionOf(product) === 'sale') actions.append(productQuantityControl(boothId, product, 'draw', registerUpdate));
  const booth = allBooths().find(value => value.id === boothId);
  if (booth && productReferences(product, booth).length) {
    information.append(button('查看实拍', 'button button-outline product-reference-link', () => openProductImage(product, booth, 'reference'), { 'aria-label': `查看实拍：${productDisplayName(product)}` }));
  }
  const thumbnail = booth ? productThumbnail(product, booth) : null;
  if (thumbnail) { row.classList.add('has-product-image'); row.append(thumbnail); }
  row.append(information, actions);
  if (booth && !product.parentProductId && rowOptions.includeComponents !== false) {
    const components = allProductsFor(booth).filter(option => option.parentProductId === product.id);
    if (components.length) {
      const options = el('details', 'set-options');
      const optionsKey = productKey(boothId, product.id);
      options.open = openSetOptions.has(optionsKey);
      options.addEventListener('toggle', () => { if (!options.isConnected) return; if (options.open) openSetOptions.add(optionsKey); else openSetOptions.delete(optionsKey); });
      const summary = el('summary', ''); options.append(summary);
      registerUpdate(summary, () => {
        const wanted = components.filter(option => state.productStates[productKey(boothId, option.id)] === 'wanted').length;
        summary.textContent = `套组款式 · ${components.length}${wanted ? ` · ${wanted} 款想要` : ''}`;
      });
      for (const option of components) options.append(renderProductRow(boothId, option, rowOptions));
      row.append(options);
    }
  }
  return row;
}
function productQuantityControl(boothId, product, mode = 'item', registerUpdate = registerDetailSelectionUpdater) {
  const key = productKey(boothId, product.id);
  const offer = mode === 'draw' ? randomOffer(product) : null;
  const target = isRandomTarget(product) || isCombinationChoice(product);
  const label = mode === 'draw' ? (offer.drawsPerUnit > 1 ? '随机组数' : '随机抽次') : target ? '目标数量' : '清单数量';
  const groupHint = offer?.drawsPerUnit > 1 ? `（${offer.drawsPerUnit}抽/组）` : '';
  const addLabel = mode === 'draw' ? `规划${label}${groupHint}` : target ? '记录目标款' : acquisitionOf(product) === 'sale' ? '加入购物清单' : '记录领取意向';
  const add = () => addToCart(boothId, product.id, mode);
  const controls = el('div', '');
  controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', `${label}：${productDisplayName(product)}`);
  const decrease = button('−', 'product-quantity-button', () => {
    const current = (mode === 'draw' ? state.randomDraws : state.cart)[key]?.quantity || 0;
    if (current <= 1) removeCartLine(key, mode);
    else changeCartQuantity(key, mode, current - 1);
  }, { 'aria-label': `减少${label}：${productDisplayName(product)}` });
  const count = el('span', 'product-quantity-count');
  const increase = button('', '', add);
  controls.append(decrease, count, increase);
  registerUpdate(controls, () => {
    const quantity = (mode === 'draw' ? state.randomDraws : state.cart)[key]?.quantity || 0;
    controls.className = quantity ? `product-quantity${mode === 'item' ? ' cart-add' : ''}` : 'product-quantity-empty';
    decrease.hidden = !quantity; count.hidden = !quantity;
    decrease.title = quantity === 1 ? '减至0，移出清单' : '减少1';
    count.textContent = `${mode === 'item' ? target ? '目标' : '清单' : label} ×${quantity}${groupHint}`;
    increase.textContent = quantity ? '＋' : `＋ ${addLabel}`;
    increase.className = quantity ? 'product-quantity-button' : `product-toggle${mode === 'item' ? ' cart-add' : ''}`;
    increase.setAttribute('aria-label', `${quantity ? `增加${label}` : addLabel}：${productDisplayName(product)}`);
    increase.title = quantity ? '增加1' : addLabel; increase.disabled = quantity >= 999;
  });
  return controls;
}
function detailCharactersFor(product) {
  const search = normalizeSearchText(detailCharacterQuery);
  const tags = characterTagsForProduct(product);
  return charactersOf(product).filter(value => {
    if (detailCharacter !== 'all' && value !== detailCharacter) return false;
    const aliases = tags.filter(tag => characterGroupsFor([tag]).includes(value));
    return !search || characterSearchText([value, ...aliases]).includes(search);
  });
}
function matchesDetailCharacter(product) {
  return (detailCharacter === 'all' && !normalizeSearchText(detailCharacterQuery)) || detailCharactersFor(product).length > 0;
}
function renderProductBrowser(boothId, products) {
  const browser = el('div', 'product-browser');
  const controls = el('div', 'product-browse-controls');
  const results = el('div', 'product-browser-results');
  const updateResults = () => {
    const dialog = $('booth-dialog');
    const top = dialog.scrollTop;
    // Keep the search field mounted, including its focus, caret and IME state.
    detailSelectionUpdaters = detailSelectionUpdaters.filter(entry => !results.contains(entry.node) && entry.node.isConnected);
    results.replaceChildren(renderProductResults(boothId, products, updateResults));
    refreshPlatformLayout(results); dialog.scrollTop = top;
  };
  const roleControls = el('div', 'detail-character-controls');
  const searchLabel = el('label', 'detail-character-field', '搜索角色');
  const search = el('input'); search.type = 'search'; search.placeholder = '输入角色名或简称';
  search.setAttribute('aria-label', '摊位内角色搜索'); search.value = detailCharacterQuery;
  let composing = false;
  const applySearch = () => { detailCharacterQuery = search.value; updateResults(); };
  search.addEventListener('compositionstart', () => { composing = true; });
  search.addEventListener('compositionend', () => { composing = false; applySearch(); });
  search.addEventListener('input', () => { if (!composing) applySearch(); });
  searchLabel.append(search);
  const roleLabel = el('label', 'detail-character-field', '选择角色');
  const roleSelect = el('select'); roleSelect.setAttribute('aria-label', '摊位内角色筛选');
  roleSelect.add(new Option('所有角色', 'all'));
  const roles = [...new Set(products.flatMap(charactersOf))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
  for (const role of roles) roleSelect.add(new Option(role, role));
  if (!roles.includes(detailCharacter)) detailCharacter = 'all';
  roleSelect.value = detailCharacter;
  roleSelect.addEventListener('change', () => {
    detailCharacter = roleSelect.value; detailCharacterQuery = ''; search.value = ''; updateResults();
  });
  roleLabel.append(roleSelect);
  const reset = button('清除角色筛选', 'text-button', () => {
    detailCharacter = 'all'; detailCharacterQuery = ''; search.value = ''; roleSelect.value = 'all'; updateResults();
  });
  roleControls.append(searchLabel, roleLabel, reset);
  const grouping = el('label', 'grouping-label', '浏览方式');
  const select = el('select'); select.setAttribute('aria-label', '制品分组方式');
  select.add(new Option('按制品类型分组', 'category')); select.add(new Option('按角色分组', 'character')); select.value = detailGrouping;
  select.addEventListener('change', () => { detailGrouping = select.value; updateResults(); }); grouping.append(select);
  controls.append(roleControls, grouping); browser.append(controls, results);
  results.append(renderProductResults(boothId, products, updateResults));
  return browser;
}
function renderProductResults(boothId, products, updateResults) {
  const browser = el('div');
  const matchingCharacters = products.filter(matchesDetailCharacter);
  const filters = el('div', 'detail-acquisition-filters'); filters.setAttribute('aria-label', '详情获取方式筛选');
  for (const value of ['all', ...Object.keys(ACQUISITIONS)]) {
    const count = matchingCharacters.filter(product => value === 'all' || acquisitionOf(product) === value).length;
    if (!count && value !== 'all' && detailAcquisition !== value) continue;
    filters.append(button(`${value === 'all' ? '全部' : ACQUISITIONS[value]} ${count}`, `detail-filter-button${detailAcquisition === value ? ' active' : ''}`, () => { detailAcquisition = value; updateResults(); }, { 'aria-pressed': String(detailAcquisition === value) }));
  }
  browser.append(filters);
  const selected = matchingCharacters.filter(product => detailAcquisition === 'all' || acquisitionOf(product) === detailAcquisition);
  if (!selected.length) { browser.append(el('p', 'product-empty', '暂无符合当前筛选的制品。')); return browser; }
  const groups = new Map();
  for (const product of selected) {
    const characters = detailCharactersFor(product);
    const groupKeys = productGroupKeys(product, detailGrouping, characters, productCategory(product));
    for (const key of groupKeys) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(product);
    }
  }
  const entries = [...groups.entries()].sort((a, b) => {
    if (detailGrouping === 'character') {
      const unknownOrder = Number(a[0] === '没认出来') - Number(b[0] === '没认出来');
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
    const wantedLabel = el('span', 'group-wanted-count'); summary.append(wantedLabel);
    registerDetailSelectionUpdater(wantedLabel, () => {
      const wanted = allProductsFor(allBooths().find(booth => booth.id === boothId)).filter(product => (groupProductIds.has(product.id) || groupProductIds.has(product.parentProductId)) && state.productStates[productKey(boothId, product.id)] === 'wanted').length;
      wantedLabel.textContent = `${wanted} 想要`; wantedLabel.hidden = !wanted;
    });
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
  const destination = $('booth-detail');
  const dialog = $('booth-dialog');
  const previousTop = destination.dataset.boothId === boothId && dialog.open ? dialog.scrollTop : 0;
  const root = document.createDocumentFragment();
  detailSelectionUpdaters = [];
  const head = el('div', 'detail-header');
  const headText = el('div');
  const badge = el('span', 'area-badge', `${areaName(booth.area)} · ${booth.number || '摊位号待确认'}`); badge.dataset.area = booth.area;
  const detailTitle = el('h2', '', booth.name); detailTitle.id = 'detail-title';
  headText.append(badge, detailTitle);
  const favorite = button('', 'favorite-button', () => toggleFavorite(boothId));
  registerDetailSelectionUpdater(favorite, () => { favorite.textContent = isFavorite(boothId) ? '★ 已想去' : '☆ 想去'; favorite.setAttribute('aria-pressed', String(isFavorite(boothId))); });
  head.append(headText, favorite);
  const meta = el('div', 'detail-meta');
  for (const creator of xhsCreatorsFor(booth)) meta.append(el('p', '', xhsCreatorLabel(creator)));
  meta.append(el('p', '', `活动：${booth.event || '场次待确认'}`));
  root.append(head, meta);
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
  section.append(el('h3', '', '制品心愿单'), button('查看购物清单与满赠', 'button button-outline', openCart));
  const products = productsFor(booth);
  if (!products.length) section.append(el('div', 'product-empty', '还没有收录制品。'));
  else section.append(renderProductBrowser(boothId, products));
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
  destination.replaceChildren(root); destination.dataset.boothId = boothId;
  refreshPlatformLayout(destination); dialog.scrollTop = previousTop;
}
async function deleteCustomBooth(booth) {
  if (!await requestConfirmation(`删除「${booth.name}」以及它的本机标记、个人制品和备注？此操作无法撤销。`)) return;
  state.customBooths = state.customBooths.filter(b => b.id !== booth.id);
  state.favorites = state.favorites.filter(id => id !== booth.id);
  delete state.notes[booth.id]; delete state.customProducts[booth.id];
  for (const collection of [state.productStates, state.cart, state.randomDraws]) for (const key of Object.keys(collection)) if (key.startsWith(`${booth.id}/`)) delete collection[key];
  saveState(); $('booth-dialog').close(); activeBooth = null; render(); toast('已删除个人摊位');
}
function showCollection(view) {
  collectionView = ['favorites', 'wanted', 'owned'].includes(view) ? view : 'all';
  area = 'all'; query = ''; category = 'all'; character = 'all'; faction = 'all'; acquisition = 'all'; sort = 'booth';
  clearTimeout(searchTimer); searchTimer = undefined;
  visibleBoothLimit = 12; boothListFilterKey = ''; boothListRevision += 1;
  if (boothListObserver) { boothListObserver.disconnect(); boothListObserver = null; }
  clearCollectionProducts();
  $('search').value = ''; render();
}
function resetFilters() { showCollection('all'); }
async function refreshPage() {
  if (refreshInProgress) return;
  refreshInProgress = true;
  const control = $('refresh-home');
  const label = control.textContent;
  control.disabled = true;
  control.textContent = '正在刷新…';
  let reloading = false;
  try {
    let revision;
    do {
      // A container save may still be pending while another selection changes.
      revision = saveRevision + 1;
      if (!await saveState()) {
        toast('记录未保存成功，暂未刷新，请先导出备份');
        return;
      }
    } while (revision !== saveRevision);
    window.location.reload();
    reloading = true;
  } catch {
    toast('页面刷新失败，请重试');
  } finally {
    if (!reloading) {
      refreshInProgress = false;
      control.disabled = false;
      control.textContent = label;
    }
  }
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
        lines.push(`${status === 'owned' ? '[已入手]' : '[想要]'} ${productDisplayName(p)} · ${productCategory(p)} · ${ACQUISITIONS[acquisitionOf(p)]} · ${productPriceText(p)}`);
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
  saveState(); render(); refreshDetailSelections(boothId); if ($('cart-dialog').open) renderCart();
  toast(mode === 'draw' ? '已增加随机抽次' : '已加入购物清单');
}
function openCart() { renderCart(); if (!$('cart-dialog').open) $('cart-dialog').showModal(); }
function changeCartQuantity(key, mode, quantity) {
  const target = mode === 'draw' ? state.randomDraws : state.cart;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) { toast('数量请输入1至999的整数'); if ($('cart-dialog').open) renderCart(); return; }
  target[key] = { quantity }; saveState(); render(); refreshDetailSelections(key.split('/')[0]);
  if ($('cart-dialog').open) renderCart();
}
function removeCartLine(key, mode) {
  delete (mode === 'draw' ? state.randomDraws : state.cart)[key];
  saveState(); render(); refreshDetailSelections(key.split('/')[0]); if ($('cart-dialog').open) renderCart();
}
function giftStatusText(row) {
  if (row.status === 'pending') return '待确认';
  if (row.status === 'superseded') return '已达低档 · 仅领最高档';
  if (row.status === 'choice') return `可选 ×${row.quantity}${row.unit || '份'} · 二选一`;
  if (row.status === 'estimate') return `预计符合 ×${row.quantity}${row.unit || '份'}`;
  if (row.status === 'threshold') return `本档已达 ×${row.quantity}${row.unit || '份'} · 叠加待确认`;
  if (row.missing > 0) return `还差 ${formatMoney(row.missing)}`;
  return '未满足';
}
function giftProgramLabels(program) {
  const labels = [];
  const policy = {highest:'仅领最高档',choice:'二选一',unknown:'叠加待确认'}[program.policy];
  if (policy) labels.push(policy);
  else if (program.policy === 'stack' && program.rows.length > 1) labels.push('档位可叠加');
  // Only purchase restrictions are displayed; transcription and calculation notes stay in the source data.
  const restrictions = {
    'a01-tier':'色纸每日3—10张 · 每人每日限1',
    'a03-4c':'单人单次消费 · 不循环累赠',
    'a04-fp':'PVC摆件不参与',
    'a05-yuya':'签绘每日20份',
    'a07-hamburger-order':'每单一组',
    'a07-hamburger-tiers':'方卡可累赠 · 纸袋每单1个',
    'a07-youmaobing':'默认随机 · 指定款需提前联系',
    'a09-h2o':'单人单笔消费',
    'a09-yl':'零零柬代发制品不参与',
    'b01-qs':'也可拍摊发帖领取 · 两种方式共1份',
    'b05-55':'纸袋每人限1',
    'b05-55-extra':'消费额外1张 · 到摊基础1张',
    'b06-rs':'仅「妄想萃取」企划',
    'b07-lvtu':'合摊累计范围待确认',
    'b08-yuyi':'仅第1弹作者商品',
    'b09-xmm-stickers':'任意消费选1张 · 每满10元加1张 · 满100元共12张',
    'b09-xmm-sketch':'需提前点单并备注角色＋文字 · 仅绝区零角色',
    'c02-kawaii':'两款纸袋限100 / 50个',
    'c03-caisena':'每满60元抽1次 · 每购1只娃娃抽3次 · 两种方式叠加待确认',
    'c05-wwc':'全摊累计 · 每项每人限1（粒粒除外）',
    'c07-via-stamp':'不循环 · 50元档单笔最多5张（累赠待确认）',
    'c07-via-bag':'每日限量 · 不循环',
    'c08-hj-set':'纸袋每款限300个 · 缺货凑不齐套组时改满145元赠',
    'c09-noon-towels':'离摊后不可更换',
    'c09-noon-buygift':'离摊后不可更换',
    'd01-ym':'每99元纸袋 / 海报交替循环',
    'd04-sevenhz':'仅《虹彩甜品》《循旧时梦》双企划累计',
    'd05-noah':'联合消费范围待确认'
  };
  if (restrictions[program.id]) labels.push(restrictions[program.id]);
  return labels;
}
function giftDisplayConditions(row) {
  const conditions = [];
  if (typeof row.threshold === 'number') conditions.push(`${row.repeat ? '每满' : '满'}${formatMoney(Math.round(row.threshold * 100))}`);
  else if (row.trigger === 'purchase') conditions.push('任意消费');
  else if (row.trigger === 'purchaseSteps') conditions.push('消费满额加赠');
  else if (row.trigger === 'product') {
    const ids = new Set(row.scope?.ids || []);
    const names = allBooths().flatMap(booth => allProductsFor(booth)).filter(product => ids.has(product.id)).map(product => productDisplayName(product));
    conditions.push(`购买${names.join(' / ') || '对应商品'}${row.minimumQuantity > 1 ? ` ×${row.minimumQuantity}` : ''}`);
  } else if (row.trigger === 'characters') conditions.push(`购买${(row.requiredCharacters || []).join('、')}角色商品`);
  if (row.scope?.characters?.length) conditions.push(`仅${row.scope.characters.join('、')}角色商品`);
  if (row.scope?.nameIncludes?.length) conditions.push(`仅${row.scope.nameIncludes.join(' / ')}商品`);
  if (row.cap) conditions.push(`最多${row.cap}${row.unit || '份'}`);
  const condition = productNoteText({ note: row.condition || '' });
  const extra = condition.split(/[；。]+/).map(value => value.trim()).filter(value => /关注|交换|打卡|发布|提前|每人|单人|单日|每日|最多|仅.*(?:系列|企划)|(?:任意|自选|任选).{0,8}(?:款|个|张)|\d+选\d+|[二三四五六七八九十]选[一二三四五]/.test(value));
  if ((!row.trigger && typeof row.threshold !== 'number') || row.scope?.prefixes?.length || extra.length) conditions.push(...extra);
  return [...new Set(conditions)].join(' · ');
}
function giftDisplayLabel(row) {
  const ids = new Set([row.id, ...(row.evidenceIds || [])]);
  const source = allBooths().flatMap(booth => allProductsFor(booth)).find(product => ids.has(product.id));
  const label = source ? productDisplayName({ ...source, name: row.label }) : row.label;
  return label.replace('（默认随机，不保证目标角色）', '（随机）').replace('（两图仅为目标款）', '').replace('（同档共2条，不再加60档1条）', '（共2条）').replace('（张数未说明）', '（数量待确认）');
}
function giftSections(programs) {
  const sections = [
    { key: 'available', title: '预计可获得', statuses: ['estimate', 'choice'] },
    { key: 'remaining', title: '尚未达到', statuses: ['unmet'] },
    { key: 'pending', title: '待确认', statuses: ['pending', 'threshold'] }
  ];
  return sections.map(section => ({
    key: section.key, title: section.title,
    programs: programs.map(program => ({ ...program, rows: program.rows.filter(row => section.statuses.includes(row.status)) })).filter(program => program.rows.length)
  }));
}
function renderGiftPrograms(programs) {
  const root = el('section', 'cart-gifts');
  root.append(el('h3', '', '满赠与随购赠品'));
  if (!programs.length) { root.append(el('p', 'cart-footnote', '暂无满赠记录')); return root; }
  for (const group of giftSections(programs)) {
    if (!group.programs.length && group.key !== 'available') continue;
    const section = el('section', `gift-section gift-section-${group.key}`);
    section.dataset.giftSection = group.key;
    section.append(el('h4', '', group.title));
    if (!group.programs.length) section.append(el('p', 'cart-footnote', '暂无'));
    for (const program of group.programs) {
      const detail = el('details', 'gift-program'); detail.open = true;
      const summary = el('summary'); summary.append(el('strong', '', `${program.boothNumber} · ${program.authorLabel || '作者待确认'}`));
      detail.append(summary);
      const labels = giftProgramLabels(programs.find(source => source.id === program.id) || program);
      if (labels.length) detail.append(el('p', 'gift-policy', labels.join(' · ')));
      for (const reward of program.rows) {
        const line = el('div', 'gift-row'); line.dataset.status = reward.status;
        line.append(el('strong', '', giftDisplayLabel(reward)), el('span', 'gift-result', giftStatusText(reward)));
        const conditions = giftDisplayConditions(reward);
        if (conditions) line.append(el('p', 'cart-footnote', conditions));
        const link = sourceAnchor(reward.sourceUrl || program.sourceUrl, '原帖'); if (link) line.append(link);
        detail.append(line);
      }
      section.append(detail);
    }
    root.append(section);
  }
  return root;
}
function renderCart() {
  const { cart, gifts } = currentShopping();
  const destination = $('cart-content'), dialog = $('cart-dialog');
  const previousTop = dialog.scrollTop, previousLeft = dialog.scrollLeft;
  const focusedKey = destination.contains(document.activeElement) ? document.activeElement.dataset.cartFocus : '';
  const root = document.createDocumentFragment();
  const commit = () => {
    destination.replaceChildren(root); refreshPlatformLayout(destination);
    if (focusedKey) {
      const replacement = [...destination.querySelectorAll('[data-cart-focus]')].find(node => node.dataset.cartFocus === focusedKey);
      if (replacement) { try { replacement.focus({ preventScroll: true }); } catch { replacement.focus(); } }
    }
    dialog.scrollTop = previousTop; dialog.scrollLeft = previousLeft;
  };
  const summary = el('div', 'cart-summary');
  const total = el('div'); total.append(el('span', '', cart.unpriced ? '已计价合计' : '预算合计'), el('strong', '', formatMoney(cart.total)));
  summary.append(total, el('p', '', `${cart.lines.length}条 · ${cart.unpriced}条未计价${cart.drawTotal ? ` · 随机预算 ${formatMoney(cart.drawTotal)}` : ''}`));
  root.append(summary);
  if (!cart.lines.length) { root.append(el('p', 'cart-empty', '购物清单为空')); commit(); return; }
  for (const group of cart.groups) {
    const section = el('section', 'cart-group');
    const head = el('div', 'cart-group-head'); head.append(el('h3', '', `${group.booth?.number || '待确认摊位'} · ${group.author}`), el('strong', '', `${group.unpriced ? '已计价小计 ' : '小计 '}${formatMoney(group.subtotal)}`));
    section.append(head);
    for (const line of group.lines) {
      const row = el('div', 'cart-line');
      if (line.product && line.booth) { const thumbnail = productThumbnail(line.product, line.booth); if (thumbnail) row.append(thumbnail); }
      const info = el('div', 'cart-line-info');
      info.append(el('strong', '', line.mode === 'draw' ? `随机抽取 · ${productDisplayName(line.product) || line.key}` : productDisplayName(line.product) || line.key));
      const price = line.product ? typeof line.product.price === 'number' || line.product.priceLabel ? productPriceText(line.product) : ({gift:'赠品',free:'无料'})[acquisitionOf(line.product)] || '价格待确认' : '商品待恢复';
      info.append(el('p', 'product-meta', line.mode === 'draw' ? `${line.offer?.label || '价格待确认'}${line.offer?.drawsPerUnit > 1 ? ` · ${line.quantity}组 / ${line.quantity * line.offer.drawsPerUnit}抽` : ''}` : price));
      if (line.product?.personalRecord && line.product.note) info.append(el('p', 'product-meta', line.product.note));
      row.append(info);
      const controls = el('div', 'cart-line-controls');
      const quantityLabel = el('label', '', line.mode === 'draw' ? (line.offer?.drawsPerUnit > 1 ? '组数' : '抽次') : isRandomTarget(line.product || {}) || isCombinationChoice(line.product || {}) ? '目标数量' : '数量');
      const input = el('input'); input.type = 'number'; input.min = '1'; input.max = '999'; input.step = '1'; input.value = line.quantity; input.inputMode = 'numeric'; input.setAttribute('aria-label', `${line.mode === 'draw' ? '随机抽次' : '购物数量'}：${productDisplayName(line.product) || line.key}`);
      input.dataset.cartFocus = `${line.mode}/${line.key}`;
      input.addEventListener('change', () => changeCartQuantity(line.key, line.mode, Number(input.value))); quantityLabel.append(input);
      controls.append(quantityLabel, el('strong', '', line.subtotal === null ? '未计价' : formatMoney(line.subtotal)), button('移除', 'text-button', () => removeCartLine(line.key,line.mode), {'aria-label':`移除${line.mode === 'draw' ? '随机抽次' : ''}：${productDisplayName(line.product) || line.key}`}));
      row.append(controls); section.append(row);
    }
    root.append(section);
  }
  root.append(renderGiftPrograms(gifts));
  commit();
}
function shoppingTextLines() {
  const { cart, gifts } = currentShopping();
  if (!cart.lines.length) return [];
  const lines = ['','购物清单与满赠',`已计价合计：${formatMoney(cart.total)} · 未计价${cart.unpriced}条${cart.drawTotal ? ` · 随机预算${formatMoney(cart.drawTotal)}` : ''}`];
  const notedBooths = new Set();
  for (const group of cart.groups) {
    lines.push('',`${group.booth?.number || '摊位待确认'} · ${group.author} · 小计${formatMoney(group.subtotal)}`);
    for (const line of group.lines) {
      lines.push(`${line.mode === 'draw' ? '[随机抽取]' : '[购物 / 领取]'} ${productDisplayName(line.product) || line.key} ×${line.quantity}${line.mode === 'draw' ? line.offer?.drawsPerUnit > 1 ? `组（${line.quantity * line.offer.drawsPerUnit}抽）` : '次' : ''} · ${line.subtotal === null ? '未计价' : formatMoney(line.subtotal)}`);
      if (line.product?.personalRecord && line.product.note) lines.push(`  备注：${line.product.note}`);
    }
    if (group.booth && !notedBooths.has(group.booth.id) && state.notes[group.booth.id]) {
      lines.push(`备注：${state.notes[group.booth.id]}`); notedBooths.add(group.booth.id);
    }
  }
  if (gifts.length) lines.push('','满赠与随购赠品');
  for (const group of giftSections(gifts)) {
    if (!group.programs.length) continue;
    lines.push('', group.title);
    for (const program of group.programs) {
      const labels = giftProgramLabels(gifts.find(source => source.id === program.id) || program);
      lines.push(`${program.boothNumber} · ${program.authorLabel}${labels.length ? ` · ${labels.join(' · ')}` : ''}`);
      for (const row of program.rows) {
        const conditions = giftDisplayConditions(row);
        lines.push(`  ${giftDisplayLabel(row)} · ${giftStatusText(row)}${conditions ? ` · ${conditions}` : ''}`);
      }
    }
  }
  return lines;
}
function exportShoppingList() {
  const lines = shoppingTextLines(); if (!lines.length) return toast('购物清单还是空的');
  download(`绝区零FES-购物清单-${dateStamp()}.txt`,lines.join('\n'),'text/plain;charset=utf-8'); toast(PLATFORM ? '清单已生成，长按复制' : '已导出购物数量、预算与满赠来源');
}

$('all-view').addEventListener('click', resetFilters);
$('reset-filters').addEventListener('click', resetFilters);
$('refresh-home').addEventListener('click', refreshPage);
for (const value of ['all', 'favorites', 'wanted', 'owned']) $('summary-' + value).addEventListener('click', () => {
  if (value === 'all') resetFilters(); else showCollection(value);
  $('results-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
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
$('poster-dialog').addEventListener('close', () => { $('poster-content').replaceChildren(); });
document.addEventListener('keydown', e => {
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); $('search').focus(); }
});
window.addEventListener('storage', e => {
  if (PLATFORM) return;
  if (e.key !== STORAGE_KEY || !e.newValue || !storageAvailable) return;
  try { state = validateState(JSON.parse(e.newValue)); render(); if ($('cart-dialog').open && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) renderCart(); if (activeBooth && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) renderDetail(activeBooth); } catch { /* Keep the last valid local state. */ }
});
render();
