// Character aliases only unify identities supported by the local evidence audit.
// Display names / product titles are not rewritten by this module.
export const characterAliasGroups = [
  {
    canonical: '塞西莉亚',
    aliases: ['塞西莉亚', '莱西莉亚'],
    scope: 'zzz-character-exact-label',
    evidence: [{
      url: 'https://www.bilibili.com/opus/1166994012214657043',
      detail: '妄想天使官方账号称塞西莉亚老师；对照前瞻画面与C05原图38号，莱西莉亚是该菜单的误写。仅统一这一人物名称，不猜测其他相似音译。'
    }]
  },
  {
    "canonical": "安比",
    "aliases": ["安比", "安比·德玛拉", "Anby", "Anby Demara"],
    "scope": "zzz-character-exact-label",
    "evidence": [{
      "url": "https://zenless.hoyoverse.com/zh-cn/character",
      "detail": "官方中文角色目录并列安比·德玛拉与ANBY。"
    }]
  },
  {
    "canonical": "零号·安比",
    "aliases": ["零号·安比", "零号安比", "Soldier 0 - Anby", "Soldier 0 Anby"],
    "scope": "zzz-character-exact-label",
    "evidence": [{
      "url": "https://zenless.hoyoverse.com/zh-cn/character",
      "detail": "官方目录并列零号·安比与Soldier 0 - Anby；来源标签保留该形态，浏览身份另行归入安比。"
    }]
  },
  {
    "canonical": "比利",
    "aliases": ["比利", "比利·奇德", "Billy", "Billy Kid"],
    "scope": "zzz-character-exact-label",
    "evidence": [{
      "url": "https://zenless.hoyoverse.com/zh-cn/character",
      "detail": "官方中文角色目录并列比利·奇德与BILLY。"
    }]
  },
  {
    "canonical": "赛斯",
    "aliases": ["赛斯", "赛斯·洛威尔", "Seth Lowell"],
    "scope": "zzz-character",
    "evidence": [{
      "url": "https://zenless.hoyoverse.com/zh-cn/character",
      "detail": "官方中文角色页并列赛斯·洛威尔与Seth Lowell；规范为现有角色筛选使用的赛斯。"
    }]
  },
  {
    "canonical": "简·杜",
    "aliases": [
      "简·杜",
      "简",
      "简杜",
      "Jane Doe",
      "JaneDoe"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/a03-4cfantasy/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/648ecf59000000000f0061db/6b05bbb30000000026027e95?xsec_token=ABilI8RkEyDYET4YyD4-TuWa59SZNaxL2ROne4-n2muJg=&xsec_source=pc_user"
        ],
        "detail": "I-6～10标题简·杜，徽章画面印Jane Doe；现有单品写简，为同一套。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页明确并列简·杜与Jane Doe。"
      }
    ]
  },
  {
    "canonical": "蕾米埃尔",
    "aliases": [
      "蕾米埃尔",
      "蕾米尔",
      "蕾米",
      "Remielle"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室粉发款底印Remielle，对应已核蕾米埃尔；D09两枚蕾米镜面吧唧也是同角色，B07魔瓜作蕾米尔为同形象。不可把Remiel按前缀映射到本组。"
      }
    ]
  },
  {
    "canonical": "浅羽悠真",
    "aliases": [
      "浅羽悠真",
      "悠真",
      "Asaba"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第三款印Asaba；对应浅羽悠真。B04同角色明信片在商品名简称悠真。"
      }
    ]
  },
  {
    "canonical": "月城柳",
    "aliases": [
      "月城柳",
      "柳"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/c09-noon/menu-4.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/5d374985000000001200274b/6b010261000000002501216b?xsec_token=ABJM6fmdH93Smv3Cm_CVr5TENM-LnDkmf7SrjXM6fzSGU=&xsec_source=pc_user"
        ],
        "detail": "C09独立胶片c09-film-1-5粉发眼镜角色与已有月城柳同角色；仅规范角色字段简称。"
      }
    ]
  },
  {
    "canonical": "星见雅",
    "aliases": [
      "星见雅",
      "雅",
      "Miyabi",
      "Hoshimi Miyabi"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室下排第三款写Miyabi；同图满88赠星见雅典藏纸袋及满赠透卡HOSHIMI MIYABI明确命名。"
      }
    ]
  },
  {
    "canonical": "浮波柚叶",
    "aliases": [
      "浮波柚叶",
      "柚叶",
      "Yuzuha Ukinami"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b07-lvtu-part4/menu-3.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/650f2a6d0000000012007699/6b0408fb000000002a024449?xsec_token=ABUWWNxvjB5Ua7yyS67SO81TExPAy-oMGIAv9WtouhozI=&xsec_source=pc_user"
        ],
        "detail": "已看b07-noah-beach-badge-yuzuha独立裁图明确印Yuzuha Ukinami；角色柚叶为全名浮波柚叶。"
      }
    ]
  },
  {
    "canonical": "爱丽丝",
    "aliases": [
      "爱丽丝",
      "艾丽丝",
      "Alice"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b07-lvtu-part4/menu-3.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/650f2a6d0000000012007699/6b0408fb000000002a024449?xsec_token=ABUWWNxvjB5Ua7yyS67SO81TExPAy-oMGIAv9WtouhozI=&xsec_source=pc_user"
        ],
        "detail": "已看b07-noah-beach-badge-alice印Alice；A03/menu-2中夏日I-17、I-35同款角色记录爱丽丝。"
      }
    ]
  },
  {
    "canonical": "柏妮思",
    "aliases": [
      "柏妮思",
      "柏妮丝"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/c05-wawacai/az-menu-1.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/60d835d70000000001004cb1/6b03d52a000000002a00c855?xsec_token=ABYP4jEZ8SQRDSDdC7VYb-gQZ2c1C8cjGV3GXOX_-gdKM=&xsec_source=pc_user"
        ],
        "detail": "仅现有C05 c05-az-lenticular-postcard-04、c05-az-lenticular-badge-04两款写柏妮丝；已复核对应独立图为同角色。"
      }
    ]
  },
  {
    "canonical": "狛野真斗",
    "aliases": [
      "狛野真斗",
      "真斗",
      "Manato",
      "Komano Manato"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/a07-youmaobing/menu-3.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/618c83fb0000000010006ef4/6afed397000000002b0193f6?xsec_token=ABHykVsuqMbR7nC9d_sa_aVZ6-CV3L2knwsOc1CbyW3AM=&xsec_source=pc_user"
        ],
        "detail": "A07三条简称真斗，与同摊已明确全名狛野真斗的同一角色归并；代表a07-youmaobing-animal-30-magnet已查看。"
      },
      {
        "path": "evidence/a03-4cfantasy/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/648ecf59000000000f0061db/6b05bbb30000000026027e95?xsec_token=ABilI8RkEyDYET4YyD4-TuWa59SZNaxL2ROne4-n2muJg=&xsec_source=pc_user"
        ],
        "detail": "I-18徽章右下明确印KOMANO MANATO及中文狛野真斗；红发兽耳角色。原目录误记莱特。"
      }
    ]
  },
  {
    "canonical": "克拉蕾",
    "aliases": [
      "克拉蕾",
      "克拉蕾·弗林特",
      "Claret",
      "CLARET",
      "Claret Flint"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/d09/menu-2.webp",
        "sourceUrls": [],
        "detail": "棺材双闪徽章套组标题克拉蕾&洛克茜，单款印Claret Flint。"
      }
    ]
  },
  {
    "canonical": "洛克茜",
    "aliases": [
      "洛克茜",
      "ROXY",
      "Roxy"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/d09/menu-2.webp",
        "sourceUrls": [],
        "detail": "棺材双闪徽章套组标题克拉蕾&洛克茜，单款印Roxy。"
      }
    ]
  },
  {
    "canonical": "德蕾琪娜",
    "aliases": [
      "德蕾琪娜",
      "德蕾琪娜·挽昼",
      "Dracaene",
      "DRACAENE"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/d09/menu-2.webp",
        "sourceUrls": [],
        "detail": "挽昼杯垫标题中文德蕾琪娜，左款印DRACAENE。"
      }
    ]
  },
  {
    "canonical": "林德薇恩",
    "aliases": [
      "林德薇恩",
      "林德薇恩·挽昼",
      "Lindverne",
      "LINDVERNE"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/d09/menu-2.webp",
        "sourceUrls": [],
        "detail": "挽昼杯垫标题中文林德薇恩，中款印LINDVERNE。"
      }
    ]
  },
  {
    "canonical": "艾尔妲",
    "aliases": [
      "艾尔妲",
      "艾尔妲·挽昼",
      "Eldreda",
      "ELDREDA"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/d09/menu-2.webp",
        "sourceUrls": [],
        "detail": "挽昼杯垫标题中文艾尔妲，右款印ELDREDA。"
      }
    ]
  },
  {
    "canonical": "薇薇安",
    "aliases": [
      "薇薇安",
      "薇薇安·白裙",
      "薇薇安·外套",
      "Vivian"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第一款英文Vivian。B09白裙/外套是同角色服装描述，仍保留商品名称。"
      }
    ]
  },
  {
    "canonical": "雨果",
    "aliases": [
      "雨果",
      "Hugo"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第二款英文Hugo。"
      }
    ]
  },
  {
    "canonical": "莱特",
    "aliases": [
      "莱特",
      "Lighter"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第四款英文Lighter。"
      }
    ]
  },
  {
    "canonical": "铃",
    "aliases": [
      "铃",
      "铃·制服",
      "Belle"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第五款英文Belle。B09制服是服装描述，保留商品名称。"
      }
    ]
  },
  {
    "canonical": "哲",
    "aliases": [
      "哲",
      "Wise"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室上排第六款英文Wise。"
      }
    ]
  },
  {
    "canonical": "莱卡恩",
    "aliases": [
      "莱卡恩",
      "Lycaon",
      "Von Lycaon"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室下排第一款英文Lycaon，左上工作时间相关同角色印VON LYCAON。"
      }
    ]
  },
  {
    "canonical": "艾莲",
    "aliases": [
      "艾莲",
      "Ellen",
      "Ellen Joe",
      "艾莲·乔"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室下排第二款英文Ellen；左上工作时间同角色印ELLEN JOE，A03/menu-2标题艾莲·乔。"
      }
    ]
  },
  {
    "canonical": "叶瞬光",
    "aliases": [
      "叶瞬光",
      "Yeshunguang"
    ],
    "scope": "zzz-character",
    "evidence": [
      {
        "path": "evidence/b03-lingshan/menu-2.webp",
        "sourceUrls": [
          "https://www.xiaohongshu.com/user/profile/63e392c80000000027037314/6b02529c000000001803beae?xsec_token=ABiARdW8TY_KwFxv4o6tmLg6184sV_Ekbyja_S-I4H7rE=&xsec_source=pc_user"
        ],
        "detail": "萌物鉴赏室下排第六款英文Yeshunguang。"
      }
    ]
  },
  {
    "canonical": "席德",
    "aliases": [
      "席德",
      "Seed",
      "SEED",
      "「席德」"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列席德与Seed。"
      }
    ],
    "ambiguity": null
  },
  {
    "canonical": "扳机",
    "aliases": [
      "扳机",
      "Trigger",
      "「扳机」"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列扳机与Trigger。"
      }
    ],
    "ambiguity": null
  },
  {
    "canonical": "伊德海莉",
    "aliases": [
      "伊德海莉",
      "Yidhari"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列伊德海莉与Yidhari。"
      }
    ],
    "ambiguity": null
  },
  {
    "canonical": "卢西娅",
    "aliases": [
      "卢西娅",
      "Lucia",
      "卢西亚"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列卢西娅与Lucia；同页Lucy对应露西。"
      },
      {
        "path": "dist/assets/c05-wawacai/products/c05-wwc-stand-061.webp",
        "detail": "现有卢西亚快乐小羊立牌：蓝白头发、黑色角、黄色眼睛，与下列明确卢西娅同一角色形象。"
      },
      {
        "path": "dist/assets/a07-youmaobing/products/a07-youmaobing-animal-48-magnet.webp",
        "detail": "有猫饼卢西娅款，蓝白头发、黑色角、黄色眼睛与C05一致。"
      },
      {
        "path": "dist/assets/c09-noon/products/c09-springlucia-badge.webp",
        "detail": "软绒春日卢西娅款，图面英语Lucia，人物同C05。"
      }
    ],
    "ambiguity": "Lucia与Lucy是不同角色，不得按词干或中文音近合并。"
  },
  {
    "canonical": "奥菲丝",
    "aliases": [
      "奥菲丝",
      "奥菲斯",
      "Orphie"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方角色名奥菲丝&「鬼火」与Orphie & Magus并列；角色对白分别指称奥菲丝和鬼火。"
      }
    ],
    "ambiguity": "保留奥菲丝与鬼火各自的来源标签，按用户要求在浏览层合为一个角色选项；不为单人图补上另一位来源标签。"
  },
  {
    "canonical": "鬼火",
    "aliases": ["鬼火", "Magus"],
    "scope": "zzz-character-exact-label",
    "evidence": [{
      "url": "https://zenless.hoyoverse.com/zh-cn/character",
      "detail": "官方角色名奥菲丝&「鬼火」与Orphie & Magus并列；鬼火对应Magus。"
    }]
  },
  {
    "canonical": "奥菲丝＆鬼火",
    "aliases": ["奥菲丝＆鬼火", "奥菲丝&鬼火", "奥菲丝&「鬼火」", "奥菲斯&鬼火", "Orphie & Magus"],
    "scope": "zzz-agent-browsing-group",
    "evidence": [{
      "source": "user-request-20261127",
      "detail": "用户要求鬼火与奥菲斯合并为同一角色选项；使用奥菲丝＆鬼火作为合并后的浏览名称，保留来源标签及精确商品规则。"
    }]
  },
  {
    "canonical": "维琳娜",
    "aliases": [
      "维琳娜",
      "Velina",
      "VELINA",
      "Velina Airgid",
      "维琳娜·艾嘉德"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页明确维琳娜·艾嘉德与Velina Airgid并列。"
      }
    ],
    "ambiguity": null,
    "chineseFullName": "维琳娜·艾嘉德"
  },
  {
    "canonical": "诺姆",
    "aliases": [
      "诺姆",
      "Norma",
      "Norma Hollowell",
      "诺姆·霍洛维尔",
      "诺玛"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character/detail?id=155657",
        "detail": "官方中文角色目录检索结果明确并列诺姆·霍洛维尔与Norma Hollowell；该SPA文档包含完整角色列表。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/character?bbs_theme=light&bbs_theme_device=0&id=163786&lang=en-us",
        "detail": "官方英文角色页标题Norma Hollowell。"
      },
      {
        "path": "dist/assets/c02-thoyadoggy/products/c02-thoya-p03-badge-24.webp",
        "detail": "现有诺玛款为金发、蓝眼、绿色报童帽；与D05写Norma款同一角色。"
      },
      {
        "path": "evidence/d05-noah-part2/menu-3.webp",
        "detail": "五款角色中右下金发蓝眼绿色报童帽角色，徽章、明信片、色纸均写Norma。"
      },
      {
        "path": "dist/assets/c05-wawacai/products/c05-wwc-stand-005.webp",
        "detail": "C05诺姆款同为金发绿色报童帽女孩。"
      }
    ],
    "ambiguity": null,
    "chineseFullName": "诺姆·霍洛维尔"
  },
  {
    "canonical": "普罗米娅",
    "aliases": [
      "普罗米娅",
      "Promeia",
      "PROMEIA"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列普罗米娅与Promeia。"
      }
    ],
    "ambiguity": null
  },
  {
    "canonical": "赛维里安",
    "aliases": [
      "赛维里安",
      "SEVERIAN LOWELL",
      "Severian Lowell",
      "赛维里安·洛威尔"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character/detail?id=155657",
        "detail": "官方中文角色目录并列赛维里安·洛威尔与Severian Lowell；该SPA文档包含完整角色列表。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/character",
        "detail": "官方英文角色目录标题Severian Lowell。"
      }
    ],
    "ambiguity": null,
    "chineseFullName": "赛维里安·洛威尔"
  },
  {
    "canonical": "丽娜",
    "aliases": [
      "丽娜",
      "Alexandrina Sebastiane",
      "Alexandrina",
      "Rina",
      "RINA",
      "亚历山德丽娜"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "中文角色名亚历山德丽娜，英文缩写RINA；介绍中称丽娜。"
      },
      {
        "url": "https://zenless.hoyoverse.com/m/en-us/character?id=113612",
        "detail": "英文角色页标题Alexandrina Sebastiane，正文自称Rina。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/news/123359",
        "detail": "官方机制介绍标题Rina，正文全名Alexandrina Sebastiane。"
      }
    ],
    "ambiguity": null
  },
  {
    "canonical": "挽昼",
    "aliases": [
      "挽昼",
      "SUNBRINGER",
      "Sunbringer"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方中文角色页并列挽昼与Sunbringer，角色说明明确这是三人的共同名号。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/news/166997?lang=en-us&page=news",
        "detail": "官方Agent Record | Sunbringer，2026-10-23，说明the three of us。"
      }
    ],
    "ambiguity": "挽昼是官方三人共同身份/角色名。现有SUNBRINGER印象袜保留组合标签；不得仅据该英文名把单品展开为三个人物。"
  },
  {
    "canonical": "11号",
    "aliases": [
      "11号",
      "Soldier 11",
      "Soldier11",
      "ELEVEN"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "中文角色标题11号 ELEVEN；介绍为等待命令的士兵。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/character",
        "detail": "英文角色目录同一代理人标题Soldier 11，介绍对应中文11号。"
      },
      {
        "url": "https://zenless.hoyoverse.com/en-us/news/155068",
        "detail": "官方2025-03-21生日内容标题Happy Birthday Soldier 11，正文也使用11。"
      }
    ],
    "ambiguity": null,
    "requestedSupplement": true
  },
  {
    "canonical": "星徽·比利",
    "aliases": [
      "星徽·比利",
      "星辉·比利",
      "Starlight - Billy"
    ],
    "scope": "zzz-character-exact-label",
    "evidence": [
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/character",
        "detail": "官方角色页明确星徽·比利 Starlight - Billy；星辉为现有录入的近字误写。"
      },
      {
        "url": "https://zenless.hoyoverse.com/zh-cn/news/163281",
        "detail": "2026-03-28官方代理人档案标题星徽·比利。"
      },
      {
        "path": "dist/assets/a07-youmaobing/products/a07-youmaobing-animal-33-magnet.webp",
        "detail": "现有星辉·比利款为白色尖角头盔、黄色眼部、红黑衣的星徽形态。"
      },
      {
        "path": "dist/assets/d09/products/d09-menu3-birthday-acrylic-3.webp",
        "detail": "现有星徽·比利款同样尖角头盔、黄色眼部、红黑衣；与A07同形态，可统一该两种中文写法。"
      }
    ],
    "ambiguity": "来源标签保留星徽/星辉形态，以便原商品及满赠条件精确对应；图鉴的角色分类与筛选统一归入比利。"
  }
];
export function normalizeSearchText(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}
const characterAliasIndex = new Map();
for (const group of characterAliasGroups) {
  for (const alias of [group.canonical, ...group.aliases]) {
    const key = normalizeSearchText(alias);
    const previous = characterAliasIndex.get(key);
    if (previous && previous.canonical !== group.canonical) throw new Error(`角色别名有冲突：${alias}`);
    characterAliasIndex.set(key, group);
  }
}
export function normalizeCharacter(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.normalize('NFKC').trim();
  // Menu wording and a known AI symbol must not become person choices, including
  // in legacy backups. This does not rewrite the author-provided product title.
  if (!trimmed || ['没认出来', '可可', 'fairy'].includes(normalizeSearchText(trimmed))) return '';
  return characterAliasIndex.get(normalizeSearchText(trimmed))?.canonical || trimmed;
}
export function normalizeCharacters(values) {
  if (!Array.isArray(values)) return [];
  const unique = new Map();
  for (const value of values) {
    const canonical = normalizeCharacter(value);
    if (canonical && !unique.has(normalizeSearchText(canonical))) unique.set(normalizeSearchText(canonical), canonical);
  }
  return [...unique.values()];
}
export function characterAliasesFor(value) {
  const canonical = normalizeCharacter(value);
  if (!canonical) return [];
  const record = characterAliasIndex.get(normalizeSearchText(canonical));
  return [...new Set([canonical, ...(record?.aliases || [])])];
}
// Forms and user-requested agent groups share one browsing identity. Source labels and merchandise
// rules keep the specific form, so merging filters cannot qualify another item
// for a form-specific reward.
export const characterIdentityGroups = [
  {
    identity: '安比',
    forms: ['安比', '零号·安比'],
    evidence: [{
      url: 'https://zenless.hoyoverse.com/zh-cn/character',
      detail: '零号·安比介绍中妮可说明安比重新换回旧行装，确认与安比·德玛拉为同一人；11号独立保留。'
    }]
  },
  {
    identity: '比利',
    forms: ['比利', '星徽·比利'],
    evidence: [{
      url: 'https://zenless.hoyoverse.com/zh-cn/character',
      detail: '星徽·比利介绍中妮可、莱特、猫又分别谈及比利的新装备与新形态，确认与普通比利为同一人。'
    }]
  },
  {
    identity: '挽昼',
    forms: ['挽昼', '艾尔妲', '林德薇恩', '德蕾琪娜'],
    evidence: [{
      source: 'user-request-20261126',
      detail: '用户要求挽昼三个形态按同一个角色浏览；筛选、分组、角色显示与搜索统一为挽昼，具体商品款式仍保留来源标签。'
    }]
  },
  {
    identity: '奥菲丝＆鬼火',
    forms: ['奥菲丝', '鬼火', '奥菲丝＆鬼火'],
    evidence: [{
      source: 'user-request-20261127',
      detail: '按用户要求将奥菲丝与鬼火合为一个浏览选项；同图只显示一次，来源人物标签与精确满赠条件不合并。'
    }]
  }
];
const characterIdentityIndex = new Map();
for (const group of characterIdentityGroups) {
  for (const form of group.forms) {
    const key = normalizeSearchText(normalizeCharacter(form));
    const previous = characterIdentityIndex.get(key);
    if (previous && previous.identity !== group.identity) throw new Error(`角色身份有冲突：${form}`);
    characterIdentityIndex.set(key, group);
  }
}
export function characterIdentityFor(value) {
  const canonical = normalizeCharacter(value);
  return characterIdentityIndex.get(normalizeSearchText(canonical))?.identity || canonical;
}
// Named Bangboo remain separate identities for faction lookup and source rules,
// while their browsing category continues to use the requested 邦布 umbrella.
export const bangbooNames = ['邦布', '伊埃斯', '鲨鱼布', '狮耶', '瘦长邦影', '巴特勒', '加班布'];
const bangbooNameIndex = new Set(bangbooNames.map(normalizeSearchText));
export function characterGroupFor(value) {
  const canonical = characterIdentityFor(value);
  return bangbooNameIndex.has(normalizeSearchText(canonical)) ? '邦布' : canonical;
}
export function characterGroupsFor(values) {
  return normalizeCharacters(normalizeCharacters(values).map(characterGroupFor));
}
export function characterTagsForProduct(product) {
  return normalizeCharacters([...(product.characters || []), ...(product.optionsCharacters || [])]);
}
export function matchesCharacterGroup(product, character) {
  return character === 'all' || characterGroupsFor(characterTagsForProduct(product)).some(value => normalizeSearchText(value) === normalizeSearchText(characterGroupFor(character)));
}
export function characterSearchText(values) {
  const aliases = normalizeCharacters(values).flatMap(value => {
    const identity = characterIdentityIndex.get(normalizeSearchText(value));
    const forms = identity?.forms || [value];
    return [...forms.flatMap(characterAliasesFor), characterGroupFor(value)];
  });
  // Compact variants are for search only: they do not create an identity mapping.
  return normalizeSearchText([...aliases, ...aliases.map(alias=>alias.replace(/[\s·・•]/g,''))].join(' '));
}
