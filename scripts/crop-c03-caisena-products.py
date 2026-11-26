#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Create or verify C03 蔷薇石英's reviewed catalogue and exact product crops."""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c03-caisena';A=ROOT/'dist/assets/c03-caisena'
ROWS=[];REM=['蕾米埃尔'];REB=['蕾米埃尔','铃'];YE=['叶瞬光'];MI=['星见雅'];YA=['柚叶','爱丽丝'];ANG=['南宫羽','千夏','爱芮']
def add(pg,key,name,cat,price,box,chars=(),unit='张',note='',acq='sale'):
 ROWS.append(dict(id=f'c03-caisena-p{pg}-{key}',name=name,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=pg,box=list(box)))
add(3,'badge','蕾米埃尔＆铃·双闪烫色吧唧','徽章',12,(121,185,256,255),REB,'个','58mm。')
add(3,'ticket','蕾米埃尔＆铃·对裱逆向镭射票','卡片',12,(417,518,598,430),REB,note='21×7cm；原图明确正面、背面，作为同一张票保留。')
add(3,'shikishi','蕾米埃尔＆铃·流沙边色纸','色纸',25,(103,1006,467,239),REB,note='28×14cm。')
add(3,'acrylic-art','蕾米埃尔＆铃·亚克力板画','摆件',60,(506,1199,493,348),REB,note='20×11cm；原图展示厚度，保留为一件。')
for i,(label,box) in enumerate([('白衣款',(91,202,254,256)),('黑衣款',(377,201,258,257))],1):add(4,f'badge-{i}',f'蕾米埃尔·双闪烫色吧唧·{label}','徽章',12,box,REM,'个','58mm，共2款，单个定价。')
add(4,'ticket','蕾米埃尔白衣/黑衣·对裱逆向镭射票','卡片',12,(418,537,600,427),REM,note='21×7cm；明确正面白衣、背面黑衣，是一张双面票。')
for i,(label,box) in enumerate([('白衣款',(71,1055,466,238)),('黑衣款',(545,1055,466,238))],1):add(4,f'shikishi-{i}',f'蕾米埃尔·镭射边色纸·{label}','色纸',25,box,REM,note='27×14cm，共2款。')
for i,box in enumerate([(93,155,253,253),(379,155,255,253)],1):add(5,f'badge-{i}',f'蕾米埃尔白羽·双闪烫色吧唧·图示款{i}','徽章',12,box,REM,'个','58mm，共2款；按原图左至右编号。')
for i,box in enumerate([(470,454,167,272),(654,453,166,273),(838,453,171,274)],1):add(5,f'gem-{i}',f'蕾米埃尔·亚克力宝石切·图示款{i}','摆件',30,box,REM,note='5×8cm，共3款；按原图左至右编号。原帖计价单位写张。')
add(5,'ticket','蕾米埃尔白羽·对裱逆向镭射票','卡片',12,(115,777,333,482),REM,note='21×7cm；两面图案作为一张对裱票，不拆为两款。')
for i,(label,box,dim) in enumerate([('横版上图款',(507,779,302,149),'27×14cm'),('横版下图款',(507,936,302,153),'27×14cm'),('竖版款',(820,778,169,314),'14×24cm')],1):add(5,f'shikishi-{i}',f'蕾米埃尔白羽·幻彩边色纸·{label}','色纸',25,box,REM,note=f'{dim}；原图明确共3款。')
add(5,'pvc','蕾米埃尔白羽·PVC透卡','卡片',10,(512,1300,199,344),REM,note='8×14cm。')
for i,(label,box) in enumerate([('花景款',(92,156,254,255)),('黑红款',(379,155,255,258))],1):add(6,f'badge-{i}',f'叶瞬光·双闪烫色吧唧·{label}','徽章',12,box,YE,'个','58mm，共2款；原图署名 Ye Shunguang。')
for i,(label,box) in enumerate([('花景款',(98,487,404,287)),('黑红款',(578,487,405,287))],1):add(6,f'card-{i}',f'叶瞬光·对裱烫色小卡·{label}','卡片',10,box,YE,note='100×68mm，共2款；每款正背面合为一个商品。')
add(6,'lenticular','叶瞬光·PVC光栅卡','卡片',15,(93,850,430,216),YE,note='10×10cm；图示两种状态，标题未标两款，作为同一光栅卡的效果展示保留。')
add(6,'acrylic-art','叶瞬光·亚克力板画','摆件',50,(390,1108,260,307),YE,note='15×15cm。')
add(6,'shikishi','叶瞬光黑红·流沙边色纸','色纸',20,(688,1056,297,301),YE,note='16×16cm。')
for i,box in enumerate([(92,165,254,255),(378,165,255,256)],1):add(7,f'badge-{i}',f'星见雅银杏·双闪烫色吧唧·图示款{i}','徽章',12,box,MI,'个','58mm，共2款；按原图左至右编号。')
add(7,'ticket','星见雅银杏·对裱逆向镭射票','卡片',12,(485,459,426,320),MI,note='21×7cm；正背面是同一张票。')
add(7,'photo-card','星见雅银杏·亚克力合影卡','卡片',15,(89,729,320,218),MI,note='18×12cm。')
add(7,'shikishi','星见雅银杏·流沙边色纸','色纸',25,(483,842,449,260),MI,note='25×14cm。')
add(7,'pvc','星见雅银杏·PVC透卡','卡片',10,(129,1170,314,183),MI,note='原图尺寸写14cm×8mm，可能有排版笔误，未擅自改为8cm，需以现场实物确认。')
add(7,'acrylic-art','星见雅银杏·亚克力板画','摆件',60,(477,1330,437,314),MI,note='18×11cm。')
add(8,'badge','柚叶＆爱丽丝·双闪烫色吧唧','徽章',12,(120,183,258,257),YA,'个','58mm；原图署名 Yuzuha & Alice。')
add(8,'ticket','柚叶＆爱丽丝·对裱逆向镭射票','卡片',12,(418,548,599,431),YA,note='21×7cm；正背面为同一张。')
add(8,'shikishi','柚叶＆爱丽丝·幻彩边色纸','色纸',25,(83,1048,469,238),YA,note='27×14cm。')
add(8,'pvc','柚叶＆爱丽丝·PVC透卡','卡片',10,(596,1049,408,238),YA,note='14×8cm。')
add(9,'angels-badge','妄想天使·双闪烫色吧唧','徽章',15,(120,181,258,259),ANG,'个','75mm。')
add(9,'angels-shikishi','妄想天使·流沙边色纸','色纸',20,(578,531,370,369),ANG,note='16×16cm。')
add(9,'astra-board','耀嘉音·双闪亚克力色纸','色纸',35,(211,973,658,372),['耀嘉音'],note='24×14cm；原图署名 Astra。')
add(10,'ellen-doll','艾莲·乔坐姿棉花娃娃','毛绒',188,(113,181,385,524),['艾莲'],'只','30cm，包含纸质展示箱。原帖说明为手工制品，存在个体差异；袖套和背部魔术贴蝴蝶结为易掉落配件。其余照片均为同一娃娃实拍细节，不重复建商品。')
postcards=[('左图款（角色待确认）',(94,1177,288,192),[]),('中图款（角色待确认）',(397,1177,287,192),[]),('蕾米埃尔款',(699,1177,288,192),REM)]
for i,(label,box,chars) in enumerate(postcards,1):
 add(11,f'gift-postcard-{i}',f'明信片·{label}','明信片',None,box,chars,note='消费即送任意一款；或关注 @CAISENA 的米游社/B站/抖音/小红书任一平台可领取任意一款。三日均分限量，每日数量有限、送完即止。正反图只算一张。',acq='gift')
add(11,'gift-postcard-set','明信片·三张满赠套组','套装',None,(94,1177,893,192),note='消费满30元赠明信片一套（3张）；三日均分限量，送完即止。30元是门槛，不是售价。',acq='gift')
add(11,'blind-badge-activity','妄想天使盲抽吧唧·满赠活动','活动',None,(79,209,936,495),ANG,note='消费每满60元可抽盲抽吧唧一次；每购买一只娃娃可抽三次。展示9个常规图案及南宫羽隐藏款，不可推定可自选。三日均分限量、送完即止，隐藏款概率未公开。两种获抽方式是否叠加未说明。',acq='gift')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 originals={}
 for n in range(1,12):
  with Image.open(E/f'menu-{n}.webp') as im:im.load();assert im.format=='WEBP';originals[n]=im.copy()
 products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];im=originals[row['sourceImage']]
  assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height,row['id']
  src=f"assets/c03-caisena/products/{row['id']}.webp";poster=f"assets/c03-caisena/menu-{row['sourceImage']}.webp"
  p.update(imageStatus='original-crop',image=dict(src=src,alt=f"{row['name']}（原帖局部）",sourceWidth=w,sourceHeight=h,sourcePoster=poster));products.append(p)
  manifest.append(dict(productId=row['id'],source=f"evidence/c03-caisena/menu-{row['sourceImage']}.webp",sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})==46,len(products)
 s=json.loads((E/'source.json').read_text())
 catalogue=dict(boothFacts=dict(number='C03',zone='C',name='蔷薇石英',event='绝区零FES2026',venue='杭州大会展中心',dates=[],creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=s['url'],sourceImageCount=11,note='封面及购买须知明确C03蔷薇石英；原图说明摊宣工艺、尺寸仅作示意，具体设计以场贩实物为准。'),products=products,unreadable=[dict(sourceImage=7,field='星见雅PVC透卡尺寸',note='原图写14cm×8mm，保留原文并标待核。'),dict(sourceImage=11,field='前两款赠品明信片角色',note='未见文字角色标签，暂用图示位置区分，不猜填角色。'),dict(sourceImage=11,field='盲抽叠加与概率',note='消费满60和每买娃娃三次是否额外叠加未说明；隐藏款没有公开具体概率。')],counts=dict(originalImages=11,products=46,saleProducts=41,giftProducts=5),checkedAt='2026-11-25',extractionNote='按明确共几款拆分可选品；正反面、光栅状态、娃娃细节图去重。随机盲抽作为活动，未标为可自选单款。')
 return originals,products,manifest,catalogue
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--verify',action='store_true');args=parser.parse_args();before={n:sha(E/f'menu-{n}.webp') for n in range(1,12)}
 originals,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True)
  for n in range(1,12):shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp')
  for row,r in zip(ROWS,manifest):
   x,y,w,h=row['box'];out=ROOT/r['output'];tmp=out.with_suffix('.webp.tmp');originals[row['sourceImage']].crop((x,y,x+w,y+h)).save(tmp,format='WEBP',lossless=True,method=6,exact=True);tmp.replace(out)
  for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():(E/fn).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
 for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():assert json.loads((E/fn).read_text())==value,fn
 assert {p.name for p in (A/'products').glob('*.webp')}=={f"{p['id']}.webp" for p in products}
 for row,r in zip(ROWS,manifest):
  x,y,w,h=row['box'];expected=originals[row['sourceImage']].crop((x,y,x+w,y+h)).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(w,h) and actual.convert('RGBA').tobytes()==expected,row['id']
 for n,value in before.items():assert sha(E/f'menu-{n}.webp')==sha(A/f'menu-{n}.webp')==value
 print(json.dumps(dict(verified=len(products),originalImages=11,originalsUnchanged=True)))
if __name__=='__main__':main()
