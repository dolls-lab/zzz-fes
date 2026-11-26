#!/usr/bin/env python3
"""KKOMDA 三张原摊宣的人工转录及原生像素裁切，可重复运行。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/d09-kkomda'
ASSETS = ROOT / 'dist/assets/d09-kkomda'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
source = json.loads((EVIDENCE / 'source.json').read_text())
images = {n: Image.open(EVIDENCE / f'menu-{n}.webp').convert('RGB') for n in (1, 2, 3)}
for n in images:
    shutil.copyfile(EVIDENCE / f'menu-{n}.webp', ASSETS / f'menu-{n}.webp')

products, manifest = [], []

def crop(pid, name, page, box, kind='product'):
    x, y, width, height = box
    original = images[page]
    assert 0 <= x < x + width <= original.width and 0 <= y < y + height <= original.height, pid
    cropped = original.crop((x, y, x + width, y + height))
    target = OUT / f'{pid}.webp'
    cropped.save(target, 'WEBP', lossless=True, method=6)
    with Image.open(target) as decoded:
        assert decoded.size == (width, height) and decoded.convert('RGB').tobytes() == cropped.tobytes(), pid
    manifest.append(dict(id=pid, kind=kind, source=f'evidence/d09-kkomda/menu-{page}.webp',
                         sourceSize=list(original.size), crop=dict(x=x, y=y, width=width, height=height),
                         output=f'dist/assets/d09-kkomda/products/{pid}.webp', outputSize=[width, height],
                         sourceSha256=hashlib.sha256((EVIDENCE / f'menu-{page}.webp').read_bytes()).hexdigest(),
                         outputSha256=hashlib.sha256(target.read_bytes()).hexdigest(), pixelMatch=True))
    return dict(src=f'assets/d09-kkomda/products/{pid}.webp', alt=f'{name} · 原摊宣独立裁图',
                sourceWidth=width, sourceHeight=height, sourcePoster=f'assets/d09-kkomda/menu-{page}.webp')

def add(slug, name, category, price, unit, page, box, characters=None, note='', acquisition='sale'):
    pid = 'kkomda-' + slug
    products.append(dict(id=pid, name=name, category=category, acquisition=acquisition,
                         characters=characters or [], price=price, unit=unit, note=note,
                         sourceImage=page, creatorName='KKOMDA', sourceUrl=source['url'],
                         image=crop(pid, name, page, box)))

# 第1张为参展封面和摊位信息，没有将封面角色当成售卖商品。
# 第2张：阵营小立牌标价对应整版，不把画面中的角色拆成单售品。
factions = [
    ('angels', '妄想天使', (159, 109, 335, 324), ['爱芮', '千夏', '南宫羽'], ''),
    ('cunning-hares', '狡兔屋', (586, 109, 335, 324), ['妮可', '安比', '猫又', '比利'], ''),
    ('section6', '对空六课', (159, 586, 335, 324), ['月城柳', '星见雅', '苍角', '浅羽悠真'], '原图标注少量。'),
    ('victoria', '维多利亚家政', (586, 586, 335, 324), ['丽娜', '艾莲', '可琳', '莱卡恩'], '原图标注少量。'),
]
for slug, faction, box, characters, note in factions:
    add('faction-stand-' + slug, '阵营小立牌·' + faction + '款', '立牌', 50, '件', 2, box, characters,
        note + '整版阵营款50元/件；原图未列其中单个角色的独立售价。角色依据阵营图样辨识。')
add('care-sticker-pack', '别忘记查收关心贴纸包', '贴纸', 20, '套', 2, (192, 1084, 696, 245),
    note='按整套贴纸包售卖；原图未写贴纸总张数及逐款角色名，保留整套图样。')
add('phaethon-random-postcard-gift', '法厄同进阶攻略·随机明信片（满赠）', '卡片', None, '张', 2,
    (164, 2841, 757, 382), ['薇薇安', '希希芙', '星徽·比利', '蕾米埃尔'],
    note='购物每满100元赠随机明信片1张；共4款，随机发放，可按消费金额累计赠送。不是可自选的4个单款。按KKOMDA原摊宣记录；是否与联合摊主活动共用消费金额未说明。',
    acquisition='gift')

# 第3张：完整套组及正背面展示保持一个购买选项。
add('blanket-phaethon', '牛奶羊羔绒毛毯·法厄同进阶攻略款', '生活用品', 128, '件', 3,
    (169, 368, 308, 177), note='原图未标尺寸；图示为完整毛毯款式。')
add('blanket-care', '牛奶羊羔绒毛毯·别忘记查收关心款', '生活用品', 128, '件', 3,
    (596, 374, 310, 166), note='原图未标尺寸；图示为完整毛毯款式。')
for slug, title, characters, x in [
    ('vivian', '薇薇安', ['薇薇安'], 174),
    ('starlight-billy', '星徽·比利', ['星徽·比利'], 323),
    ('cissia', '希希芙', ['希希芙'], 473),
    ('remielle', '蕾米埃尔', ['蕾米埃尔'], 623),
    ('phaethon', '法厄同', ['哲', '铃'], 773),
]:
    add('dual-stand-' + slug, '两用小立牌·' + title + '款', '立牌', 28, '款', 3,
        (x, 834, 134, 198), characters, '同一款的两用展示，按完整包装图裁切，不拆分为两件。')
add('liuyin-badge-set', '琉音吧唧套组', '徽章', 28, '件', 3, (179, 1310, 289, 194), ['琉音'],
    '包装内文为「琉音双闪吧唧套组」；图示3枚徽章，按完整套组售卖。')
add('liuyin-door-hanger', '琉音门挂', '生活用品', 10, '件', 3, (586, 1262, 335, 323), ['琉音'],
    '原图注明「图为正背面展示」；两面图案对应同一件门挂。')
add('liuyin-zhao-wood-stand', '琉音&照木质立牌', '立牌', 30, '件', 3, (203, 1762, 253, 245), ['琉音', '照'],
    '两角色同框的完整木质立牌，未拆售。')
add('remielle-badge-set', '蕾米埃尔徽章套组', '徽章', 25, '件', 3, (606, 1783, 290, 194), ['蕾米埃尔'],
    '图示2枚徽章，按完整套组售卖。')
add('yeshunguang-wood-stand', '叶瞬光木质多插立牌', '立牌', 36, '件', 3, (162, 2257, 325, 200), ['叶瞬光'],
    '多插结构属于一件完整立牌。')
add('yeshunguang-memo', '叶瞬光便签本', '文具', 20, '件', 3, (586, 2213, 335, 324), ['叶瞬光'],
    '原图注明「图为封面+内页展示」；保留整体展示，不把内页分成单售商品。')
add('angels-ceramic-coaster', '妄想天使浮雕陶瓷杯垫', '生活用品', 20, '件', 3,
    (159, 2698, 335, 322), ['爱芮', '千夏', '南宫羽'], '三角色同框的一个杯垫。')
add('frank-laser-card-set', 'FRANK镭射明信片方卡套组', '卡片', 30, '套', 3,
    (602, 2740, 299, 197), note='原图明确一套6张；未列单张售价，保留完整六张套组图。角色未逐名标注。')

stamp_id = 'kkomda-event-stamping'
activities = [dict(id=stamp_id, title='会场限定印章盖印活动', type='stamping', sourceImage=2,
                   creatorName='KKOMDA', sourceUrl=source['url'],
                   condition='在摊位任意消费并关注 @KKOMDA 和 @Frank_p_lee，即可获得会场限定印章盖印机会。',
                   note='图示4款印章；原文没有说明款式选择或次数。该活动提供盖印机会，不是赠送实体印章。',
                   image=crop(stamp_id, '会场限定印章款式展示', 2, (134, 2165, 821, 235), kind='activity'))]

assert len(products) == 21, len(products)
assert len({p['id'] for p in products}) == len(products)
assert len(manifest) == 22, len(manifest)
assert sum(p['acquisition'] == 'sale' for p in products) == 20
assert sum(p['acquisition'] == 'gift' for p in products) == 1
result = dict(
    boothFacts=dict(number='D09', name='邦布帮&KKOMDA', hall='4号馆同人区', event='绝区零FES2026',
                    dates=['2026-11-27', '2026-11-28', '2026-11-29'], venue='杭州大会展中心',
                    creator=dict(name='KKOMDA', xhsId=source['xhsId'], profileUrl=source['profileUrl']),
                    creatorVerification='小红书号由root通过作者主页直接核对后写入source.json。',
                    source='参展时间、地点、摊号及联合摊位名见menu-1；制品和活动见menu-2、menu-3。',
                    sourceUrl=source['url']),
    products=products, activities=activities,
    unreadable=[
        dict(productIds=['kkomda-care-sticker-pack', 'kkomda-frank-laser-card-set'], field='individual_character_names',
             reason='菜单没有逐款写角色姓名；两项都为整套售卖，不推断额外的独立可选款。'),
        dict(activityIds=[stamp_id], field='selection_and_frequency',
             reason='原文仅列盖印条件和4款预览，未说明一次可盖多少款或如何选款。'),
    ],
    counts=dict(products=len(products), independentProductImages=len(products), sale=20, gift=1, free=0,
                activities=len(activities), activityImages=1, savedOriginals=3),
    method='逐页视觉读取；保留套组与随机赠品的原始售卖/领取单位；原生像素精确裁切为lossless WebP，重新解码与原图对应区域逐像素校验。',
    deduplication='menu-1是封面，无商品条目；menu-2与menu-3的20个售卖选项无重复。相同角色不同载体保留为不同商品。')
(EVIDENCE / 'catalogue.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(EVIDENCE / 'products-manifest.json').write_text(json.dumps(dict(records=manifest), ensure_ascii=False, indent=2) + '\n')

# 联系表仅用于人工复核；正式商品图均为独立原生像素裁图。
review = EVIDENCE / 'review'
review.mkdir(exist_ok=True)
try:
    font = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 15)
except OSError:
    font = ImageFont.load_default()
for page in (2, 3):
    subset = [p for p in products if p['sourceImage'] == page]
    if page == 2:
        subset += [dict(name=activities[0]['title'], image=activities[0]['image'], price=None, unit='')]
    cols, cw, ch = 4, 270, 270
    sheet = Image.new('RGB', (cols * cw, ((len(subset) + cols - 1) // cols) * ch), '#f0f2f4')
    draw = ImageDraw.Draw(sheet)
    for index, product in enumerate(subset):
        im = Image.open(ROOT / 'dist' / product['image']['src']).convert('RGB')
        im.thumbnail((254, 218))
        x, y = (index % cols) * cw, (index // cols) * ch
        sheet.paste(im, (x + (cw - im.width) // 2, y + 5 + (218 - im.height) // 2))
        label = product['name']
        draw.text((x + 6, y + 226), label[:16], font=font, fill='#152030')
        second = label[16:32] + (f" · {product['price']}元/{product['unit']}" if product['price'] is not None else '')
        draw.text((x + 6, y + 247), second, font=font, fill='#152030')
    sheet.save(review / f'contact-sheet-p{page}.jpg', quality=94)
print(json.dumps(result['counts'], ensure_ascii=False))
