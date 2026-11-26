#!/usr/bin/env python3
"""C08 花久花酒：全部公开单品与赠品、活动。"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c08-huajiu';A=ROOT/'dist/assets/c08-huajiu';OUT=A/'products'
OUT.mkdir(parents=True,exist_ok=True);source=json.loads((E/'source.json').read_text());ims={n:Image.open(E/f'menu-{n}.webp').convert('RGB') for n in range(1,9)}
for n in ims:
 shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp');assert (E/f'menu-{n}.webp').read_bytes()==(A/f'menu-{n}.webp').read_bytes()
products=[];manifest=[]
def add(slug,name,cat,price,unit,page,box,chars=None,note='',acq='sale',priceLabel=None):
 pid='c08-hj-'+slug;x,y,w,h=box;im=ims[page];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,pid
 cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==cut.tobytes()
 p=dict(id=pid,name=name,category=cat,acquisition=acq,characters=chars or [],price=price,unit=unit,note=note,sourceImage=page,creatorName=source['author'],sourceUrl=source['url'],image=dict(src=f'assets/c08-huajiu/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/c08-huajiu/menu-{page}.webp'))
 if priceLabel:p['priceLabel']=priceLabel
 products.append(p);manifest.append(dict(id=pid,kind='exact_crop',source=f'evidence/c08-huajiu/menu-{page}.webp',crop=dict(x=x,y=y,width=w,height=h),output=str(path.relative_to(ROOT)),sourceSize=list(im.size),outputSize=[w,h],sourceSha256=hashlib.sha256((E/f'menu-{page}.webp').read_bytes()).hexdigest(),outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True));return p
roles=[('angel','蕾米埃尔·修女',['蕾米埃尔']),('swordsman','叶瞬光·骑士',['叶瞬光']),('succubus','蕾米埃尔·魅魔',['蕾米埃尔'])]
for i,(slug,label,chars) in enumerate(roles):
 for kind,name,cat,price,page,box,note in [
  ('badge','烫色双闪吧唧','徽章',18,3,[(67,729,304,427),(388,729,306,427),(709,729,307,427)][i],'96×63mm，热烫镭射银、素面镭射。'),
  ('instax','触感银拍立得','卡片',7,3,[(75,1700,288,440),(397,1700,287,440),(718,1700,289,440)][i],'65×100mm，触感银。'),
  ('lace','蕾丝镂空明信片','卡片',10,3,[(65,2691,307,418),(389,2691,306,418),(712,2691,306,418)][i],'140×100mm，珠光。'),
  ('holo','双面逆向镭射票','卡片',12,4,[(75,440,257,766),(415,440,257,766),(747,440,258,766)][i],'210×70mm，素面镭射。原图上、下为同一张正背面，单品小图优先展示正面，不拆成两款。'),
  ('shikishi','包边色纸','色纸',20,5,[(70,438,299,449),(391,438,300,449),(713,438,300,449)][i],'210×140mm，流沙包边、触感膜。'),
  ('stand','双插立牌','立牌',48,5,[(64,1454,310,427),(385,1454,312,427),(708,1454,310,427)][i],'200×130mm，彩窗、素面镭射；双插部件完整保留。'),
  ('gem','宝石亚克力','亚克力砖',30,5,[(64,2447,310,298),(385,2447,312,298),(708,2447,310,298)][i],'70×50×8mm，双面宝石切割、镭射碎玻璃。')]:
  add(slug+'-'+kind,label+'·'+name,cat,price,'个',page,box,chars,note)
# 全套内容由7个实际单品裁片组成；不把赠品问号作为商品实图。
for slug,label,chars in roles:
 ids=['c08-hj-'+slug+'-'+k for k in ['badge','instax','lace','holo','shikishi','stand','gem']];parts=[next(p for p in products if p['id']==i) for i in ids];pid='c08-hj-'+slug+'-set';canvas=Image.new('RGB',(1200,800),'#1b0a15');positions=[]
 for j,p in enumerate(parts):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((280,370),Image.Resampling.LANCZOS);x=(j%4)*300+(300-im.width)//2;y=(j//4)*400+(400-im.height)//2;canvas.paste(im,(x,y));positions.append(dict(productId=p['id'],src=p['image']['src'],x=x,y=y,width=im.width,height=im.height))
 path=OUT/f'{pid}.webp';canvas.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==canvas.tobytes()
 products.append(dict(id=pid,name=label+'整套周边（7件）',category='套组',acquisition='sale',characters=chars,price=145,unit='套',note='包含吧唧、拍立得、蕾丝明信片、双面镭射票、包边色纸、双插立牌、宝石亚克力。购买单套赠对应纸袋、合影透卡、一套小卡；若库存凑不齐角色套组则改为满145赠，现场为准。纸袋每款限300个，送完为止。图为原帖7件单品裁片组成的内容概览。',sourceImage=6,creatorName=source['author'],sourceUrl=source['url'],componentIds=ids,imageStatus='component_overview',image=dict(src=f'assets/c08-huajiu/products/{pid}.webp',alt=label+'套组 · 真实单品内容概览',sourceWidth=1200,sourceHeight=800,sourcePoster='assets/c08-huajiu/menu-6.webp')))
 manifest.append(dict(id=pid,kind='component_overview',output=str(path.relative_to(ROOT)),outputSize=[1200,800],components=positions,outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True))
for slug,name,cat,price,box,note in [
 ('badge','双闪吧唧','徽章',16,(248,681,586,585),'70×43mm，素面镭射。'),
 ('instax','双面逆向拍立得','卡片',7,(195,1737,691,573),'65×100mm，素面镭射；正背面同一张。'),
 ('postcard','触感银明信片','卡片',10,(330,2779,421,589),'140×100mm，触感银。'),
 ('gem','宝石亚克力','亚克力砖',30,(248,3833,586,585),'70×52×8mm，双面宝石切割、镭射光柱。'),
 ('shikishi','包边色纸','色纸',20,(337,4872,407,609),'210×140mm，镭射包边、亮膜。')]:
 add('promeia-'+slug,'PROMEIA·'+name,cat,price,'个',7,box,['PROMEIA'],note+'角色名称按商品大字PROMEIA保留，中文名未见本来源。')
for slug,name,cat,price,box,note in [
 ('badge','双闪吧唧','徽章',16,(280,486,520,518),'58mm，珍珠白。'),
 ('magnet','磁吸冰箱贴','冰箱贴',16,(306,1559,467,468),'60×60×6mm，软磁。'),
 ('thick','厚坨坨','亚克力砖',20,(280,2591,518,513),'57×60×8mm，彩窗。'),
 ('spring','弹簧摇摇乐','其他',16,(360,3633,345,544),'53×47mm，弹簧结构。'),
 ('charm','仿滴胶挂件','挂件',20,(280,4689,520,517),'65×57mm，彩窗。')]:
 add('demon-'+slug,'蕾米埃尔Q版·'+name,cat,price,'个',8,box,['蕾米埃尔'],note)
giftrule='购买对应角色145元单套赠对应纸袋、合影透卡和一套小卡。若库存凑不齐角色套组则改为满145元赠，以现场为准；纸袋每款限300个，数量有限送完为止。'
for slug,label,chars,box in [('swordsman','叶瞬光骑士',['叶瞬光'],(785,494,209,243)),('angel','蕾米埃尔修女',['蕾米埃尔'],(785,816,209,246)),('succubus','蕾米埃尔魅魔',['蕾米埃尔'],(785,1137,209,248))]:
 p=add(slug+'-bag-gift',label+'纸袋（套组赠品）','包袋',None,'个',6,box,chars,giftrule+'原图正背两面为同一袋；底部赠品装饰覆盖部分外观。',acq='gift');p['imageStatus']='low_resolution'
p=add('card-set-gift','小卡一套（套组赠品）','卡片',None,'套',6,(729,657,87,78),['蕾米埃尔','叶瞬光'],giftrule+'图示叠放小卡为整体赠送一套，不拆单张领取；具体张数未明确，原图尺寸很小。',acq='gift');p['imageStatus']='low_resolution'
def no_image(slug,name,cat,acq,note,page=None,status='missing'):
 products.append(dict(id='c08-hj-'+slug,name=name,category=cat,acquisition=acq,characters=[],price=None,unit='次' if cat=='活动' else '张',note=note,sourceImage=page,creatorName=source['author'],sourceUrl=source['url'],imageStatus=status))
no_image('clear-photo-gift','合影透卡（套组赠品，图样待公布）','卡片','gift',giftrule+'原图故意打码并带问号，暂无可用商品实图，不用问号或其他商品替代。',6,'placeholder')
no_image('random-free-card','到场随机无料小卡','卡片','free','原帖正文说明到场有随机无料小卡领取；没有公布具体款式、数量、尺寸或实图。')
no_image('signature','花久花酒现场签名（每天10—11点）','活动','unknown','原帖正文明确三天都在，每天上午10—11点可签名；这是活动机会，不是出售签名制品。是否收费、可签载体与其他条件未写。')
assert len(products)==41,len(products)
result=dict(boothFacts=dict(number='C08',name='异世界狂欢',event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],location='杭州大会展中心4号馆',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),sourceUrl=source['url'],description='The Wonderland同人企划，三天均在；每天10—11点可签名，到场有随机无料小卡。'),products=products,unreadable=[dict(field='image',productIds=['c08-hj-clear-photo-gift','c08-hj-random-free-card','c08-hj-signature'],reason='合影透卡故意打码未公布；随机无料和签名仅见正文，无实图。'),dict(field='characters',reason='PROMEIA未见中文名；该页小字同时出现SYLVIA/Soukaku等模板文字，未据此改名，保留商品大标题PROMEIA。'),dict(field='imageResolution',productIds=['c08-hj-card-set-gift'],reason='小卡套组只在套餐赠品缩略图出现，具体数量未写；裁图保留完整叠放概览。')],counts=dict(products=41,sale=34,gift=5,free=1,unknown=1,exactCrops=35,componentOverviews=3,missingImages=3,savedOriginals=8),method='原图公开的单品逐款裁图；正背面和套组不误拆；未公布赠品与仅文字活动如实留空。')
(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(E/'products-manifest.json').write_text(json.dumps(dict(records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True);font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15);with_image=[p for p in products if 'image' in p]
for b in range((len(with_image)+11)//12):
 subset=with_image[b*12:(b+1)*12];sheet=Image.new('RGB',(1080,((len(subset)+3)//4)*300),'#eeeeee');d=ImageDraw.Draw(sheet)
 for j,p in enumerate(subset):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((254,248));x=(j%4)*270;y=(j//4)*300;sheet.paste(im,(x+(270-im.width)//2,y+(250-im.height)//2));d.text((x+4,y+254),p['id'].replace('c08-hj-',''),font=font,fill='black');d.text((x+4,y+275),p['name'][:17],font=font,fill='black')
 sheet.save(review/f'contact-sheet-{b+1}.jpg',quality=92)
print(json.dumps(result['counts'],ensure_ascii=False))
