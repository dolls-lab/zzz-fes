#!/usr/bin/env python3
"""Reproduce A05 YUYA's catalogue and real lossless crops; run with --verify to check.

Coordinates were manually reviewed against the seven saved announcement images.
No synthesis, repainting, or reconstruction of obscured product artwork is used.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence/a05-yuya"
ASSETS = ROOT / "dist/assets/a05-yuya"
ANGELS = ["爱芮", "千夏", "南宫羽"]
ROWS = []


def add(page,key,name,category,price,box,characters=(),unit="",note="",acquisition="sale"):
    ROWS.append(dict(id=f"a05-yuya-p{page}-{key}",name=name,category=category,
                     acquisition=acquisition,characters=list(characters),price=price,
                     unit=unit,note=note,sourceImage=page,box=list(box)))


# Page 2 is the updated gift-rules image in the currently visible note.
add(2,"gift-bag","妄想天使塑料手提袋·满赠","生活用品",None,(89,198,306,458),ANGELS,
    note="当前更新菜单：消费满 25 元赠，23×33cm；25 元为消费门槛，不是袋子售价。",acquisition="gift")
add(2,"stamp-service","妄想天使超大印章·购买后可盖","印章",None,(615,349,349,479),ANGELS,
    note="当前更新菜单：购买任意制品可盖 9×12cm 印章。是盖章服务，不是赠送印章本体；是否需自备承印物未说明。",acquisition="gift")
add(2,"gift-sketch","自选神秘签绘·满赠","签绘",None,(85,803,260,253),
    note="二编更新菜单门槛为满 98 元赠，每日提供 20 份、数量有限。98 元为消费门槛，不是单售价。原帖仅展示问号占位图，没有签绘实物图片或角色清单；此裁图原样保留占位示意。",acquisition="gift")
add(2,"follow-origami","铃妹＆妄想天使·东西南北折纸","纸品",None,(516,1089,485,266),["铃",*ANGELS],"张",
    "关注赠一张；原帖展示展开/成品相关图示，未拆为两种独立赠品。",acquisition="gift")
for i,(char,box) in enumerate([("爱芮",(29,118,363,411)),("千夏",(371,116,333,337)),("南宫羽",(650,119,397,410))],1):
    add(3,f"board-{i}",f"妄想天使亚克力双闪色纸·{char}款","色纸",20,box,[char],"张","14×14cm；三款全收优惠 50 元。原帖陈列略有交叠，裁图保留实际可见部分。")
add(3,"board-set","妄想天使亚克力双闪色纸·三款全收","色纸",50,(29,115,1019,416),ANGELS,"套","原帖我全都要价格 50 元；含图示三款，单张价格 20 元。")
for i,(char,box) in enumerate([("爱芮",(301,837,235,237)),("千夏",(540,840,235,236)),("南宫羽",(777,837,236,238))],1):
    add(3,f"badge-{i}",f"妄想天使双闪徽章·{char}款","徽章",10,box,[char],"个","65mm；三款全收优惠 25 元。")
add(3,"badge-set","妄想天使双闪徽章·三款全收","徽章",25,(301,837,712,239),ANGELS,"套","65mm；原帖我全都要价格 25 元，单个 10 元。")
add(4,"transfer-sheet-1","妄想日常系列转印贴·图示左款","贴纸",15,(50,125,327,460),ANGELS,"张","两张图示为不同图案，每张 15 元；本条目为原图左侧。")
add(4,"transfer-sheet-2","妄想日常系列转印贴·图示右款","贴纸",15,(360,74,380,545),ANGELS,"张","两张图示为不同图案，每张 15 元；本条目为原图右侧。")
for i,(char,box) in enumerate([("爱芮",(348,747,232,296)),("千夏",(580,748,219,290)),("南宫羽",(804,749,253,290))],1):
    add(4,f"thick-stand-{i}",f"彩窗亚克力厚立牌·{char}款","摆件",12,box,[char],"个","6cm。")
add(4,"free-square-sticker","南宫羽似乎有些触动·方贴纸","贴纸",0,(109,1124,239,241),["南宫羽"],
    note="原帖明确写这个是无料；未另列领取条件或限量规则。",acquisition="free")
add(5,"lowell-brothers","洛威尔兄弟（幼年）立牌","摆件",22,(96,139,342,442),["赛维里安","赛斯"],"个",
    "10cm；原帖展示组合成品、拆分人物和底座，作为同一件立牌保留，不拆售人物或底座。")
add(5,"slender-shadow-buckle","瘦长邦影皮革收纳扣","生活用品",18,(565,646,492,266),["瘦长邦影"],"个",
    "原帖多只实物和正反图案共同展示，同一名称下未标不同款式，保留为一个商品条目。")
add(5,"fabric-charm-1","克拉蕾充棉织唛挂件","挂件",5,(93,941,279,266),["克拉蕾"],"个","6cm；名称按原图标题转录。")
add(5,"fabric-charm-2","洛克茜充棉织唛挂件","挂件",5,(395,941,202,266),["洛克茜"],"个","6cm；名称按原图标题转录。")
add(6,"lucky-omamori","菲欧妮好运刺绣御守","挂件",30,(647,92,285,386),["菲欧妮"],"个",
    "原帖左侧为正反面示意，右侧为实物；本图取原帖实物展示，不拆成两款。")
add(6,"anby-charm","安比彩窗亚克力双面滴胶挂件","挂件",10,(95,563,190,334),["安比"],"个","6cm。")
add(6,"anby-magnet","安比彩窗亚克力滴胶冰箱贴","生活用品",8,(306,619,191,276),["安比"],"个")
for i,(char,box) in enumerate([("千夏",(75,915,248,291)),("爱芮",(373,915,249,290)),("南宫羽",(673,913,248,290))],1):
    add(6,f"shaker-charm-{i}",f"仿吸塑亚克力摇摇乐挂件·{char}款","挂件",26,box,[char],"个","原帖标注往期余量；实时库存未确认。")
for i,(char,box) in enumerate([("千夏",(208,135,221,224)),("爱芮",(76,327,217,221)),("南宫羽",(334,334,224,221))],1):
    add(7,f"cotton-paper-magnet-{i}",f"棉纸冰箱贴·{char}款","生活用品",10,box,[char],"个","往期余量；三款全收优惠 25 元。")
add(7,"cotton-paper-magnet-set","棉纸冰箱贴·妄想天使三款全收","生活用品",25,(75,134,485,422),ANGELS,"套","往期余量；原帖我全都要 25 元/套，单个 10 元。")
add(7,"belle-gold-card","铃·触感膜烫金方卡","卡片",5,(663,569,350,354),["铃"],"张","10cm；原帖标注往期余量。")
add(7,"obol-sticker-set","奥波勒斯小队 PVC 贴纸·10枚入","贴纸",8,(90,869,442,428),["奥波勒斯小队"],"套",
    "往期余量；原帖明确 10 枚入，展示五种图案，但未逐款列明数量分配，不拆成单枚售卖。")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build():
    originals = {}
    for n in range(1,8):
        with Image.open(EVIDENCE/f"menu-{n}.webp") as im:
            im.load()
            assert im.format == "WEBP"
            originals[n] = im.copy()
    products, manifest = [], []
    for row in ROWS:
        x,y,w,h = row["box"]
        im = originals[row["sourceImage"]]
        assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height, row["id"]
        p = {k:v for k,v in row.items() if k != "box"}
        p["imageStatus"] = "placeholder" if row["id"] == "a05-yuya-p2-gift-sketch" else "original-crop"
        poster = f"assets/a05-yuya/menu-{row['sourceImage']}.webp"
        src = f"assets/a05-yuya/products/{row['id']}.webp"
        p["image"] = dict(src=src,alt=f"{row['name']}（{'原帖问号示意，非实物' if p['imageStatus']=='placeholder' else '原帖局部'}）",sourceWidth=w,sourceHeight=h,sourcePoster=poster)
        products.append(p)
        manifest.append(dict(productId=row["id"],source=f"evidence/a05-yuya/menu-{row['sourceImage']}.webp",sourcePoster=poster,
                             sourceDimensions=dict(width=im.width,height=im.height),crop=dict(x=x,y=y,width=w,height=h),
                             output=f"dist/{src}",dimensions=dict(width=w,height=h)))
    assert len(products) == len({p['id'] for p in products}) == 34
    source = json.loads((EVIDENCE/"source.json").read_text())
    catalogue = dict(
        boothFacts=dict(number="A05",zone="A",name="YUYA🐟",formalBoothName="",coverTitle="请支持妄想天使",event="绝区零 2026 FES",venue="杭州大会展中心",dates=[],
                        creator=dict(name=source["author"],xhsId=source.get("xhsId",""),profileUrl="https://www.xiaohongshu.com/user/profile/6119380700000000200296d5",verifiedAt="2026-11-25"),
                        sourceUrl=source["url"],sourceImageCount=7,
                        note="A05 和杭州大会展中心均由封面标注。封面请支持妄想天使未明确标为正式摊名，展示名暂用账号；创作者ID印刷末字未可靠辨清。正文说暂定菜单、后续可能小改，二编更新满赠及上调签绘金额。"),
        products=products,
        giftRules=dict(sourceImage=2,version="当前原帖二编后的满赠须知",rules=[
            dict(condition="消费满25元",reward="23×33cm塑料手提袋"),
            dict(condition="购买任意",reward="可盖9×12cm印章，不是赠印章本体"),
            dict(condition="消费满98元",reward="自选神秘签绘",limit="每日20份"),
            dict(condition="关注",reward="铃妹＆妄想天使东西南北折纸一张")
        ]),
        unreadable=[
            dict(sourceImage=1,field="正式摊位名",note="只可确认账号、A05及封面宣传标题；未明确出现摊位名称字段。"),
            dict(sourceImage=1,field="印刷创作者ID末字",note="可读 YUYA鱼，末字未可靠确认；不替代已核实的小红书用户名。"),
            dict(sourceImage=2,field="神秘签绘实物与角色",note="原帖仅展示问号示意；未补绘、未推定款式。"),
            dict(sourceImage=2,field="赠品叠加及盖章承印物",note="未说明各门槛是否叠加，以及是否需自带纸张。")
        ],
        counts=dict(originalImages=7,products=len(products),saleProducts=sum(p["acquisition"]=="sale" for p in products),giftProducts=sum(p["acquisition"]=="gift" for p in products),freeProducts=sum(p["acquisition"]=="free" for p in products)),
        extractionNote="按原帖单件、套组优惠和赠品条件分别建条目。所有小图均为本地原帖精确裁图；神秘签绘只有原帖问号示意，已明确标注。",checkedAt="2026-11-25")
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
    assert {p.name for p in (ASSETS/"products").glob("*.webp")} == {f"{p['id']}.webp" for p in products}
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
