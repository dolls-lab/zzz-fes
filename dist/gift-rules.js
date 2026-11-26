// Manually structured from saved creator menus. Unknown stacking/scope stays pending.
// evidenceIds keep each calculation traceable to its original catalogue note and URL.
const giftThreshold = (id, threshold, extra = {}) => ({ evidenceIds: [id], threshold, quantity: 1, unit: '份', ...extra });
const giftPurchase = (id, extra = {}) => ({ evidenceIds: [id], trigger: 'purchase', quantity: 1, unit: '份', ...extra });
const giftProduct = (id, ids, extra = {}) => ({ evidenceIds: [id], trigger: 'product', scope: { ids }, repeat: true, quantity: 1, unit: '份', ...extra });
const giftProgram = (id, boothNumber, sourceKeys, policy, rewards, extra = {}) => ({ id, boothNumber, sourceKeys: Array.isArray(sourceKeys) ? sourceKeys : [sourceKeys], policy, rewards, ...extra });
export const giftPrograms = [
  giftProgram('a01-tier', 'A01', 'a01', 'highest', [
    giftPurchase('a01-p2-matte-card', { label: '小卡 ×1' }),
    giftThreshold('a01-p2-instax-red',33,{label:'小卡 ×1＋拍立得 ×1（可指定款）'}),
    giftThreshold('a01-p2-bag-winter',66,{label:'小卡 ×1＋拍立得 ×1＋纸袋 ×1'}),
    giftThreshold('a01-p2-handdrawn-shikishi',99,{label:'小卡 ×1＋拍立得 ×1＋纸袋 ×1＋手绘小色纸 ×1',cap:1})
  ], { coveredPrefixes:['a01-p2-instax-','a01-p2-bag-'], note:'满赠不叠加，取最高已达档；色纸每日3—10张、每人每日限1。所有赠品限量。' }),
  giftProgram('a03-4c', 'A03','a03-4cfantasy','stack',[
    giftThreshold('a03-4c-gift-120',120,{label:'竖版明信片10枚套组',unit:'套'}),
    giftThreshold('a03-4c-gift-240',240,{label:'拍立得15枚套组',unit:'套'}),
    giftThreshold('a03-4c-gift-360',360,{label:'艾莲挂画',unit:'幅'})
  ], { note:'仅4C-Fantasy：单人单次消费；三档可叠加，先购先得、赠完为止；不按金额倍数循环。' }),
  giftProgram('a03-ch','A03','a03-cuihuoshe','unknown',[
    giftThreshold('a03-ch-gift-89',89,{label:'吧唧',unit:'个'}),
    giftThreshold('a03-ch-gift-138',138,{label:'吧唧 / 钥匙扣任选',quantity:2,unit:'个'}),
    giftThreshold('a03-ch-gift-189',189,{label:'吧唧 / 钥匙扣任选',quantity:3,unit:'个'})
  ],{note:'仅淬火社制品；跨档是否叠加未说明，不把1＋2＋3合计。限量送完止。'}),
  giftProgram('a04-fp','A04','a04-fangperson','unknown',[
    giftThreshold('a04-fp-p3-gift-paper',38,{label:'任意纸片套组',unit:'套'}),
    giftThreshold('a04-fp-p3-gift-bag-01',38,{label:'任意白卡纸袋（两图选一）',coveredPrefixes:['a04-fp-p3-gift-bag-']}),
    giftThreshold('a04-fp-p3-gift-fes-set',68),giftThreshold('a04-fp-p3-gift-stand',128)
  ],{excludePrefixes:['a04-fp-p3-pvc-'],note:'PVC摆件不参与满赠；满38两项能否同时领取及不同档位叠加未说明。'}),
  giftProgram('a05-yuya','A05','a05-yuya','unknown',[
    giftPurchase('a05-yuya-p2-stamp-service',{label:'盖章服务机会（不赠印章本体）',unit:'次'}),
    giftThreshold('a05-yuya-p2-gift-bag',25),giftThreshold('a05-yuya-p2-gift-sketch',98)
  ],{note:'采用二编更新菜单；签绘每日20份。各项是否同时领取待现场确认。'}),
  giftProgram('a06-game','A06','a06-maomaotou','stack',[
    ...[1,2,3].map(n=>giftProduct(`a06-maomaotou-p2-game-gift-ticket-${n}`,[`a06-maomaotou-p2-game-set-${n}`],{label:`游戏天使对应角色游戏机票（${['南宫羽','爱芮','千夏'][n-1]}）`,unit:'张'}))
  ],{note:'仅购买对应52元单人SET赠对应角色票；散买不自动拼为SET。'}),
  giftProgram('a06-wheel','A06','a06-maomaotou','stack',[giftProduct('a06-maomaotou-p2-angels-street',['a06-maomaotou-p2-angels-wheel-manual','a06-maomaotou-p2-angels-wheel-motor'],{label:'大转盘特典·烫色立体街景明信片',unit:'份'})],{note:'街景明信片可10元单购；此处只计算大转盘随赠，不把单购明信片算一次获赠。'}),
  giftProgram('a06-set-sticker','A06','a06-maomaotou','stack',[
    giftProduct('a06-maomaotou-p3-waltz-set',['a06-maomaotou-p3-waltz-set'],{label:'幻梦圆舞曲SET随赠贴纸（张数未说明）',pending:true}),
    ...[1,2,3].map(n=>giftProduct(`a06-maomaotou-p3-school-set-${n}`,[`a06-maomaotou-p3-school-set-${n}`],{label:`校园时光${['叶瞬光','星见雅','薇薇安'][n-1]}SET随赠贴纸（张数未说明）`,pending:true}))
  ],{note:'已知SET赠贴纸，但菜单未给具体张数，不捏造每套贴纸数量。'}),
  giftProgram('a07-hamburger-order','A07','a07-hamburger-part2','stack',[
    giftPurchase('a07-hamburger-gift-cupsleeve-1',{label:'蕾米杯套1个＋可可杯套1个',unit:'组',evidenceIds:['a07-hamburger-gift-cupsleeve-1','a07-hamburger-gift-cupsleeve-2']})
  ],{creatorName:'麦O劳美味大汉堡',note:'仅麦麦本人订单随单附赠两个杯套，各1；不按购买件数重复，不合并寄售作者。'}),
  giftProgram('a07-hamburger-tiers','A07','a07-hamburger-part2','unknown',[
    giftThreshold('a07-hamburger-gift-cards-1',50,{label:'方卡套组（三套选一）',repeat:true,unit:'套',coveredPrefixes:['a07-hamburger-gift-cards-']}),
    giftThreshold('a07-hamburger-gift-bag',50,{label:'白卡纸袋（满50与方卡同赠）',unit:'个'}),
    giftThreshold('a07-hamburger-gift-stamps',100,{label:'烫色邮票套组',unit:'套'}),
    giftThreshold('a07-hamburger-gift-sketch',129,{label:'随机签绘卡（每日15份，非自选）',unit:'张'})
  ],{creatorName:'麦O劳美味大汉堡',note:'只计麦麦制品。50档方卡可叠加并赠纸袋1个（纸袋未说明重复累赠）；100/129与50档是否同领未写明，先逐档展示。'}),
  giftProgram('a07-santian','A07','a07-santian','unknown',[
    giftThreshold('a07-santian-gift-velina-stamp',30),giftThreshold('a07-santian-gift-remiel-bag',50),giftThreshold('a07-santian-gift-remiel-badge',80),giftThreshold('a07-santian-gift-phaethon-bag',100)
  ],{note:'仅三甜本人制品，其他合摊作者金额不并入；30/50/80/100不同档是否叠加未明确。'}),
  giftProgram('a07-youmaobing','A07','a07-youmaobing','unknown',[
    giftThreshold('a07-youmaobing-gift-bag',50,{label:'蕾米埃尔双面纸袋（一个袋子）',unit:'个'}),
    giftThreshold('a07-youmaobing-gift-mat-01',88,{label:'超大毛毡板（默认随机，不保证目标角色）',repeat:true,unit:'个',coveredPrefixes:['a07-youmaobing-gift-mat-']})
  ],{note:'仅有猫饼同人社；88档标可叠加，默认随机，指定需提前向作者说明。与50纸袋是否同领未明确。15元随单加购属于购买选项，不能再算免费满赠。'}),
  giftProgram('a08-moka','A08','a08-mokabeibei','stack',[giftPurchase('a08-moka-remielle-random-postcard-gift',{label:'蕾米埃尔随机明信片',unit:'枚'})],{note:'任意购买随机赠1枚；不保证黑 / 白目标款，不假设每件都送。'}),
  giftProgram('a09-h2o','A09','a09-h2o','choice',[giftThreshold('a09-h2o-gift20',20),giftThreshold('a09-h2o-gift60',60)],{note:'仅冰镇H2O个人单笔金额；20/60不叠加，达到60二选一，共1份。仅现场、送完止。'}),
  giftProgram('a09-sx','A09','a09-shangxue','unknown',[giftThreshold('a09-sx-gift-print',30),giftPurchase('a09-sx-gift-follow',{condition:'消费或关注均可领取一份；两种条件不加倍。'})],{note:'仅殇雪笙桃制品，线下领取。'}),
  giftProgram('a09-xm','A09','a09-xinmai','unknown',[
    giftThreshold('a09-xm-bag-0',52,{label:'纸袋（三款选一，已展示两款）',coveredPrefixes:['a09-xm-bag-']}),
    giftThreshold('a09-xm-bookmark-1',10,{label:'自选编号书签',repeat:true,cap:13,unit:'张',pending:true,condition:'原文按箭矢兑换，作者仅约述每满10元；精确折算与叠加需现场核实。',coveredPrefixes:['a09-xm-bookmark-']}),
    giftPurchase('a09-xm-sketch-allin',{pending:true,condition:'全收集（all in）范围未明确，无法由当前购物清单判定；总数与互换款合计15张。'})
  ],{note:'仅歆麦why个人消费；跨活动叠加待核。'}),
  giftProgram('a09-xm-set','A09','a09-xinmai','stack',[giftProduct('a09-xm-shikishi-e',['a09-xm-shikishi-set'],{label:'E款色纸（随ABCD套组）',unit:'张'})],{note:'仅购买菜单28元ABCD套组选项触发，四张零散单买不自动视为套组。'}),
  giftProgram('a09-yl','A09','a09-yeli','stack',[giftThreshold('a09-yl-poster-gift-0',20,{label:'随机海报（两图仅为目标款）',unit:'张',coveredPrefixes:['a09-yl-poster-gift-']})],{creatorName:'夜离',note:'仅夜离本人制品满20；零零柬代发制品不合并，随机一张，不承诺自选。'}),
  giftProgram('b01-qs','B01','b01-qiyueshu','stack',[giftThreshold('b01-qs-apron',25)],{note:'满25可领取；另可拍摊位并发布社交平台领取。两种方式不是叠加领两份，库存三日800份。'}),
  giftProgram('b02-anyu','B02','b02-anyu','unknown',[
    giftThreshold('b02-anyu-gift-bangboo-draw',25,{pending:true,condition:'写可叠加但未写每次张数；合摊累计范围也未明。'}),
    giftThreshold('b02-anyu-gift-clear-card',68),giftThreshold('b02-anyu-gift-a3-poster',128),giftThreshold('b02-anyu-gift-sketch',188)
  ],{pending:true,note:'来源称合摊满赠；参与金额作者范围、各档领取数量与通用叠加未明确，全部仅提示门槛，不计算已获。'}),
  giftProgram('b03-ls','B03','b03-lingshan','unknown',[
    giftThreshold('b03-ls-gift-stamp',25,{label:'随机透色邮票',repeat:true,unit:'张'}),
    giftThreshold('b03-ls-gift-card',66,{label:'随机透卡',repeat:true,unit:'张'}),giftThreshold('b03-ls-gift-bag',88)
  ],{note:'25/66档各标可叠加，按对应门槛计可领取数量；与88纸袋跨档能否同时领未明确。各项限量。'}),
  giftProgram('b04-cat','B04','b04-catcenter','unknown',[
    giftPurchase('b04-cat-gift-purchase'),giftPurchase('b04-cat-gift-hugo',{scope:{characters:['雨果']}}),giftThreshold('b04-cat-gift-bag',40),giftThreshold('b04-cat-gift-blind',80,{label:'蛋生日盲抽1袋（内含3款不重复）',unit:'袋'}),
    giftPurchase('b04-cat-gift-angels',{scope:{prefixes:['b04-cat-angels-']}}),
    giftThreshold('b04-cat-gift-cable',50,{scope:{nameIncludes:['盲抽']}}),
    giftThreshold('b04-cat-gift-seed-postcard',50,{scope:{characters:['席德']}}),
    giftThreshold('b04-cat-gift-seed-mahjong',80,{scope:{characters:['席德']}}),
    giftThreshold('b04-cat-gift-yan',20,{scope:{characters:['月城柳']}}),
    giftThreshold('b04-cat-gift-fufu',20,{scope:{characters:['橘福福']}})
  ],{note:'按各项全场 / 盲抽 / 角色专属消费分别计算。跨项叠加、满赠能否反复领取未写明。'}),
  giftProgram('b05-tn','B05','b05-tongrennv','unknown',[
    giftPurchase('b05-tn-gift-any'),giftThreshold('b05-tn-gift35-0',35,{label:'小卡（浅羽悠真 / 艾莲二选一）',coveredPrefixes:['b05-tn-gift35-']}),
    giftThreshold('b05-tn-gift88-0',88,{label:'纸袋（浅羽悠真 / 妄想天使二选一）',coveredPrefixes:['b05-tn-gift88-']}),
    giftThreshold('b05-tn-gift150',150,{label:'幽灵亚克力三款套组',unit:'套'})
  ],{note:'仅一般路过的同人女，和五万五分开计；跨档叠加未明确，送完即止。'}),
  giftProgram('b05-tn-set','B05','b05-tongrennv','stack',[giftProduct('b05-tn-secret-poster-gift',['b05-tn-secret-set'],{label:'随TOP SECRET FILE杯垫21款整套赠海报',unit:'张'})]),
  giftProgram('b05-55','B05','b05-wuwanwu','unknown',[
    giftThreshold('b05-55-gift66-0',66,{label:'蕾丝明信片（角色任选）',cap:2,pending:true,condition:'原文仅写单人限2，未写满66领几张或是否每满66累赠，数量待核。',coveredPrefixes:['b05-55-gift66-']}),
    giftThreshold('b05-55-gift88',88,{cap:1}),
    giftThreshold('b05-55-gift99-0',99,{label:'随机角色哑膜色纸',repeat:true,unit:'张',coveredPrefixes:['b05-55-gift99-']})
  ],{note:'仅五万五实付金额；99档可叠加，随机一款；跨档叠加仍需核实，纸袋每人限1。'}),
  giftProgram('b05-55-extra','B05','b05-wuwanwu','stack',[giftPurchase('b05-55-free-polaroid-0',{label:'任意购入可再领仿拍立得（任选一款）',unit:'张',coveredPrefixes:['b05-55-free-polaroid-']})],{note:'消费额外可领1张；到摊基础可领1张另计，两图为可选款，非各赠一张。限量。'}),
  giftProgram('b06-rs','B06','b06-ranshi','unknown',[
    giftPurchase('b06-rs-gift-bangboo-postcard'),giftThreshold('b06-rs-gift-paper-bag',20),
    giftThreshold('b06-rs-gift-coaster-aria',89,{label:'杯垫（爱芮 / 南宫羽 / 千夏三选一）',coveredPrefixes:['b06-rs-gift-coaster-']}),
    giftPurchase('b06-rs-gift-pvc-card',{trigger:'characters',requiredCharacters:['爱芮','南宫羽','千夏'],pending:true,condition:'需三位角色任意制品各一个；合照商品算哪位、是否计入企划需现场确认。'})
  ],{note:'20/89档仅「妄想萃取」企划。当前录入菜单位于该企划，跨项叠加未明确。'}),
  giftProgram('b07-lvtu','B07',['b07-lvtu-part1','b07-lvtu-part2','b07-lvtu-part3','b07-lvtu-part4'],'unknown',[
    giftThreshold('b07-coria-gift30',30,{label:'珠光明信片1张（总500张）'}),
    giftThreshold('b07-coria-gift100',100,{label:'一次性纸杯10个套组（总100套）'}),
    giftThreshold('b07-coria-gift150',150,{label:'20×30cm挂画1幅（总100幅）'})
  ],{pending:true,note:'活动发布方旅涂剧社，跨Coria / 麻瓜佐 / LxAE / 寰宇作者累计与叠加规则未说明；不能用合摊总额推定可领取。'}),
  giftProgram('b08-yuyi','B08','b08-lvtu-part1','unknown',[giftThreshold('b08-yuyi-gift-postcard',30,{label:'珠光明信片（总500张）',unit:'张'}),giftThreshold('b08-yuyi-gift-poster',150,{label:'20×30cm小挂画（总100幅）',unit:'幅'})],{note:'第1弹公开30/150档；跨合摊作者累计、跨档叠加未明确，暂只对第1弹作者条目提示门槛，不跨YAN034/カケル累计。'}),
  giftProgram('b09-xmm-stickers','B09','b09-xumengmeng','stack',[
    giftPurchase('b09-xmm-gift-sticker0',{trigger:'purchaseSteps',baseQuantity:1,step:10,fullSetThreshold:100,fullSetQuantity:12,label:'自选纪念贴纸（满100为12款全套）',unit:'张',coveredPrefixes:['b09-xmm-gift-sticker']})
  ],{note:'任意消费先选1张，每满10可多选1张；达到100改为12款全套，不再+1、不循环叠加整套。限量送完止；组合优惠适用时须按实付重核。'}),
  giftProgram('b09-xmm-tiers','B09','b09-xumengmeng','stack',[
    giftPurchase('b09-xmm-gift-postcard0',{label:'自选纪念明信片（四款选1）',unit:'张',coveredPrefixes:['b09-xmm-gift-postcard']}),
    giftThreshold('b09-xmm-gift-envelope',10,{unit:'个'}),giftThreshold('b09-xmm-gift-bag30',30,{unit:'个'}),
    giftThreshold('b09-xmm-gift-bag60',60,{label:'蕾米埃尔双面大纸袋（正反一个）',unit:'个'}),
    giftThreshold('b09-xmm-gift-pouch60-0',60,{label:'薇薇安 / 雨果双面收纳包（正反一件）',unit:'个'}),
    giftThreshold('b09-xmm-gift-pouch100-0',100,{label:'哲 / 铃双面收纳包（正反一件）',unit:'个'}),
    giftThreshold('b09-xmm-gift-pouch100-0',100,{label:'100档另称「所有无料」：具体范围与数量待核',pending:true,condition:'原图称并附赠所有无料，但没逐款说明徽章/海报等是否各赠一款、是否仍需关注；不推定全款全送。'})
  ],{note:'正式菜单明确高满赠含低满赠，所以已达门槛的各项同计，每项1，不按金额倍数循环。两款收纳包各为正反面同一件。'}),
  giftProgram('b09-xmm-sketch','B09','b09-xumengmeng','unknown',[giftThreshold('b09-xmm-gift-sketch',100,{pending:true,label:'提前点单角色签绘（须备注角色＋文字）'})],{note:'需提前点单满100并备注角色＋文字，仅绝区零角色；购物清单不等于已向作者点单，不能只凭预算判定获得。'}),
  giftProgram('b09-xmm-restock-gifts','B09','b09-xumengmeng','unknown',[
    giftPurchase('b09-xmm-gift-return1',{pending:true,label:'返印无料明信片（猫课长 / 买菜三人组）',evidenceIds:['b09-xmm-gift-return1','b09-xmm-gift-return2']}),
    giftPurchase('b09-xmm-gift-return3',{pending:true})
  ],{note:'返印帖称任意消费可领；是否与原自选明信片共用额度、能否逐款另领未明确，不叠算。'}),
  giftProgram('c02-kawaii','C02',['c02-kawaii','c02-kawaii-activities'],'stack',[
    giftThreshold('c02-kawaii-act-pixel-draw',10,{label:'随机像素小卡盲抽',repeat:true,unit:'次'}),
    giftThreshold('c02-kawaii-act-gift-bag-angels-remiel',88,{label:'大纸袋（款式现场确认）',coveredPrefixes:['c02-kawaii-act-gift-bag-']})
  ],{note:'可爱公馆活动，小卡每满10抽1次，可与大纸袋叠加；两款纸袋备量100/50个。与Thoyadoggy是否共用金额未明，保守分作者计。'}),
  giftProgram('c02-kawaii-188','C02',['c02-kawaii','c02-kawaii-activities'],'unknown',[giftThreshold('c02-kawaii-act-pixel-set-sketch',188,{label:'像素小卡18张整套＋签绘1张'})],{note:'满188签绘每日限量；与10/88档同时领取关系未说明，单独提示门槛。'}),
  giftProgram('c02-kawaii-jane','C02','c02-kawaii','stack',[giftPurchase('c02-kawaii-f07-jane-gift-card',{scope:{prefixes:['c02-kawaii-f07-jane-']},label:'简·特工装随购小卡',unit:'张'})],{note:'仅该系列任意购买赠1张，不扩展到全摊。'}),
  giftProgram('c02-thoya-bag','C02','c02-thoyadoggy','stack',[giftThreshold('c02-thoya-p00-white-bag',100,{label:'自选纸袋（牛皮 / 白卡二选一）',repeat:true,unit:'个',coveredPrefixes:['c02-thoya-p00-']})],{note:'最新完整菜单每满100赠、自选款，覆盖旧50/100封面；仅Thoyadoggy，跨作者累计未明。'}),
  giftProgram('c02-thoya-qq','C02','c02-thoyadoggy','unknown',[
    giftProduct('c02-thoya-p11-gift-book',['c02-thoya-p11-badge-set-1','c02-thoya-p11-badge-set-2'],{repeat:false,label:'可撕折页本'}),
    giftProduct('c02-thoya-p11-gift-eous',['c02-thoya-p11-badge-set-1','c02-thoya-p11-badge-set-2'],{minimumQuantity:2,repeat:false,label:'伊埃斯小吧唧'})
  ],{note:'一套QQ人吧唧赠折页，两套赠小吧唧；两项是否同时领取、更多套是否重复赠未明确。'}),
  giftProgram('c02-thoya-series','C02','c02-thoyadoggy','unknown',[
    giftThreshold('c02-thoya-p13-gift-postcard',30,{scope:{prefixes:['c02-thoya-p13-']}}),
    giftThreshold('c02-thoya-p20-gift-card',30,{scope:{prefixes:['c02-thoya-p20-']}})
  ],{note:'分别仅妄想天使练习室 / 云岿山师徒系列金额，不跨系列凑门槛；与其他满赠是否叠加未明确。'}),
  giftProgram('c03-caisena','C03','c03-caisena','unknown',[
    giftThreshold('c03-caisena-p11-gift-postcard-set',30,{label:'明信片三张套组',coveredPrefixes:['c03-caisena-p11-gift-postcard-']}),
    giftThreshold('c03-caisena-p11-blind-badge-activity',60,{label:'随机吧唧盲抽（消费方式）',repeat:true,unit:'次'}),
    giftProduct('c03-caisena-p11-blind-badge-activity',['c03-caisena-p10-ellen-doll'],{label:'随机吧唧盲抽（购娃娃方式）',quantity:3,unit:'次'})
  ],{note:'每满60抽1次、每买1娃娃抽3次；两种获抽方式是否叠加未说明，不相加。三日均分限量。'}),
  giftProgram('c04-blackcat','C04','c04-blackcat','stack',[giftThreshold('c04-bc-square-card-gift-set',30,{label:'方卡5张套组',unit:'套'})],{note:'当摊满30一套；未说明累赠，不按60送两套。'}),
  giftProgram('c05-wwc','C05','c05-wawacai','unknown',[
    giftThreshold('c05-wwc-gift-bag-01',52,{label:'纸袋二选一',cap:1,coveredPrefixes:['c05-wwc-gift-bag-']}),
    giftThreshold('c05-wwc-gift-photostick',88,{cap:1}),
    giftThreshold('c05-wwc-gift-poster-01',188,{label:'海报五选一',cap:1,coveredPrefixes:['c05-wwc-gift-poster-']}),
    giftThreshold('c05-wwc-gift-canvasbag',259,{cap:1}),giftThreshold('c05-wwc-gift-blanket',399,{cap:1}),
    giftPurchase('c05-wwc-gift-paper-01',{pending:true,condition:'未说明三图领取数量和是否自选。',coveredPrefixes:['c05-wwc-gift-paper-']}),
    giftPurchase('c05-wwc-gift-acrylic-bean-01',{label:'CNC厚亚克力粒粒任选',quantity:3,unit:'个',coveredPrefixes:['c05-wwc-gift-acrylic-bean-'],condition:'任意消费或关注可任意拿3个；到摊免费1个不再另加。'})
  ],{note:'原帖明确全摊累计，同来源内各作者按全摊合计。采用新版52/88/188/259/399，每项每人限1，粒粒按专项规则；跨档是否叠加未说明。'}),
  giftProgram('c06-saske','C06',['c06'],'unknown',[
    giftThreshold('c06-p16-gift-stickers',52,{label:'蕾米埃尔贴纸包（6枚）'}),
    giftThreshold('c06-p16-gift-diffraction',88,{label:'哲 / 铃衍射卡随机一款'}),giftThreshold('c06-p16-gift-paperbag',98)
  ],{note:'各档赠品是否叠加领取未说明。只按-saske-本人制品金额，不与其他作者合并。',creatorName:'-saske-'}),
  giftProgram('c06-electronic','C06','c06-electronic','unknown',[giftThreshold('c06-electronic-p6-gift-stickers',52),giftThreshold('c06-electronic-p6-gift-random-card-2',88,{label:'随机衍射卡一款',coveredPrefixes:['c06-electronic-p6-gift-random-card-']}),giftThreshold('c06-electronic-p6-gift-bag',98),giftThreshold('c06-electronic-p6-gift-card-pair',168,{label:'衍射卡一对',unit:'对'}),giftThreshold('c06-electronic-p6-gift-sketch',360)],{note:'电子罐头菜单单独计价；各档能否叠加、是否与-saske-金额合并未说明，保守分开计算。'}),
  giftProgram('c07-via-stamp','C07','c07-via','unknown',[
    giftThreshold('c07-via-lace-stamp-gift',30,{label:'花边邮票',unit:'张'}),
    giftThreshold('c07-via-gold-stamp-target-severian-blue',50,{label:'随机烫金四联邮票（整张不拆）',unit:'张',pending:true,condition:'写满50随机1张、单笔最多积累5张，同时声明不循环叠加；具体累赠需询问摊主。',coveredPrefixes:['c07-via-gold-stamp-target-']})
  ],{note:'赠品不随订单循环叠加，多份需询问；限量。'}),
  giftProgram('c07-via-bag','C07','c07-via','choice',[
    giftThreshold('c07-via-male-bag-gift',120,{scope:{characters:['哲','浅羽悠真','莱特','莱卡恩','雨果','席德','比利','本','潘引壶','SEVERIAN LOWELL']},pending:true,condition:'仅任意男角色商品累计；目录仍有角色待核项，需现场确认哪些计入。'}),
    giftThreshold('c07-via-remielle-bag-gift',150)
  ],{note:'120男角色纸袋与150蕾米埃尔纸袋不可叠加、二选一；每日限量，不循环。'}),
  giftProgram('c08-hj-set','C08','c08-huajiu','stack',[
    giftProduct('c08-hj-angel-set',['c08-hj-angel-set'],{label:'修女对应纸袋＋合影透卡＋一套小卡',unit:'组'}),
    giftProduct('c08-hj-swordsman-set',['c08-hj-swordsman-set'],{label:'叶瞬光骑士纸袋＋合影透卡＋一套小卡',unit:'组'}),
    giftProduct('c08-hj-succubus-set',['c08-hj-succubus-set'],{label:'魅魔对应纸袋＋合影透卡＋一套小卡',unit:'组'})
  ],{coveredPrefixes:['c08-hj-'],note:'购买145元对应角色单套触发；仅库存凑不齐套组时改满145赠，当前不自动按散买金额触发。纸袋每款300个，送完止。'}),
  giftProgram('c09-noon-towels','C09','c09-noon','highest',[
    giftThreshold('c09-gift-towel-angels',60,{label:'自选毛巾（妄想天使 / 法厄同）',unit:'条',quantity:1,coveredPrefixes:['c09-gift-towel-']}),
    giftThreshold('c09-gift-towel-phaethon',110,{label:'自选毛巾（同档共2条，不再加60档1条）',unit:'条',quantity:2})
  ],{creatorName:'中午起床',note:'满60选1条，满110共选2条；原图未写每满110反复赠。送完即止、选定离摊后不可更换。未把小鸟软糖关注无料作为消费。'}),
  giftProgram('c09-noon-buygift','C09','c09-noon','unknown',[giftPurchase('c09-buygift-stand-0',{label:'6cm厚立牌（展示十款中选1个）',unit:'个',coveredPrefixes:['c09-buygift-stand-']})],{creatorName:'中午起床',note:'任意金额购入可选1个，不能把每幅角色图各计一份；与毛巾同时领取请现场核实。送完即止，离摊后不可换。'}),
  giftProgram('c09-harumasa','C09','c09-noon','stack',[giftPurchase('c09-harumasa-stamp-gift',{label:'四季悠真四联邮票（完整一张）',unit:'张',scope:{ids:['c09-harumasa-cry','c09-harumasa-smile']}})],{creatorName:'中午起床',note:'只随真狸哭 / 炫年狸两款徽章任意购入赠，不扩大到全摊悠真制品；买两款是否可领两张未明确，先计一次资格。'}),
  giftProgram('d01-ym','D01','d01-yunmiao','stack',[
    giftThreshold('d01-ym-bag-gift',99,{label:'典藏手提纸袋',repeat:true,alternate:'odd',unit:'个'}),
    giftThreshold('d01-ym-poster-gift',99,{label:'典藏海报',repeat:true,alternate:'even',unit:'张'})
  ],{note:'每99元一档，纸袋 / 海报交替循环：99袋1；198袋1＋海报1；297袋2＋海报1。限量送完止。'}),
  giftProgram('d01-ym-set','D01','d01-yunmiao','stack',[giftProduct('d01-ym-foil-card-gift',['d01-ym-stand-set'],{label:'收藏烫色小卡四张套组',unit:'套'})],{note:'仅购买100元全套摆台选项附赠；不自动把散买凑为全套。'}),
  giftProgram('d02-apple','D02','d02-superapple-menu','unknown',[giftThreshold('d02-apple-gift-100',100,{pending:true})],{note:'便条＋袋子一起给还是选一、累赠规则皆未写；不输出可领取份数。'}),
  giftProgram('d04-sevenhz','D04',['d04-sevenhz-dream','d04-sevenhz-school'],'stack',[giftThreshold('d04-school-gift-costume',50,{label:'角色服装设计稿＋角色拼豆图纸',evidenceIds:['d04-school-gift-costume','d04-school-gift-beads'],unit:'组'})],{note:'仅《虹彩甜品》《循旧时梦》双企划累计满50；图纸非卖品，不假设重复累赠。'}),
  giftProgram('d05-noah','D05','d05-noah','unknown',[
    giftThreshold('d05-noah-hollow-bag',40,{pending:true}),giftThreshold('d05-noah-fes-bag',40,{pending:true}),
    giftThreshold('d05-noah-bangboo-pillow-orange',89,{label:'小邦布抱枕（款式现场确认）',pending:true,coveredPrefixes:['d05-noah-bangboo-pillow-']})
  ],{pending:true,note:'纸袋第一/二弹写40，第四弹联合图40/89未逐袋分配；抱枕89的联合消费范围未定，全部需现场核实。'}),
  giftProgram('d07-xigua','D07','d07-xigua','unknown',[
    giftThreshold('d07-xigua-p2-gift-card-1',50,{label:'随机方卡',repeat:true,unit:'张',coveredPrefixes:['d07-xigua-p2-gift-card-']}),giftThreshold('d07-xigua-p2-gift-pill',250,{label:'药丸吧唧六枚套组',unit:'套'})
  ],{note:'50档可叠加，随机送1；250档与50档能否同领未说明。每日限量。'}),
  giftProgram('d07-xigua-set','D07','d07-xigua','stack',[giftProduct('d07-xigua-p4-gift-thick',['d07-xigua-p4-triple-set'],{label:'厚粒粒',unit:'个'})]),
  giftProgram('d09-bangboo','D09','','highest',[
    giftThreshold('2026-kv-poster',100,{label:'KV海报1张＋圆角方卡1张',evidenceIds:['2026-kv-poster','countdown-card']}),
    giftThreshold('character-stamp',150,{label:'KV海报1张＋圆角方卡1张＋棋子立牌印章1个'})
  ],{creatorName:'邦布帮',note:'150档包含100档组合，不能重复算两份海报/卡；赠完止，印章选款方式待核。不与KKOMDA合并。'}),
  giftProgram('d09-kkomda','D09','d09-kkomda','stack',[giftThreshold('kkomda-phaethon-random-postcard-gift',100,{label:'随机明信片（4种图案）',repeat:true,unit:'张'})],{note:'购物每满100随机1张；与邦布帮是否共用金额未说明，按作者分开。'})
];

// Supplementary set-specific gifts are distinct from spending tiers.
const setGiftDefinitions = [
  ['B04','b04-catcenter','b04-cat-promela-hunt-shikishi-set','双烫拍立得',1,'张'],
  ['C02','c02-thoyadoggy','c02-thoya-p01-set','双面白卡纸袋（银庭花信SET随赠）',1,'个'],
  ['C02','c02-thoyadoggy','c02-thoya-p06-set','镭膜吧唧（法厄同万圣SET随赠）',1,'个'],
  ...[1,2,3,4,5].map(n=>['C02','c02-thoyadoggy',`c02-thoya-p12-character-set-${n}`,'对应角色拍立得（单人SET随赠）',1,'张']),
  ['C02','c02-thoyadoggy','c02-thoya-p20-set','云岿山师徒小吧唧（SET随赠）',1,'个'],
  ['C02','c02-thoyadoggy','c02-thoya-p22-set','双面明信片（仪玄＆青溟鸟SET随赠）',1,'张'],
  ['C05','c05-wawacai','c05-wwc-stationery-set','活页白纸100张（套组附赠）',1,'套']
];
for (const [number,source,id,label,quantity,unit] of setGiftDefinitions) giftPrograms.push(giftProgram(`set-${id}`,number,source,'stack',[giftProduct(id,[id],{label,quantity,unit})],{note:'按完整套组选项附赠；不能将相似散买自动当成套组。与消费满赠同领关系以现场为准。'}));

export function getGiftRules(catalogue) {
  const products = new Map(catalogue.flatMap(booth => (booth.products || []).map(product => [product.id,{booth,product}])));
  const rules = giftPrograms.map(program => {
    const evidence = program.rewards.flatMap(row => row.evidenceIds || []).map(id => products.get(id)).filter(Boolean);
    if (!evidence.length) return null;
    const owner = program.creatorName || evidence[0].product.creatorName || evidence[0].booth.creator?.name || '作者待核';
    return { ...program, authorLabel: owner, sourceUrl: evidence[0].product.sourceUrl || evidence[0].booth.sourceUrl, rewards: program.rewards.map((row,index) => {
      const source = (row.evidenceIds || []).map(id=>products.get(id)).find(Boolean);
      return { ...row, id:`${program.id}-${index}`, label:row.label || source?.product.name || '规则待核', condition:row.condition || source?.product.note || '', sourceUrl:source?.product.sourceUrl || source?.booth.sourceUrl || '' };
    }) };
  }).filter(Boolean);
  const covered = new Set([...giftPrograms.flatMap(rule => rule.rewards.flatMap(row => row.evidenceIds || [])), 'c02-thoya-p06-gift-badge','c02-thoya-p20-gift-badge','c02-thoya-p22-gift-postcard']);
  const prefixes = ['c02-thoya-p12-photo-', ...giftPrograms.flatMap(rule => [...(rule.coveredPrefixes || []), ...rule.rewards.flatMap(row=>row.coveredPrefixes || [])])];
  // Freshly imported / ambiguous gifts remain visible without silently inventing a calculation.
  for (const booth of catalogue) {
    const pendingBySource = new Map();
    for (const product of booth.products || []) {
      if ((!['gift','free'].includes(product.acquisition) && !(product.acquisition === 'unknown' && /满赠|领取/.test(product.name+' '+product.note))) || covered.has(product.id) || prefixes.some(prefix=>product.id.startsWith(prefix))) continue;
      const key = `${product.sourceKey || ''}|${product.creatorName || booth.creator?.name || ''}`;
      if (!pendingBySource.has(key)) pendingBySource.set(key,[]);
      pendingBySource.get(key).push(product);
    }
    for (const [key,entries] of pendingBySource) {
      const [source,creator] = key.split('|');
      const unique = [...new Map(entries.map(p=>[p.note || p.id,p])).values()];
      rules.push({id:`pending-${booth.number}-${source}`,boothNumber:booth.number,sourceKeys:[source],creatorName:creator,authorLabel:creator,policy:'unknown',pending:true,note:'以下为尚不能据消费金额自动判定的活动 / 随赠；关注、交换、打卡等条件须现场核实。',sourceUrl:unique[0].sourceUrl || booth.sourceUrl,rewards:unique.map(p=>({id:p.id,label:p.name,condition:p.note,sourceUrl:p.sourceUrl || booth.sourceUrl,pending:true}))});
    }
  }
  return rules;
}
