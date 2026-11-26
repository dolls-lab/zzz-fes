#!/usr/bin/env python3
"""Reproduce the reviewed C01 menu catalogue and exact source-image crops."""
import argparse, hashlib, json, shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
E=ROOT/'evidence/c01-yuba'; A=ROOT/'dist/assets/c01-yuba'
ROWS=[
 ('badge','烫色双闪吧唧','徽章',18,'个',(192,74,253,171),'63×93mm；原图同一商品的图案及效果展示，不拆成多个款式。'),
 ('postcard','烫色明信片','明信片',6,'张',(193,269,256,217),'140×100mm；正反相关展示作为一张明信片保留。'),
 ('mica-charm','烫色云母板划片挂件','挂件',40,'个',(227,509,225,224),'69×106mm；原图效果与图案展示不另建商品。'),
 ('shell-board','贝壳光双闪色纸','色纸',35,'个',(257,760,149,243),'136×240mm。'),
 ('stand','立牌','摆件',45,'个',(644,54,249,197),'200mm；人物与配套部件作为一件立牌保留。'),
 ('shell-clear-card','贝壳光透卡','卡片',8,'个',(690,280,150,198),'140×100mm。'),
 ('hanging-art','挂画','海报',45,'个',(697,512,135,224),'400×700mm。'),
 ('gift-card','小卡·赠品','卡片',None,'',(673,752,170,107),'原图08区列小卡、购物袋并标赠；没有说明购买门槛、领取数量或是否只随套组附送。'),
 ('gift-bag','购物袋·赠品','生活用品',None,'',(655,857,208,149),'原图08区列小卡、购物袋并标赠；没有说明购买门槛、领取数量或是否只随套组附送。两面展示不拆为两只袋子。'),
 ('set-a','SET A·六件套','套装',145,'套',(1064,243,349,289),'菜单明确包含烫色双闪吧唧、烫色明信片、烫色云母板划片挂件、贝壳光双闪色纸、立牌、贝壳光透卡；不含挂画。'),
 ('set-b','SET B·七件套','套装',185,'套',(1059,725,356,310),'菜单明确包含SET A所列六件及挂画；赠品具体领取规则未另写。'),
]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 source=json.loads((E/'source.json').read_text()); im=Image.open(E/'menu-1.webp');im.load()
 products=[];manifest=[]
 for key,name,cat,price,unit,box,note in ROWS:
  x,y,w,h=box;pid=f'c01-yuba-{key}';src=f'assets/c01-yuba/products/{pid}.webp';poster='assets/c01-yuba/menu-1.webp'
  assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
  products.append(dict(id=pid,name=name,category=cat,price=price,unit=unit,acquisition='gift' if key.startswith('gift-') else 'sale',characters=['蕾米埃尔'],note=note,sourceImage=1,imageStatus='original-crop',image=dict(src=src,alt=f'{name}（原帖局部）',sourceWidth=w,sourceHeight=h,sourcePoster=poster)))
  manifest.append(dict(productId=pid,source='evidence/c01-yuba/menu-1.webp',sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==len({p['id'] for p in products})==11
 catalogue=dict(boothFacts=dict(number='C01',zone='C',name='鱼爸养生小铺',formalBoothName='',event='绝区零 FES 2026｜布梦嘉年华',dates=['2026-11-27','2026-11-28','2026-11-29'],venue='杭州大会展中心',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl'],verifiedAt='2026-11-25'),artistCredit='鱼鹅BABA',sourceUrl=source['url'],sourceImageCount=1,note='正文确认摊位号、日期、地点和画师署名；正式摊位名称字段未见，当前展示名使用发布账号。'),products=products,unreadable=[dict(sourceImage=1,field='赠品领取规则',note='小卡与购物袋只标赠，未写门槛、数量及是否限套组。'),dict(sourceImage=1,field='正式摊名',note='正文与菜单未另标正式摊名，保留账号展示名。')],counts=dict(originalImages=1,products=11,saleProducts=9,giftProducts=2),checkedAt='2026-11-25',extractionNote='七种单品、两种赠品、两种套组分别记录；同款效果及正反展示未错误拆售。')
 return im,products,manifest,catalogue
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--verify',action='store_true');args=parser.parse_args()
 original=sha(E/'menu-1.webp');im,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True);shutil.copyfile(E/'menu-1.webp',A/'menu-1.webp')
  for r in manifest:
   c=r['crop'];p=ROOT/r['output'];tmp=p.with_suffix('.webp.tmp');im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).save(tmp,format='WEBP',lossless=True,method=6,exact=True);tmp.replace(p)
  for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():(E/fn).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
 for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():assert json.loads((E/fn).read_text())==value
 assert {p.name for p in (A/'products').glob('*.webp')}=={f"{p['id']}.webp" for p in products}
 for r in manifest:
  c=r['crop'];expected=im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(c['width'],c['height']) and actual.convert('RGBA').tobytes()==expected,r['productId']
 assert sha(E/'menu-1.webp')==sha(A/'menu-1.webp')==original
 print(json.dumps(dict(verified=len(products),originalImages=1,originalsUnchanged=True)))
if __name__=='__main__':main()
