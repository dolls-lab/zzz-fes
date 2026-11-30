import { normalizeCharacter, characterTagsForProduct, matchesCharacterGroup, normalizeSearchText } from './characters.js?v=20261127-character-corrections';

// Affiliation follows the agent attribute field, separate from merged person identities.
// Hidden choices retain their source affiliation and never get reassigned to another faction.
export const factionDefinitions = [
  {
    "name": "狡兔屋",
    "aliases": [
      "Cunning Hares"
    ],
    "members": [
      "妮可",
      "安比",
      "比利",
      "星徽·比利",
      "猫又"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方主页把比利与星徽·比利均列在狡兔屋；此处保留原名供合并映射。"
      }
    ]
  },
  {
    "name": "白祇重工",
    "aliases": [
      "Belobog Heavy Industries"
    ],
    "members": [
      "珂蕾妲",
      "格莉丝",
      "安东",
      "本"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/main",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      }
    ]
  },
  {
    "name": "维多利亚家政",
    "aliases": [
      "Victoria Housekeeping"
    ],
    "members": [
      "莱卡恩",
      "丽娜",
      "艾莲",
      "可琳"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      }
    ]
  },
  {
    "name": "对空洞特别行动部第六课",
    "aliases": [
      "对空六课",
      "Section 6",
      "Hollow Special Operations Section 6"
    ],
    "members": [
      "星见雅",
      "月城柳",
      "浅羽悠真",
      "苍角"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      },
      {
        "url": "https://gachage.win/zzz/characters/",
        "sourceType": "secondary-game-attributes",
        "detail": "角色属性资料使用对空洞特别行动部第六课；官网角色介绍显示简称对空六课。此处不是宣称看到了游戏内截图。"
      }
    ]
  },
  {
    "name": "治安局·刑侦特勤组",
    "aliases": [
      "刑侦特勤组",
      "新艾利都治安局刑侦特勤组",
      "Criminal Investigation Special Response Team"
    ],
    "members": [
      "朱鸢",
      "青衣",
      "赛斯",
      "简·杜"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/news/163253",
        "detail": "2.7 更新公告明确将简、朱鸢、青衣、赛斯的阵营名由刑侦特勤组改为治安局·刑侦特勤组。"
      }
    ]
  },
  {
    "name": "卡吕冬之子",
    "aliases": [
      "Sons of Calydon"
    ],
    "members": [
      "凯撒",
      "露西",
      "派派",
      "柏妮思",
      "莱特",
      "波可娜"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/main",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      }
    ]
  },
  {
    "name": "防卫军·奥波勒斯小队",
    "aliases": [
      "奥波勒斯小队",
      "奥波勒斯",
      "aobolesi",
      "aobolesi小队",
      "Obol Squad"
    ],
    "members": [
      "11号",
      "扳机",
      "席德",
      "奥菲丝",
      "鬼火",
      "奥菲丝＆鬼火"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      },
      {
        "url": "https://zenless.hoyoverse.com/m/zh-cn/news/167088",
        "detail": "奥菲丝与鬼火生日官方文章（2026-11-03）提及奥波勒斯小队；按两个可识别角色拆开。拼音仅为用户搜索别名。"
      },
      {
        "url": "https://wiki.hoyolab.com/pc/zzz/entry/901?lang=en-us",
        "sourceType": "official-wiki-attributes",
        "detail": "席德 Attributes / Faction 字段为 Defense Force - Obol Squad；Same Faction 列奥菲丝&鬼火、扳机和11号。"
      }
    ]
  },
  {
    "name": "天琴座",
    "aliases": [
      "Stars of Lyra"
    ],
    "members": [
      "耀嘉音",
      "伊芙琳"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/main",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      }
    ]
  },
  {
    "name": "反舌鸟",
    "aliases": [
      "Mockingbird"
    ],
    "members": [
      "雨果",
      "薇薇安"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/main",
        "detail": "2026-11-26 核对官方主页搜索索引的角色/阵营标签；成员使用目录中的简名。"
      }
    ]
  },
  {
    "name": "云岿山",
    "aliases": [
      "云岿峰",
      "Yunkui Summit"
    ],
    "members": [
      "仪玄",
      "潘引壶",
      "橘福福",
      "叶瞬光"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/main",
        "detail": "官方主页使用云岿山；云岿峰仅作检索纠错别名。叶瞬光另见国际服官网。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "叶瞬光对应阵营为云岿山。"
      }
    ]
  },
  {
    "name": "妄想天使",
    "aliases": [
      "Angels of Delusion"
    ],
    "members": [
      "千夏",
      "爱芮",
      "南宫羽"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表分别标注三人的阵营为妄想天使。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/news/162519",
        "detail": "官方「天使邀请函」活动说明明确列出妄想天使成员为千夏、爱芮、南宫羽。"
      }
    ]
  },
  {
    "name": "怪啖屋",
    "aliases": [
      "Spook Shack"
    ],
    "members": [
      "浮波柚叶",
      "爱丽丝",
      "卢西娅",
      "狛野真斗",
      "伊德海莉"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "简繁中文与英文官方角色总表对应列出五名成员；爱丽丝在官网使用全名爱丽丝·泰姆菲尔德。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-tw/main?catchSpider=1&page=news",
        "detail": "繁中总表提供怪啖屋与浮波柚叶的完整对应，简中搜索片段偶有漏字。"
      }
    ]
  },
  {
    "name": "坎卜斯黑枝",
    "aliases": [
      "Krampus Compliance Authority",
      "KRAMPUS",
      "黑枝"
    ],
    "members": [
      "琉音",
      "般岳",
      "照",
      "普罗米娅",
      "菲欧妮"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表分别列出五人；菲欧妮官网全名为菲欧妮·蕾法爱菈。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/news/161693",
        "detail": "官方照档案英文自我介绍明确来自TOPS的Krampus Compliance Authority；KRAMPUS在此作为阵营简称，不作为独立角色。"
      }
    ]
  },
  {
    "name": "法厄同",
    "aliases": [
      "Phaethon"
    ],
    "members": [
      "佩洛伊斯"
    ],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/news/164823",
        "detail": "3.0更新公告明确法厄同阵营代理人为佩洛伊斯。"
      }
    ]
  },
  {
    "name": "治安局·都市秩序部",
    "aliases": [
      "都市秩序部",
      "Metropolitan Order Division"
    ],
    "members": [
      "希希芙",
      "赛维里安"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方中文角色总表将两人标为都市秩序部；全称前缀依据日文官方角色档案，与刑侦特勤组作为独立筛选阵营。不得说此全名由2.7更新公告明确更名。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zenless.hoyoverse.com/m/ja-jp/news/166054",
        "detail": "官方赛维里安代理人档案自我介绍写明治安局都市秩序部；中文官网角色档案写治安局秩序督察。显示名加中点仅统一格式。"
      },
      {
        "url": "https://wiki.biligame.com/zzz/%E5%B8%8C%E5%B8%8C%E8%8A%99",
        "sourceType": "secondary-game-attributes",
        "detail": "已实装希希芙角色属性资料表的阵营字段为治安局·都市秩序部；官网宣传主表使用都市秩序部简称。赛维里安同属该部，官网资料未逐字展示属性字段前缀。"
      }
    ]
  },
  {
    "name": "罗斯凯利法·外务筹策局",
    "aliases": [
      "外务筹策局",
      "External Strategy Department"
    ],
    "members": [
      "维琳娜",
      "诺姆"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表分别将维琳娜·艾嘉德与诺姆·霍洛维尔归于外务筹策局。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zzz.mihoyo.com/main/",
        "detail": "国内官网使用带罗斯凯利法前缀的全称；与下列游戏角色属性资料交叉核对。"
      },
      {
        "url": "https://wiki.biligame.com/zzz/%E7%BB%B4%E7%90%B3%E5%A8%9C",
        "sourceType": "secondary-game-attributes",
        "detail": "角色资料表的阵营字段使用该完整名称，不把技能判定的罗斯凯利法大类作为同一字段。"
      }
    ]
  },
  {
    "name": "达识结社",
    "aliases": [
      "Covenant of Dayat"
    ],
    "members": [
      "蕾米埃尔"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表将蕾米埃尔·丹归于达识结社。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      }
    ]
  },
  {
    "name": "罗斯凯利法·空域巡戍局",
    "aliases": [
      "空域巡戍局",
      "Airspace Patrol Department"
    ],
    "members": [
      "希格莉德"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表将希格莉德·德拉叙尔归于空域巡戍局。未依据城市或其他职务外推其他NPC归属。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zzz.mihoyo.com/main/",
        "detail": "国内官网使用带罗斯凯利法前缀的全称；与下列游戏角色属性资料交叉核对。"
      },
      {
        "url": "https://wiki.biligame.com/zzz/%E5%B8%8C%E6%A0%BC%E8%8E%89%E5%BE%B7",
        "sourceType": "secondary-game-attributes",
        "detail": "角色资料表的阵营字段使用该完整名称，不把技能判定的罗斯凯利法大类作为同一字段。"
      }
    ]
  },
  {
    "name": "罗斯凯利法·弗林特工坊",
    "aliases": [
      "弗林特工坊",
      "Flint Workshop"
    ],
    "members": [
      "克拉蕾",
      "洛克茜"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表将克拉蕾·弗林特、洛克茜·伊芙莉塔·普莱斯归于弗林特工坊。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      },
      {
        "url": "https://zzz.mihoyo.com/news/165853",
        "detail": "官方3.2前瞻预告再次直接称工坊主克拉蕾与助手洛克茜。"
      },
      {
        "url": "https://zzz.mihoyo.com/main/",
        "detail": "国内官网使用带罗斯凯利法前缀的全称；与下列游戏角色属性资料交叉核对。"
      },
      {
        "url": "https://wiki.biligame.com/zzz/%E5%85%8B%E6%8B%89%E8%95%BE",
        "sourceType": "secondary-game-attributes",
        "detail": "角色资料表的阵营字段使用该完整名称，不把技能判定的罗斯凯利法大类作为同一字段。"
      }
    ]
  },
  {
    "name": "未明界域",
    "aliases": [
      "Unknown Realm"
    ],
    "members": [
      "卡芙卡",
      "知更鸟"
    ],
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/main?page=world",
        "detail": "官方角色总表将两位联动角色列为未明界域；不能据此把其他崩坏：星穹铁道角色都归入此阵营。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/main?catchSpider=1",
        "detail": "官方英文角色总表提供本阵营英文名称及对应角色。"
      }
    ]
  },
  {
    "name": "罗斯凯利法",
    "aliases": ["Roscaelifer"],
    "members": ["挽昼", "艾尔妲", "林德薇恩", "德蕾琪娜"],
    "evidence": [
      {
        "url": "https://zzz.mihoyo.com/news/167018",
        "detail": "2026-10-23官方挽昼代理人档案；2026-11-27复核所属阵营为罗斯凯利法，三形态统一所属。仅适用于挽昼，不合并其他代理人的三个部门阵营。"
      },
      {
        "url": "https://zzz.mihoyo.com/character?id=166978",
        "detail": "官网代理人卡片对挽昼标罗斯凯利法；其他成员仍分别标注弗林特工坊、空域巡戍局、外务筹策局。"
      }
    ]
  },
  {
    "name": "防卫军·白银小队",
    "aliases": [
      "白银小队",
      "Defense Force - Silver Squad"
    ],
    "members": [
      "零号·安比"
    ],
    "hidden": true,
    "hiddenReason": "用户要求隐藏此筛选项；不改写代理人属性中的所属阵营。",
    "evidence": [
      {
        "url": "https://wiki.hoyolab.com/m/zzz/entry/618?lang=zh-cn",
        "sourceType": "official-wiki-attributes",
        "detail": "角色基础信息的阵营字段为防卫军·白银小队。"
      }
    ]
  }
];

const factionAliasIndex = new Map();
const membershipIndex = new Map();
const visibleFactionNames = new Set(factionDefinitions.filter(faction => !faction.hidden).map(faction => faction.name));
for (const faction of factionDefinitions) {
  for (const alias of [faction.name, ...(faction.aliases || [])]) {
    const key = normalizeSearchText(alias);
    if (factionAliasIndex.has(key) && factionAliasIndex.get(key) !== faction.name) throw new Error(`阵营别名有冲突：${alias}`);
    factionAliasIndex.set(key, faction.name);
  }
  for (const member of faction.members) {
    const key = normalizeSearchText(normalizeCharacter(member));
    if (!membershipIndex.has(key)) membershipIndex.set(key, new Set());
    membershipIndex.get(key).add(faction.name);
  }
}

export function normalizeFaction(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.normalize('NFKC').trim();
  return factionAliasIndex.get(normalizeSearchText(trimmed)) || trimmed;
}

export function isFactionLabel(value) {
  return factionAliasIndex.has(normalizeSearchText(value));
}

export function officialFactionsForCharacters(values) {
  if (!Array.isArray(values)) return [];
  const found = new Set();
  for (const value of values) {
    for (const name of membershipIndex.get(normalizeSearchText(normalizeCharacter(value))) || []) found.add(name);
  }
  return factionDefinitions.map(faction => faction.name).filter(name => found.has(name));
}

export function factionsForCharacters(values) {
  const visible = officialFactionsForCharacters(values).filter(name => visibleFactionNames.has(name));
  const hasOther = !Array.isArray(values) || !values.length || values.some(value => ![...(membershipIndex.get(normalizeSearchText(normalizeCharacter(value))) || [])].some(name => visibleFactionNames.has(name)));
  return [...visible, ...(hasOther ? ['其他'] : [])];
}

export function factionsOf(product) {
  return factionsForCharacters(characterTagsForProduct(product));
}

export function charactersForFaction(values, selectedFaction = 'all') {
  if (!Array.isArray(values)) return [];
  const selected = normalizeFaction(selectedFaction);
  return values.filter(value => {
    if (isFactionLabel(value)) return false;
    const memberships = membershipIndex.get(normalizeSearchText(normalizeCharacter(value))) || new Set();
    if (selected === '其他') return ![...memberships].some(name => visibleFactionNames.has(name));
    return selected === 'all' || (visibleFactionNames.has(selected) && memberships.has(selected));
  });
}

export function matchesFactionCharacter(product, selectedFaction = 'all', selectedCharacter = 'all') {
  const selected = normalizeFaction(selectedFaction);
  if (selected !== 'all' && !factionsOf(product).includes(selected)) return false;
  // Both controls must refer to the same depicted participant, not two unrelated
  // people in a mixed-faction picture. A faction label never invents its members.
  return matchesCharacterGroup({characters: charactersForFaction(characterTagsForProduct(product), selected)}, selectedCharacter);
}

export function factionSearchText(product) {
  const memberships = new Set(factionsOf(product));
  return normalizeSearchText(factionDefinitions.filter(faction => memberships.has(faction.name)).flatMap(faction => [faction.name, ...(faction.aliases || [])]).join(' '));
}
