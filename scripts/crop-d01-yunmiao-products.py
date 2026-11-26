#!/usr/bin/env python3
"""D01 原汁云喵：实际裁片、盲抽目标款、套组与获取条件。"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/d01-yunmiao';A=ROOT/'dist/assets/d01-yunmiao';OUT=A/'products'
OUT.mkdir(parents=True,exist_ok=True);source=json.loads((E/'source.json').read_text());ims={n:Image.open(E/f'menu-{n}.webp').convert('RGB') for n in range(1,7)}
for n in ims:
 shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp');assert (E/f'menu-{n}.webp').read_bytes()==(A/f'menu-{n}.webp').read_bytes()
products=[];manifest=[]
def add(slug,name,cat,price,unit,page,box,chars=None,note='',acq='sale',priceLabel=None):
 pid='d01-ym-'+slug;x,y,w,h=box;im=ims[page];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,pid
 cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==cut.tobytes()
 p=dict(id=pid,name=name,category=cat,acquisition=acq,characters=chars or [],price=price,unit=unit,note=note,sourceImage=page,creatorName=source['author'],sourceUrl=source['url'],image=dict(src=f'assets/d01-yunmiao/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/d01-yunmiao/menu-{page}.webp'))
 if priceLabel:p['priceLabel']=priceLabel
 products.append(p);manifest.append(dict(id=pid,kind='exact_crop',source=f'evidence/d01-yunmiao/menu-{page}.webp',crop=dict(x=x,y=y,width=w,height=h),output=str(path.relative_to(ROOT)),sourceSize=list(im.size),outputSize=[w,h],sourceSha256=hashlib.sha256((E/f'menu-{page}.webp').read_bytes()).hexdigest(),outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True));return p
roles=[('harumasa','浅羽悠真',(196,277,252,401),(175,1590,260,400),(132,230,395,561)),('lighter','莱特',(488,277,250,402),(565,1590,260,400),(553,230,395,562)),('severian','SEVERIAN LOWELL（白发兽耳款）',(341,692,253,405),(175,2030,260,398),(132,816,396,563)),('hugo','雨果',(632,691,252,405),(565,2030,260,398),(553,816,395,563))]
for slug,label,badge,card,stand in roles:
 char='SEVERIAN LOWELL' if slug=='severian' else label
 add('badge-target-'+slug,'典藏徽章盲盒·'+label+'目标款','徽章',None,'抽',3,badge,[char],'50×80mm，柯式印刷、羽毛纹闪底、局部烫色。单抽随机；此条目仅记录目标款心愿，不保证获得该款。整盒72元保配4种，无隐藏。',priceLabel='18元/抽（随机，非自选）')
 add('photo-target-'+slug,'光影收藏相卡盲袋·'+label+'目标款','卡片',None,'抽',3,card,[char],'65×100mm，高克重相纸质感银纸、触感膜、局部烫色。单抽随机；此条目仅记录目标款心愿，不保证获得该款。整盒32元保配4种，无隐藏。原图为同款正背面示意，裁图优先正面。',priceLabel='8元/抽（随机，非自选）')
 add('stand-'+slug,'亚克力典藏摆台·'+label,'立牌',25,'款',4,stand,[char],'89×120mm，高透亚克力、防刮覆膜；4款可选。100元全套赠收藏烫色小卡4张。')
allchars=['浅羽悠真','莱特','SEVERIAN LOWELL','雨果']
add('badge-box','典藏徽章整盒（保配4种，无隐藏）','徽章',72,'盒',3,(196,277,689,820),allchars,'4种保配，无隐藏；50×80mm。整盒销售单位，不将72元写成单枚价格。')
add('photo-box','光影收藏相卡整盒（保配4种，无隐藏）','卡片',32,'盒',3,(173,1571,750,868),allchars,'4种保配，无隐藏；65×100mm。图中每款前后叠放为正背面示意。')
add('stand-set','亚克力典藏摆台全套（4款）','立牌',100,'套',4,(132,230,817,1149),allchars,'4款摆台全套，赠收藏烫色小卡一套4张。')
add('foil-card-gift','收藏烫色小卡套组（购买全套摆台赠）','卡片',None,'套',4,(178,1638,725,395),allchars,'购买100元全套亚克力摆台赠送一套4张；76×120mm，加厚收藏级卡纸、局部烫金、圆角裁切。未列单卖价格。',acq='gift')
add('postcard','厚制艺术明信片（全员）','卡片',9,'张',5,(162,242,758,571),allchars,'100×150mm，多层复合超厚卡纸、局部烫色。图片显示同一张明信片正背面。')
add('shikishi','亚克力艺术色纸（全员）','色纸',35,'张',5,(151,1358,779,487),allchars,'154×250mm，高透加厚亚克力板、局部烫色、流沙黑边。')
gift_rule='满赠可叠加：消费满99元赠纸袋，再满99元（累计198元）赠海报；之后每满99元纸袋与海报循环赠送。数量有限，先到先得。'
for slug,name,cat,price,unit,box,desc,threshold in [('bag','全员典藏手提纸袋','包袋',18,'个',(196,470,691,551),'39×28×10cm，场贩限定，高清彩印搭配环保油墨。',99),('poster','全员典藏海报','海报',23,'张',(140,1586,802,502),'224×360mm，高克重哑光艺术纸、加厚灰板。',198)]:
 add(slug+'-sale',name+'（单购）',cat,price,unit,6,box,allchars,desc+f'可单购，也可消费满{threshold}元获赠；'+gift_rule)
 add(slug+'-gift',name+f'（满{threshold}元赠）',cat,None,unit,6,box,allchars,desc+gift_rule,acq='gift')
# 单人套组用原海报真实单品组成概览，避免把示意剪影当实物。
for slug,label,*_ in roles:
 ids=['d01-ym-badge-target-'+slug,'d01-ym-photo-target-'+slug,'d01-ym-stand-'+slug,'d01-ym-postcard','d01-ym-shikishi'];parts=[next(p for p in products if p['id']==i) for i in ids]
 pid='d01-ym-character-set-'+slug;canvas=Image.new('RGB',(1200,800),'#1a2423');placements=[]
 for i,p in enumerate(parts):
  im=Image.open(ROOT/'dist'/p['image']['src']).convert('RGB');im.thumbnail((370,370),Image.Resampling.LANCZOS);x=(i%3)*400+(400-im.width)//2;y=(i//3)*400+(400-im.height)//2;canvas.paste(im,(x,y));placements.append(dict(productId=p['id'],src=p['image']['src'],x=x,y=y,width=im.width,height=im.height))
 path=OUT/f'{pid}.webp';canvas.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==canvas.tobytes()
 char='SEVERIAN LOWELL' if slug=='severian' else label
 products.append(dict(id=pid,name='单人套组·'+label,category='套组',acquisition='sale',characters=[char],price=95,unit='套',note='徽章、拍立得、摆台、全员明信片、全员色纸各1；每角色每天限10套，先到先得；每人限购1套。图为已公开单品裁图组成的内容概览，不是原帖实拍套组。套组将相卡称为拍立得，未另给新图。',sourceImage=6,creatorName=source['author'],sourceUrl=source['url'],componentIds=ids,image=dict(src=f'assets/d01-yunmiao/products/{pid}.webp',alt=label+'套组 · 真实裁片内容概览',sourceWidth=1200,sourceHeight=800,sourcePoster='assets/d01-yunmiao/menu-6.webp'),imageStatus='component_overview'))
 manifest.append(dict(id=pid,kind='component_overview',output=str(path.relative_to(ROOT)),outputSize=[1200,800],components=placements,outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True))
add('promo-free','Velvet Late Hour企划宣传无料','卡片',None,'张',2,(299,847,486,647),allchars,'关注、点赞、收藏并评论原摊宣，现场向摊娘出示领取。每日限200份，先到先得；到摊位侧边无料领取区。原帖未写材质尺寸。',acq='free')
add('design-free','Velvet Late Hour幕后设定图无料','卡片',None,'张',2,(246,2146,591,446),allchars,'拍照打卡摊位照或本摊制品返图，在小红书/抖音/微博任意平台带 #绝区零fes #D01 @原汁云喵 及10字以上文案，现场出示给摊娘领取。每日限200份，先到先得；原帖未写材质尺寸。',acq='free')
assert len(products)==28,len(products);assert len(set(p['id'] for p in products))==len(products)
result=dict(boothFacts=dict(number='D01',name='原汁云喵x喵游星辰',event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],location='杭州大会展中心4号馆',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),sourceUrl=source['url'],description='Velvet Late Hour同人企划；画师原汁云喵、制品设计舍舍、宣图设计鱿鱼丝大王。'),products=products,unreadable=[dict(field='characters',reason='白发兽耳角色原图写SEVERIAN LOWELL，中文名未在本来源明确，保留英文名称。'),dict(field='specification',productIds=['d01-ym-postcard'],reason='明信片滚边工艺最后字不够明确，保留尺寸和清晰工艺，不猜写。')],counts=dict(products=28,sale=23,gift=3,free=2,exactCrops=24,componentOverviews=4,savedOriginals=6),method='8个盲抽目标款以price:null及priceLabel记录随机单抽，不误当保证选款售价；套组独立呈现。')
(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(E/'products-manifest.json').write_text(json.dumps(dict(records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True);font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15)
for b in range((len(products)+11)//12):
 subset=products[b*12:(b+1)*12];sheet=Image.new('RGB',(1080,((len(subset)+3)//4)*300),'#eeeeee');d=ImageDraw.Draw(sheet)
 for j,p in enumerate(subset):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((254,248));x=(j%4)*270;y=(j//4)*300;sheet.paste(im,(x+(270-im.width)//2,y+(250-im.height)//2));d.text((x+4,y+254),p['id'].replace('d01-ym-',''),font=font,fill='black');d.text((x+4,y+275),p['name'][:17],font=font,fill='black')
 sheet.save(review/f'contact-sheet-{b+1}.jpg',quality=92)
print(json.dumps(result['counts'],ensure_ascii=False))
