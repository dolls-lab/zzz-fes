#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""C02 可爱公馆: crop the four actual menu frames from the downloaded video.

The preserved PNG frames are the pixel source. Full frames are also exported as
lossless WebP posters. No thumbnail is generated or reconstructed by AI.
"""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c02-kawaii';A=ROOT/'dist/assets/c02-kawaii';ROWS=[]
ANG=['千夏','爱芮','南宫羽'];REM=['蕾米埃尔'];PAIR=['哲','铃']
def add(f,key,name,cat,price,box,chars=(),unit='',note='',acq='sale'):
 ROWS.append(dict(id=f'c02-kawaii-f{f:02}-{key}',name=name,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=f,box=list(box)))
# Frame 03 — POSE, 羽翼之下, 初代挽昼, 维琳娜.
pose=['克拉蕾','洛克茜']
for i,char in enumerate(pose):
 offset=97*i
 add(3,f'pose-card-{i+1}',f'POSE·白瓷小卡·{char}','卡片',8,(44,232+offset,110,94),[char],'张','6.5×10cm；图示正反面不拆售。两角色小卡套价15元。')
 add(3,f'pose-lace-{i+1}',f'POSE·蕾丝明信片·{char}','明信片',10,(163,233+offset,91,94),[char],'张','15×10cm。')
 add(3,f'pose-badge-{i+1}',f'POSE·大椭圆徽章·{char}','徽章',18,(262,230+offset,103,99),[char],'个','9.3×6.3cm。')
 add(3,f'pose-board-{i+1}',f'POSE·亚克力色纸·{char}','色纸',35,(382,228+offset,74,101),[char],'个','14×21cm。')
add(3,'pose-card-pair','POSE·白瓷小卡双角色套组','卡片',15,(44,232,110,191),pose,'套','原帖8元/张、15元/套；图示两角色，每张双面。')
add(3,'pose-hanging','POSE·挂画','海报',49,(474,286,213,141),pose,'个','40×60cm。')
for i,char in enumerate(pose,1):add(3,f'pose-set-{i}',f'POSE·{char}单角色SET（含挂画）','套装',109,(43,229,644,197),[char],'套','原帖单角色SET109（含挂画）；展示图为整系列陈列，选择对应角色的单品及共用挂画，具体包装以摊主为准。')
add(3,'pose-set-both','POSE·双角色SET（含挂画）','套装',169,(43,229,644,197),pose,'套','原帖双角色SET169（含挂画），按该套组购买方式保留。')
for key,n,cat,price,b,dim in [
 ('lace','蕾丝明信片','明信片',10,(47,545,116,140),'15×10cm'),('badge','肥皂烫色徽章','徽章',25,(179,548,110,138),'10.5×7.5cm'),('charm','云母板挂件串','挂件',32,(305,537,98,150),'7cm'),('board','亚克力色纸','色纸',36,(412,527,112,171),'15×21cm'),('hanging','挂画','海报',49,(544,526,122,172),'40×60cm')]:add(3,f'wing-{key}',f'羽翼之下·{n}',cat,price,b,REM,note=dim+'。')
add(3,'wing-set','羽翼之下·ALL IN','套装',139,(46,526,621,173),REM,'套','原帖ALL IN139，对应本系列五种制品。')
for key,n,cat,price,b,dim in [
 ('lace','蕾丝明信片','明信片',10,(46,782,73,109),'15×10cm'),('badge','水晶徽章','徽章',16,(122,778,70,106),'8×3.8cm'),('charm','宝石亚克力挂件','挂件',28,(193,772,76,117),'6.3cm'),('board','亚克力色纸','色纸',35,(273,766,74,128),'15×21cm')]:add(3,f'sunbringer-{key}',f'初代挽昼《离别》·{n}',cat,price,b,['挽昼'],note=dim+'。')
for key,n,cat,price,b,dim in [
 ('postcard','明信片·左图款（工艺待核）','明信片',10,(371,778,151,61),'15×10cm'),('lace','蕾丝明信片','明信片',10,(542,768,104,70),'15×10cm'),('badge','烫色方徽章','徽章',22,(373,848,86,79),'85×55mm'),('board','亚克力色纸','色纸',36,(507,850,143,73),'15×21cm')]:add(3,f'velina-{key}',f'维琳娜·{n}',cat,price,b,['维琳娜'],note=dim+'；视频720×960，细小工艺文字不强行补全。')
# Frame 05 — 来拍照吧、制服裙、搓脸脸.
for key,n,cat,price,b,dim in [
 ('clear-card','烫色透卡','卡片',12,(45,238,106,78),'14cm'),('holder','卡套','生活用品',15,(159,221,124,99),'10cm'),('badge','双闪大徽章','徽章',25,(296,221,94,96),'10cm'),('board','亚克力双闪色纸','色纸',36,(400,221,132,98),'21cm'),('mousepad','大号鼠标垫','生活用品',49,(543,238,137,78),'40×80cm')]:add(5,f'photo-{key}',f'妄想天使《来拍照吧》·{n}',cat,price,b,ANG,note=dim+'。')
add(5,'photo-set','妄想天使《来拍照吧》·ALL IN','套装',129,(45,221,636,99),ANG,'套','原图本系列五种制品，ALL IN129。')
uniform=[
 ('heart','桃心双闪徽章','徽章',15,[(45,448,71,74),(108,410,70,83),(174,447,74,76)],'闪底：珍珠白'),
 ('oval','椭圆双闪徽章','徽章',18,[(257,418,74,105),(329,418,74,105),(400,419,75,106)],'闪底：彩瓷'),
 ('board','烫色琉晶色纸','色纸',22,[(475,416,75,108),(548,416,74,108),(619,416,68,109)],''),
 ('ticket','双面逆向镭射票','卡片',10,[(43,568,63,112),(105,568,63,112),(173,568,67,112)],'每张为双面，不拆开出售。'),
 ('lightbox','触控式侧吸旋转灯箱冰箱贴','生活用品',28,[(256,595,75,82),(329,577,74,100),(400,596,75,82)],'原图不同角色各一款。'),
 ('stand','镭射双插立牌','摆件',32,[(474,570,75,126),(548,570,75,126),(620,570,67,126)],'16cm。')]
for key,n,cat,price,boxes,detail in uniform:
 for i,(char,b) in enumerate(zip(ANG,boxes),1):add(5,f'uniform-{key}-{i}',f'制服裙·{n}·{char}',cat,price,b,[char],note=detail)
for i,char in enumerate(ANG,1):add(5,f'uniform-set-{i}',f'制服裙·{char}单角色SET','套装',109,(43,410,645,287),[char],'套','原帖单角色SET109；按同一角色的六类制品组成。套图保留整系列原图，不能把其他角色也理解为同套。')
for i in range(4):add(5,f'face-card-{i+1}',f'搓脸脸·珠光大方卡·图示款{i+1}','卡片',6,(47,758+i*34,79,36),unit='张',note='12cm；四款图示，单张6元、全套20元。角色未逐款标名，以原图顺序区分。')
add(5,'face-card-set','搓脸脸·珠光大方卡套组','卡片',20,(47,758,79,139),unit='套',note='原图单张6元、全套20元，四款共同展示。')
for key,n,cat,price,boxes,dim in [
 ('coaster','皮革杯垫','生活用品',12,[(132,778,57,59),(188,778,56,59),(132,837,57,61),(188,837,56,61)],'10cm'),
 ('badge','毛绒徽章','徽章',15,[(248,777,59,59),(307,777,56,59),(248,836,59,61),(307,836,56,61)],'7.5cm'),
 ('clip','冰箱贴便签夹','生活用品',22,[(365,773,60,61),(424,773,58,61),(365,834,60,65),(424,834,58,65)],'8cm'),
 ('charm','亚克力挂件串串','挂件',25,[(486,762,48,135),(533,762,48,135),(579,762,49,135),(625,762,55,135)],'6cm')]:
 for i,b in enumerate(boxes,1):add(5,f'face-{key}-{i}',f'搓脸脸·{n}·图示款{i}',cat,price,b,note=f'{dim}；按本商品图示左至右、上至下编号，跨商品图案排序不推定相同。')
add(5,'face-character-set','搓脸脸·单角色SET','套装',79,(44,755,638,147),unit='套',note='原帖只写单角色SET79，具体可选角色和跨品类图案对应未逐一标字。先保留套组购买选项，不猜造多份具体角色配置。')
# Frame 07 — pixel patterns are separate explicitly priced items.
fridge_positions=[(207,175),(277,175)]+[(x,y) for y in [245,313,381,450] for x in [45,125,205,276]]
fridge_chars=[['铃'],['哲'],['叶瞬光'],['叶瞬光'],['仪玄'],['星见雅'],['薇薇安'],['浅羽悠真'],['月城柳'],[],['莱特'],['艾莲'],['莱卡恩'],['可琳'],['柏妮思'],['简·杜'],['妮可'],['安比']]
for i,((x,y),chars) in enumerate(zip(fridge_positions,fridge_chars),1):add(7,f'pixel-fridge-{i}',f'像素系列亚克力冰箱贴·图示款{i}','生活用品',15,(x,y,69,72),chars,note='原图明确单个15元。款号按从上至下、从左至右；两种叶瞬光图案各自保留。')
badge_positions=[(528,184),(603,184)]+[(x,y) for y in [274,360,448,537,627] for x in [371,447,525,601]]
for i,(x,y) in enumerate(badge_positions,1):add(7,f'pixel-badge-{i}',f'像素系列58mm银葱吧唧·图示款{i}','徽章',12,(x,y,76,80),note='58mm；按本商品从上至下、从左至右编号。像素图与小字有限，未可靠逐款确认的角色不猜填，也不以冰箱贴顺序替代本系列。')
cp=['耀嘉音','伊芙琳']
add(7,'lyra-card-1','天琴组CP·红金双烫小卡·图示左款','卡片',6,(46,562,33,41),cp,'张','单张6元，套组10元；原图单卡很小，保持真实像素裁片。')
add(7,'lyra-card-2','天琴组CP·红金双烫小卡·图示右款','卡片',6,(78,562,43,41),cp,'张','单张6元，套组10元；原图单卡很小，保持真实像素裁片。')
add(7,'lyra-card-pair','天琴组CP·红金双烫小卡套组','卡片',10,(46,562,75,41),cp,'套')
for key,n,cat,price,b,dim in [('board','亚克力色纸','色纸',35,(136,561,56,92),'14×21cm'),('stand','镭射立牌','摆件',42,(203,562,64,94),'18cm'),('poster','大海报（纸材待核）','海报',20,(275,559,74,95),'A3；品名字样按视频可读部分，细小纸材待核'),('badge','大椭圆吧唧','徽章',22,(51,636,70,76),'双闪烫色')]:add(7,f'lyra-{key}',f'天琴组CP·{n}',cat,price,b,cp,note=dim+'。')
add(7,'lyra-set','天琴组CP·ALL IN','套装',119,(44,559,305,153),cp,'套','对应本系列小卡套组和四类其他商品。')
for key,n,cat,price,b,dim in [('postcard','双面烫色明信片','明信片',8,(48,753,78,83),'双面'),('badge','反光吧唧','徽章',12,(166,758,61,74),'5.8cm'),('square','反光方吧','徽章',18,(273,751,51,84),'5.5×8.5cm'),('board','反光亚克力色纸','色纸',28,(163,845,75,72),'15cm'),('stand','镭射立牌','摆件',35,(270,842,75,76),'14×13cm')]:add(7,f'jane-{key}',f'简·特工装·{n}',cat,price,b,['简·杜'],note=dim+'。')
add(7,'jane-set','简·特工装·ALL IN','套装',89,(45,750,304,170),['简·杜'],'套')
add(7,'jane-gift-card','简·特工装·随购小卡','卡片',None,(51,855,75,43),['简·杜'],note='本系列框内写任意购买送小卡×1；工艺小字未可靠读清，未扩大到全摊所有商品。',acq='gift')
for key,n,cat,price,b,dim in [('postcard','双面烫色明信片','明信片',8,(373,752,62,85),'双面'),('coaster','皮革杯垫','生活用品',12,(472,756,62,78),'10cm'),('gem','宝石挂件','挂件',28,(566,740,58,102),'8cm'),('square','双闪方吧','徽章',16,(374,845,61,71),'6.1cm'),('plush-badge','毛绒吧唧','徽章',16,(475,845,63,71),'7.5cm'),('board','包边色纸','色纸',18,(604,847,75,71),'14×21cm')]:add(7,f'likeme-{key}',f'照·likeme·{n}',cat,price,b,['照'],note=dim+'；名字按原图系列标题照。')
add(7,'likeme-set','照·likeme·ALL IN','套装',89,(370,746,313,175),['照'],'套')
# Frame 09 — 洋装与旗袍 and two additional collections.
add(9,'belle-stamps','铃《洋装与旗袍》·三烫邮票套组','纸品',10,(60,226,111,62),['铃'],'套','6.5×4.5cm；图示两款合为套组，不拆售。')
add(9,'belle-badge-set','铃《洋装与旗袍》·烫色双徽章套组','徽章',35,(44,345,130,67),['铃'],'套','7.5cm；原帖按套定价。')
for i,(label,b) in enumerate([('洋装款',(193,239,111,169)),('旗袍款',(303,239,112,169))],1):add(9,f'belle-board-{i}',f'铃《洋装与旗袍》·烫色琉晶色纸·{label}','色纸',22,b,['铃'],note='21×14cm；单个22元，一套40元。')
add(9,'belle-board-set','铃《洋装与旗袍》·烫色琉晶色纸套组','色纸',40,(193,239,222,169),['铃'],'套','两款套组，单个22元。')
for i,(label,b) in enumerate([('洋装款',(426,244,118,163)),('旗袍款',(553,244,127,163))],1):add(9,f'belle-stand-{i}',f'铃《洋装与旗袍》·镭射大立牌·{label}','摆件',42,b,['铃'],note='18cm；单个42元，一套80元。')
add(9,'belle-stand-set','铃《洋装与旗袍》·镭射大立牌套组','摆件',80,(426,244,254,163),['铃'],'套','两款套组，单个42元。')
add(9,'belle-all','铃《洋装与旗袍》·ALL IN','套装',159,(44,226,638,187),['铃'],'套','原帖ALL IN159；邮票、双徽章、两款色纸和两款立牌按套组配置。')
add(9,'maid-bangboo-stand','女仆小邦布·厚亚小立牌','摆件',18,(43,504,103,105),['邦布'],note='6cm。')
add(9,'maid-bangboo-lightbox','女仆小邦布·触控式冰箱贴灯箱','生活用品',28,(157,503,190,106),['邦布'],note='4cm；原图正面和背面为同一商品。')
for key,n,cat,price,b,dim in [('mirror-badge','不锈钢镜面吧唧','徽章',16,(370,489,70,59),'5cm'),('card','双面镭射小卡','卡片',6,(473,488,61,65),'5.4×8.6cm'),('postcard','彩虹烫明信片','明信片',8,(578,486,89,70),'15×10cm'),('lightbox','触控式冰箱贴灯箱','生活用品',28,(373,584,57,62),'尺寸小字未可靠读清'),('square','双闪方吧','徽章',18,(481,571,60,72),'8cm'),('board','双闪亚克力色纸','色纸',28,(580,573,90,74),'15cm')]:add(9,f'phaethon-{key}',f'哲铃比心/交付·{n}',cat,price,b,PAIR,note=dim+'。')

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 originals={}
 for f in [3,5,7,9]:
  with Image.open(E/f'frame-{f:02}.png') as im:im.load();originals[f]=im.copy()
 products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];im=originals[row['sourceImage']]
  assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height,row['id']
  src=f"assets/c02-kawaii/products/{row['id']}.webp";poster=f"assets/c02-kawaii/frame-{row['sourceImage']:02}.webp"
  p.update(imageStatus='original-video-frame-crop',image=dict(src=src,alt=f"{row['name']}（原帖视频帧局部）",sourceWidth=w,sourceHeight=h,sourcePoster=poster),sourceUrl=json.loads((E/'source.json').read_text())['url']);products.append(p)
  manifest.append(dict(productId=row['id'],source=f"evidence/c02-kawaii/frame-{row['sourceImage']:02}.png",sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})
 s=json.loads((E/'source.json').read_text());c=json.loads((ROOT/'evidence/c02-thoyadoggy/source.json').read_text())
 catalogue=dict(boothFacts=dict(number='C02',zone='C',name='猫狗豆line&可爱公馆',event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],venue='杭州大会展中心4号馆同人区',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),artistCredit='君君JUNwww',sourceUrl=s['url'],sourceImageCount=1,videoMenuFrameCount=4,additionalSourceUrls=[c['url']],note='原网页为轮播视频；已读取保存视频的第03/05/07/09秒四张完整菜单，菜单本体不是最初封面。活动条件另见可爱公馆独立活动来源，不与Thoyadoggy规则混同。'),products=products,unreadable=[dict(sourceImage=7,field='像素吧唧逐款角色',note='保留22款真实裁图与款号；未能可靠逐一读角色文字者留空，不复用18款冰箱贴的排序。'),dict(sourceImage=5,field='搓脸脸单角色SET具体配置',note='只标单角色SET79，跨品类图案顺序不推定相同，作为一个可选套组条目保留。'),dict(sourceImage=3,field='细小工艺与尺寸文字',note='720×960视频帧细字有限，不可靠字段在各商品note标注，未凭空补全。')],counts=dict(originalImages=1,videoMenuFrames=4,products=len(products),saleProducts=sum(p['acquisition']=='sale' for p in products),giftProducts=sum(p['acquisition']=='gift' for p in products)),checkedAt='2026-11-25',extractionNote='帧截图与视频原文件均已本地保存；所有裁图为对应帧的精确像素区域，未用AI补绘低清内容。')
 return originals,products,manifest,catalogue
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--verify',action='store_true');args=p.parse_args();before={f:sha(E/f'frame-{f:02}.png') for f in [3,5,7,9]};originals,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True);shutil.copyfile(E/'menu-1.webp',A/'menu-1.webp')
  for f,im in originals.items():im.save(A/f'frame-{f:02}.webp',format='WEBP',lossless=True,method=6,exact=True)
  for row,r in zip(ROWS,manifest):
   x,y,w,h=row['box'];out=ROOT/r['output'];tmp=out.with_suffix('.webp.tmp');originals[row['sourceImage']].crop((x,y,x+w,y+h)).save(tmp,format='WEBP',lossless=True,method=6,exact=True);tmp.replace(out)
  for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():(E/fn).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
 for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():assert json.loads((E/fn).read_text())==value
 assert {p.name for p in (A/'products').glob('*.webp')}=={f"{p['id']}.webp" for p in products}
 for row,r in zip(ROWS,manifest):
  x,y,w,h=row['box'];expected=originals[row['sourceImage']].crop((x,y,x+w,y+h)).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(w,h) and actual.convert('RGBA').tobytes()==expected,row['id']
 for f,value in before.items():
  assert sha(E/f'frame-{f:02}.png')==value
  with Image.open(A/f'frame-{f:02}.webp') as actual:assert actual.convert('RGBA').tobytes()==originals[f].convert('RGBA').tobytes()
 print(json.dumps(dict(verified=len(products),videoMenuFrames=4,originalFramesUnchanged=True)))
if __name__=='__main__':main()
