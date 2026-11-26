#!/usr/bin/env python3
"""C07 VIA石楠：商品、可选无料与随机赠品目标款。"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c07-via';A=ROOT/'dist/assets/c07-via';OUT=A/'products'
OUT.mkdir(parents=True,exist_ok=True);source=json.loads((E/'source.json').read_text());ims={n:Image.open(E/f'menu-{n}.webp').convert('RGB') for n in range(1,7)}
for n in ims:
 shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp');assert (E/f'menu-{n}.webp').read_bytes()==(A/f'menu-{n}.webp').read_bytes()
products=[];manifest=[]
def add(slug,name,cat,price,unit,page,box,chars=None,note='',acq='sale',priceLabel=None):
 pid='c07-via-'+slug;x,y,w,h=box;im=ims[page];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,pid
 cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==cut.tobytes()
 p=dict(id=pid,name=name,category=cat,acquisition=acq,characters=chars or [],price=price,unit=unit,note=note,sourceImage=page,creatorName=source['author'],sourceUrl=source['url'],image=dict(src=f'assets/c07-via/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/c07-via/menu-{page}.webp'))
 if priceLabel:p['priceLabel']=priceLabel
 products.append(p);manifest.append(dict(id=pid,kind='exact_crop',source=f'evidence/c07-via/menu-{page}.webp',crop=dict(x=x,y=y,width=w,height=h),output=str(path.relative_to(ROOT)),sourceSize=list(im.size),outputSize=[w,h],sourceSha256=hashlib.sha256((E/f'menu-{page}.webp').read_bytes()).hexdigest(),outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True));return p
rem=['蕾米埃尔'];leaf=['叶瞬光']
add('heart-set','蕾米埃尔心羽邀约系列套组','套组',150,'套',3,(105,87,868,887),rem,'场贩限定，售完即止；含水晶吧唧、票根、立牌、亚克力砖、塔罗牌、色纸6件。单购合计160元，套组优惠10元。')
for slug,name,cat,price,unit,box,note in [
 ('crystal-badge','双闪双烫水晶吧唧','徽章',20,'枚',(212,72,182,375),'80×38mm，白瓷闪底、镭射银光柱、贝壳光。'),
 ('ticket','双闪票根','卡片',8,'张',(648,541,374,341),'60×120mm，白瓷闪底。正背面为同一张。'),
 ('stand','闪粉板烫色立牌','立牌',45,'套',(39,945,598,605),'高170mm，细闪粉板、贝母底板、贝壳光烫色。'),
 ('brick','双闪烫色亚克力砖','亚克力砖',45,'块',(721,1706,252,439),'80×140×8mm，白瓷底垫纸、贝壳光。'),
 ('tarot','白瓷逆向烫色塔罗牌','卡片',12,'张',(73,2296,516,587),'190×80mm，白瓷闪底、逆向磨砂、贝壳光。正背面为同一张。'),
 ('shikishi','双闪烫色亚克力色纸','色纸',30,'张',(682,3112,299,435),'150×100mm，荧凝玉韵闪底、流沙银包边、贝壳光。')]:
 add('heart-'+slug,'心羽邀约·'+name,cat,price,unit,4,box,rem,note)
for slug,name,cat,price,unit,box,note in [
 ('square-badge','双闪烫色方吧唧','徽章',18,'枚',(181,75,231,370),'85×55mm，银瓷闪底、贝壳银。'),
 ('postcard','白瓷逆向烫色明信片','卡片',12,'张',(539,642,525,395),'140×90mm，白瓷闪底、逆向磨砂、贝壳光；正背面为同一张。'),
 ('brick','双闪烫色亚克力砖','亚克力砖',45,'块',(144,1243,289,446),'150×97×8mm，白瓷底垫纸、贝壳光。'),
 ('shikishi','双闪烫色亚克力色纸','色纸',30,'张',(663,1995,269,434),'200×120mm，银葱拉丝闪底、流沙银包边、贝壳银。'),
 ('wide-badge','双闪烫色大长方吧唧','徽章',18,'枚',(111,2752,406,266),'85×55mm，银葱拉丝闪底、贝壳银。'),
 ('wide-brick','烫色亚克力砖·横版','亚克力砖',45,'套',(479,3378,568,331),'150×86×6mm，星空底板、贝壳银烫色。原图单位为套。')]:
 add('angel-'+slug,'蕾米埃尔·'+name,cat,price,unit,5,box,rem,note)
for slug,name,cat,price,box,note in [
 ('badge','双闪烫色吧唧','徽章',18,(144,92,327,328),'65mm，银葱拉丝、银泼墨。'),
 ('ticket','双闪票根','卡片',8,(568,669,472,459),'60×120mm，白瓷闪底；正背面为同一张。'),
 ('shikishi','双闪亚克力色纸','色纸',25,(104,1275,349,515),'150×100mm，银葱拉丝。')]:
 add('yeshunguang-'+slug,'叶瞬光·'+name,cat,price,'枚' if cat=='徽章' else '张',6,box,leaf,note)
# 免费自取：五个独立可选图案。
rule='来摊任选1张；关注2位画师账号可再取1张。自取无料在摊位右侧窗口；数量有限。'
for slug,label,box,chars in [('remielle','蕾米埃尔',(211,255,174,290),rem),('yeshunguang','叶瞬光',(418,255,175,290),leaf)]:
 add('free-coated-'+slug,'铜版纸小卡无料·'+label,'卡片',None,'张',2,box,chars,rule,acq='free')
for i,(label,box) in enumerate([('白发款',(74,633,206,289)),('黑发兽耳款',(300,633,205,289)),('蓝白发兽耳款',(525,633,207,289))],1):
 add('free-instax-'+str(i),'珠光纸拍立得无料·'+label,'卡片',None,'张',2,box,[],rule+'此页未写该款角色中文名，按外观选款。',acq='free')
# 关注无料/互换区图案逐件列出；非文字标明的角色不猜名。
exchange='关注、点赞、评论、收藏原帖，现场出示给摊主可领取任意1份；也可互换，数量有限送完为止。纯互换可到摊位左侧摊主，不用排队。图示未逐项写实物材质尺寸。'
for slug,name,cat,box,chars in [
 ('round','Alexandrina Sebastiane圆形无料','徽章',(158,1254,207,205),['Alexandrina Sebastiane']),
 ('butterfly','双人蝴蝶形无料','其他',(379,1253,259,203),[]),
 ('harumasa','浅羽悠真横版无料','卡片',(133,1470,165,120),['浅羽悠真']),
 ('hugo-small','雨果横版无料','卡片',(133,1594,165,121),['雨果']),
 ('severian','SEVERIAN LOWELL竖版无料','卡片',(315,1470,170,245),['SEVERIAN LOWELL']),
 ('hugo','雨果竖版无料','卡片',(504,1470,169,245),['雨果']),
 ('alexandrina','Alexandrina Sebastiane方形无料','卡片',(127,1728,242,243),['Alexandrina Sebastiane']),
 ('genderbend-black','黑发兽耳角色性转无料','卡片',(390,1728,132,245),[]),
 ('genderbend-blond','金发角色性转无料','卡片',(542,1728,132,245),[])]:
 add('exchange-'+slug,name,cat,None,'份',2,box,chars,exchange+('原图明确“这两个是性转”。' if 'genderbend' in slug else ''),acq='free')
common='赠品数量有限；原图注明赠品不随订单循环叠加，如需多份咨询摊主。'
add('lace-stamp-gift','蕾米埃尔花边邮票（满30赠）','卡片',None,'张',2,(229,2303,143,207),rem,'消费满30元赠；45×65mm，珠光单面，场贩限定。'+common,acq='gift')
for slug,label,box,chars in [
 ('severian-blue','SEVERIAN蓝色款',(81,2694,205,206),['SEVERIAN LOWELL']),
 ('remielle-pink','蕾米埃尔粉色款',(302,2694,205,206),rem),
 ('mockingbird','Mockingbird双人款',(521,2694,205,206),[]),
 ('severian-chibi','SEVERIAN黑金Q版款',(81,2934,205,207),['SEVERIAN LOWELL']),
 ('remielle-chibi','蕾米埃尔Q版款',(302,2934,205,207),rem)]:
 add('gold-stamp-target-'+slug,'烫金四联邮票·'+label+'目标款','卡片',None,'张',2,box,chars,'10×10cm，烫金单面四联邮票。消费满50元随机送1张，单笔订单最多积累5张，可互换。此条目仅记录目标图案，不保证获得该款；四联为完整一张，不拆四格。'+common,acq='gift',priceLabel='满50元随机赠（目标款）')
add('male-bag-gift','双面男角色场贩纸袋（满120赠）','包袋',None,'个',2,(153,3338,510,408),['雨果','SEVERIAN LOWELL'],'一袋双面双角色；购买摊位任意男角色商品累计满120元送1个。与150元纸袋不可叠加领取、二选一。原图尺寸写15×8×21mm，单位疑似错误，未擅自改写。无防水工艺，不能承重过大；每日限量送完为止。'+common,acq='gift')
bagbox=(140,4082,525,360)
bagdesc='200×100×250mm，一袋双面双图案，厚卡纸袋。购买摊位任意商品累计满150元送1个，也可10元单购。与120元纸袋不可叠加领取、二选一；每日限量送完为止。'+common
add('remielle-bag-gift','蕾米埃尔双面纸袋（满150赠）','包袋',None,'个',2,bagbox,rem,bagdesc,acq='gift')
add('remielle-bag-sale','蕾米埃尔双面纸袋（单购）','包袋',10,'个',2,bagbox,rem,bagdesc)
assert len(products)==39,len(products)
result=dict(boothFacts=dict(number='C07',name='一生的请求',event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),coCreators=['奥奥orsat'],sourceUrl=source['url'],description='三天均有留库存；原帖实际图片顺序与正文页码不同，以保存图内容为准。无料满赠全摊通用。'),products=products,unreadable=[dict(field='characters',reason='部分合摊无料未标角色姓名，按外观选款；英文姓名保留，不推断中文名。'),dict(field='size',productIds=['c07-via-male-bag-gift'],reason='纸袋尺寸原图写15×8×21mm，疑似单位笔误，待摊主确认。')],counts=dict(products=39,sale=17,gift=8,free=14,exactCrops=39,savedOriginals=6),method='每一可选或随机目标款均有实际独立裁图；双面实物不拆，四联邮票整体保留。')
(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(E/'products-manifest.json').write_text(json.dumps(dict(records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True);font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15)
for b in range((len(products)+11)//12):
 subset=products[b*12:(b+1)*12];sheet=Image.new('RGB',(1080,((len(subset)+3)//4)*300),'#eeeeee');d=ImageDraw.Draw(sheet)
 for j,p in enumerate(subset):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((254,248));x=(j%4)*270;y=(j//4)*300;sheet.paste(im,(x+(270-im.width)//2,y+(250-im.height)//2));d.text((x+4,y+254),p['id'].replace('c07-via-',''),font=font,fill='black');d.text((x+4,y+275),p['name'][:17],font=font,fill='black')
 sheet.save(review/f'contact-sheet-{b+1}.jpg',quality=92)
print(json.dumps(result['counts'],ensure_ascii=False))
