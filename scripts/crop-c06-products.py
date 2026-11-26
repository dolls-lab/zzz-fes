#!/usr/bin/env python3
"""Reproduce C06's reviewed catalogue and exact, lossless original-image crops.

Run from any directory: python3 scripts/crop-c06-products.py [--verify]
Originals are evidence/c06/menu-1.webp ... menu-16.webp; no generated artwork.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence/c06"
ASSETS = ROOT / "dist/assets/c06"
ROWS = []
PAIR = ["耀嘉音", "伊芙琳"]
ANGELS = ["爱芮", "千夏", "南宫羽"]


def add(page, key, name, category, price, box, characters=(), unit="", note="", acquisition="sale"):
    ROWS.append(dict(id=f"c06-p{page}-{key}", name=name, category=category,
                     acquisition=acquisition, characters=list(characters), price=price,
                     unit=unit, note=note, sourceImage=page, box=list(box)))


add(2,"diffraction-pair","哲铃衍射卡·一对","卡片",168,(124,38,760,565),["哲","铃"],"对","原图为一对销售；宣传语为看舞台有奇效。")
for i, (x,y,w,h) in enumerate([(118,763,270,272),(397,763,262,270),(669,763,267,270),(118,1044,270,263),(398,1044,260,263),(669,1044,267,263)],1):
    chars = PAIR if i == 4 else (["伊芙琳"] if i == 5 else (["耀嘉音"] if i == 6 else []))
    add(2,f"shikishi-{i}",f"手绘签绘·图示款{i}","签绘",360,(x,y,w,h),chars,note="预制签绘，可现场挑选后 to 签；总量有限、每日可能限量。此为原帖展示款，实时库存未确认。"+("原帖价签遮挡右下局部，保留原样。" if i == 6 else ""))
add(3,"gacha-single","贝果计划！亚克力扭蛋·单抽","挂件",6,(67,910,965,1201),unit="发",note="4.5cm 实色板亚克力挂件；随机抽取，六款展示图不代表可以自选。")
add(3,"gacha-box","贝果计划！亚克力扭蛋·端盒","挂件",36,(67,910,965,1201),unit="端盒",note="4.5cm 实色板亚克力挂件；原图标 36 元端盒，具体装盒及重复规则未另写。")
add(4,"tissue-box","超级大红爆爆爆！皮质抽纸盒","生活用品",29,(125,101,855,579),note="195×115×130mm，PVC 软皮。")
add(5,"blanket","乐队PA挽昼毛毯","生活用品",37,(163,947,783,984),note="1×0.7m，单层法兰绒毛毯。")
add(5,"silver-postcard","乐队PA挽昼·触感银明信片","明信片",8,(335,1903,416,518),note="14×10cm，双面。")
add(6,"mini-album","乐队PA挽昼 mini 专辑","套装",26,(213,75,727,1096),note="12×12cm；图示为覆镭射膜亚克力光盘和初代挽昼背卡；不推定为可播放唱片。")
add(7,"accordion-folder","法厄同 A4 风琴包","生活用品",28,(17,985,856,715),["哲","铃"],note="8 层，可装文件、试卷、谷子等；原图清仓价 28 元，划线价 35 元。")
add(7,"investigation-board","新艾利都刑侦档案·反光色纸","色纸",25,(66,1768,478,705),note="亚克力双闪色纸，21×14cm；右侧小图为反光效果大致模拟，未另建商品。")
add(8,"monsoon-board","季候风·双闪亚克力色纸","色纸",24,(404,56,641,442),PAIR,note="21×14cm，拉丝银葱。")
add(8,"monsoon-badge","季候风·双闪吧唧","徽章",16,(742,530,296,304),PAIR,note="75mm，拉丝银葱。")
badge_names = ["法厄同款","简·杜款","图示银发款（角色待确认）","星见雅款","浅羽悠真款"]
badge_chars = [["哲","铃"],["简·杜"],[],["星见雅"],["浅羽悠真"]]
for i, (label, chars, box) in enumerate(zip(badge_names,badge_chars,[(53,916,314,321),(385,916,314,321),(715,917,317,320),(53,1237,315,319),(386,1241,312,321)]),1):
    add(8,f"suit-badge-{i}",f"西装派对·双闪吧唧·{label}","徽章",16,box,chars,note="75mm，素面镭射。角色按原图可确认部分填写；未确认角色保留图示款。")
for i, (label, chars, box) in enumerate([("星见雅款",["星见雅"],(732,1618,250,258)),("浅羽悠真款",["浅羽悠真"],(545,1798,252,260)),("简·杜款",["简·杜"],(798,1840,252,263))],1):
    add(8,f"suit-charm-{i}",f"西装派对·彩窗挂件·{label}","挂件",15,box,chars,note="裁图聚焦挂件板体；连接链和其他挂件在原图中交叠，完整陈列可查看来源图。")
add(8,"suit-card-pair","西装派对·逆向方卡·天琴组款","卡片",5,(68,1628,253,260),PAIR)
add(8,"suit-card-miyabi","西装派对·逆向方卡·星见雅款","卡片",5,(68,1902,253,260),["星见雅"])
add(9,"angels-board","ANGELS! 色纸","色纸",12,(174,923,418,527),ANGELS)
add(9,"angels-acrylic-coaster","ANGELS! 亚克力杯垫","生活用品",15,(576,983,258,257),ANGELS)
add(9,"angels-postcard","ANGELS! 明信片","明信片",6,(608,1233,322,416),ANGELS)
add(9,"angels-card","ANGELS! 小卡","卡片",3,(439,1416,201,270),ANGELS)
for i, (char,box) in enumerate([("南宫羽",(119,1763,217,300)),("千夏",(299,1764,212,298)),("爱芮",(479,1763,215,300))],1):
    add(9,f"heart-fan-{i}",f"爱心小王扇·{char}款","生活用品",8,box,[char],"把","原帖三把扇面相邻重叠，裁图保留各自可见部分。")
add(9,"towel-set","小毛巾·套组","生活用品",10,(430,2109,602,190),ANGELS,"套","原图标 10 元/套并展示三幅图案；套内数量未另列文字。")
for i, (char,box) in enumerate([("南宫羽",(431,2110,191,188)),("千夏",(628,2110,190,188)),("爱芮",(838,2110,191,188))],1):
    add(9,f"ceramic-coaster-{i}",f"陶瓷杯垫·{char}款","生活用品",10,box,[char],"个","与小毛巾共用原帖图案展示，材质以本品名称为准。")
for i, (char,box) in enumerate([("千夏",(56,2446,280,212)),("爱芮",(340,2442,284,218)),("南宫羽",(618,2434,281,216))],1):
    add(9,f"coin-purse-{i}",f"挂脖零钱包·{char}款","生活用品",22,box,[char],"把","原图单位写作把；裁图聚焦包体，长挂绳可查看来源图。")
add(10,"sunna-bag","SUNNA 杜邦袋","生活用品",36,(90,963,582,438),["千夏"],"个","尺寸标 32×40，未标单位；原帖两幅袋图未写正反面或独立款式，不拆成两个可单买款。")
add(10,"stamp-set","四联印章","印章",25,(42,1409,387,386),["千夏"],"套")
add(10,"felt-set","毛毡垫·套组","生活用品",18,(685,1301,365,365),["千夏"],"套")
add(10,"animal-left","小动物厚立·左图双人款","摆件",12,(92,1807,415,325),note="原图左下系列标题的第二字待确认，暂用位置和图示区分；完整标题见来源图。")
add(10,"animal-lyra","天琴组小动物厚立","摆件",12,(622,1812,410,320),PAIR)
for i, (char,box) in enumerate([("千夏",(0,51,347,226)),("爱芮",(368,53,344,224)),("南宫羽",(733,53,347,224))],1):
    add(11,f"sticker-transfer-{i}",f"贴纸＋转印贴套组·{char}款","贴纸",15,box,[char],"套","原帖按角色展示图案，套内具体张数未另列文字。")
for i, (label,chars,box) in enumerate([("千夏款",["千夏"],(17,288,145,121)),("爱芮款",["爱芮"],(174,283,152,126)),("粉黑小动物款",[],(351,292,139,117)),("南宫羽款",["南宫羽"],(515,283,141,122))],1):
    add(11,f"fridge-magnet-{i}",f"冰箱贴·{label}","生活用品",12,box,chars)
add(11,"sunna-charm","千夏图案挂件","挂件",12,(60,576,368,367),["千夏"])
add(11,"stand-nangong","厚立·南宫羽款","摆件",10,(533,594,263,248),["南宫羽"])
add(11,"stand-animal","厚立·粉黑小动物款","摆件",10,(811,582,223,259),note="原图未标该动物形态的角色名称。")
for i, (char,box) in enumerate([("艾莲",(76,1031,279,275)),("星见雅",(371,1032,280,274))],1):
    add(11,f"portrait-board-{i}",f"亚克力色纸·{char}款","色纸",22,box,[char])
for i, (char,box) in enumerate([("艾莲",(551,1338,242,238)),("星见雅",(798,1338,243,239))],1):
    add(11,f"laser-coaster-{i}",f"镭射杯垫·{char}款","生活用品",8,box,[char])
add(12,"redemption-badge","THE REDEMPTION·双闪徽章","徽章",15,(180,939,321,453),PAIR)
add(12,"redemption-postcard","THE REDEMPTION·触感银明信片","明信片",8,(542,866,446,546),PAIR,note="原图同一区域两面展示，不拆为两个独立商品。")
add(12,"redemption-board","THE REDEMPTION·色纸","色纸",16,(151,1533,394,390),PAIR)
add(12,"redemption-gem","THE REDEMPTION·宝石亚克力","摆件",15,(645,1520,279,405),PAIR)
add(13,"chill-stand","CHILL DAY·立牌","摆件",25,(34,102,451,559),PAIR)
add(13,"chill-postcard","CHILL DAY·明信片一对","明信片",10,(568,59,409,600),PAIR,"对","两个人物各自两面展示。")
add(13,"chill-card","CHILL DAY·小卡一对","卡片",5,(78,807,358,263),PAIR,"对")
add(13,"monochrome-badge","天琴组·触感膜烫色吧唧一对","徽章",30,(636,810,391,190),PAIR,"对")
add(13,"monochrome-pvc","天琴组·PVC 透卡一对","卡片",10,(621,1031,427,153),PAIR,"对")
add(13,"staff-pass","天琴组·工牌一对","生活用品",12,(673,1259,367,331),PAIR,"对")
add(13,"id-photo-set","天琴组·证件照套组","卡片",15,(78,1254,516,741),PAIR,"套","原图四张证件照排版合为一套，未单独定价。")
add(14,"stage-board","SHINING ERIDU·亚克力色纸","色纸",25,(373,1058,688,526),PAIR,note="陈列中与左上透卡略有重叠，保留原图可见内容。")
add(14,"stage-pvc","SHINING ERIDU·烫色 PVC 透卡","卡片",8,(164,964,396,314),PAIR,note="原帖展示图右下部分被前方色纸遮挡。")
add(14,"stage-postcard","SHINING ERIDU·逆向明信片","明信片",8,(23,1377,505,386),PAIR)
add(14,"stage-brick","SHINING ERIDU·亚克力砖","摆件",35,(538,1514,523,337),PAIR,note="原图展示厚度和双面图；作为一件商品保留。")
add(14,"school-holder","AFTER SCHOOL·名片夹一对","生活用品",12,(87,1980,343,355),PAIR,"对","原帖注明少量余量；实时余量待摊主确认。")
add(14,"school-postcards","AFTER SCHOOL·明信片一对","明信片",10,(509,2014,536,384),PAIR,"对")
add(14,"school-cards","AFTER SCHOOL·小卡一对","卡片",5,(61,2479,355,266),PAIR,"对")
for key,label,category,price in [("silver","触感银明信片","明信片",8),("lenticular","光栅卡","卡片",8),("board","亚克力色纸","色纸",25),("hanging","挂画","海报",45)]:
    add(14,f"white-dress-{key}",f"天琴组白衣图案·{label}",category,price,(479,2563,217,296),PAIR,note="该组四种材质共用原帖同一图案展示，原帖未提供各材质独立实物照片。")
for i,box in enumerate([(126,62,209,201),(351,64,195,205),(557,60,186,206),(749,70,207,202),(132,282,207,195),(345,263,202,206),(562,274,203,207),(776,278,197,200)],1):
    add(15,f"wood-magnet-{i}",f"天琴组木制冰箱贴·图示款{i}","生活用品",12,box,PAIR,note="原帖注明少量余量；款名按原图从左到右、从上到下编号，不推定具体主题名称。")
add(15,"water-acrylic","天琴组·水波纹亚克力","摆件",12,(131,629,317,303),PAIR)
add(15,"halloween-stand","天琴组·万圣立牌","摆件",18,(649,618,302,316),PAIR)
add(15,"coffee-card","A COFFEE APART·小卡","卡片",3,(299,1163,219,349),PAIR)
add(15,"coffee-board","A COFFEE APART·无边色纸","色纸",22,(528,1096,275,416),PAIR)
add(15,"coffee-postcard","A COFFEE APART·明信片","明信片",6,(242,1513,275,410),PAIR)
add(15,"coffee-transparent","A COFFEE APART·亚克力透卡","卡片",15,(528,1513,276,411),PAIR)
add(16,"gift-stickers","蕾米埃尔贴纸包·满赠","贴纸",None,(168,1160,789,474),["蕾米埃尔"],note="摊位购入任意制品满 52 元赠；52 元为消费门槛，并非贴纸售价。图示六枚作为贴纸包保留。",acquisition="gift")
add(16,"gift-diffraction","哲铃衍射卡·随机一款满赠","卡片",None,(125,1845,761,557),["哲","铃"],note="摊位购入任意制品满 88 元赠，哲/铃随机一款；88 元为消费门槛，并非售价。不能自选或推定两款都得。",acquisition="gift")
add(16,"gift-paperbag","天琴座白卡纸袋·满赠","生活用品",None,(127,2521,605,526),PAIR,note="摊位购入任意制品满 98 元赠；98 元为消费门槛，并非纸袋售价。是否叠加领取不同门槛赠品，原图未说明。",acquisition="gift")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build():
    originals = {}
    for n in range(1,17):
        path = EVIDENCE / f"menu-{n}.webp"
        with Image.open(path) as im:
            im.load()
            if im.format != "WEBP":
                raise ValueError(f"Unexpected format: {path}")
            originals[n] = im.copy()
    products, manifest = [], []
    for row in ROWS:
        p = {k:v for k,v in row.items() if k != "box"}
        x,y,w,h = row["box"]
        im = originals[row["sourceImage"]]
        assert x >= 0 and y >= 0 and w > 0 and h > 0 and x+w <= im.width and y+h <= im.height, row["id"]
        source = f"assets/c06/menu-{row['sourceImage']}.webp"
        src = f"assets/c06/products/{row['id']}.webp"
        p["image"] = dict(src=src, alt=f"{row['name']}（原帖局部）",sourceWidth=w,sourceHeight=h,sourcePoster=source)
        products.append(p)
        manifest.append(dict(productId=row["id"],source=f"evidence/c06/menu-{row['sourceImage']}.webp",sourcePoster=source,
                             sourceDimensions=dict(width=im.width,height=im.height),
                             crop=dict(x=x,y=y,width=w,height=h),output=f"dist/{src}",dimensions=dict(width=w,height=h)))
    assert len(products) == len({p['id'] for p in products}) == 99
    source = json.loads((EVIDENCE / "source.json").read_text())
    source.update(xhsId="26482798234",profileUrl="https://www.xiaohongshu.com/user/profile/5cde662b000000001002afb9",profileCheckedAt="2026-11-25")
    catalogue = dict(
        boothFacts=dict(number="C06",zone="C",name="AA贝果专业空洞拾遗",event="绝区零 2026 FES",attendance="正文写明三日都在",dates=[],
                        creator=dict(name="-saske-",xhsId="26482798234",profileUrl=source["profileUrl"],verifiedAt="2026-11-25"),
                        collaborators=[dict(name="电子罐头",xhsId="",note="正文明确拼摊，未核实对方小红书号")],
                        shopName="West Coast",sourceUrl=source["url"],sourceImageCount=16,
                        note="图中摊名和摊位号反复明确出现；本帖未明确写具体活动日期，dates 留空。"),
        products=products,
        unreadable=[
            dict(sourceImage=8,field="西装派对双闪吧唧第三款角色",note="银发角色姓名未可靠确认，以图示银发款保留。"),
            dict(sourceImage=10,field="左下小动物厚立系列名",note="标题第二字未可靠确认，以左图双人款保留；价 12 元可读。"),
            dict(sourceImage=10,field="杜邦袋两图的关系",note="未标明正反面或独立款式，合为一个条目，未推定可分选。"),
            dict(sourceImage=2,field="签绘部分角色",note="没有可靠的角色文字标签者不填角色；右下签绘局部被价格贴纸遮挡。"),
            dict(sourceImage=16,field="满赠叠加规则",note="只可确认 52/88/98 元门槛，未说明是否可累计领取。")
        ],
        counts=dict(originalImages=16,products=len(products),saleProducts=sum(p["acquisition"]=="sale" for p in products),giftProducts=sum(p["acquisition"]=="gift" for p in products)),
        extractionNote="按原帖单品、图示款、成对、套组和随机购买方式建立条目。无独立实物图的不同材质使用同一原帖图案的真实裁图并注明。没有生成或补绘图片。",checkedAt="2026-11-25")
    return originals, products, manifest, catalogue, source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify",action="store_true")
    args = parser.parse_args()
    hashes = {n:digest(EVIDENCE/f"menu-{n}.webp") for n in range(1,17)}
    originals, products, manifest, catalogue, source = build()
    files = {"catalogue.json":catalogue,"products-manifest.json":manifest,"source.json":source}
    if not args.verify:
        (ASSETS/"products").mkdir(parents=True,exist_ok=True)
        for n in range(1,17):
            shutil.copyfile(EVIDENCE/f"menu-{n}.webp", ASSETS/f"menu-{n}.webp")
        for row,record in zip(ROWS,manifest):
            x,y,w,h = row["box"]
            region = originals[row["sourceImage"]].crop((x,y,x+w,y+h))
            output = ROOT/record["output"]
            temporary = output.with_suffix(".webp.tmp")
            region.save(temporary,format="WEBP",lossless=True,method=6,exact=True)
            temporary.replace(output)
        for name,value in files.items():
            (EVIDENCE/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for name,value in files.items():
        assert json.loads((EVIDENCE/name).read_text()) == value, name
    assert {p.name for p in (ASSETS/"products").glob("*.webp")} == {f"{p['id']}.webp" for p in products}
    for row,record in zip(ROWS,manifest):
        x,y,w,h = row["box"]
        expected = originals[row["sourceImage"]].crop((x,y,x+w,y+h)).convert("RGBA").tobytes()
        with Image.open(ROOT/record["output"]) as actual:
            assert actual.size == (w,h) and actual.convert("RGBA").tobytes() == expected, row["id"]
    for n,before in hashes.items():
        assert digest(EVIDENCE/f"menu-{n}.webp") == before
        assert digest(ASSETS/f"menu-{n}.webp") == before
    print(json.dumps(dict(verified=len(products),originalImages=16,originalsUnchanged=True,totalBytes=sum((ROOT/r['output']).stat().st_size for r in manifest)),ensure_ascii=False))


if __name__ == "__main__":
    main()
