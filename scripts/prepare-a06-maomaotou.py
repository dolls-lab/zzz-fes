# -*- coding: utf-8 -*-
"""Reviewed video-menu transcription. Exact source-frame coordinates; no generated artwork."""
import json
from pathlib import Path
E=Path(__file__).resolve().parents[1]/'evidence/a06-maomaotou'
s=json.loads((E/'source.json').read_text());rows=[]
ANG=['千夏','爱芮','南宫羽'];WOLF=['莱卡恩','雨果']
def add(page,k,name,cat,price,box,chars=(),note='',acq='sale',unit='',label=None):
 p=dict(id=f'a06-maomaotou-p{page}-{k}',name=name,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=1,sourceFrame=page,sourceFile=f'frame-{page:02}.webp',box=box)
 if label:p['priceLabel']=label
 rows.append(p)
# Frame 02. SET, front/back views and multi-item packs are one purchase item.
for i,(char,card,stamp,badge,stand) in enumerate([
 ('南宫羽',[48,23,235,193],[919,351,1008,450],[241,373,456,517],[49,529,378,664]),
 ('爱芮',[48,200,235,360],[881,433,975,526],[460,373,674,517],[380,529,701,664]),
 ('千夏',[48,362,236,521],[967,431,1043,533],[674,373,883,517],[704,529,1031,664])],1):
 add(2,f'game-set-{i}',f'游戏天使企划·{char}单人SET','套装',52,card,[char],'单人SET赠游戏机票；原图明确套餐价。',unit='套')
 for k,name,cat,pr,b in [('instant','水波纹拍立得','卡片',6,card),('stamp','蛋形小票','卡片',4,stamp),('badges','双闪吧唧套组','徽章',18,badge),('stand','游戏机满版立牌','摆件',25,stand)]:add(2,f'game-{k}-{i}',f'游戏天使企划·{char}·{name}',cat,pr,b,[char],'原图同款正反/组合展示保留为一个购买项。')
for i,(char,b) in enumerate([('南宫羽',[244,21,382,362]),('爱芮',[382,21,522,362]),('千夏',[523,21,665,362])],1):
 add(2,f'game-gift-ticket-{i}',f'游戏天使企划·{char}·赠游戏机票','卡片',None,b,[char],'购买对应角色单人SET赠送；非独立售卖，单人SET价格52元。','gift')
add(2,'angels-rug','今天的妄想天使·细沙绒地毯','生活用品',40,[466,690,622,824],[])
add(2,'angels-sponge','今天的妄想天使·洗碗棉','生活用品',5,[660,693,797,823],ANG)
add(2,'angels-stamp','今天的妄想天使·烫色邮票','卡片',2,[868,695,1035,798],ANG)
for k,pr in [('manual',98),('motor',108)]:add(2,'angels-wheel-'+k,'三小只拯救世界·亚克力大转盘·'+('手摇版' if k=='manual' else '电机版'),'摆件',pr,[50,764,301,1104],ANG,'两种驱动版本按原图分别定价；共用原帖展示图。')
add(2,'angels-street','烫色立体街景明信片','明信片',10,[308,994,627,1108],ANG,'大转盘赠送特典；也可单独购买10元。展示正反为一件。')
add(2,'angels-tin','罐装妄想','套装',30,[645,843,1035,1111],ANG,'每套含变色光栅卡×1、亚克力厚摆×3、丙烯酸贴纸×3、转印贴及小铁罐。',unit='套')
add(2,'angels-lenticular','罐装妄想·变色光栅卡单购','卡片',5,[775,844,902,1017],[],'同张光栅卡的两种视角，未拆成两个购买项。')
add(2,'live-card','幸福直播间·双面对裱逆向镭射明信片','明信片',8,[111,1141,503,1387],ANG,'原图展示双面及小窗效果。')
add(2,'live-charm','幸福直播间·7cm炫彩板挂件','挂件',15,[519,1151,767,1385],ANG)
add(2,'live-badge','幸福直播间·大长方衍彩白墨吧唧','徽章',15,[773,1150,1038,1385],ANG)
# Frame 03.
add(3,'waltz-set','薇薇安·幻梦圆舞曲SET','套装',75,[347,185,738,380],['薇薇安'],'SET赠送贴纸。',unit='套')
for k,n,cat,pr,b in [('gem','亚克力宝石','挂件',20,[489,43,737,213]),('stamp','逆向星星邮票','卡片',2,[89,154,338,350]),('badge','心形双闪吧唧','徽章',15,[349,186,561,370]),('postcard','烫色蕾丝明信片','明信片',12,[63,364,297,596]),('stand','坐姿满版立牌','摆件',30,[338,387,731,593])]:add(3,'waltz-'+k,'薇薇安·幻梦圆舞曲·'+n,cat,pr,b,['薇薇安'],'原帖视频菜单图；同款多视角保留在同一裁图。')
for i,(char,portrait,charm,badge,photo,stand,idcard) in enumerate([
 ('叶瞬光',[47,615,226,858],[144,774,224,850],[53,1024,177,1170],[604,613,801,754],[47,615,226,858],[460,1045,642,1168]),
 ('星见雅',[229,615,412,858],[335,776,410,850],[182,1024,301,1170],[604,754,801,892],[229,615,412,858],[643,1045,831,1168]),
 ('薇薇安',[415,615,599,858],[521,770,599,851],[313,1024,452,1170],[604,889,801,1021],[415,615,599,858],[835,1045,1038,1168])],1):
 add(3,f'school-set-{i}',f'校园时光·{char}SET','套装',55,portrait,[char],'SET赠送贴纸。',unit='套')
 for k,n,cat,pr,b in [('scent','香片挂件','挂件',5,charm),('badge','大长方吧唧','徽章',15,badge),('instant','水波纹拍立得','卡片',6,photo),('id','证件照','卡片',5,idcard),('stand','满版立牌','摆件',28,stand)]:add(3,f'school-{k}-{i}',f'校园时光·{char}·{n}',cat,pr,b,[char],'未拆开同款正反面或连续证件照。视频中部分工艺对应位置待核，图片展示该角色原帖主图，具体外形以清晰摊宣为准。')
for i,(char,stamp,badge,photo) in enumerate([
 ('薇薇安',[65,1274,200,1428],[382,1261,496,1433],[762,1257,884,1438]),
 ('铃',[217,1281,364,1429],[507,1264,617,1433],[896,1257,1025,1438])],1):
 add(3,f'flower-stamp-{i}',f'Flower Story·{char}·花形邮票','卡片',2,stamp,[char])
 add(3,f'flower-badge-{i}',f'Flower Story·{char}·长方吧唧','徽章',10,badge,[char])
 add(3,f'flower-photo-{i}',f'Flower Story·{char}·拍立得','卡片',None,photo,[char],'原图标注为赠送对应款；小字领取条件无法可靠辨清，不承诺无条件领取。','gift')
add(3,'flower-charm','Flower Story·铃·亚克力挂件','挂件',12,[616,1242,744,1431],['铃'])
# Frame 04. Bangboo batches: random outcomes have no fixed chosen-item price.
for i,(k,n,cat,pr,b) in enumerate([
 ('many-stand','1.0好多布多插立牌','摆件',25,[748,28,1034,297]),
 ('many-ticket','1.0触银银卡镭射票','卡片',8,[575,27,825,150]),
 ('many-card','1.0好多布烫色方卡','卡片',5,[599,143,756,296]),
 ('robin-charms','1.0罗宾巴特挂件','挂件',5,[345,197,583,296]),
 ('work-card','2.0加班布光栅方卡','卡片',6,[584,318,734,511]),
 ('work-stand','2.0加班布满版立牌','摆件',28,[742,320,1028,632]),
 ('lowdps-stand','3.0缺少输出满版立牌','摆件',33,[707,665,1030,880]),
 ('lowdps-stamp','3.0缺少输出三联邮票','卡片',8,[580,669,705,851]),
 ('parking-shaker','侧方停车摇摇乐','摆件',15,[427,855,536,953]),
 ('parking-mat','侧方停车鼠标垫','生活用品',25,[323,852,429,983]),
 ('gamepad-stamp','游戏手柄烫色邮票','卡片',3,[504,938,608,1010]),
 ('towel','FES限定·超细纤维长毛巾','生活用品',25,[609,890,1030,1086])]):add(4,k,'18 ON WORK·'+n,cat,pr,b,[],'邦布系列；原图未逐一标出各邦布名称，不猜填。')
batch_boxes=[[(299,28,392,122),(394,26,485,121),(487,26,575,124),(299,124,392,215),(394,124,485,215),(487,124,577,215)],[(298,322,393,419),(392,322,488,419),(488,322,582,419),(297,422,391,516),(393,420,488,516),(489,419,580,517),(299,518,393,612)],[(298,668,394,758),(396,667,488,759),(489,667,582,759),(299,757,394,847),(396,757,488,847),(489,757,582,847)]]
for bidx,boxes in enumerate(batch_boxes,1):
 add(4,f'boo-set-{bidx}',f'18 ON WORK·{bidx}.0迷你吧唧端盒','徽章',28 if bidx==1 else 30,[min(b[0] for b in boxes),min(b[1] for b in boxes),max(b[2] for b in boxes),max(b[3] for b in boxes)],[],'端盒按整体定价；单个随机款另列偏好项。',unit='盒')
 for j,b in enumerate(boxes,1):add(4,f'boo-random-{bidx}-{j}',f'18 ON WORK·{bidx}.0迷你吧唧·图示款{j}','徽章',None,b,[],'5元/抽，随机抽取；此项仅标记目标图案，不代表可指定购买。',unit='抽',label='5元/抽（随机）')
for i,b in enumerate([[384,529,476,636],[464,528,554,635],[548,527,644,635],[623,532,720,637],[714,527,802,637]],1):add(4,f'work-single-{i}',f'18 ON WORK·2.0单布立牌·图示款{i}','摆件',8,b,[],'5–6cm。')
for i,b in enumerate([[319,996,410,1128],[409,997,506,1128],[506,995,594,1129]],1):add(4,f'lowdps-single-{i}',f'18 ON WORK·3.0单布立牌·图示款{i}','摆件',8,b,[],'5–6cm。')
for i,b in enumerate([[55,1263,167,1423],[166,1263,272,1423],[270,1263,383,1423],[383,1263,497,1423]],1):add(4,f'sweet-stamp-{i}',f'六分甜水果店·烫色邮票·图示款{i}','卡片',3,b,[],'3元/张；四张合购10元另列套组。',unit='张')
add(4,'sweet-stamps-set','六分甜水果店·烫色邮票四张套组','卡片',10,[55,1263,497,1423],[],'四张合购10元。',unit='套')
for k,n,cat,pr,b in [('phone','手机支架满版立牌','摆件',25,[554,1180,697,1434]),('squeeze','硅胶可捏毛绒吧唧','徽章',15,[684,1170,876,1305]),('omamori','御守（含挂绳）','挂件',3,[766,1297,880,1429])]:add(4,'uncle-'+k,n,cat,pr,b,[],'该区角色名称及部分工艺小字无法可靠辨清，保留图示，不猜填角色。')
# Frame 05.
for i,(badge,stamp,charm,chars) in enumerate([
 ([54,43,191,173],[170,43,324,179],[304,32,439,200],['耀嘉音','伊芙琳']),
 ([567,36,702,175],[456,46,602,186],[681,16,830,194],['爱丽丝','浮波柚叶']),
 ([166,219,306,340],[289,238,418,374],[47,194,190,339],WOLF),
 ([666,248,805,381],[558,219,694,337],[423,215,578,389],['克拉蕾','洛克茜'])],1):
 for k,n,cat,pr,b in [('badge','58亮银吧唧','徽章',8,badge),('stamp','烫色邮票','卡片',3,stamp),('charm','实色板挂件','挂件',15,charm)]:add(5,f'shell-{k}-{i}',f'壳·双人图示款{i}·{n}',cat,pr,b,chars)
for k,n,cat,pr,b in [('badge','双闪吧唧','徽章',8,[932,176,1040,313]),('stamp','烫色邮票','卡片',4,[830,219,955,388]),('coaster','亚克力杯垫','生活用品',15,[925,325,1040,443])]:add(5,'star-'+k,'绳匠·明日星·'+n,cat,pr,b,['哲','铃'])
add(5,'snow-card','雪景狼血·明信片','明信片',5,[50,468,309,643],WOLF)
add(5,'snow-mat','雪景狼血·加厚毛绒鼠标垫','生活用品',20,[316,483,608,647],WOLF)
add(5,'black-boo','雪景系列·黑色邦布图示款','挂件',5,[613,508,751,646],[],'原图标5元；款名小字不清。正反图为同一件。')
for i,(n,b) in enumerate([('莱卡恩',[768,469,901,644]),('雨果',[903,479,1034,646])],1):add(5,f'cola-{i}',f'可乐挂件·{n}','挂件',15,b,[n],'原图15元/个。')
for k,n,cat,pr,b in [('badge','58双闪吧唧一对','徽章',18,[97,705,397,876]),('photo','触感银双面拍立得','卡片',6,[415,702,616,880]),('stamp','书本形烫色邮票','卡片',3,[640,702,808,874]),('cards','双面PVC小卡一对','卡片',6,[811,700,1040,877])]:add(5,'schoolwolf-'+k,'校园时光·狼血·'+n,cat,pr,b,WOLF,'按原图展示的配对或双面单位录入，不拆售。')
for k,n,cat,pr,b in [('charm','10cm花圈挂件','挂件',18,[85,944,268,1149]),('stand','15cm满版立牌','摆件',25,[275,933,574,1149]),('badge','58双闪吧唧一对','徽章',18,[575,954,889,1138]),('stamp','烫色圣诞树邮票','卡片',6,[889,936,1038,1148])]:add(5,'xmas-'+k,'圣诞快乐·狼血·'+n,cat,pr,b,WOLF,'原图正反/配对展示按同一购买项保留。')
for k,n,cat,pr,b in [('stamp','心肺邮票','卡片',2,[183,1250,283,1380]),('badge','双闪吧唧','徽章',15,[305,1215,533,1396]),('card','烫色方卡','卡片',5,[567,1215,735,1389]),('instant','触感银拍立得','卡片',8,[753,1211,1039,1392])]:add(5,'harumasa-'+k,'浅羽悠真·弓张弧影·'+n,cat,pr,b,['浅羽悠真'],'双面展示不拆为两件。')
# Frames 06/07: 72 pictured characters/variants x three formats. The final cell
# in frame06 third band is a base/example, not a 73rd character, so excluded.
known_bands=[['哲','铃','妮可','猫又','比利','安比','莱卡恩','艾莲','丽娜','可琳','珂蕾妲','格莉丝','本','安东'],['朱鸢','青衣','简','赛斯','凯撒','露西','派派','莱特','柏妮思','波可娜','星见雅','浅羽悠真','月城柳','苍角'],['11号','零号·安比','扳机','伊芙琳','耀嘉音','雨果','薇薇安','哲','铃','仪玄','潘引壶','橘福福','叶瞬光'],['席德','奥菲丝','浮波柚叶','爱丽丝','真斗','伊德海莉','卢西娅','照','琉音','般岳','爱芮','千夏','南宫羽']]
unknown_names={}
seq=0
for page,band,ys,names in [(6,1,[(226,307),(307,373),(376,484)],known_bands[0]),(6,2,[(528,610),(613,679),(683,790)],known_bands[1]),(6,3,[(834,917),(920,981),(987,1096)],known_bands[2]),(6,4,[(1145,1225),(1227,1291),(1296,1400)],known_bands[3]),(7,1,[(39,118),(120,187),(190,300)],['普罗米娅',None,'星辉·比利','诺姆','维琳娜',None,'蕾米埃尔','希希芙','哲','铃','佩洛伊斯','洛克茜','克拉蕾','菲欧妮']),(7,2,[(328,406),(408,477),(482,592)],['赛维里安','艾尔妲','林德薇恩','德蕾琪娜'])]:
 for col,char in enumerate(names):
  seq+=1; x0=44+round(col*71.1);x1=44+round((col+1)*71.1)
  display=f'{char}（图示{seq:02}）' if char else f'角色待核·图示{seq:02}'
  if not char:unknown_names[str(seq)]={'frame':page,'band':band,'column':col+1}
  for (key,n,cat,pr,label), (y0,y1) in zip([('stand','拼图立牌（指定）','摆件',8,None),('badge','迷你吧唧','徽章',None,'1元/抽（随机瑕疵款）'),('card','镭射小卡（指定）','卡片',4,None)],ys):
   note='全员72款无隐藏；原图列明随机价和指定价。'
   if key=='badge':note+='厂家印刷范围制作失误的瑕疵款，1元/抽；仅标目标，不保证抽到。'
   elif key=='card':note+='此项按指定款4元计算；随机另为10元4抽，小卡新旧厂混发，存在工艺差异。'
   else:note+='此项按指定款8元计算；随机另为20元3抽。'
   if not char:note+='角色标签受视频分辨率影响尚未核实，未猜填。'
   add(page,f'all-{seq:02}-{key}',f'全员盲抽系列·{display}·{n}',cat,pr,[x0,y0,x1,y1],[char] if char else [],note,label=label)
assert seq==72,seq
# Frame07 lower menu. Shared art is explicitly disclosed where multiple materials
# use the same source illustration; files remain independent lossless crops.
tea_chars=['星见雅','悠真','莱卡恩','雨果','艾莲']
tea_names=['星见雅','浅羽悠真','莱卡恩','雨果','艾莲']
for i,(char,xs) in enumerate(zip(tea_names,[(96,229),(229,366),(366,502),(502,629),(629,767)]),1):
 x0,x1=xs
 boxes={'flat':[189+(i-1)*96,604,285+(i-1)*96,701], 'stand':[[42,690,218,858],[217,692,368,859],[367,691,508,858],[507,692,644,858],[642,690,784,860]][i-1], 'coaster':[x0,854,x1,999], 'charm':[x0,854,x1,999], 'badge':[x0,854,x1,999], 'card':[x0,994,x1,1108]}
 for k,n,cat,pr in [('flat','平面图示款（工艺名称待核）','其他',10),('stand','立体摆件（25元款）','摆件',25),('coaster','PU皮杯垫','生活用品',15),('charm','挂件','挂件',15),('badge','75双闪吧唧','徽章',12),('card','烫色方卡','卡片',5)]:
  note='喫茶TIME；原视频菜单对应角色图。'
  if k in ['charm','badge']:note+='该工艺未另放单独实物照片，此裁图为同款原帖圆形主图，具体边缘/配件以作者为准。'
  if k in ['flat','stand','charm']:note+='部分工艺小字模糊，未补写尺寸材质。'
  add(7,f'tea-{k}-{i}',f'喫茶TIME·{char}·{n}',cat,pr,boxes[k],[char],note)
city_x=[256,412,568,725,881,1039]
city_chars=[[],[],ANG,[],[],[],[],[],[],[]]
for r,(y0,y1) in enumerate([(1183,1308),(1314,1436)]):
 for c in range(5):
  i=r*5+c+1
  add(7,f'city-card-{i}',f'新艾利都画册·明信片·图示款{i}','明信片',4,[city_x[c],y0,city_x[c+1],y1],city_chars[i-1],'菜单列PVC镂空明信片、珠光明信片均4元；未逐图标明所属工艺，暂按图案一项保留，不凭相同主图重复建立两种库存。')
add(7,'city-stamp-set','新艾利都画册·烫色邮票SET','卡片',10,[44,1177,248,1437],[],'菜单标SET；多张共同作为套组，不拆为单买。',unit='套')
add(7,'city-fold-book','绳环仙踪·折叠打卡册','册本',12,None,[],'菜单标价12元，未能从视频中可靠对应其独立商品图；等待补充清晰原图。')
spec=dict(boothFacts=dict(number='A06',zone='A',name='猫猫头工作室',event='绝区零FES2026',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=s['url'],sourceImageCount=1,menuFrameCount=6,note='第一弹摊宣为视频：原始MP4、封面及完整菜单帧2–7均本地保留；尚未把预告的第二弹当成已公开菜单。'),products=rows,checkedAt='2026-11-26',reviewStatus='first-pass-with-explicit-unknowns',
 unreadable=[dict(field='全员系列部分角色',note='未可靠辨清的标签保留编号及图片，角色数组为空，位置详见unknownGridCharacters。'),
 dict(field='喫茶TIME工艺与共用图',note='部分小字受视频压缩影响，保留已读价格并在单品说明标出待核项；挂件/徽章共用原帖圆形主图。'),
 dict(field='折叠打卡册图片',note='可读价格12元，但无法对应可靠独立图，暂缺图。'),
 dict(field='视频菜单外商品',note='原帖正文预告第二弹；尚未采集，不能视为本作者全部公开商品。')],unknownGridCharacters=unknown_names)
(E/'crop-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n')
print(len(rows),'products; grid variants',seq,'unknown labels',len(unknown_names))
