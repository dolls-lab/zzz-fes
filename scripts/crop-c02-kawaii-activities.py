#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Reproduce the separately published C02 可爱公馆 activity crop catalogue."""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/c02-kawaii-activities';A=ROOT/'dist/assets/c02-kawaii-activities';ROWS=[]
def add(key,name,cat,box,chars=(),note='',acq='gift'):
 ROWS.append(dict(id=f'c02-kawaii-act-{key}',name=name,category=cat,price=None,unit='',characters=list(chars),note=note,acquisition=acq,sourceImage=1,box=list(box)))
add('stamp','可爱公馆·到摊盖章','活动',(141,361,159,151),['哲','铃'],note='摊位可盖章；作者正文要求自备10cm以上纸张。是盖章服务，不是赠送印章本体；不需要为领取而代用户执行关注。',acq='free')
add('free-card-phaethon','无料方卡·哲铃款','卡片',(61,516,241,135),['哲','铃'],note='关注小红书 @可爱公馆 后领取，哲铃款/邦布款二选一。图示正反面是同一张方卡。')
add('free-card-bangboo','无料方卡·邦布款','卡片',(62,647,239,141),['邦布'],note='关注小红书 @可爱公馆 后领取，哲铃款/邦布款二选一。图示正反面是同一张方卡。')
related=[('蕾米埃尔图案',(331,411,165,209),['蕾米埃尔']),('上方图示款1',(471,359,150,112),[]),('上方图示款2',(472,445,151,116),[]),('上方图示款3',(501,542,121,108),[]),('妄想天使合照',(339,609,220,159),['南宫羽','爱芮','千夏']),('千夏Q版',(385,723,82,129),['千夏']),('爱芮Q版',(462,714,77,123),['爱芮']),('南宫羽Q版',(527,719,93,123),['南宫羽'])]
for i,(label,box,chars) in enumerate(related,1):add(f'related-card-{i}',f'对应柄图明信片/小卡·{label}','卡片',box,chars,note='购入相关柄图制品，赠对应明信片或小卡；原活动图未逐张指定品类/尺寸。不是任买商品即可任选全部款式，图案之间有重叠的地方保留原帖可见部分。')
add('gift-bag-angels-remiel','大纸袋·妄想天使＋蕾米款','生活用品',(640,382,343,184),['南宫羽','爱芮','千夏','蕾米埃尔'],note='摊位满88赠大纸袋；此款标100个，为备量而非售价。图中正背面为一只袋子。是否可自选两款、每日分配未说明。正文称大纸袋与小卡盲抽赠品可叠加。')
add('gift-bag-phaethon','大纸袋·哲铃比心款','生活用品',(645,628,307,205),['哲','铃'],note='摊位满88赠大纸袋；此款标50个，为备量而非售价。图中正背面为一只袋子。是否可自选两款、每日分配未说明。正文称大纸袋与小卡盲抽赠品可叠加。')
add('pixel-draw','像素系列小卡盲抽·每满10活动','活动',(1005,350,461,375),note='可爱公馆活动：摊位每满10r赠像素系列小卡盲抽×1；原图展示18种图案，不能当作可任选单款。正文明确可与大纸袋满赠叠加。')
add('pixel-set-sketch','像素系列18张整套＋签绘·满188活动','活动',(1005,350,461,375),note='可爱公馆活动：满188r可获得像素系列小卡整套18张＋签绘×1；签绘每日数量有限。裁图只展示已经公布的小卡，未公开签绘成品样式，不用小卡图冒充签绘实物。')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 s=json.loads((E/'source.json').read_text());im=Image.open(E/'menu-1.webp');im.load();products=[];manifest=[]
 for row in ROWS:
  p={k:v for k,v in row.items() if k!='box'};x,y,w,h=row['box'];assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
  src=f"assets/c02-kawaii-activities/products/{row['id']}.webp";poster='assets/c02-kawaii-activities/menu-1.webp';p['image']=dict(src=src,alt=f"{row['name']}（原帖局部）",sourceWidth=w,sourceHeight=h,sourcePoster=poster);p['imageStatus']='original-crop';products.append(p)
  manifest.append(dict(productId=row['id'],source='evidence/c02-kawaii-activities/menu-1.webp',sourcePoster=poster,sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),output=f'dist/{src}',dimensions=dict(width=w,height=h)))
 assert len(products)==15
 catalogue=dict(boothFacts=dict(number='C02',zone='C',name='猫狗豆line&可爱公馆',event='绝区零FES2026',dates=[],venue='杭州大会展中心4号馆同人区',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=s['url'],sourceImageCount=1,note='本批只记录可爱公馆独立活动帖。与同摊Thoyadoggy的50/100满赠纸袋及到摊无料规则分别保留，不合并条件。'),products=products,unreadable=[dict(sourceImage=1,field='部分相关柄图赠卡品类/角色',note='原图只统称明信片/小卡，未逐张细分，未确认角色留空。'),dict(sourceImage=1,field='大纸袋可选方式',note='标两款备量100/50个，但未说明可任选或分配顺序。'),dict(sourceImage=1,field='签绘样式',note='仅写签绘一份，图中没有签绘成品。')],counts=dict(originalImages=1,products=15,giftProducts=14,freeProducts=1),checkedAt='2026-11-25')
 return im,products,manifest,catalogue
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--verify',action='store_true');args=p.parse_args();before=sha(E/'menu-1.webp');im,products,manifest,catalogue=build()
 if not args.verify:
  (A/'products').mkdir(parents=True,exist_ok=True);shutil.copyfile(E/'menu-1.webp',A/'menu-1.webp')
  for r in manifest:
   c=r['crop'];out=ROOT/r['output'];tmp=out.with_suffix('.webp.tmp');im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).save(tmp,format='WEBP',lossless=True,method=6,exact=True);tmp.replace(out)
  for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():(E/fn).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
 for fn,value in {'catalogue.json':catalogue,'products-manifest.json':manifest}.items():assert json.loads((E/fn).read_text())==value
 for r in manifest:
  c=r['crop'];expected=im.crop((c['x'],c['y'],c['x']+c['width'],c['y']+c['height'])).convert('RGBA').tobytes()
  with Image.open(ROOT/r['output']) as actual:assert actual.size==(c['width'],c['height']) and actual.convert('RGBA').tobytes()==expected
 assert sha(E/'menu-1.webp')==sha(A/'menu-1.webp')==before
 print(json.dumps(dict(verified=len(products),originalImages=1,originalsUnchanged=True)))
if __name__=='__main__':main()
