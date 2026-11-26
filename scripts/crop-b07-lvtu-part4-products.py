#!/usr/bin/env python3
"""B07 旅涂剧社第4弹：寰宇诺亚旧作寄售，按当前摊位独立建档。"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/b07-lvtu-part4';A=ROOT/'dist/assets/b07-lvtu-part4';OUT=A/'products'
OUT.mkdir(parents=True,exist_ok=True);source=json.loads((E/'source.json').read_text());ims={n:Image.open(E/f'menu-{n}.webp').convert('RGB') for n in range(1,8)}
for n in ims:
 shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp');assert (E/f'menu-{n}.webp').read_bytes()==(A/f'menu-{n}.webp').read_bytes()
products=[];manifest=[]
def add(slug,name,cat,price,unit,page,box,chars=None,note='',acq='sale',priceLabel=None):
 pid='b07-noah-'+slug;x,y,w,h=box;im=ims[page];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,pid
 cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==cut.tobytes()
 p=dict(id=pid,name=name,category=cat,acquisition=acq,characters=chars or [],price=price,unit=unit,note='寰宇诺亚旧作，本届B07旅涂剧社寄售。'+note,sourceImage=page,creatorName='寰宇诺亚',sourceAuthor=source['author'],sourceUrl=source['url'],image=dict(src=f'assets/b07-lvtu-part4/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/b07-lvtu-part4/menu-{page}.webp'))
 if priceLabel:p['priceLabel']=priceLabel
 products.append(p);manifest.append(dict(id=pid,kind='exact_crop',source=f'evidence/b07-lvtu-part4/menu-{page}.webp',crop=dict(x=x,y=y,width=w,height=h),output=str(path.relative_to(ROOT)),sourceSize=list(im.size),outputSize=[w,h],sourceSha256=hashlib.sha256((E/f'menu-{page}.webp').read_bytes()).hexdigest(),outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True));return p

# 套组按原图整体出售，不把同一件的正背面计为两个制品。
for slug,label,box in [('sariel','Sariel',(50,257,147,207)),('johiel','Johiel',(213,258,141,208)),('remiel','Remiel',(373,256,141,211))]:
 add('angel-badge-'+slug,'妄想天使·'+label+'大椭圆烫色双闪徽章','徽章',23,'枚',1,box,[label],'原图印有英文角色名，保留原文，未推断中文名。')
add('angel-instax-set','妄想天使拍立得套组','套组',12,'套',1,(53,541,480,157),['妄想天使'],'6.5×10cm，图示3角色，正背面为同一张；菜单标套组12元，未标单卖价格。')
add('angel-scroll','妄想天使影像级绢布挂画','挂画',55,'幅',1,(537,302,489,364),['妄想天使'],'40×70cm。')
add('angel-shikishi','妄想天使亚克力色纸','色纸',38,'张',1,(55,756,355,244),['妄想天使'],'10×15cm。')
add('angel-lenticular','妄想天使立体光栅卡','卡片',18,'张',1,(431,805,234,163),['妄想天使'],'10×15cm。')
bagNote='菜单展示该纸袋图样，但此弹7图及正文未写单购价格、满赠门槛或领取方式，须向摊主确认。'
add('angel-bag','妄想天使纸袋（规则待确认）','包袋',None,'个',1,(688,765,312,232),['妄想天使'],bagNote,'unknown','获取方式待确认')

add('lidu-postcard-set','丽都日常明信片套组','套组',30,'套',2,(73,263,923,793),[],'标题明确套组30元，未公布单张价格；图示6张清晰画面及1张模糊未公开画面，实际套组张数未用文字确认，保留原图模糊区。')

for slug,label,box in [('alice','艾丽丝',(68,253,141,205)),('yuzuha','柚叶',(211,253,141,205))]:
 add('beach-badge-'+slug,'沙滩怪谈屋·'+label+'大椭圆烫色双闪徽章','徽章',23,'枚',3,box,[label])
add('beach-alice-stand','沙滩怪谈屋·艾丽丝双层亚克力立牌','立牌',45,'套',3,(350,246,248,209),['艾丽丝'],'15.5cm，底座与主体整体保留。')
add('beach-instax-set','沙滩怪谈屋拍立得套组','套组',10,'套',3,(89,537,312,162),['艾丽丝','柚叶'],'6.5×10cm，图示2角色及背面；菜单标套组10元，未标单卖价格。')
add('beach-scroll','沙滩怪谈屋影像级绢布挂画','挂画',55,'幅',3,(595,258,417,310),['艾丽丝','柚叶'],'40×70cm。')
add('beach-lenticular','沙滩怪谈屋立体光栅卡','卡片',18,'张',3,(419,566,178,127),['艾丽丝','柚叶'],'10×15cm。')
add('beach-shikishi','沙滩怪谈屋亚克力色纸','色纸',45,'张',3,(98,772,477,223),['艾丽丝','柚叶'],'14×29cm。')
add('beach-bag','沙滩怪谈屋纸袋（规则待确认）','包袋',None,'个',3,(610,716,388,291),['艾丽丝','柚叶'],bagNote,'unknown','获取方式待确认')

for slug,label,box in [('seed','Seed',(68,237,151,217)),('trigger','Trigger',(222,237,149,220)),('orphie','Orphie',(371,237,152,220))]:
 add('obol-badge-'+slug,'奥波勒斯小队·'+label+'大椭圆烫色双闪徽章','徽章',23,'枚',4,box,[label],'原图英文名可见，保留原文，未推断中文名。')
add('obol-instax-set','奥波勒斯小队拍立得套组','套组',12,'套',4,(114,526,523,155),['奥波勒斯小队'],'6.5×10cm，图示3角色及背面；菜单标套组12元，未标单卖价格。')
add('obol-scroll','奥波勒斯小队影像级绢布挂画','挂画',55,'幅',4,(669,132,353,660),['奥波勒斯小队'],'40×70cm。')
add('obol-shikishi','奥波勒斯小队亚克力色纸','色纸',45,'张',4,(140,718,183,272),['奥波勒斯小队'],'14×29cm。')
add('obol-lenticular','奥波勒斯小队立体光栅卡','卡片',18,'张',4,(441,794,134,190),['奥波勒斯小队'],'10×15cm。')
add('obol-bag','奥波勒斯小队纸袋（规则待确认）','包袋',None,'个',4,(734,875,218,280),['奥波勒斯小队'],bagNote,'unknown','获取方式待确认')

for slug,label,box in [('vivian','薇薇安',(141,245,156,220)),('hugo','雨果',(324,244,156,223))]:
 add('mockingbird-badge-'+slug,'反舌鸟·'+label+'大椭圆烫色双闪徽章','徽章',23,'枚',5,box,[label])
add('mockingbird-instax-set','反舌鸟拍立得套组','套组',10,'套',5,(142,518,359,177),['薇薇安','雨果'],'6.5×10cm，图示2角色及背面；菜单标套组10元，未标单卖价格。')
add('mockingbird-scroll','反舌鸟影像级绢布挂画','挂画',55,'幅',5,(646,157,341,642),['薇薇安','雨果'],'40×70cm。')
add('mockingbird-shikishi','反舌鸟亚克力色纸','色纸',45,'张',5,(150,750,160,236),['薇薇安','雨果'],'14×29cm。')
add('mockingbird-lenticular','反舌鸟多变光栅卡','卡片',18,'张',5,(455,791,126,186),['薇薇安','雨果'],'10×15cm。')
add('mockingbird-bag','反舌鸟纸袋（规则待确认）','包袋',None,'个',5,(673,859,229,300),['薇薇安','雨果'],bagNote,'unknown','获取方式待确认')

add('armwrestling-badge','扳手腕·莱特烫色双闪徽章','徽章',23,'枚',6,(100,247,309,200),['莱特'],'原图标签称“大椭圆烫色双闪徽章”，图示为圆角长方形；保留材质与价格，实际形状以实物为准。')
add('armwrestling-instax','扳手腕·莱特拍立得','卡片',5,'张',6,(51,499,188,129),['莱特'],'6.5×10cm。背面不另列制品，独立裁图采用正面。')
add('armwrestling-lenticular','扳手腕·莱特多变光栅卡','卡片',18,'张',6,(357,515,227,154),['莱特'],'10×15cm。')
add('armwrestling-scroll','扳手腕·莱特影像级绢布挂画','挂画',55,'幅',6,(542,160,461,340),['莱特'],'40×70cm。')
add('armwrestling-shikishi','扳手腕·莱特亚克力色纸','色纸',45,'张',6,(42,738,507,240),['莱特'],'14×29cm。')
add('armwrestling-bag','扳手腕·莱特纸袋（规则待确认）','包袋',None,'个',6,(640,717,380,286),['莱特'],bagNote,'unknown','获取方式待确认')

add('section6-miyabi-badge','对空六课·星见雅大椭圆烫色双闪徽章','徽章',23,'枚',7,(92,239,156,216),['星见雅'])
add('section6-stand','对空六课·星见雅与苍角立牌（价格待确认）','立牌',None,'套',7,(340,203,283,271),['星见雅','苍角'],'图中可见双人立牌图样及底座，没有对应名称规格价格文字，品类据外观记录，获取方式和售价待摊主确认。','unknown','价格及获取方式待确认')
add('section6-miyabi-instax','对空六课·星见雅拍立得','卡片',5,'张',7,(104,508,190,188),['星见雅'],'6.5×10cm，同张正背面整体保留。')
add('section6-lenticular','对空六课立体光栅卡','卡片',18,'张',7,(442,510,135,192),['对空六课'],'10×15cm。')
add('section6-scroll','对空六课影像级绢布挂画','挂画',55,'幅',7,(662,210,354,668),['对空六课'],'40×70cm。')
add('section6-shikishi','对空六课亚克力色纸','色纸',45,'张',7,(169,730,207,308),['对空六课'],'14×29cm。')
add('section6-harumasa-clearcard','对空六课·浅羽悠真亚克力透卡','卡片',10,'张',7,(454,786,184,294),['浅羽悠真'],'10×15cm。')

assert len(products)==45,len(products)
counts=dict(products=len(products),sale=sum(p['acquisition']=='sale' for p in products),unknown=sum(p['acquisition']=='unknown' for p in products),exactCrops=len(manifest),savedOriginals=7)
result=dict(boothFacts=dict(number='B07',name='旅涂剧社',event='绝区零FES2026',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),coCreators=['寰宇诺亚'],sourceUrl=source['url'],description='第4弹：寰宇诺亚去年作品在2026年B07寄售。以本弹菜单为来源，不与D05同画师产品跨摊合并。正文提及大量无料，但未提供本弹无料款式和规则，暂不虚构无料商品。'),products=products,unreadable=[dict(field='acquisition/price',productIds=[p['id'] for p in products if p['acquisition']=='unknown'],reason='5款纸袋及对空六课双人立牌仅展示图片，未写价格和领取条件。'),dict(field='characters',reason='妄想天使和奥波勒斯徽章按原图英文名保存，中文名未推断。'),dict(field='contents',productIds=['b07-noah-lidu-postcard-set'],reason='明信片套组一张设计被原作者模糊，保留实际原图状态；总张数无文字确认。')],counts=counts,method='每件实际商品或套组均裁自本届B07摊宣原图；保留原图、来源URL、裁切坐标、哈希及逐像素核验。')
(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(E/'products-manifest.json').write_text(json.dumps(dict(records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True);font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15)
for b in range((len(products)+11)//12):
 subset=products[b*12:(b+1)*12];sheet=Image.new('RGB',(1080,((len(subset)+3)//4)*300),'#eeeeee');d=ImageDraw.Draw(sheet)
 for j,p in enumerate(subset):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((254,248));x=(j%4)*270;y=(j//4)*300;sheet.paste(im,(x+(270-im.width)//2,y+(250-im.height)//2));d.text((x+4,y+254),p['id'].replace('b07-noah-',''),font=font,fill='black');d.text((x+4,y+275),p['name'][:17],font=font,fill='black')
 sheet.save(review/f'contact-sheet-{b+1}.jpg',quality=92)
print(json.dumps(counts,ensure_ascii=False))
