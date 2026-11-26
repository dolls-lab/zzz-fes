#!/usr/bin/env python3
"""Create/verify B02 谙虞's exact original-image crops and source-led catalogue.

Images 2/5/6/7 are close-ups, not additional merchandise. Local page order differs
from the prose page numbering; all references below use saved menu-N.webp names.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence/b02-anyu"
ASSETS = ROOT / "dist/assets/b02-anyu"
PAIR = ["哲", "铃"]
ROWS = []


def add(page,key,name,category,raw_price,box,characters=(),note="",acquisition="sale",price_page=None,image_status="original-crop"):
    ROWS.append(dict(id=f"b02-anyu-{key}",name=name,category=category,acquisition=acquisition,
                     characters=list(characters),price=raw_price,rawPrice=raw_price,
                     priceLabel="",
                     priceCurrency="CNY" if raw_price is not None else "",
                     unit="套" if key in ["video-shop-set", "food-pair"] else "",note="" if raw_price is not None else note,
                     sourceImage=page,priceSourceImage=price_page or page,imageStatus=image_status,box=list(box)))


add(1,"video-shop-wise","录像店一日·哲款","摆件",28,(128,76,234,341),["哲"],"原图展示人物与底座组合立牌造型；具体尺寸、材质未标。")
add(1,"video-shop-belle","录像店一日·铃款","摆件",28,(362,84,236,360),["铃"],"原图展示人物与底座组合立牌造型；具体尺寸、材质未标。")
add(1,"video-shop-set","录像店一日·兄妹 set","套装",52,(651,127,365,377),PAIR,"原帖兄妹 set 单独定价；图示两个人物及底座包装，作为套组保留。")
add(1,"school-belle","入学放送·铃款","其他",16,(479,603,257,272),["铃"],"菜单明确哲 or 铃分款；未标具体品类、材质、尺寸，不根据白边外形推定为贴纸或亚克力。")
add(1,"school-wise","入学放送·哲款","其他",16,(746,602,264,273),["哲"],"菜单明确哲 or 铃分款；未标具体品类、材质、尺寸，不根据白边外形推定为贴纸或亚克力。")
for i,(label,box) in enumerate([("录像店",(133,616,269,179)),("云岿山",(133,819,269,179)),("夏日",(134,1025,269,176))],1):
    add(1,f"photo-{i}",f"来合照吧·{label}款","其他",10,box,PAIR,"原帖三种主题用 or 分隔，作为三个图案款；具体品类、材质、尺寸未标。")
add(1,"shining-proxies","闪耀绳匠·哲＆铃","其他",20,(487,967,329,247),PAIR,"原帖展示有孔卡形图案，未写具体品类、材质或尺寸，不推定配件内容。")
add(7,"toast-plate","日常存档·吐司餐盘","生活用品",40,(92,47,1080,1001),PAIR,"使用原帖餐盘实拍作产品图；定价见 menu-3，同款实拍不重复建商品。",price_page=3)
add(5,"magnetic-lightbox","日常存档·磁吸灯箱","生活用品",28,(53,10,529,369),PAIR,"使用原帖灯箱实拍作产品图；定价见 menu-3，同款实拍不重复建商品。",price_page=3)
add(6,"food-pair","美食不可辜负·兄妹 set","套装",12,(23,25,685,325),PAIR,"原帖两件圆形制品作为兄妹 set 标价，未分别定价；不拆成两份售卖。照片可见圆形软面外观，未明示具体品类。定价见 menu-3。",price_page=3)
add(2,"burger-proxies","美味堡饱·哲＆铃","其他",24,(149,88,762,753),PAIR,"汉堡造型层叠绒面实物；原帖未明确用途、尺寸或品类，不推定为包、冰箱贴或摆件。定价见 menu-3。",price_page=3)
add(3,"green-apple-roxy","青苹果·洛克茜挂件","挂件",15,(642,930,227,381),["洛克茜"],"原帖明确称挂件，材质和尺寸未标；价签在展示图右边略有遮挡，保留原样。")
add(4,"gift-bangboo-draw","邦布邮票盲抽·25档满赠","活动",None,(39,102,561,329),["邦布"],
    "合摊满赠图：25 档位，邦布邮票盲抽，可叠加。原图展示多款，不代表可自选；未写每次张数、随机分布或各档位通用叠加规则。档位数字不是商品售价。",acquisition="gift")
add(4,"gift-clear-card","蚂蚁线透卡·68档满赠","卡片",None,(539,354,534,301),PAIR,
    "合摊满赠图：68 档位，蚂蚁线透卡。图示为折立展示，原帖未将图中部分拆成不同赠品。档位数字不是商品售价。",acquisition="gift")
add(4,"gift-a3-poster","A3海报·128档满赠","海报",None,(42,393,722,961),PAIR,
    "合摊满赠图：128 档位，A3 海报。海报部分被其他赠品示意叠住，裁图保留原帖可见内容，不补绘遮挡部分。档位数字不是商品售价。",acquisition="gift")
add(4,"gift-sketch","签绘·188档满赠","签绘",None,(537,955,322,324),
    note="合摊满赠图：188 档位，签绘。原帖仅问号示意，没有公开签绘实物、角色或样式，已公开样式待补；此裁图是占位示意，不能当成商品实物图。档位数字不是商品售价。",acquisition="gift",image_status="placeholder")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build():
    originals={}
    for n in range(1,8):
        with Image.open(EVIDENCE/f"menu-{n}.webp") as im:
            im.load()
            assert im.format=="WEBP"
            originals[n]=im.copy()
    products,manifest=[],[]
    for row in ROWS:
        x,y,w,h=row["box"]
        im=originals[row["sourceImage"]]
        assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height,row["id"]
        p={k:v for k,v in row.items() if k!="box"}
        poster=f"assets/b02-anyu/menu-{row['sourceImage']}.webp"
        src=f"assets/b02-anyu/products/{row['id']}.webp"
        p["image"]=dict(src=src,alt=f"{row['name']}（{'原帖问号示意，非实物' if row['imageStatus']=='placeholder' else '原帖局部'}）",sourceWidth=w,sourceHeight=h,sourcePoster=poster)
        p["evidenceImages"]=sorted({row["sourceImage"],row["priceSourceImage"]})
        products.append(p)
        manifest.append(dict(productId=row["id"],source=f"evidence/b02-anyu/menu-{row['sourceImage']}.webp",sourcePoster=poster,
                             sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),
                             output=f"dist/{src}",dimensions=dict(width=w,height=h)))
    assert len(products)==len({p['id'] for p in products})==18
    source=json.loads((EVIDENCE/"source.json").read_text())
    catalogue=dict(
        boothFacts=dict(number="B02",zone="B",name="转学生背后身份竟是！",event="绝区零 2026 FES",dates=[],
                        creator=dict(name=source["author"],xhsId=source.get("xhsId",""),profileUrl="https://www.xiaohongshu.com/user/profile/5fc97e5900000000010095e2",verifiedAt=source.get("profileVerifiedAt","2026-11-25")),
                        collaborators=[dict(name=n,xhsId="") for n in ["¹今日份『%#b&■』時間。。","德黑兰潜水灵芝","深海骨尾魚-","西红柿酱","雪饼不是仙贝","鱼芝士"]],
                        sourceUrl=source["url"],sourceImageCount=7,note="摊位名由正文及菜单明确；本批只覆盖谙虞个人制品和合摊满赠，不代表其他合摊作者的全部商品。下载文件的实际顺序与正文页码不同，sourceImage 引用本地文件。"),
        products=products,
        unreadable=[
            dict(sourceImage=1,field="部分商品品类",note="入学放送、来合照吧、闪耀绳匠仅列系列与款式，未明确材质/品类；保留其他分类。"),
            dict(sourceImage=3,field="美味堡饱和美食不可辜负的用途",note="实拍可见外形，未明示具体用途、材质和尺寸，不猜成包或徽章。"),
            dict(sourceImage=4,field="签绘样式",note="只公布问号示意，imageStatus 为 placeholder，不冒充商品实物图。"),
            dict(sourceImage=4,field="满赠叠加规则",note="只在25档邦布邮票盲抽后明确可叠加，未扩大到其他档位。")
        ],
        counts=dict(originalImages=7,products=18,saleProducts=14,giftProducts=4,actualProductCrops=17,placeholderCrops=1),
        extractionNote="单人款、合售套组和随机活动保留原规则；四张实拍与菜单同款合并去重，签绘只保留已明确标注的原帖问号示意。",checkedAt="2026-11-25")
    return originals,products,manifest,catalogue


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify",action="store_true")
    args=parser.parse_args()
    before={n:sha(EVIDENCE/f"menu-{n}.webp") for n in range(1,8)}
    originals,products,manifest,catalogue=build()
    if not args.verify:
        (ASSETS/"products").mkdir(parents=True,exist_ok=True)
        for n in range(1,8):
            shutil.copyfile(EVIDENCE/f"menu-{n}.webp",ASSETS/f"menu-{n}.webp")
        for row,record in zip(ROWS,manifest):
            x,y,w,h=row["box"]
            region=originals[row["sourceImage"]].crop((x,y,x+w,y+h))
            out=ROOT/record["output"]
            temp=out.with_suffix(".webp.tmp")
            region.save(temp,format="WEBP",lossless=True,method=6,exact=True)
            temp.replace(out)
        for filename,value in {"catalogue.json":catalogue,"products-manifest.json":manifest}.items():
            (EVIDENCE/filename).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for filename,value in {"catalogue.json":catalogue,"products-manifest.json":manifest}.items():
        assert json.loads((EVIDENCE/filename).read_text())==value,filename
    assert {p.name for p in (ASSETS/"products").glob("*.webp")}=={f"{p['id']}.webp" for p in products}
    for row,record in zip(ROWS,manifest):
        x,y,w,h=row["box"]
        expected=originals[row["sourceImage"]].crop((x,y,x+w,y+h)).convert("RGBA").tobytes()
        with Image.open(ROOT/record["output"]) as actual:
            assert actual.size==(w,h) and actual.convert("RGBA").tobytes()==expected,row["id"]
    for n,value in before.items():
        assert sha(EVIDENCE/f"menu-{n}.webp")==sha(ASSETS/f"menu-{n}.webp")==value
    print(json.dumps(dict(verified=len(products),originalImages=7,originalsUnchanged=True,totalBytes=sum((ROOT/r['output']).stat().st_size for r in manifest)),ensure_ascii=False))


if __name__=="__main__":
    main()
