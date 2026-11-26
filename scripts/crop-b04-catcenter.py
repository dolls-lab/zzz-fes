#!/usr/bin/env python3
"""B04 猫毛过敏中心：两页总菜单的人工转录、去重和原始像素裁切。"""
from pathlib import Path
from collections import Counter
from PIL import Image, ImageOps, ImageDraw
import json, shutil

ROOT=Path(__file__).resolve().parents[1]
EV=ROOT/'evidence/b04-catcenter'; AS=ROOT/'dist/assets/b04-catcenter'; OUT=AS/'products'
OUT.mkdir(parents=True,exist_ok=True)
src=json.loads((EV/'source.json').read_text())
imgs={p:Image.open(EV/f'menu-{p}.webp').convert('RGB') for p in [1,2]}
for p in imgs: shutil.copyfile(EV/f'menu-{p}.webp',AS/f'menu-{p}.webp')
products=[]; manifest=[]

def add(p,key,name,cat,price,unit,b,role=(),note='',acq='sale'):
    x,y,w,h=b; assert min(x,y)>=0 and min(w,h)>0 and x+w<=imgs[p].width and y+h<=imgs[p].height,(key,b)
    pid='b04-cat-'+key; im=imgs[p].crop((x,y,x+w,y+h)); path=OUT/(pid+'.webp'); im.save(path,'WEBP',lossless=True,method=6)
    with Image.open(path) as check: assert check.size==(w,h)
    rel=path.relative_to(ROOT/'dist').as_posix()
    if isinstance(role,str): role=[role]
    products.append(dict(id=pid,name=name,category=cat,acquisition=acq,characters=list(role),price=price,unit=unit,
        note=(note+'；' if note else '')+f'据正式总菜单第{p}页。原图裁切，宣图仅供参考，以现场实物为准。',
        creatorName=src['author'],sourceUrl=src['url'],sourceImage=p,
        image=dict(src=rel,alt=name+' · 原摊宣切图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/b04-catcenter/menu-{p}.webp')))
    manifest.append(dict(productId=pid,source=f'evidence/b04-catcenter/menu-{p}.webp',crop=dict(x=x,y=y,width=w,height=h),output=rel,width=w,height=h))

def series(p,key,role,title,entries):
    """entries: 稳定子ID、名称、类、价、单位、xywh、可选说明。"""
    for e in entries:
        tag,kind,cat,price,unit,b,*rest=e
        name=f'{role}·{title}·{kind}' if title else f'{role}·{kind}'
        roles=role.split('＆') if role else []
        add(p,key+'-'+tag,name,cat,price,unit,b,roles,rest[0] if rest else '')

# 蛋生日：盲抽整包不拆成可自选角色；挂件和数据线扣另有独立售价。
add(1,'birthday-blind','蛋生日·烫色蛋盲抽','拍立得／卡片',10,'袋',(36,235,185,115),note='每袋内含3款不重复的5.7×4.5cm珠光纸烫色蛋；盲抽，不代表可指定角色。全场购满80赠1袋。')
for i,b in enumerate([(133,349,78,26),(212,366,47,26),(133,378,78,25),(212,393,47,26),(133,404,78,26),(212,420,47,26),(133,432,78,26),(212,447,47,23)],1):
    add(1,f'birthday-cable-{i:02}',f'蛋生日·数据线扣·款{i:02}','生活用品',5,'个',b,note='PU皮；角色小字未能可靠逐款核对，保留原图款号。原图叠放，切取该款实际可见部分；右列款的左半段被遮挡，没有补画。')
for i,b in enumerate([(49,476,47,48),(98,474,51,52),(145,474,58,59),(194,473,47,60),(76,515,47,60),(118,514,54,58),(169,518,51,57),(222,511,43,67)],1):
    add(1,f'birthday-charm-{i:02}',f'蛋生日·挂件·款{i:02}','挂件',15,'个',b,note='CNC切割；角色未逐款写明，款号按从上到下、从左到右；不是盲抽蛋中的纸片。切取人物主体，邻近款在原海报有少量重叠。')

series(1,'phoenix-love','菲欧妮','恋愈',[
 ('stand','烫色满版立牌','立牌',45,'个',(35,629,111,101),'整版与组装图是同一商品。18×18cm，CNC切割。'),
 ('shikishi','双闪色纸','色纸',25,'张',(155,600,57,87)),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(217,645,58,78)),
 ('heart','烫色荆棘心','拍立得／卡片',8,'张',(162,688,57,63)),
 ('badge','双闪徽章','徽章',15,'枚',(39,732,36,39))])
series(1,'phoenix-fantasy','菲欧妮','遐想',[
 ('stand','烫色满版立牌','立牌',45,'个',(35,817,114,108),'整版与组装示意为同一件。'),
 ('shikishi','景深色纸','色纸',30,'张',(154,801,59,89)),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(218,850,57,77)),
 ('badge','双闪徽章','徽章',15,'枚',(153,903,59,50))])
series(1,'corin-oil','可琳','油画',[
 ('shikishi','色纸','色纸',15,'张',(32,986,44,66)),('badge','双闪徽章','徽章',15,'枚',(62,1004,33,32),'原图左侧被色纸边缘遮挡，保留可见部分。')])
series(1,'phoenix-mat','菲欧妮','',[('mat','异形绒垫','生活用品',20,'张',(159,985,67,71))])

series(1,'remiel-night','蕾米埃尔','惑夜',[
 ('stand-white','烫色满版立牌·白','立牌',45,'个',(284,212,135,114)),
 ('stand-black','烫色满版立牌·黑','立牌',45,'个',(420,211,139,115)),
 ('shikishi-white','景深双闪色纸·白','色纸',30,'张',(299,345,64,98)),
 ('shikishi-black','景深双闪色纸·黑','色纸',30,'张',(365,345,68,99)),
 ('lace-set','珠光蕾丝卡组','拍立得／卡片',15,'套',(491,409,79,89),'两张一组，14×10cm，不拆单。'),
 ('polaroid-set','双烫拍立得组','拍立得／卡片',12,'套',(298,445,65,84),'两张一组，10.6×6.5cm。'),
 ('badge-set','双闪徽章组','徽章',24,'套',(394,495,83,43),'58mm两枚一组，不拆单。')])
series(1,'seed-stars','席德','星空漫步',[
 ('stand','双插立牌','立牌',42,'个',(294,573,71,150),'20cm，CNC切割。'),
 ('shell','贝壳光透卡','透卡',10,'张',(415,559,53,72)),
 ('badge','双闪徽章','徽章',15,'枚',(356,613,42,49)),
 ('mirrorbadge','镜面徽章','徽章',20,'枚',(355,688,40,37)),
 ('ticket','银瓷收藏票','拍立得／卡片',10,'张',(485,611,40,106))])
series(1,'seed-butterfly','席德','电子蝴蝶',[
 ('stand','烫色满版立牌','立牌',45,'个',(295,762,156,94)),
 ('shell','贝壳光透卡','透卡',10,'张',(458,746,47,84)),
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(430,851,34,53))])
series(1,'duo-dream','菲欧妮＆普罗米娅','枝语童梦',[
 ('stamp','双烫四联邮票','拍立得／卡片',5,'套',(299,943,56,50),'原图标“四联”，保持整联，不拆为单张邮票。'),
 ('charm-01','亚克力挂件·款01','挂件',15,'个',(297,985,38,44),'图示两个人物挂件售价15R，无套组标记；此为左侧款。原图少量重叠。'),
 ('charm-02','亚克力挂件·款02','挂件',15,'个',(326,993,34,47),'图示两个人物挂件售价15R，无套组标记；此为右侧款，原图少量重叠。'),
 ('badge-01','双闪徽章·款01','徽章',12,'枚',(417,950,39,43)),
 ('badge-02','双闪徽章·款02','徽章',12,'枚',(441,981,30,32))])

series(1,'remiel-ruin','蕾米埃尔','RuinFeather',[
 ('mat','超大鼠标垫','生活用品',60,'张',(602,225,163,74),'40×90cm。'),
 ('badge','双闪徽章','徽章',15,'枚',(605,302,40,34)),
 ('mirrorbadge','镜面徽章','徽章',20,'枚',(721,327,33,34)),
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(779,262,40,57))])
series(1,'remiel-oldcity','蕾米埃尔','旧都追忆',[
 ('stand','烫色满版立牌','立牌',45,'个',(594,393,125,109),'整版内含大小形象及底座；保持一件完整商品，不拆开。'),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(722,393,50,73)),
 ('ovalbadge','椭圆徽章','徽章',17,'枚',(772,426,47,69)),
 ('frame','双烫相框','拍立得／卡片',4,'张',(609,509,32,45)),
 ('uv','烫色UV拍立得','拍立得／卡片',8,'张',(715,507,39,53))])
series(1,'seed-spring','席德','春日',[
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(554,599,54,76)),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(666,576,51,74)),
 ('ovalbadge','椭圆徽章','徽章',15,'枚',(556,680,45,48)),
 ('label','双烫花边标签','拍立得／卡片',5,'张',(666,677,50,54))])
series(1,'seed-chibi','席德','',[
 ('mat','异形绒垫','生活用品',20,'张',(558,777,71,83)),
 ('charm','云母板挂件','挂件',18,'个',(638,790,40,46))])
series(1,'promela-hunt','普罗米娅','追猎',[
 ('shikishi-set','双闪色纸（赠双烫拍立得）','色纸',30,'套',(548,895,105,97),'原图明示购买色纸赠双烫拍立得，二者保持一个购买选项。'),
 ('webcard','黑白蛛网纹卡片','拍立得／卡片',8,'张',(612,953,45,64),'专用名称小字未能可靠确认；按图示款式描述。'),
 ('mirrorbadge','镜面徽章','徽章',20,'枚',(552,994,45,47))])
series(1,'wanzhou-day','挽昼','DayWarm',[
 ('shikishi','烫色滚边色纸','色纸',15,'张',(734,783,69,70)),
 ('scent','香片','生活用品',5,'片',(840,817,49,48)),
 ('badge','双闪徽章','徽章',12,'枚',(735,855,44,40))])
series(1,'yixuan-feather','仪玄','青溟羽',[
 ('bookmark','烫色羽毛书签','书签',8,'枚',(733,932,35,110)),
 ('badge','触感银徽章','徽章',15,'枚',(770,972,53,55)),
 ('polaroid','拍立得','拍立得／卡片',4,'张',(853,1003,40,51))])

series(1,'remiel-lily','蕾米埃尔','SugarLily',[
 ('stand','挂坠立牌','立牌',30,'个',(849,217,72,102)),
 ('shikishi','烫色滚边色纸','色纸',15,'张',(1007,201,70,71)),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(938,252,50,73)),
 ('heartbadge','爱心徽章','徽章',15,'枚',(857,321,46,45)),
 ('mirrorbadge','银面徽章','徽章',20,'枚',(920,345,34,36)),
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(1022,308,39,56))])
series(1,'remiel-chibi','蕾米埃尔','',[
 ('mat','异形绒垫','生活用品',20,'张',(842,415,78,79)),
 ('standcharm','挂立件','挂件',20,'个',(936,439,32,46))])
series(1,'remiel-echo','蕾米埃尔','回响',[('stamp','双烫邮票','拍立得／卡片',4,'张',(994,433,35,49))])
series(1,'angels-beat','妄想天使','心跳节奏',[
 ('stand','烫色满版立牌','立牌',45,'个',(913,532,123,80),'完整拼装板件，原图含多个人物，不拆为独立角色商品。'),
 ('memo','异形便利贴','文具',10,'本',(1040,542,55,62),'8×8cm，50p。'),
 ('stamp-set','烫色邮票组','拍立得／卡片',10,'套',(913,639,97,44),'三张一组。')])
series(1,'chinatsu-cat','千夏','午后喵约',[
 ('stand','旋转立牌','立牌',35,'个',(1108,214,45,98)),
 ('shikishi','双闪色纸','色纸',25,'张',(1216,209,61,82)),
 ('polaroid','银瓷拍立得','拍立得／卡片',5,'张',(1229,295,40,56)),
 ('badge','双闪徽章','徽章',12,'枚',(1113,324,37,37))])
series(1,'chinatsu-summer','千夏','闲夏呓语',[
 ('shikishi','双闪色纸','色纸',25,'张',(1118,405,61,85)),
 ('postcard','明信片','明信片',7,'张',(1233,435,47,59)),
 ('badge','双闪徽章','徽章',12,'枚',(1124,493,39,40))])
series(1,'angels-parfait','妄想天使','梦想芭菲',[
 ('parfait-set','双烫芭菲组','拍立得／卡片',15,'套',(1112,573,110,66),'原图明示三张一组，55×73mm。'),
 ('stand-set','软糖厚立组','立牌',24,'套',(1192,640,105,45),'整组三件，5cm，8mm厚，CNC切割，不拆角色。')])
series(1,'angels-sky','妄想天使','Angels',[
 ('postcard-set','明信片组','明信片',15,'套',(1125,716,60,68),'原图标“明信片组”，保持展示的整组。'),
 ('clearcard-01','亚克力透卡·款01','透卡',10,'张',(1214,745,65,19),'8×12cm；图示三款叠放，此图只截取后排款露出的上半部，遮挡部分未补画。'),
 ('clearcard-02','亚克力透卡·款02','透卡',10,'张',(1220,766,65,18),'8×12cm；图示三款叠放，此图只截取中排款露出的上半部，遮挡部分未补画。'),
 ('clearcard-03','亚克力透卡·款03','透卡',10,'张',(1229,786,64,45),'8×12cm，图示前排款。')])
series(1,'velina-classic','维琳娜','典雅',[
 ('shikishi','双闪色纸','色纸',25,'张',(1294,221,64,98)),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(1422,214,49,73)),
 ('window-set','双烫菱形花窗组','拍立得／卡片',12,'套',(1356,269,56,77),'两款花窗一组，不拆单。'),
 ('stamp','双烫邮票','拍立得／卡片',4,'张',(1298,324,30,46))])
series(1,'yeshunguang-christmas','叶瞬光','平安夜',[
 ('mat','异形绒垫','生活用品',20,'张',(1318,407,93,83)),
 ('charm','云母板挂件','挂件',18,'个',(1422,433,49,55)),
 ('badge-set','水晶球徽章组','徽章',15,'套',(1326,496,79,52),'水晶球与58mm徽章保持一组，原图明确标组。')])
series(1,'yan-banquet','月城柳','晚宴',[
 ('cd','纸夹CD','其他制品',24,'份',(1426,585,69,62),'原图名称“纸夹CD”，工艺含12cm亚克力；未将它当作可播放音乐CD。底部被徽章预览挡住，截图保留可见区域。'),
 ('polaroid-set','拍立得组','拍立得／卡片',6,'套',(1321,588,61,90),'同组展示两张且与价格文字叠排，不拆单。'),
 ('badge','双闪徽章','徽章',15,'枚',(1436,639,49,45))])
series(1,'vivian-mat','薇薇安','',[('mat','异形绒垫','生活用品',20,'张',(1324,738,85,94))])
series(1,'vivian-night','薇薇安','镜夜花叙',[
 ('shikishi','双闪色纸','色纸',25,'张',(917,894,72,103)),
 ('heart','烫色荆棘心','拍立得／卡片',8,'张',(987,936,70,68)),
 ('ovalbadge','椭圆徽章','徽章',17,'枚',(1062,869,49,76)),
 ('polaroid','逆向拍立得','拍立得／卡片',5,'张',(1132,918,46,70)),
 ('ticket','银瓷收藏票','拍立得／卡片',10,'张',(918,1000,111,39))])
series(1,'vivian-summer','薇薇安','夏日来电',[
 ('stand','烫色满版立牌','立牌',45,'个',(1205,865,208,126),'整版及组装图为同一商品，14×21cm。'),
 ('lace','珠光蕾丝卡','拍立得／卡片',8,'张',(1426,857,62,89)),
 ('badge','双闪徽章','徽章',15,'枚',(1243,998,46,44)),
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(1370,979,48,68))])

# 第2页新增商品；页面上方赠品小预览与右侧规则区是重复，赠品只录右侧清晰图。
series(2,'astra-shine','耀嘉音','闪耀时刻',[
 ('stand','烫色满版立牌','立牌',45,'个',(43,212,68,135)),
 ('shikishi','双闪色纸','色纸',25,'张',(194,231,119,82)),
 ('badge','双闪徽章','徽章',15,'枚',(126,345,49,49)),
 ('polaroid','贝壳光拍立得','拍立得／卡片',6,'张',(177,350,67,44))])
series(2,'miyabi-break','星见雅','休憩时刻',[
 ('stand','烫色满版立牌','立牌',45,'个',(40,433,83,145)),
 ('photostick','打卡棒','拍照道具',8,'个',(202,453,55,64)),
 ('badge','双闪徽章','徽章',15,'枚',(128,557,58,52)),
 ('stamp','双烫邮票','拍立得／卡片',4,'张',(199,559,40,49))])
series(2,'harumasa-letter','悠真','Letter Echo',[
 ('postcard','烫色明信片','明信片',8,'张',(83,679,78,109)),
 ('stamp','烫色邮票','拍立得／卡片',1,'张',(175,731,38,50)),
 ('polaroid','双烫拍立得','拍立得／卡片',6,'张',(80,796,92,60))])
series(2,'siblings','铃＆哲','都市特辑',[('postcard','明信片','明信片',6,'张',(65,901,53,74))])
series(2,'harumasa-pale','悠真','将坠苍白',[('postcard-set','烫色明信片组','明信片',20,'套',(172,920,139,97),'10×14cm两张一组，不拆单。')])
series(2,'ellen-music','艾莲','轻音乐响',[
 ('stand','烫色满版立牌','立牌',45,'个',(341,224,74,139)),
 ('stamp','双烫邮票','拍立得／卡片',4,'张',(489,344,36,48)),
 ('badge','双闪徽章','徽章',15,'枚',(349,364,52,51))])
series(2,'ellen-maid','艾莲','鲨鲨女仆',[
 ('squarecard','烫色方卡','拍立得／卡片',5,'张',(338,464,74,73)),
 ('badge','双闪徽章','徽章',15,'枚',(479,473,59,58))])
series(2,'ju-fufu-spring','橘福福','春意绒绒',[
 ('stand','双插立牌','立牌',38,'个',(340,581,60,142),'18cm，CNC切割。'),
 ('postcard','明信片','明信片',6,'张',(397,620,67,94)),
 ('badge','双闪徽章','徽章',15,'枚',(475,664,47,47))])
series(2,'hugo-clandestine','雨果','Clandestine',[
 ('shell','贝壳光透卡','透卡',10,'张',(343,810,63,92)),
 ('polaroid','双烫拍立得','拍立得／卡片',4,'张',(408,849,47,69))])
series(2,'seth-pastel','赛斯','淡彩',[('set','方卡徽章组','徽章',15,'套',(342,981,114,80),'75mm徽章＋10cm方卡，保持整套，不拆单。')])

# 满赠规则集中录入，条件明确；盲抽赠品不拆为“可选角色”。
gift_note='同一赠品在菜单顶部和商品区重复出现，已去重；按第2页完整规则记录。'
add(2,'gift-group','入群礼·叶瞬光明信片','明信片',0,'张',(593,302,111,156),'叶瞬光','入群赠1张，9×14cm。'+gift_note,'gift')
add(2,'gift-purchase','消费礼·蕾米埃尔明信片','明信片',0,'张',(590,511,179,120),'蕾米埃尔','消费赠1张，10×15cm。'+gift_note,'gift')
add(2,'gift-bag','满40·牛皮纸袋','包袋',0,'个',(674,696,104,159),note='消费满40赠1个，15×8×21cm。'+gift_note,acq='gift')
add(2,'gift-blind','满80·蛋生日盲抽','拍立得／卡片',0,'袋',(614,902,171,113),note='全场消费满80赠1袋；内含3款不重复的5.7×4.5cm珠光纸烫色蛋，不能按图中角色自选。'+gift_note,acq='gift')
add(2,'gift-angels','购妄想天使·满天星方卡','拍立得／卡片',0,'张',(878,311,152,148),['妄想天使'],'购入妄想天使制品赠1张，10×10cm。'+gift_note,'gift')
add(2,'gift-cable','盲抽满50·数据线扣','生活用品',0,'个',(883,550,237,143),note='购入盲抽满50赠1个；图示8款，但赠品是否可自选未写明，保持一个领取选项。'+gift_note,acq='gift')
add(2,'gift-seed-postcard','席德满50·亮银明信片','明信片',0,'张',(892,812,97,135),'席德','购买席德制品满50赠；10×14cm。'+gift_note,'gift')
add(2,'gift-seed-mahjong','席德满80·亚克力麻将','摆件',0,'个',(1013,956,81,85),'席德','购买席德制品满80赠；4×4cm，8mm厚，CNC切割。'+gift_note,'gift')
add(2,'gift-hugo','购雨果·明信片','明信片',0,'张',(1191,305,117,163),'雨果','购入雨果制品赠1张，10×14cm。'+gift_note,'gift')
add(2,'gift-yan','月城柳满20·烫色邮票','拍立得／卡片',0,'张',(1189,555,133,136),'月城柳','购买月城柳制品满20赠；50×50mm。'+gift_note,'gift')
add(2,'gift-fufu','橘福福满20·烫色邮票','拍立得／卡片',0,'张',(1188,805,115,125),'橘福福','购买橘福福制品满20赠；53×55mm。'+gift_note,'gift')

# 视频追加款无静态图，不拿其他商品图片代替。
supp=json.loads((EV/'supplement.json').read_text())
products.append(dict(id='b04-cat-supp-severian-bookmark',name='赛维里安·冰霜银烫色长芭菲书签',category='书签',
    acquisition='sale',characters=['赛维里安'],price=None,unit='枚',creatorName=src['author'],sourceUrl=supp['url'],sourceImage=None,
    note='作者追加帖明确可点单，不显示在线下菜单实物上；视频暂无可用静态图，售价未写明。',image=None,imageStatus='pending_video_still'))

assert len({p['id'] for p in products})==len(products)
counts=Counter(p['sourceImage'] for p in products)
cat=dict(boothFacts=dict(number='B04',name='猫毛过敏中心',creatorName=src['author'],creatorXhsId=src['xhsId'],
    event='绝区零FES2026',coCreators=['一打柯基','艾比里德尔','-茗明竹-'],sourcePages=[1,2]),
    products=products,unreadable=[
      dict(page=1,field='蛋生日角色映射',detail='角色小字未全部可靠核对，数据线扣和挂件按图示款号编号；盲抽保留整袋。'),
      dict(page=1,field='普罗米娅追猎卡片专用名',detail='8R确定，名称小字不清，以黑白蛛网纹卡片描述。'),
      dict(page=1,field='妄想天使透卡、蛋生日数据线扣',detail='原图叠放存在遮挡；图片保留可见部分，未重绘不可见部分。'),
      dict(sourceUrl=supp['url'],field='追加书签图片及售价',detail='视频无静态图，图片待补，售价未公开。')],
    counts=dict(total=len(products),page1=counts[1],page2=counts[2],supplement=counts[None],cropped=len(manifest),
                sale=sum(p['acquisition']=='sale' for p in products),gift=sum(p['acquisition']=='gift' for p in products)),
    reviewNotes=['同一套组内所有展示部件保留整体；未把正反面拆成两件。','两页顶部重复赠品已去重，领取条件以第2页规则为准。','商品名与角色优先采用菜单文字；无可靠角色名时保留款号。'])
(EV/'catalogue.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2)+'\n')
(EV/'products-manifest.json').write_text(json.dumps(dict(schemaVersion=1,products=manifest),ensure_ascii=False,indent=2)+'\n')
for page in [1,2]:
    entries=[p for p in products if p['sourceImage']==page];cw,ch,cols=155,175,8
    sheet=Image.new('RGB',(cols*cw,((len(entries)+cols-1)//cols)*ch),'#eeeeee'); d=ImageDraw.Draw(sheet)
    for i,p in enumerate(entries):
        im=Image.open(ROOT/'dist'/p['image']['src']).convert('RGB'); im=ImageOps.contain(im,(145,145));x=(i%cols)*cw;y=(i//cols)*ch
        sheet.paste(im,(x+(cw-im.width)//2,y+(145-im.height)//2));d.text((x+3,y+146),p['id'][8:][:24],fill='black');d.text((x+3,y+159),str(p['price'])+' '+p['acquisition'],fill='black')
    sheet.save(EV/f'review-crops-p{page}.jpg',quality=92)
print(json.dumps(cat['counts'],ensure_ascii=False))
