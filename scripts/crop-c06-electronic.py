#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Additional C06 creator, exact local product crops, kept separate from saske."""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c06-electronic';A=ROOT/'dist/assets/c06-electronic';ROWS=[]
LYRA=['耀嘉音','伊芙琳'];ANG=['千夏','爱芮','南宫羽']
def add(n,k,name,cat,price,b,chars=(),note='',acq='sale',unit='个',status='original-crop'):
 ROWS.append(dict(id=f'c06-electronic-p{n}-{k}',name=name,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=n,imageStatus=status,box=list(b)))
def items(n,prefix,rows,chars=()):
 for k,name,cat,pr,b,*ex in rows:add(n,k,prefix+'·'+name,cat,pr,b,chars,ex[0] if ex else '')
# Six pictured outcomes are individually illustrated but only sold by random draw.
for i,b in enumerate([(124,302,160,134),(292,301,155,134),(458,302,160,132),(121,445,166,115),(287,434,162,122),(458,431,163,131)],1):add(1,f'bagel-gacha-{i}',f'贝果计划·实色板挂件扭蛋·图示款{i}','挂件',6,b,note='6元/抽，随机扭蛋；图示款可用于心愿标记，不代表可单独指定购买。',unit='抽')
add(1,'tissue-box','贝果计划·皮质抽纸盒','生活用品',29,(682,361,260,178))
add(1,'zero-board','新艾利都刑侦档案·反光色纸','色纸',25,(125,730,202,295),note='群像作品；图中未逐一列角色。',unit='张')
items(1,'季候风',[('monsoon-badge','双闪吧唧','徽章',16,(610,730,147,148)),('monsoon-board','亚克力色纸','色纸',24,(609,895,199,136))],LYRA)
items(1,'JUST A COFFEE APART',[('coffee-postcard','明信片','明信片',6,(129,1144,155,228)),('coffee-card','小卡','卡片',3,(337,1182,125,191)),('coffee-board','无边色纸','色纸',22,(608,1143,154,230)),('coffee-clear','亚克力透卡','卡片',15,(802,1144,156,229))],LYRA)
add(2,'sunna-bag','SUNNA·杜邦袋','生活用品',36,(118,305,252,177),['千夏'],'32×40；左右图为同款正反展示，未另标两款。')
add(2,'sunna-stamps','SUNNA·四联印章','生活用品',25,(598,306,178,176),['千夏'],'四联为一套，不拆单枚。',unit='套')
add(2,'sunna-felt','SUNNA·毛毡垫','生活用品',18,(800,308,161,177),['千夏'],'原帖按套定价、展示四款，未拆单件。',unit='套')
add(2,'vampire-animals','血僵组小动物·厚立','摆件',12,(131,594,152,112),['克拉蕾','洛克茜'],'两只小动物同框，原帖只给一个12元/个价格；未明确能否各自单买，不擅自拆成两份。')
for i,(char,b1,b2) in enumerate(zip(['艾莲','星见雅'],[(113,821,126,124),(247,820,125,125)],[(112,963,112,110),(248,965,116,109)]),1):add(2,f'divine-board-{i}',f'DIVINE DESCENT·亚克力色纸·{char}','色纸',22,b1,[char],unit='张');add(2,f'divine-coaster-{i}',f'DIVINE DESCENT·镭射杯垫·{char}','生活用品',8,b2,[char],unit='张')
add(2,'phaethon-file','法厄同·风琴夹','生活用品',28,(124,1195,252,198),['哲','铃'])
for i,(ch,b) in enumerate(zip([['哲','铃'],[],['莱卡恩'],['浅羽悠真'],[]],[(596,646,116,116),(716,647,118,118),(837,647,120,118),(595,768,120,121),(716,772,120,120)]),1):add(2,f'suit-badge-{i}',f'西装派对·双闪徽章·图示款{i}','徽章',16,b,ch,'未可靠识别角色的图示款保留空角色，不猜填。')
for i,(ch,b) in enumerate(zip([['哲','铃'],['浅羽悠真']],[(604,917,112,111),(724,917,112,110)]),1):add(2,f'suit-card-{i}',f'西装派对·逆向方卡·图示款{i}','卡片',5,b,ch,unit='张')
for i,b in enumerate([(604,1049,136,180),(734,1049,132,185),(609,1216,144,175)],1):add(2,f'suit-charm-{i}',f'西装派对·彩窗挂件·图示款{i}','挂件',15,b,['浅羽悠真'] if i==2 else [])
add(3,'lyra-animals','天琴组小动物·厚立','摆件',12,(129,293,150,118),LYRA,'图示双人动物同框，未强行拆成两件。')
items(3,'THE REDEMPTION',[('redemption-badge','双闪徽章','徽章',15,(124,503,143,205)),('redemption-postcard','触感银明信片','明信片',8,(295,517,186,183),'图示正反/效果为同一张。'),('redemption-board','色纸','色纸',16,(113,759,177,178)),('redemption-gem','宝石亚克力','挂件',18,(332,752,130,186))],LYRA)
add(3,'id-photo-set','天琴组证件照·证件照套组','卡片',15,(117,1087,195,283),LYRA,'整套15元，图中四条证件照归为同套，不单拆。',unit='套')
add(3,'work-pass-pair','天琴组证件照·工牌','生活用品',12,(366,1077,88,293),LYRA,'原帖按对定价，双角色一对。',unit='对')
add(3,'bw-badge-pair','天琴组黑白·触感膜烫色徽章','徽章',30,(603,310,341,166),LYRA,'原帖30元/对，不拆单枚。',unit='对')
add(3,'bw-card-pair','天琴组黑白·PVC透卡','卡片',10,(603,529,358,126),LYRA,'原帖10元/对。',unit='对')
add(3,'chill-stand','CHILL DAY·立牌','摆件',25,(592,816,209,258),LYRA,'双人同底座一件。')
add(3,'chill-card-pair','CHILL DAY·小卡','卡片',5,(847,825,81,243),LYRA,'双角色一对。',unit='对')
add(3,'chill-postcard-pair','CHILL DAY·明信片','明信片',10,(615,1122,191,278),LYRA,'原图四个画面为双角色明信片正反展示，按一对，不拆四款。',unit='对')
add(4,'band-postcard','乐队PA四挽昼·触感银明信片','明信片',8,(116,147,296,420),note='与毛毯共用原图主视觉；原帖按张定价。',unit='张')
add(4,'band-blanket','乐队PA四挽昼·单层法兰绒毛毯','生活用品',37,(116,147,296,420),note='与明信片共用原图主视觉；原图未写毯子尺寸。')
add(4,'band-cd','乐队PA四挽昼·亚克力CD','摆件',26,(120,588,292,292))
# CHILL SUMMER left visual is explicitly a colour-block placeholder, not product art.
for key,name,cat,price in [('summer-postcard','触感银明信片','明信片',8),('summer-board','亚克力色纸','色纸',25),('summer-hanging','挂画','海报',45)]:add(5,key,'CHILL SUMMER·'+name,cat,price,(125,307,153,223),LYRA,'原帖用RED DESIGN COLORWAY色块占位，具体图案待补；此图不是已公开商品实物。',status='placeholder')
add(5,'summer-lenticular','CHILL SUMMER·光栅卡','卡片',8,(333,347,132,183),LYRA,unit='张')
items(5,'AFTER SCHOOL',[('school-nameclips','名片夹','生活用品',12,(121,739,155,164),'原帖按对定价，少量余量。'),('school-cards','小卡','卡片',5,(320,780,160,121),'原帖按对定价。'),('school-postcards','明信片','明信片',10,(119,974,246,174),'原帖按对定价。')],LYRA)
for p in ROWS[-3:]:p['unit']='对'
for i,b in enumerate([(599,307,89,85),(691,310,83,87),(777,308,78,88),(855,313,92,85),(602,397,90,88),(690,392,84,92),(775,395,83,91),(862,397,89,88)],1):add(5,f'year-fridge-{i}',f'ANOTHER YEAR·木制冰箱贴·图示款{i}','生活用品',12,b,LYRA,'少量余量；按图示左至右、上至下编号。')
add(5,'year-wave','ANOTHER YEAR·水波纹亚克力','摆件',12,(604,545,134,129),LYRA,'少量余量。')
add(5,'year-halloween','ANOTHER YEAR·万圣立牌','摆件',18,(810,532,129,146),LYRA,'少量余量。')
items(5,'SPOTLIGHT MOMENT',[('spotlight-clear','烫色PVC透卡','卡片',8,(118,1265,194,131)),('spotlight-board','亚克力色纸','色纸',25,(603,828,282,192)),('spotlight-brick','亚克力砖','摆件',35,(599,1071,278,134),'同款正反展示，不拆开。'),('spotlight-postcard','逆向明信片','明信片',8,(602,1261,202,137))],LYRA)
add(6,'gift-stickers','消费满52赠·贴纸套','贴纸',None,(142,345,787,129),['爱芮'],'消费满52赠，整套贴纸；原图未明确是否与其他档叠加。','gift','套')
for i,b in enumerate([(125,698,195,204),(278,756,193,200)],1):add(6,f'gift-random-card-{i}',f'消费满88赠·衍射卡·图示款{i}','卡片',None,b,[], '满88随机一款；仅可标记偏好，不保证指定图案。','gift')
add(6,'gift-bag','消费满98赠·手提袋','生活用品',None,(622,694,334,283),LYRA,'原图消费满98档展示此袋，未写叠加规则。','gift')
add(6,'gift-card-pair','消费满168赠·衍射卡一对','卡片',None,(132,1188,340,179),note='消费满168赠一对，与满88随机一款为不同领取档。',acq='gift',unit='对')
add(6,'gift-sketch','消费满360赠·签绘','活动',None,(643,1211,281,144),note='原图仅签绘二字占位；具体签绘样式未公开。',acq='gift',status='placeholder')
items(7,'ANGELS!',[('angels-postcard','明信片','明信片',6,(128,302,135,200)),('angels-card','小卡','卡片',3,(337,323,114,177)),('angels-coaster','亚克力杯垫','生活用品',15,(112,560,188,188)),('angels-board','色纸','色纸',18,(335,556,136,194))],ANG)
add(7,'angels-sticker-set','ANGELS～·贴纸+转印贴套组','贴纸',15,(594,305,224,430),ANG,'原帖按套标15元；展示三位角色图，不明确每套具体张数/角色选择，保留为一个套组购买项，不猜拆成三套。',unit='套')
for i,(char,b) in enumerate(zip(['千夏','南宫羽','爱芮','南宫羽'],[(843,309,104,97),(844,418,111,103),(844,520,114,100),(844,634,111,93)]),1):add(7,f'angels-fridge-{i}',f'ANGELS～·冰箱贴·图示款{i}','生活用品',12,b,[char])
add(7,'angels-charm','ANGELS～·挂件','挂件',12,(593,789,171,190),['千夏'])
for i,b in enumerate([(786,789,101,113),(845,869,112,101)],1):add(7,f'angels-thick-{i}',f'ANGELS～·厚立·图示款{i}','摆件',10,b,['南宫羽'])
for i,(char,b) in enumerate(zip(['南宫羽','千夏','爱芮'],[(120,918,133,227),(241,918,123,228),(353,918,130,225)]),1):add(7,f'angels-fan-{i}',f'ANGELS%·爱心小王扇·{char}','生活用品',8,b,[char],unit='把')
add(7,'angels-towel-set','ANGELS%·小毛巾套组','生活用品',10,(125,1205,349,113),ANG,'原帖10元/套（各一条），三款共同作为一套，不拆条。',unit='套')
for i,(char,b) in enumerate(zip(['南宫羽','千夏','爱芮'],[(126,1207,110,109),(243,1207,110,109),(364,1207,110,109)]),1):add(7,f'angels-ceramic-{i}',f'ANGELS%·陶瓷杯垫·{char}','生活用品',10,b,[char],'图案区与小毛巾共用原图展示，陶瓷杯垫另按个定价。')
for i,(char,b) in enumerate(zip(['南宫羽','爱芮','千夏'],[(600,1117,234,99),(600,1212,234,96),(600,1305,234,97)]),1):add(7,f'angels-purse-{i}',f'ANGELS%·挂脖零钱包·{char}','生活用品',22,b,[char],'13.5×11；绳长46cm可调节。')

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 s=json.loads((E/'source.json').read_text());ims={}
 for n in range(1,8):
  im=Image.open(E/f'menu-{n}.webp');im.load();ims[n]=im
 products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];im=ims[row['sourceImage']];assert min(x,y)>=0 and x+w<=im.width and y+h<=im.height,row['id']
  if 'bagel-gacha-' in p['id']:p.update(price=None,priceLabel='6元/抽（随机款）')
  src=f"assets/c06-electronic/products/{row['id']}.webp";poster=f"assets/c06-electronic/menu-{row['sourceImage']}.webp"
  p.update(sourceUrl=s['url'],image=dict(src=src,alt=row['name']+'（原帖局部）',sourceWidth=w,sourceHeight=h,sourcePoster=poster));products.append(p)
  manifest.append(dict(productId=row['id'],source=f"evidence/c06-electronic/menu-{row['sourceImage']}.webp",sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})
 catalogue=dict(boothFacts=dict(number='C06',zone='C',name='AA贝果专业空洞拾遗',event='绝区零FES2026',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=s['url'],sourceImageCount=7,note='电子罐头独立来源；与-saske-合摊，两个作者的作品和满赠条件分别保存。'),products=products,unreadable=[dict(field='满赠叠加',note='各档门槛明确，但未明确各档可否累加，不自动承诺同时领取。'),dict(field='CHILL SUMMER左侧商品图',note='色块占位图已标placeholder；不可当成实际商品图。'),dict(field='部分套组具体组成',note='未明确每套张数或角色选择时保留原帖购买单位，不猜拆售。')],counts=dict(originalImages=7,products=len(products),saleProducts=sum(p['acquisition']=='sale' for p in products),giftProducts=sum(p['acquisition']=='gift' for p in products),placeholderProducts=sum(p['imageStatus']=='placeholder' for p in products)),checkedAt='2026-11-25',extractionNote='全部七张原图保留，正反面及按对/套购买商品不错误拆售。')
 return ims,products,manifest,catalogue
def main():
 p=argparse.ArgumentParser();p.add_argument('--verify',action='store_true');args=p.parse_args();before={i:sha(E/f'menu-{i}.webp') for i in range(1,8)};ims,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True)
  for i in before:shutil.copyfile(E/f'menu-{i}.webp',A/f'menu-{i}.webp')
  for row,r in zip(ROWS,manifest):
   c=r['crop'];ims[row['sourceImage']].crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).save(ROOT/r['output'],format='WEBP',lossless=True,method=6,exact=True)
  for name,v in [('catalogue.json',catalogue),('products-manifest.json',manifest)]:(E/name).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
 for name,v in [('catalogue.json',catalogue),('products-manifest.json',manifest)]:assert json.loads((E/name).read_text())==v
 assert {p.name for p in (A/'products').glob('*.webp')}=={f"{p['id']}.webp" for p in products}
 for row,r in zip(ROWS,manifest):
  c=r['crop'];expected=ims[row['sourceImage']].crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(c['width'],c['height']) and actual.convert('RGBA').tobytes()==expected,row['id']
 for i,h in before.items():assert sha(E/f'menu-{i}.webp')==sha(A/f'menu-{i}.webp')==h
 print(json.dumps(dict(verified=len(products),originalImages=7,originalsUnchanged=True)))
if __name__=='__main__':main()
