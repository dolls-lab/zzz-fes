import { characterAliasesFor, characterIdentityFor } from './characters.js';

// Pure name normalization shared by presentation and catalogue imports; never mutates its input.
const NAME_SLOT = '\uE000';
const NAME_SLOT_RE = /\uE000/g;
const APPEARANCE_WORD = /发|衣|衫|装束|眼|瞳|眸|角色/;
// Confirmed on the official character / world pages; these short forms are display-only.
// https://zenless.hoyoverse.com/zh-cn/character
// https://zenless.hoyoverse.com/zh-cn/main?page=world
const DISPLAY_CHARACTER_ALIASES = {
  '爱芮': ['Aria'],
  '千夏': ['Sunna'],
  '赛维里安': ['Severian'],
};

function titleNamesCharacter(title, character) {
  const aliases = [...new Set([
    ...characterAliasesFor(character),
    ...characterAliasesFor(characterIdentityFor(character)),
  ])];
  return aliases.some(alias => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Short names such as 本 / 照 must not match a product type such as 绘本 / 照片.
    const expression = alias.length === 1
      ? `(^|[·•＆&、/\\s（(])${escaped}(?=$|[·•＆&、/\\s）(（)]|款|套组|套装|立牌|吧唧|徽章|挂件|色纸|小卡|手偶)`
      : escaped;
    return new RegExp(expression, 'i').test(title);
  });
}

export function productDisplayName(product) {
  const original = product && typeof product.name === 'string' ? product.name : '';
  if (!original || product.personalRecord || /^(?:wish|product)-/.test(product.id || '')) return original;
  const characters = [...new Set((Array.isArray(product.characters) ? product.characters : [])
    .filter(value => typeof value === 'string')
    .map(value => value.trim())
    .filter(value => value && !/待确认|待核|未知|不明|其余角色|没认出来/.test(value)))];
  let title = original;

  // C05's printed name was misspelled; the depicted teacher is Cecilia.
  // Keep this correction scoped to the visually checked badge, including old imports.
  if (product.id === 'c05-wwc-badge38-38' && characters.includes('塞西莉亚')) {
    title = title.replace('莱西莉亚', '塞西莉亚');
  }

  // Translate only evidenced character aliases, leaving English series / brand names intact.
  for (const character of characters) {
    const aliases = characterAliasesFor(character);
    const chineseName = aliases[0];
    if (!chineseName || !/[\u3400-\u9fff]/.test(chineseName)) continue;
    aliases.push(...(DISPLAY_CHARACTER_ALIASES[chineseName] || []));
    for (const alias of aliases.filter(value => /[a-z]/i.test(value)).sort((a, b) => b.length - a.length)) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      title = title.replace(new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi'), (match, boundary, offset, text) =>
        boundary + (text.slice(offset + match.length).startsWith(chineseName) ? '' : chineseName));
    }
  }

  // These six A06 crops were rechecked against the image and existing character tags.
  // The source transcription had the two adjacent names swapped; never generalize by number.
  if (/^a06-maomaotou-p6-all-17-(?:stand|badge|card)$/.test(product.id || '')) {
    title = title.replace('·简（图示17）', '·赛斯');
  } else if (/^a06-maomaotou-p6-all-18-(?:stand|badge|card)$/.test(product.id || '')) {
    title = title.replace('·赛斯（图示18）', '·简·杜');
  }
  // Numbered labels were added during transcription, not printed on these menus.
  // The scoped ID guards are essential: 11号 is also a real character name.
  // Sources: b05-tongrennv/menu-1, b05-wuwanwu/frame-11, a09-xinmai/menu-6.
  if (/^b05-tn-secret-\d+$/.test(product.id || '')) title = title.replace(/·\d+号$/, '·' + NAME_SLOT);
  if (/^b05-55-click[0-3]$|^a09-xm-resin-[01]$/.test(product.id || '')) title = title.replace(/·[A-E](?:款)?$/, '·' + NAME_SLOT);
  // These author labels ARE printed on the menu and distinguish purchasable variants.
  // Sources: a09-xinmai/menu-5, menu-6, menu-7 and b05-tongrennv/menu-1.
  if (/^a09-xm-(?:bookmark-\d+|brick-\d+|shikishi-(?:\d+|e))$|^b05-tn-bed-(?:badge|card|mahjong)[01]$/.test(product.id || '')) {
    const missing = characters.filter(character => !titleNamesCharacter(title, character));
    if (missing.length) title += '·' + missing.join('、');
  }

  title = title
    .replace(/(?:[、，,]\s*)?其余角色待(?:核|确认)/g, '')
    // A pictured quantity is useful; an annotation giving an image index is not a name.
    .replace(/[（(]图示\s*(\d+\s*[张件枚个])\s*[）)]/g, '（$1）')
    .replace(/[（(](?:原图|图示)\s*\d+\s*[）)]/g, '')
    .replace(/图\d+双人组[（(]系列名待核[）)]/g, `${NAME_SLOT}双人组`);

  // Explicitly named outfits / expressions are real variants, not missing character names.
  const hasNamedCharacter = characters.some(character => titleNamesCharacter(title, character));
  title = title.replace(/(^|[·（(])((?:图示)?(?:(?:浅|深)[黑白灰银金红橙黄绿青蓝紫粉棕]*|[黑白灰银金红橙黄绿青蓝紫粉棕]+)[长短发衣衫色眼眸瞳兽耳猫角饰金白红黑蓝绿黄紫粉灰银棕橙冠冕女仆镜帽子遮双马尾辫团髻侧脸单人合影机器异翼装束领墨罩]{0,18}?(?:角色款|角色|款))/g,
    (match, boundary, description) => {
      if (!APPEARANCE_WORD.test(description)) return match;
      if (hasNamedCharacter && !/角色|图示/.test(description)) return match;
      return boundary + NAME_SLOT;
    });
  title = title
    .replace(/(?:粉|紫|黄|蓝|红|绿|橙|白|黑)色[上中下]排[左中右]款/g, NAME_SLOT)
    .replace(/(?:上方|下方)?(?:双人)?(?:原图|图示)(?:第\s*\d+组|款\s*\d+|\d+\s*款|[左中右]款|\d+)/g, NAME_SLOT)
    .replace(/[左中右]图(?:双人)?款/g, NAME_SLOT)
    .replace(/图示(?:蓝白发猫耳|白发眼镜|熊耳)款/g, NAME_SLOT)
    // Here the character is already named and the source only lacks a process name.
    .replace(/平面图示款/g, '平面款')
    .replace(/图示款/g, NAME_SLOT)
    .replace(/角色待(?:核|确认)|没认出来/g, NAME_SLOT);

  const wholeSet = product.saleUnit === 'set'
    || /套[组装]|全套|成套|一对|两款一套|\bset\b/i.test(original)
    || /^(?:套|对)$/.test(product.unit || '');
  title = title.replace(/(^|[·\s])((?:人物|邦布)?款\s*\d+|\d+款)(?=$|[·（(])/g,
    (match, boundary, label) => wholeSet && /^\d+款$/.test(label)
      ? match
      : boundary + NAME_SLOT);

  if (title.includes(NAME_SLOT)) {
    // Only depicted characters qualify. optionsCharacters can be an entire blind-box pool.
    const remaining = title.replace(NAME_SLOT_RE, '');
    const missing = characters.filter(character => !titleNamesCharacter(remaining, character));
    const replacement = missing.length ? missing.join('、') : characters.length ? '' : '没认出来';
    title = title
      .replace(/[（(]\uE000[）)]/g, NAME_SLOT)
      .replace(/(\d+(?:\.\d+)?(?:cm|mm))\uE000/gi, '$1·' + NAME_SLOT);
    let used = false;
    title = title.replace(NAME_SLOT_RE, () => {
      if (used) return '';
      used = true;
      return replacement;
    });
    // Remove stale uncertainty attached to a replaced description, not price/material status.
    title = title.replace(/[（(](?:角色)?待(?:核|确认)[）)]/g, '');
  }
  // These printed project labels are not established translations of the depicted people.
  // Keep the source wording and show the separately confirmed character names alongside it.
  if (/(^|[^a-z])(?:KRAMPIS|KRAMPUS|Sariel|Johiel|Remiel|Rosemary)(?=$|[^a-z])/i.test(title)) {
    const missing = characters.filter(character => !titleNamesCharacter(title, character));
    if (missing.length) title += '·' + missing.join('、');
  }
  if (title === original) return original;
  return title
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/\s*·\s*/g, '·')
    .replace(/·+/g, '·')
    .replace(/·([（(])/g, '$1')
    .replace(/^·|·$/g, '')
    .trim() || '没认出来';
}
