#!/usr/bin/env python3
"""C04 今天中午吃什么：真实制品裁图、套组保留和待核角色记录。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib, json, shutil
ROOT=Path(__file__).resolve().parents[1]
E=ROOT/'evidence/c04-blackcat'; A=ROOT/'dist/assets/c04-blackcat'; OUT=A/'products'
OUT.mkdir(parents=True,exist_ok=True)
source=json.loads((E/'source.json').read_text())
images={n:Image.open(E/f'menu-{n}.webp').convert('RGB') for n in range(1,8)}
for n in images:
    shutil.copyfile(E/f'menu-{n}.webp',A/f'menu-{n}.webp')
    assert (E/f'menu-{n}.webp').read_bytes()==(A/f'menu-{n}.webp').read_bytes()
products=[];manifest=[];uncertain=[]
def add(slug,name,category,price,unit,page,box,characters=None,note='',acquisition='sale',pending=False):
    pid='c04-bc-'+slug;x,y,w,h=box;im=images[page]
    assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,pid
    cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6)
    assert Image.open(path).convert('RGB').tobytes()==cut.tobytes(),pid
    p=dict(id=pid,name=name,category=category,acquisition=acquisition,characters=characters or [],price=price,
           unit=unit,note=note,sourceImage=page,creatorName=source['author'],sourceUrl=source['url'],
           image=dict(src=f'assets/c04-blackcat/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,
                      sourceHeight=h,sourcePoster=f'assets/c04-blackcat/menu-{page}.webp'))
    products.append(p)
    if pending:uncertain.append(pid)
    manifest.append(dict(id=pid,productId=pid,source=f'evidence/c04-blackcat/menu-{page}.webp',sourceSize=list(im.size),
                         crop=dict(x=x,y=y,width=w,height=h),output=f'dist/assets/c04-blackcat/products/{pid}.webp',
                         outputSize=[w,h],sourceSha256=hashlib.sha256((E/f'menu-{page}.webp').read_bytes()).hexdigest(),
                         outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True))

# 中文角色未写在菜单上的款式使用外观标签，不以不确定记忆填入角色筛选。
variants=[
 ('white-ears','白发兽耳款',[],(211,199,293,338),(286,185,231,358),True),
 ('green-glasses','绿发墨镜款',[],(565,266,306,270),(435,565,228,358),True),
 ('remielle','蕾米埃尔款',['蕾米埃尔'],(80,559,300,328),(558,185,231,358),False),
 ('cissia','希希芙款',['希希芙'],(408,562,282,326),(160,559,232,359),False),
 ('green-ears','绿发兽耳款',[],(720,549,281,329),(705,559,232,359),True),
]
for slug,label,chars,thick,card,pending in variants:
    add('thick-acrylic-'+slug,'彩窗厚亚克力·'+label,'立牌',10,'个',1,thick,chars,
        '最长边7cm；1cm厚，彩窗工艺。总菜单称彩窗厚粒。'+('原图未写中文角色名，暂以外观选款。' if pending else ''),pending=pending)
    add('foil-card-'+slug,'圆角烫色小卡·'+label,'卡片',6,'张',4,card,chars,
        '原图尺寸54×85，双面印，单面烫镭射银；红色区域为烫色层示意。单张6元，也可购买五张全套25元。',pending=pending)
add('glitter-sticker-pack','全切闪砂贴纸包（5枚入）','贴纸',10,'包',3,(87,195,901,660),
    note='最长边6cm，含卡头；5枚入为一包，没有单枚售价。')
add('foil-card-set','圆角烫色小卡全套（5张）','卡片',25,'套',4,(160,185,777,739),
    note='5张入；双面印、单面烫镭射银。保留五款完整套组，不将25元作为单张价格。')

shikishi=[('remielle','蕾米埃尔款',['蕾米埃尔'],(141,251,228,342),False),
          ('purple-hair','紫发侧脸款',[],(435,246,229,348),True),
          ('cissia','希希芙款',['希希芙'],(722,269,219,321),False),
          ('white-ears','白发兽耳款',[],(272,609,220,332),True),
          ('green-glasses','绿发款',[],(568,601,236,345),True)]
for slug,label,chars,box,pending in shikishi:
    add('acrylic-shikishi-'+slug,'透明亚克力色纸·'+label,'色纸',20,'张',5,box,chars,
        '原图尺寸16×12；素面镭射包边。原图未逐项写中文角色名。' if pending else '原图尺寸16×12；素面镭射包边。',pending=pending)
add('remielle-seated-stand','蕾米埃尔坐姿立牌','立牌',42,'个',6,(115,105,813,860),['蕾米埃尔'],
    '原图尺寸20×18.5，两侧开口；菜单注明样机模切仅为示意图。')
add('pet-sticker-pack','绿发角色PET贴纸包','贴纸',15,'包',2,(817,752,158,208),
    note='按PET贴纸包整体售卖；图示11个贴纸图案，原图未说明是否等同实际张数、未写单枚售价。',pending=True)
add('small-card-set','绿发角色小卡套组（图示4张）','卡片',18,'套',2,(1176,301,201,178),
    note='总菜单标18元/套；图示4张，未列单张售价或具体尺寸。',pending=True)
add('instax-set','绿发角色拍立得套组（图示2张）','卡片',12,'套',2,(1074,575,169,124),
    note='总菜单标12元/套；图示2张，未列单张售价。',pending=True)
for slug,label,box in [('check','绿色对勾款',(1293,580,102,154)),('cross','红色叉号款',(1368,569,71,165)),('plain','站姿款',(1430,573,72,160))]:
    add('checkin-stick-'+slug,'打卡棒·'+label,'其他',10,'个',2,box,
        note='总菜单标10元/个，三种不同图案分别保留；角色名及具体材质尺寸未写。',pending=True)
add('clear-card-single','亚克力透卡·绿发单人款','卡片',8,'张',2,(1119,780,160,108),
    note='总菜单标8元/张；该款为单人图案。',pending=True)
add('clear-card-group','亚克力透卡·多人款','卡片',8,'张',2,(1283,780,166,108),
    note='总菜单标8元/张；多人图案整体为同一张透卡，不拆人物。',pending=True)
add('square-card-gift-set','方卡套组（满30元赠品）','卡片',None,'套',7,(155,331,824,613),
    note='当摊满30元加赠方卡套组×1；图示5张，原图尺寸10×10。未说明累赠规则；不是5个可选单款。',acquisition='gift')

assert len(products)==27,len(products)
assert len({p['id'] for p in products})==27
result=dict(boothFacts=dict(number='C04',name='今天中午吃什么',event='绝区零FES2026',
                           creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),
                           coCreators=['零时钟点工'],sourceUrl=source['url'],
                           source='第2张菜单顶部明确C04及今天中午吃什么；正文说明与零时钟点工合摊。'),
            products=products,unreadable=[dict(productIds=uncertain,field='characters',
              reason='菜单未逐款标中文角色名；按清晰外观区分并独立裁图，不把不确定姓名写入角色筛选。部分小图仅在总表中出现。')],
            counts=dict(products=27,independentProductImages=27,sale=26,gift=1,free=0,savedOriginals=7),
            method='高清单品页优先，总菜单补齐其余选项；套组按售卖单位保留。27张实际裁图逐像素核对，7张原图逐字节复制。')
(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(E/'products-manifest.json').write_text(json.dumps(dict(records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True)
font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15)
cols,cw,ch=4,270,270
for batch in range((len(products)+11)//12):
    subset=products[batch*12:(batch+1)*12]
    sheet=Image.new('RGB',(cols*cw,((len(subset)+cols-1)//cols)*ch),'#f0f2f4');d=ImageDraw.Draw(sheet)
    for i,p in enumerate(subset):
        im=Image.open(ROOT/'dist'/p['image']['src']).convert('RGB');im.thumbnail((254,218))
        x,y=(i%cols)*cw,(i//cols)*ch;sheet.paste(im,(x+(cw-im.width)//2,y+5+(218-im.height)//2))
        d.text((x+6,y+226),p['name'][:16],font=font,fill='#152030')
        d.text((x+6,y+247),p['name'][16:32]+(f" · {p['price']}元/{p['unit']}" if p['price'] is not None else ' · 满赠'),font=font,fill='#152030')
    sheet.save(review/f'contact-sheet-{batch+1}.jpg',quality=94)
print(json.dumps(result['counts'],ensure_ascii=False))
