#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Reproduce D07 original poster crops. No resampling or generated art."""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/d07-xigua';A=ROOT/'dist/assets/d07-xigua';ROWS=[]
H=['浅羽悠真']
def add(n,k,name,cat,price,b,chars=(),note='',acq='sale',unit='个'):
 ROWS.append(dict(id=f'd07-xigua-p{n}-{k}',name=name,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=n,box=list(b)))
for k,label,b,ch in [('harumasa','浅羽悠真',(465,1785,314,316),H),('blue','图示蓝白发猫耳款',(219,2050,313,316),['赛斯']),('glasses','图示白发眼镜款（角色待核）',(711,2050,314,316),[])]:add(2,'silver-badge-'+k,'触感银吧唧·'+label,'徽章',15,b,ch)
add(2,'oval','双闪小椭圆吧唧','徽章',18,(669,2609,237,329),H,'原图彩色成品及相邻效果/背卡展示作为同款保留，不将装饰展示额外计为可买款。')
add(2,'scent','棉卡香片','生活用品',5,(440,3204,313,399),note='原帖标爱马仕·大地香型；白发眼镜角色未在图中文字标名。')
add(2,'silver-board','触感银无边色纸','色纸',22,(328,3861,510,340),note='白发眼镜角色未在菜单文字标名，未猜填。')
postcards=[
 (237,4558,310,213),(608,4543,311,215),(266,4777,316,225),(635,4772,312,214),(298,5011,311,218),
 (235,5302,312,211),(607,5288,313,213),(268,5536,311,213),(634,5517,313,214),(298,5755,312,217),
 (236,6047,311,217),(607,6035,312,215),(268,6280,311,218),(635,6264,311,216),(298,6505,312,213)]
for i,b in enumerate(postcards,1):
 chars=[] if i<=5 else H if i<=10 else ['赛斯']
 add(2,f'postcard-{i}',f'逆银明信片·图示款{i}','明信片',8,b,chars,'原图15个正面图案，背面排版不另拆款。单张8元，任选五张35元。',unit='张')
add(2,'postcard-five','逆银明信片·任选五张','明信片',35,(235,4543,713,2175),note='原帖35元/5张任选五张；套组图保留15款陈列，实际只选5张，不代表15张全套。',unit='5张')
add(2,'gift-id','身份证套','生活用品',None,(366,7231,510,326),H,'出示关注截图即得；所有赠品每日数量有限，先到先得。','gift')
for i,b in enumerate([(455,7873,203,205),(843,7867,199,214),(329,8159,206,214),(716,8163,199,199)],1):add(2,f'gift-card-{i}',f'满赠方卡·图示款{i}','卡片',None,b,H,'满50元随机赠一，可叠加。款图仅供识别，不能按想要图案保证自选；每日数量有限。','gift')
add(2,'gift-pill','药丸吧唧套组','徽章',None,(262,8788,646,577),H,'满250元赠；图示6枚一组及背卡背面，不拆作单独兑换。每日数量有限。','gift','组')
for i,b in enumerate([(189,1812,427,322),(636,1802,410,355),(204,2183,389,430),(637,2200,395,377)],1):add(3,f'flash-badge-{i}',f'双闪吧唧·图示款{i}','徽章',18,b,H,'背卡及正面效果作为该款一件保留。')
for i,b in enumerate([(211,2877,387,325),(633,2861,387,329),(231,3239,389,331),(651,3222,390,326)],1):add(3,f'photo-{i}',f'仿真拍立得·图示款{i}','卡片',5,b,H,'每款正反展示同一张，不拆成两张。',unit='张')
add(3,'wood-fridge','木头冰箱贴','生活用品',18,(431,3801,330,351),H)
add(3,'depth-fridge','亚克力景深冰箱贴','生活用品',22,(308,4423,539,326),H)
add(3,'folded-set','折页明信片套组','套装',35,(207,4994,839,1010),H,'原帖35元/套；折页正反及效果图、四款明信片正反作为一个套组，不拆售。',unit='套')
add(3,'mica-charm','云母板亚克力挂件','挂件',18,(549,6273,413,312),H,'左侧为配套图案展示，商品为右侧带挂绳挂件。')
for i,b in enumerate([(38,1782,485,348),(526,1781,483,348),(37,2122,486,351),(533,2122,485,350)],1):add(4,f'board-{i}',f'触感银逆向无边色纸·图示款{i}','色纸',25,b,H)
add(4,'double-board','亚克力双层色纸','色纸',35,(262,2693,608,351),H)
stand_rows=[('desk-lie','桌边立牌·趴卧款',(47,3278,431,243)),('desk-bird','桌边立牌·鸟款',(501,3269,516,310)),('single-summer','单插立牌·夏装款',(231,3617,177,490)),('single-overalls','单插立牌·背带裤款',(418,3612,207,522)),('single-coat','单插立牌·长外套款',(613,3620,239,506))]
for k,n,b in stand_rows:add(4,k,n,'摆件',38,b,H,'原帖统一单插立牌/桌边立牌38元一个。')
add(4,'triple-set','三插亚克力立牌套组','摆件',55,(247,4437,659,436),H,'按完整三插立牌套组保留；赠厚粒粒×1。',unit='套')
add(4,'gift-thick','厚粒粒·三插立牌随赠','摆件',None,(387,4916,165,135),H,'购买三插亚克力立牌套组随赠1个，不单独出售。','gift')

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 s=json.loads((E/'source.json').read_text());ims={}
 for n in [1,2,3,4]:
  im=Image.open(E/f'menu-{n}.webp');im.load();ims[n]=im
 products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];im=ims[row['sourceImage']];assert min(x,y)>=0 and x+w<=im.width and y+h<=im.height,row['id']
  src=f"assets/d07-xigua/products/{row['id']}.webp";poster=f"assets/d07-xigua/menu-{row['sourceImage']}.webp"
  p.update(imageStatus='original-crop',sourceUrl=s['url'],image=dict(src=src,alt=row['name']+'（原帖局部）',sourceWidth=w,sourceHeight=h,sourcePoster=poster));products.append(p)
  manifest.append(dict(productId=row['id'],source=f"evidence/d07-xigua/menu-{row['sourceImage']}.webp",sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})
 catalogue=dict(boothFacts=dict(number='D07',zone='D',name=s['boothName'],event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],venue='杭州大会展中心',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),artistCredit='葡萄奶绿好喝（原图署名）',sourceUrl=s['url'],sourceImageCount=4),products=products,unreadable=[dict(field='白发眼镜猫耳角色',note='图中文字未明确标名，不凭外观猜填角色；相关图示仍已全部裁出。'),dict(field='赠品可叠加范围',note='满50随机方卡明确可叠加；满250药丸吧唧未写叠加，不扩大解释。')],counts=dict(originalImages=4,products=len(products),saleProducts=sum(p['acquisition']=='sale' for p in products),giftProducts=sum(p['acquisition']=='gift' for p in products)),checkedAt='2026-11-25',extractionNote='三张长菜单逐段读取；原图正反面/背卡/效果图不拆售，任选五张与固定套组保留实际购买单位。')
 return ims,products,manifest,catalogue
def main():
 p=argparse.ArgumentParser();p.add_argument('--verify',action='store_true');args=p.parse_args();before={i:sha(E/f'menu-{i}.webp') for i in [1,2,3,4]};ims,products,manifest,catalogue=build()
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
 print(json.dumps(dict(verified=len(products),originalImages=4,originalsUnchanged=True)))
if __name__=='__main__':main()
