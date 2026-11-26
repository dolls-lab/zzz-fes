#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Reviewed C02 pinned-comment menu, exact source-pixel crops and metadata."""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c02-thoyadoggy';A=ROOT/'dist/assets/c02-thoyadoggy'
PANELS=[(48,132,338,371),(403,134,338,410),(752,130,338,228),(753,397,338,223),(49,567,338,357),(400,563,340,412),(403,988,339,404),(752,658,337,225),(755,917,337,225),(48,989,338,405),(754,1178,337,232),(1108,131,332,554),(1465,131,327,554),(1818,131,320,554),(2167,719,337,427),(2164,1178,339,234),(2164,131,340,553),(1105,724,337,425),(1464,724,330,425),(1815,724,323,425),(1105,1177,338,433),(1462,1178,333,432),(1817,1178,321,432),(48,1413,338,408),(403,1413,338,408),(754,1450,336,219),(2166,1453,337,219)]
TITLES=['摊位活动','雅·银庭花信','茶杯邦布','布梦系列','菲欧妮','血僵组','法厄同·万圣','洛克茜','抹茶小猫','虚狩·蕾米埃尔','虚狩系列','QQ人系列','乐队五人系列','妄想天使练习室','妄想天使','妄想天使♥','妄想天使系列','虚狩·仪玄','虚狩·雅','虚狩·叶瞬光','云岿山师徒','图21双人组（系列名待核）','仪玄&青溟鸟','星见雅日常','邦布群','小照','伊埃斯']
ROWS=[];ANG=['千夏','南宫羽','爱芮'];PAIR=['哲','铃']
def add(p,key,name,cat,price,box,chars=(),note='',acq='sale',unit='',label=''):
 # box coordinates are measured on the explicitly saved 2x review panels.
 px,py,_,_=PANELS[p];x,y,w,h=box;b=[px+x//2,py+y//2,(w+1)//2,(h+1)//2]
 r=dict(id=f'c02-thoya-p{p:02}-{key}',name=f'{TITLES[p]}·{name}',category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=2,box=b)
 if label:r['priceLabel']=label
 ROWS.append(r)
def aset(p,price,chars=(),note=''):
 _,_,w,h=PANELS[p];add(p,'set','SET','套装',price,(12,74,w*2-24,min(h*2-145,630)),chars,note,'sale','套')
def items(p,rows,chars=()):
 for key,n,cat,pr,b,*extra in rows:add(p,key,n,cat,pr,b,chars,extra[0] if extra else '')
# 00 latest activity terms in the pinned full menu supersede old cover.
freechars=[[],['薇薇安'],['雨果'],['克拉蕾'],['诺玛'],['维琳娜']]
for i in range(6):add(0,f'free-card-{i+1}',f'无料方卡·图示款{i+1}','卡片',None,(29+i*106,112,101,145),freechars[i],'9cm珠光双面；共6款各50份，到摊即领限一份，以上每日平均分配、发完为止。','free')
add(0,'kraft-bag','黑底牛皮纸袋','生活用品',None,(82,339,210,181),note='210×140×270mm双面黑底牛皮纸；最新完整菜单明确每满100赠、自选款。旧封面曾写满50/100，按正文最新修改和置顶菜单保留100门槛。',acq='gift')
add(0,'white-bag','双面白卡纸袋','生活用品',None,(353,361,294,154),['星见雅'],note='260×350×80mm；同一袋的正反面，不拆为两款。每满100赠、自选款；雅·银庭花信SET也赠此袋。',acq='gift')
add(0,'random-paper','随机纸片随单赠送','活动',None,(33,618,430,40),note='原帖仅文字规则，具体款式随机，未公开独立实物图。',acq='gift')
ROWS[-1]['imageStatus']='text-only';ROWS[-1]['note']+=' 本条配图为规则文字。'
items(1,[('board','亚克力色纸','色纸',30,(62,110,264,184),'21×14cm亮金边白瓷底'),('badge','双闪大吧唧','徽章',15,(419,108,180,182),'75mm'),('stand','单插立牌','摆件',25,(67,368,222,268),'12×13cm')],['星见雅']);aset(1,68,['星见雅'],'本系列三种单品；SET随赠双面白卡纸袋，纸袋商品与活动00合并。')
for i,b in enumerate([(36,108,110,111),(147,109,110,110),(262,112,106,112),(36,229,110,104),(150,229,112,106),(264,231,108,105)],1):add(2,f'clip-{i}',f'PP夹·图示款{i}','生活用品',5,b,['邦布'],'5cm亚克力，共6款；5元/个，28元/套。')
add(2,'clip-set','PP夹六款套组','套装',28,(35,109,339,226),['邦布'],'共6款，单个5元。',unit='套');add(2,'sticker','大贴纸','贴纸',12,(411,96,188,245),['邦布'],'14×18cm亮膜半切PET。')
add(3,'coaster','圆杯垫','生活用品',8,(49,105,210,218),['薇薇安','雨果','克拉蕾','诺玛','维琳娜'],'10cm PU皮。')
for char,b in zip(['克拉蕾','维琳娜','诺玛','雨果','薇薇安'],[(298,168,108,110),(414,105,101,105),(526,107,105,105),(414,217,104,105),(526,218,107,105)]):add(3,'badge-'+str(len(ROWS)),f'双闪方吧唧·{char}','徽章',10,b,[char],'5×5cm，共5款，单款10元。')
items(4,[('board','亚克力色纸','色纸',25,(109,77,159,244),'10×15cm'),('badge','双闪吧唧','徽章',15,(99,424,174,167),'58mm'),('postcard','双色明信片','明信片',10,(389,76,224,512),'10×15cm；正反面为同一张，不拆售。')],['菲欧妮'])
for i,(char,b) in enumerate(zip(['克拉蕾','洛克茜'],[(31,88,154,215),(183,110,162,194)]),1):add(5,f'stand-{i}',f'双插立牌·{char}','摆件',28,b,[char],'约12–14cm无边彩窗亚克力。')
add(5,'card-set','双人闪卡组','卡片',12,(356,106,273,174),['克拉蕾','洛克茜'],'54×86mm双闪碎彩双面，双人组不拆售。',unit='组')
for i,(char,b1,b2) in enumerate(zip(['克拉蕾','洛克茜'],[(43,392,151,218),(187,391,151,218)],[(367,409,120,200),(511,412,119,198)]),1):add(5,f'postcard-{i}',f'蕾丝明信片·{char}','明信片',8,b1,[char],'10×15cm');add(5,f'badge-{i}',f'棺材吧唧·{char}','徽章',12,b2,[char],'49×76mm双闪幻彩底。')
aset(5,98,['克拉蕾','洛克茜'],'双人闪卡组为一个购买单位，其余各有两个角色款。')
items(6,[('stand','双插立牌','摆件',18,(68,75,204,249),'约8×10cm'),('holder','PVC卡套','生活用品',12,(379,74,239,237),'适配86×54mm小卡；正反同款'),('board','镭膜色纸','色纸',8,(81,402,217,215),'12×12cm')],PAIR);add(6,'gift-badge','镭膜吧唧','徽章',None,(421,440,171,170),PAIR,'58mm；SET随赠。',acq='gift');aset(6,38,PAIR,'三种单品及SET赠镭膜吧唧。')
items(7,[('keychain','钥匙扣','挂件',20,(133,77,114,271),'8+2cm亚克力，爱心扣'),('lace-card','蕾丝小卡','卡片',8,(397,92,164,252),'8cm PET小卡')],['洛克茜'])
items(8,[('stand','双插立牌','摆件',25,(89,88,158,265),'12cm亚克力'),('transfer','UV转印贴','贴纸',12,(383,88,180,267),'12×7.5cm转印贴纸')],['洛克茜'])
items(9,[('board','亚克力色纸','色纸',25,(92,94,202,205),'14×14cm'),('lace','蕾丝明信片','明信片',7,(412,78,160,238),'10×15cm珠光纸'),('heart','双闪爱心吧唧','徽章',15,(62,411,164,151),'57×54mm'),('clear','合影透卡','卡片',5,(256,434,174,123),'65×95mm PVC透卡'),('ticket','花边邮票','纸品',5,(479,405,135,166),'45×65mm 300g珠光纸')],['蕾米埃尔']);aset(9,50,['蕾米埃尔'])
for i,b in enumerate([(29,162,145,150),(184,162,143,151),(340,161,146,153),(498,162,147,153)],1):add(10,f'badge-{i}',f'线稿烫色吧唧·图示款{i}','徽章',10,b,note='58mm，亮膜烫金，共4款。逐款角色未标字，以图示款号保留。')
# 11 QQ people: sets and additional individually purchasable forms.
for i,b in enumerate([(110,91,187,178),(379,89,188,181)],1):add(11,f'badge-set-{i}',f'第{i}弹套组','徽章',50,b,note='45mm双闪小吧唧，共8款；按套出售，不拆成8个单买条目。',unit='套')
add(11,'gift-book','可撕折页本','纸品',None,(44,346,325,135),note='购买一套QQ人吧唧套组赠。',acq='gift');add(11,'gift-eous','伊埃斯小吧唧','徽章',None,(439,366,107,109),['伊埃斯'],'45mm；购买两套QQ人吧唧套组赠。',acq='gift')
stand_boxes=[(32,570,80,125),(110,568,66,132),(179,568,77,134),(255,568,77,136),(52,674,97,134),(142,666,81,151),(222,675,84,143),(292,677,78,143),(23,765,87,139),(98,765,86,133),(176,773,89,139),(257,778,84,134),(29,850,97,139),(128,856,91,134),(219,853,94,137)]
for i,b in enumerate(stand_boxes,1):add(11,f'stand-{i}',f'QQ人立牌·图示款{i}','摆件',None,b,note='共15款，常规12cm亚克力。菜单另列10/20元特殊款，但细字无法可靠对应到款号；本条金额待核实，避免错误预算。原图商品局部互相重叠，裁片保留实际可见部分。',label='常规15元；特殊款10/20元（款号待核）')
for i,(x,y) in enumerate([(x,y) for y in [578,688,797,906] for x in [392,471,551]],1):add(11,f'clear-card-{i}',f'合影透卡·图示款{i}','卡片',5,(x,y,78,106),note='65×95mm PVC透卡，共12款，5元/张。')
# 12 band variants, shared art reused only where the original explicitly offers sets.
band=['星见雅','安比','耀嘉音','艾莲','浅羽悠真']
add(12,'board','亚克力色纸','色纸',30,(48,107,262,185),band,'14×21cm。')
band_stands=[(356,109,93,241),(443,111,104,225),(541,88,84,239),(389,245,114,238),(491,240,116,246)]
band_badges=[(42,382,76,117),(120,380,78,119),(201,380,77,120),(64,501,79,116),(144,501,80,117)]
band_cards=[(38,732,86,115),(126,731,84,116),(211,732,86,115),(85,853,84,113),(173,851,85,115)]
band_tickets=[(354,618,91,170),(444,618,92,171),(537,618,91,169),(375,792,92,170),(469,791,92,171)]
for i,char in enumerate(band,1):
 add(12,f'stand-{i}',f'立牌·{char}','摆件',18,band_stands[i-1],[char],'10–12cm；原陈列有重叠。')
 add(12,f'badge-{i}',f'双闪吧唧·{char}','徽章',15,band_badges[i-1],[char],'43×70mm长条幻彩镀银。')
 add(12,f'ticket-{i}',f'镭射票·{char}','纸品',5,band_tickets[i-1],[char],'6×18cm特光硅膜。')
 add(12,f'photo-{i}',f'拍立得·{char}','卡片',None,band_cards[i-1],[char],'单人SET赠对应角色拍立得，非单卖。',acq='gift')
 add(12,f'character-set-{i}',f'{char}单人SET','套装',35,band_stands[i-1],[char],'单人SET35，含对应立牌、吧唧、镭射票及赠拍立得；配图为该角色立牌，完整菜单可展开。',unit='套')
add(12,'stand-all','立牌五款套组','摆件',70,(354,87,275,404),band,'单个18元，整套70元。',unit='套');add(12,'badge-all','双闪吧唧五款套组','徽章',60,(41,379,238,240),band,'单个15元，整套60元。',unit='套');add(12,'ticket-all','镭射票五款套组','纸品',20,(353,617,277,347),band,'单张5元，整套20元。',unit='套')
# 13练习室：ID卡 artwork order differs from stands.
for i,(char,b) in enumerate(zip(ANG,[(30,110,84,237),(113,103,112,246),(228,113,91,232)]),1):add(13,f'stand-{i}',f'立牌·{char}','摆件',18,b,[char],'约14cm单插哑光亚克力。')
for i,(char,b) in enumerate(zip(['千夏','爱芮','南宫羽'],[(357,123,126,111),(486,121,126,112),(422,238,126,108)]),1):add(13,f'id-card-{i}',f'双面ID卡·{char}','卡片',4,b,[char],'58×65mm；每款正反同一张。')
for i,(char,b) in enumerate(zip(ANG,[(18,471,113,210),(128,469,123,212),(246,470,105,212)]),1):add(13,f'keychain-{i}',f'绳结钥匙扣·{char}','挂件',20,b,[char],'约10cm亚克力挂件串。')
items(13,[('sticker-pack','贴纸包','贴纸',10,(365,431,258,268),'10cm铜版纸贴纸包9枚装；作为一包，不拆售。'),('lenticular','光栅卡','卡片',6,(51,777,240,218),'10×15cm；主图及两种光栅效果为同一张。')],ANG)
add(13,'gift-postcard','明信片','明信片',None,(371,810,229,159),ANG,'10×15cm珠光纸；本系列框内写满30赠，不扩展为其他作者全摊。',acq='gift')
items(14,[('hanging','挂布','海报',28,(62,107,268,391),'40×60cm黑轴艺术布'),('board','亚克力色纸','色纸',18,(412,108,161,238),'10×14cm'),('pill-charm','药片吧唧挂件','挂件',16,(361,441,224,166),'32mm星幻镭4枚入；一件药片挂件，不拆四枚单售。')],ANG);aset(14,58,ANG)
items(15,[('keychain','钥匙扣','挂件',25,(83,74,184,276),'约9cm彩窗亚克力'),('badge','爱心吧唧','徽章',15,(411,132,185,163),'57×54mm双闪吧唧')],ANG)
for i,(char,b) in enumerate(zip(ANG,[(58,106,133,253),(214,96,160,266),(142,251,147,235)]),1):add(16,f'stand-{i}',f'立牌·{char}','摆件',15,b,[char],'约12cm单插哑光亚克力。')
for i,(char,b) in enumerate(zip(ANG,[(393,104,109,112),(519,104,111,114),(452,217,113,113)]),1):add(16,f'badge-{i}',f'方形吧唧·{char}','徽章',12,b,[char],'50×50mm双闪。')
items(16,[('seals','封口贴20枚装','贴纸',5,(391,427,138,178),'亮膜贴纸，20枚入'),('hearts','爱心贴纸20枚装','贴纸',5,(386,660,141,114),'亮膜贴纸，20枚入'),('postcard','明信片','明信片',5,(71,597,260,280),'10×15cm，双面同一张'),('headers','异形卡头10枚装','纸品',5,(370,820,170,154),'亚粉纸，10枚入'),('craft-pack','文创包','套装',10,(370,427,170,547),'封口贴20枚+爱心贴纸20枚+卡头5枚。注意文创包卡头5枚，单独卡头包为10枚。')],ANG)
items(17,[('art','宣纸喷绘','海报',20,(81,92,202,268),'B5；具体纸工艺小字未强行补全'),('postcard','双面明信片','明信片',5,(367,83,234,168),'10×15cm；正反不拆售'),('photo','拍立得','卡片',3,(397,319,179,134),'6×9cm；正反不拆售'),('badge','长条吧唧','徽章',15,(120,460,122,177),'55×85mm双闪小毛绒')],['仪玄']);aset(17,35,['仪玄'],'不含仪玄/雅双面方卡。')
add(17,'shared-card','仪玄/雅双面方卡','卡片',5,(367,525,237,124),['仪玄','星见雅'],'10cm镭卡纸；两面为一张，菜单17/18重复展示已合并；均不含在各SET。')
items(18,[('brick','亚克力砖','摆件',40,(92,89,182,279),'10×15×1cm'),('mini','mini色纸','色纸',5,(418,87,114,168),'6×9cm'),('photo','拍立得','卡片',3,(393,319,174,132),'6×9cm；正反不拆售'),('badge','大吧唧','徽章',15,(76,437,218,210),'75mm双闪黑毛绒')],['星见雅']);aset(18,55,['星见雅'],'不含仪玄/雅双面方卡；同款方卡只在17区保留一条。')
items(19,[('stand','胸插大立牌','摆件',30,(38,79,313,250),'18cm高亚克力单插'),('poster','B5小海报','海报',5,(409,83,179,247),'176×250mm'),('badge','烫金吧唧','徽章',18,(74,425,116,172),'45×65mm'),('clear','合影透卡','卡片',5,(227,460,163,121),'95×65mm PVC透卡'),('postcard','双面逆向明信片','明信片',7,(420,435,213,158),'10×15cm；双面不拆售')],['叶瞬光']);aset(19,55,['叶瞬光'])
add(20,'stand','插卡立牌（尺寸任配）','摆件',32,(65,84,256,267),['仪玄','橘福福','潘引壶'],'13cm亚克力双插；菜单给两种适配卡尺寸，未另拆售。')
for i,(char,b) in enumerate(zip(['仪玄','橘福福','潘引壶'],[(365,101,121,126),(492,99,125,126),(491,229,128,124)]),1):add(20,f'badge-{i}',f'方吧唧·{char}','徽章',10,b,[char],'5×5cm，共3款。')
add(20,'sticker-pack','贴纸包','贴纸',8,(79,450,183,170),['仪玄','橘福福','潘引壶'],'5cm，4款每款2枚，整包出售。')
add(20,'gift-card','方卡','卡片',None,(353,437,173,174),['仪玄','橘福福','潘引壶'],'本系列满30赠10cm方卡；条件小字按菜单可读部分记录。',acq='gift');add(20,'gift-badge','小吧唧','徽章',None,(530,534,80,82),note='本系列SET赠小吧唧；更小尺寸文字待核。',acq='gift');aset(20,64,['仪玄','橘福福','潘引壶'])
items(21,[('stand','立牌','摆件',28,(54,82,271,461),'17cm异形单插亚克力'),('postcard','明信片','明信片',5,(415,77,197,284),'5×15cm单面定向镭射'),('badge','吧唧','徽章',12,(407,469,199,134),'80×54mm覆膜直角方')],['叶瞬光']);aset(21,40,['叶瞬光'])
items(22,[('board','亚克力色纸','色纸',25,(73,89,221,221),'14×14cm'),('coaster','水波纹杯垫','生活用品',5,(35,389,193,194),'10cm水波纹彩窗亚克力'),('photo','拍立得','卡片',3,(275,391,139,188),'74×100mm单面烫金'),('badge','双闪吧唧','徽章',10,(454,417,158,153),'58mm亮金底')],['仪玄']);add(22,'gift-postcard','双面明信片','明信片',None,(363,108,268,199),['仪玄'],'10×15cm珠光纸；SET赠，正反同一张。',acq='gift');aset(22,40,['仪玄'],'包含SET赠双面明信片。')
items(23,[('ticket','亚克力票根','摆件',25,(87,109,168,480),'8×16cm彩窗亚克力'),('badge','吧唧','徽章',15,(367,90,216,214),'58mm双闪厚毛绒'),('card','双面小卡','卡片',5,(340,389,267,215),'84×56mm PVC，正反同一张')],['星见雅']);aset(23,40,['星见雅'])
items(24,[('crane','娃娃机立牌','摆件',40,(79,84,199,292),'12cm双插带挂件亚克力'),('sticker-pack','贴纸包','贴纸',8,(377,98,177,217),'4cm亮光PET贴纸8枚')],['邦布'])
add(24,'crane-set','娃娃机立牌+贴纸包SET','套装',45,(78,83,478,293),['邦布'],'仅娃娃机立牌和贴纸包。',unit='套')
for i,b in enumerate([(59,470,102,99),(160,461,90,109),(253,463,93,109),(352,465,88,110),(58,584,95,103),(153,587,98,101)],1):add(24,f'mini-{i}',f'小立牌·图示款{i}','摆件',5,b,['邦布'],'4cm单插亚克力，共6款，单款5元。')
add(24,'mini-set','小立牌六款SET','套装',28,(56,460,386,232),['邦布'],'六款小立牌，单个5元。',unit='套')
items(25,[('stand','立牌','摆件',28,(50,92,224,266),'约15cm单插亚克力'),('badge','椭圆吧唧','徽章',15,(390,94,181,249),'64×92mm双闪大')],['照'])
items(26,[('stand','立牌','摆件',10,(41,82,298,266),'约5cm双面亚克力；正反同一件'),('wand','打卡棒','摆件',10,(378,107,256,241),'6cm亚克力；棒体和图案为一件')],['伊埃斯'])

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 source=json.loads((E/'source.json').read_text());im=Image.open(E/'menu-2.webp');im.load();products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height,row['id']
  src=f"assets/c02-thoyadoggy/products/{row['id']}.webp";poster='assets/c02-thoyadoggy/menu-2.webp'
  p.setdefault('imageStatus','original-crop');p.update(sourceUrl=source['url'],image=dict(src=src,alt=p['name']+'（原帖局部）',sourceWidth=w,sourceHeight=h,sourcePoster=poster));products.append(p)
  manifest.append(dict(productId=row['id'],source='evidence/c02-thoyadoggy/menu-2.webp',sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})
 catalogue=dict(boothFacts=dict(number='C02',zone='C',name=source['boothName'],event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],venue='杭州大会展中心4号馆同人区',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=source['url'],sourceImageCount=2,note='以正文指向的最新置顶评论完整菜单为商品与活动依据；另一合摊作者可爱公馆的条件另记，不混用。'),products=products,unreadable=[dict(field='QQ人立牌特殊价格对应',note='常规15元、特殊款10/20元的小字无法可靠对应全部15个图示款，因此这些条目的price暂空并显示原价说明。'),dict(field='纸袋满赠版本差异',note='封面menu-1曾写满50/100，最新完整置顶菜单menu-2及正文修改说明优先：每满100赠自选款。'),dict(field='小尺寸角色与工艺',note='不能可靠确认的逐款角色用图示款号、characters为空；未猜补工艺小字。')],counts=dict(originalImages=2,products=len(products),saleProducts=sum(p['acquisition']=='sale' for p in products),giftProducts=sum(p['acquisition']=='gift' for p in products),freeProducts=sum(p['acquisition']=='free' for p in products)),checkedAt='2026-11-25',extractionNote='26个商品分区及活动逐项整理；同一商品的正反面和光栅效果不拆售；整包与组合按实际购买单位保留，另有明确单款定价才拆条目。')
 return im,products,manifest,catalogue
def main():
 p=argparse.ArgumentParser();p.add_argument('--verify',action='store_true');args=p.parse_args();before={i:sha(E/f'menu-{i}.webp') for i in [1,2]};im,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True)
  for i in [1,2]:shutil.copyfile(E/f'menu-{i}.webp',A/f'menu-{i}.webp')
  for r in manifest:
   c=r['crop'];out=ROOT/r['output'];im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).save(out,format='WEBP',lossless=True,method=6,exact=True)
  for name,v in [('catalogue.json',catalogue),('products-manifest.json',manifest)]:(E/name).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
 for name,v in [('catalogue.json',catalogue),('products-manifest.json',manifest)]:assert json.loads((E/name).read_text())==v
 assert {p.name for p in (A/'products').glob('*.webp')}=={f"{p['id']}.webp" for p in products}
 for r in manifest:
  c=r['crop'];expected=im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(c['width'],c['height']) and actual.convert('RGBA').tobytes()==expected,r['productId']
 for i,h in before.items():assert sha(E/f'menu-{i}.webp')==sha(A/f'menu-{i}.webp')==h
 print(json.dumps(dict(verified=len(products),originalImages=2,originalsUnchanged=True)))
if __name__=='__main__':main()
