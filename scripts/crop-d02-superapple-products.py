#!/usr/bin/env python3
"""Reproduce the formal D02 SuperAppleMan menu and exact product-image crops.

The earlier announcement only verifies booth facts. Pair pricing and the 100
gift tier are recorded as written rather than filling in unstated rules.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/"evidence/d02-superapple-menu"
ASSETS=ROOT/"dist/assets/d02-superapple-menu"
ROWS=[]


def add(page,key,name,category,price,box,characters=(),unit="",note="",acquisition="sale",**extra):
    ROWS.append(dict(id=f"d02-apple-{key}",name=name,category=category,price=price,
                     characters=list(characters),unit=unit,note=note,acquisition=acquisition,
                     sourceImage=page,imageStatus="original-crop",box=list(box),**extra))


for i,box in enumerate([(83,429,253,301),(401,426,283,310),(743,401,254,316)],1):
    add(1,f"soft-charm-{i}",f"软胶挂件·图示款{i}","挂件",25,box,unit="个",note="5×5cm；原帖此处未标文字角色名，按左至右编号，不猜填角色。")
for i,box in enumerate([(60,986,458,297),(568,1007,465,277)],1):
    add(1,f"magnetic-pair-{i}",f"磁吸对挂·图示第{i}组","挂件",None,box,
        note="5×5cm。原图每组画出两个人物，却标30一个；30是单只还是整对价格未说明，未推定两件合售或拆售。原数值保留，不计入确定预算。此处也未标角色名。",
        rawPrice=30,priceLabel="30/个（原帖；单只或整对待确认）")
add(2,"plush-10cm","毛绒娃娃·10cm图示款","毛绒",60,(180,203,266,238),unit="个",note="10cm；该娃娃处未写角色名，保留原图款式与尺寸。")
add(2,"plush-15cm","毛绒娃娃·15cm图示熊耳款","毛绒",90,(667,187,289,267),unit="个",note="15cm；该娃娃处未写角色名，保留原图款式与尺寸。")
add(2,"acrylic-burnice","压克力挂件·柏妮思款","挂件",30,(38,630,234,215),["柏妮思"],"个","5×5cm；角色名按原图文字。")
add(2,"acrylic-zhao","压克力挂件·照款","挂件",30,(317,630,195,229),["照"],"个","5×5cm；原帖名字写作照，未补全其他名字。")
add(2,"soft-miyabi","软胶挂件·雅款","挂件",25,(814,875,186,332),["星见雅"],"个","5×8cm；原帖角色文字为雅。")
add(2,"sunbringer-card-pack","印压小卡·大中小挽昼","卡片",10,(26,1243,579,222),["挽昼"],"包","6cm；原帖按包标价并展示三种图案，未逐张标价，也未明确一包的张数及配比。")
add(3,"lenticular-fiona","光栅吧唧·菲欧妮款","徽章",15,(102,63,354,353),["菲欧妮"],"个","6×6cm；图示带多层轮廓，为原帖光栅效果展示，未拆成不同图案。")
add(3,"acrylic-remiel","压克力挂件·蕾米埃尔款","挂件",25,(671,408,316,279),["蕾米埃尔"],"个","6×6cm。")
add(3,"angels-brick","压克力砖·妄想天使","摆件",35,(45,779,475,225),["南宫羽","爱芮","千夏"],"个","5×10cm；三人图案是一件亚克力砖，不拆成三件。")
add(3,"memo-addon","便条·加购","纸品",5,(415,1104,280,285),note="原图在100满赠区旁写加购便条5¥；此条目记录加购方式。便条尺寸、张数及具体加购前提未写。",purchaseCondition="加购")
add(3,"bag-addon","袋子·加购","生活用品",1,(762,1080,244,328),note="原图在100满赠区旁写袋子1¥；此条目记录该单独价格。袋子尺寸、材质及购买前提未写。",purchaseCondition="加购/购买前提待核")
add(3,"gift-100","100满赠·领取规则待核","活动",None,(415,1080,591,328),
    note="原图圈出100满赠，旁边展示便条和袋子，并另写加购便条5¥、袋子1¥。未说明满100同时赠两样还是择一，也没写能否累计；只记录已公布的档位和相关示意，不保证某种赠品组合。100是满赠门槛，不是商品售价。",acquisition="gift")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build():
    originals={}
    for n in range(1,4):
        with Image.open(EVIDENCE/f"menu-{n}.webp") as im:
            im.load();assert im.format=="WEBP";originals[n]=im.copy()
    products,manifest=[],[]
    for row in ROWS:
        x,y,w,h=row["box"];im=originals[row["sourceImage"]]
        assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height,row["id"]
        p={k:v for k,v in row.items() if k!="box"}
        poster=f"assets/d02-superapple-menu/menu-{row['sourceImage']}.webp"
        src=f"assets/d02-superapple-menu/products/{row['id']}.webp"
        p["image"]=dict(src=src,alt=f"{row['name']}（原帖局部）",sourceWidth=w,sourceHeight=h,sourcePoster=poster)
        products.append(p)
        manifest.append(dict(productId=row["id"],source=f"evidence/d02-superapple-menu/menu-{row['sourceImage']}.webp",sourcePoster=poster,
                             sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),
                             output=f"dist/{src}",dimensions=dict(width=w,height=h)))
    assert len(products)==len({p['id'] for p in products})==17
    source=json.loads((EVIDENCE/"source.json").read_text())
    prior=json.loads((ROOT/"evidence/d02-superapple/source.json").read_text())
    catalogue=dict(
        boothFacts=dict(number="D02",zone="D",name="那个S什么N的",event="绝区零 2026 FES",dates=["2026-11-27","2026-11-28","2026-11-29"],attendance="正式菜单正文确认27-29本人都在",
                        creator=dict(name=source["author"],xhsId=source["xhsId"],profileUrl="https://www.xiaohongshu.com/user/profile/64ac0c75000000000b01600b",verifiedAt=source["profileVerifiedAt"]),
                        collaborators=[dict(name="Seseren",xhsId="",note="预告正文明确合摊，本批未核实其小红书号")],
                        sourceUrl=source["url"],sourceImageCount=3,additionalSourceUrls=[prior["url"]],
                        note="摊位号、正式摊名及合摊关系来自先前官宣正文；本批商品以当前正式菜单为准，不将预告重复建商品。日期按2026 FES活动及11月菜单语境对应，正文明确27-29日本人都在。"),
        products=products,
        unreadable=[
            dict(sourceImage=1,field="磁吸对挂计价单位",note="图示成对，但原帖写30一个，单只/整对价格不明确；price为空、priceLabel保留原文。"),
            dict(sourceImage=1,field="软胶/磁吸款角色",note="未标文字角色名，形象简化，保留图示编号。"),
            dict(sourceImage=2,field="毛绒娃娃角色名",note="娃娃处未标名字；保留尺寸与图示区分，不由外观猜填。"),
            dict(sourceImage=2,field="印压小卡包内数量",note="只标10一包、6cm，未给张数和图案配比。"),
            dict(sourceImage=3,field="100满赠规则",note="未说明便条与袋子是同时赠还是择一，以及是否叠加；只保留活动档位与图示。")
        ],
        counts=dict(originalImages=3,products=17,saleProducts=16,giftProducts=1,priceUnitUnconfirmed=2),
        extractionNote="所有商品图片均为保存原帖的真实裁图。未识别的角色、包装数量与满赠条件不猜填。对挂的原始计价单位不明确，因此未计入确定预算。",checkedAt="2026-11-25")
    return originals,products,manifest,catalogue


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--verify",action="store_true");args=parser.parse_args()
    before={n:sha(EVIDENCE/f"menu-{n}.webp") for n in range(1,4)}
    originals,products,manifest,catalogue=build()
    if not args.verify:
        (ASSETS/"products").mkdir(parents=True,exist_ok=True)
        for n in range(1,4):shutil.copyfile(EVIDENCE/f"menu-{n}.webp",ASSETS/f"menu-{n}.webp")
        for row,record in zip(ROWS,manifest):
            x,y,w,h=row["box"];region=originals[row["sourceImage"]].crop((x,y,x+w,y+h))
            out=ROOT/record["output"];temp=out.with_suffix(".webp.tmp")
            region.save(temp,format="WEBP",lossless=True,method=6,exact=True);temp.replace(out)
        for filename,value in {"catalogue.json":catalogue,"products-manifest.json":manifest}.items():
            (EVIDENCE/filename).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for filename,value in {"catalogue.json":catalogue,"products-manifest.json":manifest}.items():
        assert json.loads((EVIDENCE/filename).read_text())==value,filename
    assert {p.name for p in (ASSETS/"products").glob("*.webp")}=={f"{p['id']}.webp" for p in products}
    for row,record in zip(ROWS,manifest):
        x,y,w,h=row["box"];expected=originals[row["sourceImage"]].crop((x,y,x+w,y+h)).convert("RGBA").tobytes()
        with Image.open(ROOT/record["output"]) as actual:
            assert actual.size==(w,h) and actual.convert("RGBA").tobytes()==expected,row["id"]
    for n,value in before.items():assert sha(EVIDENCE/f"menu-{n}.webp")==sha(ASSETS/f"menu-{n}.webp")==value
    print(json.dumps(dict(verified=len(products),originalImages=3,originalsUnchanged=True,totalBytes=sum((ROOT/r['output']).stat().st_size for r in manifest)),ensure_ascii=False))


if __name__=="__main__":main()
