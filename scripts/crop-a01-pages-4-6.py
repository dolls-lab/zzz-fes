#!/usr/bin/env python3
"""A01 第4–6页的人工核对转录及原图切片；不重绘、不放大商品图。"""
from pathlib import Path
from PIL import Image
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/a01'
ASSETS = ROOT / 'dist/assets/a01'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
images = {page: Image.open(EVIDENCE / f'menu-{page}.webp').convert('RGB') for page in (4, 5, 6)}
for page in images:
    shutil.copyfile(EVIDENCE / f'menu-{page}.webp', ASSETS / f'menu-{page}.webp')
products, manifest = [], []

def add(page, key, name, category, price, unit, box, *, characters=(), note='', group=None):
    """box=x,y,width,height，坐标由原图视觉逐项核对。"""
    pid = f'a01-p{page}-{key}'
    x, y, width, height = box
    source = images[page]
    assert all(isinstance(v, int) for v in box)
    assert x >= 0 and y >= 0 and width > 0 and height > 0
    assert x + width <= source.width and y + height <= source.height, (pid, box)
    crop = source.crop((x, y, x + width, y + height))
    output = OUT / f'{pid}.webp'
    crop.save(output, 'WEBP', lossless=True, method=6)
    with Image.open(output) as check:
        assert check.size == (width, height)
        assert check.convert('RGB').tobytes() == crop.tobytes()
    relative = output.relative_to(ROOT / 'dist').as_posix()
    source_relative = f'assets/a01/menu-{page}.webp'
    products.append({
        'id': pid, 'name': name, 'category': category, 'acquisition': 'sale',
        'characters': list(characters), 'price': price, 'unit': unit,
        'note': (note + '；' if note else '') + f'据正式摊宣图{page}标价，宣图示意仅供参考，制品请以实物为准。',
        'sourceImage': page, 'groupId': group or f'a01-p{page}-{key}',
        'image': {'src': relative, 'alt': f'{name} · 原摊宣切图', 'sourceWidth': width,
                  'sourceHeight': height, 'sourcePoster': source_relative},
    })
    manifest.append({'productId': pid, 'source': f'evidence/a01/menu-{page}.webp',
                     'crop': {'x': x, 'y': y, 'width': width, 'height': height},
                     'output': relative, 'width': width, 'height': height})

# 图4：原图标价「自选5r/1枚、盲抽10r/3枚、226r/全套68枚」。
# 主阵列8×8，第一行两处双款、第三行多一款、第六行一处双款，共68款。
centers = []
xs = [80, 141, 203, 265, 327, 389, 450, 511]
ys = [254, 326, 392, 458, 525, 592, 659, 727]
for ri, cy in enumerate(ys):
    for ci, cx in enumerate(xs):
        if ri == 0 and ci == 1:
            centers += [(152, 240, 55, 57), (130, 271, 57, 57)]
        elif ri == 0 and ci == 2:
            centers += [(212, 240, 56, 57), (192, 270, 57, 57)]
        elif ri == 2 and ci == 4:
            centers += [(326, 395, 58, 59), (358, 374, 53, 57)]
        elif ri == 5 and ci == 6:
            centers += [(457, 581, 54, 54), (430, 611, 54, 54)]
        else:
            centers.append((cx, cy, 63, 64))
assert len(centers) == 68
for i, (cx, cy, w, h) in enumerate(centers, 1):
    add(4, f'badge-{i:02}', f'迷你绝Q零·激推小吧唧 · 原图款{i:02}', '徽章', 5, '枚',
        (cx-w//2, cy-h//2, w, h),
        note='32mm，覆触感膜；此价格为自选单枚。款号按原图从上到下、从左到右，叠放处先上后下；角色名待逐款复核。',
        group='a01-p4-mini-badges')
add(4, 'badge-random-pack', '迷你绝Q零·激推小吧唧 · 3枚盲抽包', '徽章', 10, '包', (47, 216, 498, 546),
    note='每包3枚盲抽，不能按图中的角色自选；与5元自选单枚是不同购买方式。', group='a01-p4-mini-badges')
add(4, 'badge-full-set', '迷你绝Q零·激推小吧唧 · 68枚全套', '徽章', 226, '套', (47, 216, 498, 546),
    note='原图明确全套68枚，套价226元。', group='a01-p4-mini-badges')

# 每款筹码图示正反两面，不将正反面拆成两件商品。
for row, y in enumerate([214, 326, 438, 551, 666, 780]):
    for col, x in enumerate([556, 650, 744, 838, 932]):
        index = row*5 + col+1
        add(4, f'chip-{index:02}', f'迷你绝Q零·筹码币 · 原图款{index:02}', '筹码', 10, '枚', (x,y,96,116),
            note='43mm陶瓷，哑光，双面印刷过边，配保护壳；图示同款正反面。角色名待逐款复核。', group='a01-p4-chips')
add(4, 'chip-full-set', '迷你绝Q零·筹码币 · 30枚全套', '筹码', 270, '套', (556,214,474,682),
    note='原图明确全套30枚，套价270元。', group='a01-p4-chips')

add(4, 'transfer-single', '迷你绝Q零·转印贴贴纸包（单人）', '贴纸', 5, '包', (414, 848, 120, 122),
    note='单枚约2.5–3.5cm，每包含同角色5枚，六色背卡随机配，附赠使用说明；原图示例角色不代表全部可选名单，具体角色需现场确认。',
    group='a01-p4-transfer-stickers')
add(4, 'transfer-set-a', '迷你绝Q零·转印贴贴纸包 · A组', '贴纸', 25, '组', (48,1157,236,238),
    note='单枚约2.5–3.5cm；原图说明A/B两组，每组含所示35个角色各1枚。A组名单见完整摊宣。', group='a01-p4-transfer-stickers')
add(4, 'transfer-set-b', '迷你绝Q零·转印贴贴纸包 · B组', '贴纸', 25, '组', (307,1048,235,250),
    note='单枚约2.5–3.5cm；原图说明A/B两组，每组含所示35个角色各1枚。B组名单见完整摊宣。', group='a01-p4-transfer-stickers')
add(4, 'mousepad-blue-orange', '迷你绝Q零·长款鼠标垫 · 蓝橙款', '生活用品', 40, '张', (576,1016,386,174),
    note='30×70cm橡胶，圆角锁边，独立抽绳束口袋包装。', group='a01-p4-mousepads')
add(4, 'mousepad-mint-pink', '迷你绝Q零·长款鼠标垫 · 青粉款', '生活用品', 40, '张', (641,1206,390,172),
    note='30×70cm橡胶，圆角锁边，独立抽绳束口袋包装。', group='a01-p4-mousepads')

# 图5：眼睛类。三变图示为同一款不同状态，不把状态当成独立款。
for row, y in enumerate([210,299,387]):
    for col, x in enumerate([49,272]):
        index=row*2+col+1
        add(5, f'eye-badge-{index:02}', f'明暗目·眼睛长条吧唧 · 原图款{index:02}', '徽章', 12, '枚', (x,y,216,81),
            note='3×8.5cm，双闪反光银底，赠背卡；角色名未在该商品图旁明确标出，待复核。',group='a01-p5-eye-badges')
for row,y in enumerate([580,773]):
    for col,x in enumerate([49,206,364]):
        index=row*3+col+1
        add(5, f'lenticular-17-{index:02}', f'明暗目·三变光栅卡（7×17cm） · 原图款{index:02}', '卡片', 10, '张', (x,y,157,194),
            note='三变工艺；图片展示同一卡片的三种变化，不是3张卡。角色名待复核。',group='a01-p5-lenticular-17')
for row,y in enumerate([208,436,664]):
    for col,x in enumerate([558,796]):
        index=row*2+col+1
        add(5, f'tear-card-set-{index:02}', f'明暗目·撕拉小卡套组 · 原图款{index:02}', '卡片', 8, '套', (x,y,235,220),
            note='54×88mm，双面高透光膜、单面可撕拉；每套同角色明暗款各1张。三排示意分别展示状态/正背面，不是6张；撕开不可逆，角色名待复核。',group='a01-p5-tear-card-sets')
for row,y in enumerate([1075,1234]):
    for col,x in enumerate([49,179,310,441,571]):
        index=row*5+col+1
        add(5, f'lenticular-175-{index:02}', f'明暗目·三变光栅卡（7×17.5cm） · 原图款{index:02}', '卡片', 10, '张', (x,y,132,158),
            note='三变工艺；图片展示同一卡片的三种变化，不是3张卡。此企划作者标为「霓虹列车」；角色名待复核。',group='a01-p5-lenticular-175')

# 图6：英文商品图角色名与插画一致的条目保留中文通用名称。
add(6,'heart-pu-nicole','比心三连击·PU吧唧 · 妮可','徽章',10,'枚',(49,211,132,137),characters=['妮可'],note='58mm，加厚软PU。',group='a01-p6-pu-badges')
add(6,'heart-pu-nekomata','比心三连击·PU吧唧 · 猫又','徽章',10,'枚',(172,294,135,132),characters=['猫又'],note='58mm，加厚软PU。',group='a01-p6-pu-badges')
for key, char, box in [('nicole','妮可',(300,211,135,111)),('anby','安比',(429,211,134,112)),('nekomata','猫又',(357,313,145,111))]:
    add(6,f'heart-badge-{key}',f'比心三连击·爱心吧唧 · {char}','徽章',12,'枚',box,characters=[char],note='6×5cm，双闪银葱底。',group='a01-p6-heart-badges')
for key,char,x in [('nicole','妮可',49),('nekomata','猫又',230),('anby','安比',410)]:
    add(6,f'heart-polaroid-{key}',f'比心三连击·拍立得 · {char}','卡片',5,'张',(x,479,133,204),characters=[char],note='6.5×10cm，超感纸，烫金/红/银。',group='a01-p6-heart-polaroids')
for key,char,x in [('nicole','妮可',49),('nekomata','猫又',216),('anby','安比',382)]:
    add(6,f'heart-shikishi-{key}',f'比心三连击·色纸 · {char}','色纸',15,'张',(x,755,160,162),characters=[char],note='14×14cm，流沙黑/红/绿包边。',group='a01-p6-heart-shikishi')
victoria=[('rina','丽娜'),('lycaon','莱卡恩'),('ellen','艾莲'),('corin','可琳')]
for (key,char),x in zip(victoria,[584,693,802,911]):
    add(6,f'victoria-glitter-{key}',f'维多利亚家政·双闪吧唧 · {char}','徽章',12,'枚',(x,184,118,117),characters=[char],note='58mm，银葱底；大图与小圆为同款工艺示意，不是两枚套装。此企划作者：霓虹列车。',group='a01-p6-victoria-glitter')
for (key,char),x in zip(victoria,[584,693,802,911]):
    add(6,f'victoria-polaroid-gold-{key}',f'维多利亚家政·烫金拍立得 · {char}','卡片',8,'张',(x,359,118,155),characters=[char],note='7×10cm，双面印，单面烫金；图示正反面。',group='a01-p6-victoria-polaroid-gold')
for (key,char),x in zip(victoria,[583,699,813,929]):
    add(6,f'victoria-postcard-{key}',f'维多利亚家政·明信片 · {char}','明信片',6,'张',(x,581,103,149),characters=[char],note='10×15cm，双面印，珠光纸。',group='a01-p6-victoria-postcards')
for key,char,box in [('rina','丽娜',(583,814,102,81)),('lycaon','莱卡恩',(684,814,118,81)),('corin','可琳',(583,893,102,73)),('ellen','艾莲',(685,893,117,73))]:
    add(6,f'victoria-photo-stick-{key}',f'维多利亚家政·合影打卡棒 · {char}','拍照道具',20,'个',box,characters=[char],note='约10×12cm，亚克力。图中相邻款式叠放，小图保留原图可见部分。',group='a01-p6-photo-sticks')
for key,char,box in [('rina','丽娜',(810,793,111,84)),('lycaon','莱卡恩',(920,793,112,84)),('ellen','艾莲',(810,876,111,81)),('corin','可琳',(920,876,112,81))]:
    add(6,f'victoria-full-stand-{key}',f'维多利亚家政·满版立牌 · {char}','摆件',32,'个',box,characters=[char],note='12×16.5cm，亚克力，双插。',group='a01-p6-full-stands')
for key,char,box in [('rina','丽娜',(551,1109,121,220)),('ellen','艾莲',(673,1132,117,197)),('lycaon','莱卡恩',(794,1104,119,225)),('corin','可琳',(915,1130,116,199))]:
    add(6,f'victoria-chibi-stand-{key}',f'维多利亚家政·立牌 · {char}','摆件',18,'个',box,characters=[char],note='高约6–7cm，亚克力，无边底座。',group='a01-p6-chibi-stands')
for key,char,box in [('rina','丽娜',(48,1029,120,186)),('lycaon','莱卡恩',(170,1029,118,186)),('ellen','艾莲',(48,1215,120,177)),('corin','可琳',(170,1215,118,177))]:
    add(6,f'victoria-polaroid-silver-{key}',f'维多利亚家政·烫哑银拍立得 · {char}','卡片',5,'张',box,characters=[char],note='6.5×10cm，超感纸，烫哑银。',group='a01-p6-victoria-polaroid-silver')
for key,char,box in [('rina','丽娜',(309,1029,115,149)),('lycaon','莱卡恩',(426,1029,115,149)),('ellen','艾莲',(309,1178,115,151)),('corin','可琳',(426,1178,115,151))]:
    add(6,f'victoria-card-{key}',f'维多利亚家政·小卡 · {char}','卡片',4,'张',box,characters=[char],note='54×85mm，双面覆哑膜；图中上下为同一卡片正反面。',group='a01-p6-victoria-cards')
add(6,'victoria-card-set','维多利亚家政·小卡4款套组','卡片',12,'套',(309,1029,232,300),characters=[v[1] for v in victoria],note='54×85mm，双面覆哑膜；原图同时标注4元/张与12元/套。套组按所示4款记录。',group='a01-p6-victoria-cards')

unreadable = [
    {'page':4,'field':'单款角色对应','groups':['激推小吧唧68款','筹码币30款'],'status':'角色小字未能可靠逐一核实；以原图顺序款号保存，不把猜测角色写入characters。'},
    {'page':4,'field':'单人转印贴可选角色','status':'文字只写同角色5枚，配图为一款示例；未据此推断所有角色均可单人购买。'},
    {'page':5,'field':'28款眼睛类商品角色名','status':'该页未在每款旁标清角色中文名，已保留每款小图、商品类型和价格，角色待复核。'},
]
assert len(products)==178, len(products)
assert len(set(p['id'] for p in products))==len(products)
result={'boothFacts':{'number':'A01','name':'万谷丰登','event':'绝区零FES2026','hall':'4号馆同人区','creatorXhsId':'6786535142','sourcePages':[4,5,6]},'products':products,'unreadable':unreadable,'counts':{'total':len(products),'page4':sum(p['sourceImage']==4 for p in products),'page5':sum(p['sourceImage']==5 for p in products),'page6':sum(p['sourceImage']==6 for p in products)},'reviewNotes':['原图款号是本地识别编号，不是摊主官方SKU。','所有图片均由对应原图直接切分，未重绘或放大。','盲抽包、全套、单枚均按原图明确价格分别记录，未将随机款描述为可选。']}
(EVIDENCE/'catalogue-4-6.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(EVIDENCE/'products-manifest-4-6.json').write_text(json.dumps({'schemaVersion':1,'products':manifest},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result['counts'],ensure_ascii=False))
