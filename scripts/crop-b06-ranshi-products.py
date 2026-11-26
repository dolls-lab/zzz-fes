#!/usr/bin/env python3
"""B06 染式咖啡八张摊宣：人工转录、精确裁图、套装组件总览和像素验证。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/b06-ranshi'
ASSETS = ROOT / 'dist/assets/b06-ranshi'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
source = json.loads((EVIDENCE / 'source.json').read_text())
images = {n: Image.open(EVIDENCE / f'menu-{n}.webp').convert('RGB') for n in range(1, 9)}
for n in images:
    shutil.copyfile(EVIDENCE / f'menu-{n}.webp', ASSETS / f'menu-{n}.webp')
try:
    font = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 16)
except OSError:
    font = ImageFont.load_default()
products, manifest = [], []

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def add(slug, name, category, price, unit, page, box, characters=None, note='', acquisition='sale'):
    pid = 'b06-rs-' + slug
    x, y, width, height = box
    original = images[page]
    assert 0 <= x < x + width <= original.width and 0 <= y < y + height <= original.height, pid
    cropped = original.crop((x, y, x + width, y + height))
    target = OUT / f'{pid}.webp'
    cropped.save(target, 'WEBP', lossless=True, method=6)
    with Image.open(target) as decoded:
        assert decoded.size == (width, height) and decoded.convert('RGB').tobytes() == cropped.tobytes(), pid
    manifest.append(dict(id=pid, productId=pid, kind='exact_crop', source=f'evidence/b06-ranshi/menu-{page}.webp',
                         sourceSize=list(original.size), crop=dict(x=x, y=y, width=width, height=height),
                         output=f'dist/assets/b06-ranshi/products/{pid}.webp', outputSize=[width, height],
                         sourceSha256=sha(EVIDENCE / f'menu-{page}.webp'), outputSha256=sha(target), pixelMatch=True))
    p = dict(id=pid, name=name, category=category, acquisition=acquisition, characters=characters or [],
             price=price, unit=unit, note=note, sourceImage=page, creatorName='染式咖啡', sourceUrl=source['url'],
             image=dict(src=f'assets/b06-ranshi/products/{pid}.webp', alt=f'{name} · 原摊宣独立裁图',
                        sourceWidth=width, sourceHeight=height, sourcePoster=f'assets/b06-ranshi/menu-{page}.webp'))
    products.append(p)
    return p

chars = [('aria', '爱芮'), ('nangong', '南宫羽'), ('sunna', '千夏')]
all_chars = [name for _, name in chars]

# 第1张仅是封面；第2和8张是满赠条件，不将门槛金额作为商品售价。
for (slug, char), box in zip(chars, [(602, 221, 260, 254), (466, 486, 256, 252), (757, 485, 257, 253)]):
    add('gift-coaster-' + slug, f'满赠杯垫·{char}款', '生活用品', None, '个', 2, box, [char],
        'PU皮+热转印；10×10cm。购入企划制品满89元，杯垫三选一。未说明是否累计领取。', 'gift')
add('gift-bangboo-postcard', '满赠明信片·邦布图案', '卡片', None, '张', 2,
    (435, 1152, 614, 450), ['邦布'], '艺术微喷；15×10cm；任意消费可得。', 'gift')
add('gift-pvc-card', '满赠PVC透卡', '卡片', None, '张', 8,
    (566, 132, 446, 563), all_chars,
    'PVC；65×100mm。领取条件原文：购入「妄想萃取」企划三位角色的任意制品各一个。三角色同框的一张透卡。', 'gift')
add('gift-paper-bag', '满赠纸袋', '生活用品', None, '个', 8,
    (413, 1125, 612, 391), all_chars,
    '牛皮纸；22×26×10cm。场贩购入企划制品满20元；原图展示纸袋两面，按同一款记录。', 'gift')

# 每组内的「工艺部分参考」是同款效果展示，不重复新增商品。
specs = [
    ('heart-badge', '心型双闪吧唧', '徽章', 16, '个', 3,
     [(400, 417, 272, 271), (400, 743, 273, 273), (731, 747, 272, 272)],
     '50×60mm；柯式印刷+银葱底。'),
    ('instax', '拍立得', '卡片', 7, '张', 3,
     [(380, 1385, 307, 272), (400, 1710, 306, 273), (704, 1710, 305, 277)],
     '65×100mm；冷烫浮雕镭射银+平烫特殊色。小图保留同款正背面展示。'),
    ('ticket', '票根', '卡片', 5, '张', 4,
     [(374, 339, 324, 231), (376, 662, 324, 232), (704, 664, 320, 229)],
     '70×140mm；珠光纸+UV。同款的叠放示意按一张票根计价。'),
    ('lenticular-postcard', '光栅明信片', '卡片', 18, '张', 4,
     [(361, 1342, 347, 234), (370, 1655, 342, 252), (707, 1664, 334, 249)],
     '15×10cm；三变效果光栅+立体。同款叠放和背面展示不另计款式。'),
    ('framed-print', '丝绒框装裱画', '装饰画', 42, '张', 5,
     [(377, 321, 337, 269), (374, 631, 340, 271), (714, 640, 337, 274)],
     '21×15cm；蚀刻纸+艺术微喷，丝绒框。'),
    ('acrylic-block', '亚克力摆台', '摆件', 52, '个', 5,
     [(365, 1310, 361, 266), (355, 1602, 361, 266), (705, 1619, 347, 261)],
     '150×100×10mm；DURST印刷。'),
    ('stamp-card', '邮票', '卡片', 2, '张', 6,
     [(517, 303, 211, 292), (525, 633, 208, 294), (804, 634, 207, 292)],
     '60×45mm；镭射银烫色+珠光纸。该条为图示纸质制品，非盖印活动。'),
    ('thick-acrylic-stand', '厚亚克力立牌', '立牌', 18, '个', 6,
     [(615, 1288, 171, 279), (610, 1614, 181, 276), (869, 1615, 146, 277)],
     '高约70mm，厚8mm；DURST印刷。'),
]
components = {slug: [] for slug, _ in chars}
for kind, title, category, price, unit, page, boxes, note in specs:
    for (slug, char), box in zip(chars, boxes):
        p = add(f'{kind}-{slug}', f'妄想特调·{title}·{char}款', category, price, unit, page, box, [char], note)
        components[slug].append(p)
add('lenticular-postcard-starry', '妄想特调·光栅明信片·星空层款', '卡片', 18, '张', 4,
    (710, 1344, 344, 246), all_chars, '15×10cm。原图特别注明该款无变化效果；不套用角色款的三变说明。')
add('framed-print-starry', '妄想特调·丝绒框装裱画·星空层款', '装饰画', 42, '张', 5,
    (710, 325, 340, 274), all_chars, '21×15cm；艺术微喷，丝绒框；原图特别注明该款为琉光纸。')
add('ex-shikishi-aria', '滚边色纸·Aria爱芮款（EX）', '色纸', 15, '张', 7,
    (414, 299, 633, 632), ['爱芮'], '14×14cm；滚边+烫色。EX单独标价，未列入160元单角色SET的8件内容。')

# 单角色SET没有集合照。把同角色8件真实裁图原尺寸并排保存，总览不生成/补画商品。
# 每个组成区域重新与独立原图裁片核对，manifest保留位置和来源。
for slug, char in chars:
    pid = f'b06-rs-character-set-{slug}'
    parts = components[slug]
    cell_w, cell_h, cols = 380, 330, 4
    sheet = Image.new('RGB', (cell_w * cols, cell_h * 2), '#f5efff')
    draw = ImageDraw.Draw(sheet)
    placements = []
    for i, p in enumerate(parts):
        im = Image.open(ROOT / 'dist' / p['image']['src']).convert('RGB')
        assert im.width <= cell_w - 10 and im.height <= cell_h - 30
        x = (i % cols) * cell_w + (cell_w - im.width) // 2
        y = (i // cols) * cell_h + (cell_h - 30 - im.height) // 2
        sheet.paste(im, (x, y))
        label = p['name'].split('·')[1] + ' ×1'
        draw.text(((i % cols) * cell_w + 12, (i // cols) * cell_h + cell_h - 25), label, font=font, fill='#253047')
        placements.append(dict(productId=p['id'], source=p['image']['src'], x=x, y=y, width=im.width, height=im.height))
    target = OUT / f'{pid}.webp'
    sheet.save(target, 'WEBP', lossless=True, method=6)
    result_image = Image.open(target).convert('RGB')
    assert result_image.tobytes() == sheet.tobytes()
    for place in placements:
        sub = result_image.crop((place['x'], place['y'], place['x'] + place['width'], place['y'] + place['height']))
        assert sub.tobytes() == Image.open(ROOT / 'dist' / place['source']).convert('RGB').tobytes()
    manifest.append(dict(id=pid, productId=pid, kind='component_overview', source='evidence/b06-ranshi/menu-6.webp',
                         components=placements, output=f'dist/assets/b06-ranshi/products/{pid}.webp',
                         outputSize=list(sheet.size), outputSha256=sha(target), pixelMatch=True,
                         description='8张已核对的原始像素裁图直接排版，无缩放，无补画；每个组件逐像素核对。'))
    products.append(dict(id=pid, name=f'妄想特调·单角色SET·{char}款', category='套装', acquisition='sale',
                         characters=[char], price=160, unit='套', sourceImage=6,
                         creatorName='染式咖啡', sourceUrl=source['url'], componentIds=[p['id'] for p in parts],
                         note='包含该角色吧唧、拍立得、票根、明信片、装裱画、摆台、邮票、立牌各1件。总览由这8件的真实裁图排版，不是原帖集合照；不含EX色纸。',
                         image=dict(src=f'assets/b06-ranshi/products/{pid}.webp', alt=f'{char}单角色SET · 八件真实裁图总览',
                                    sourceWidth=sheet.width, sourceHeight=sheet.height,
                                    sourcePoster='assets/b06-ranshi/menu-6.webp',
                                    sourcePosters=[f'assets/b06-ranshi/menu-{p}.webp' for p in (3, 4, 5, 6)],
                                    kind='component_overview')))

assert len(products) == 36, len(products)
assert len({p['id'] for p in products}) == 36
assert len(manifest) == 36
assert sum(p['acquisition'] == 'sale' for p in products) == 30
assert sum(p['acquisition'] == 'gift' for p in products) == 6
result = dict(
    boothFacts=dict(number='B06', name='Level 咖啡厅', event='绝区零FES2026',
                    dates=['2026-11-27', '2026-11-28', '2026-11-29'],
                    creator=dict(name='染式咖啡', xhsId=source.get('xhsId', 'KOFF1E'), profileUrl=source['profileUrl']),
                    creatorVerification='小红书号KOFF1E由root通过作者主页直接核对。', sourceUrl=source['url'],
                    source='第1张标B06及Level咖啡厅，第3张头部标FES2026及11.27—29；正文确认全勤。',
                    seriesNaming='帖子正文称「妄想特调」，满赠PVC透卡条件原文使用「妄想萃取」；保留原文差异。',
                    otherCreatorMention='原帖正文另提及极限火花老师的爱芮制品；图片没有逐件注明作者，未据此改写单品作者。'),
    products=products,
    unreadable=[dict(productIds=[f'b06-rs-gift-coaster-{slug}' for slug, _ in chars], field='repeat_redemption',
                    reason='原图写满89元杯垫三选一，没有说明是否累计赠送；不擅自扩充条件。')],
    counts=dict(products=36, independentProductImages=36, exactCropImages=33, componentOverviewImages=3,
                sale=30, gift=6, free=0, activities=0, savedOriginals=8),
    method='逐页人工视觉读取，独立款式精确裁图；重复工艺参考不重复录入。33张原生像素裁图和3张套装组件总览全部验证对应源像素，8张原图完整保留。',
    deduplication='封面不作为商品；工艺部分参考不另计款；同款正背面不拆件；3套单角色SET是明确标价的购买选项并关联8个单品。')
(EVIDENCE / 'catalogue.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(EVIDENCE / 'products-manifest.json').write_text(json.dumps(dict(records=manifest), ensure_ascii=False, indent=2) + '\n')

review = EVIDENCE / 'review'
review.mkdir(exist_ok=True)
for page in range(2, 9):
    subset = [p for p in products if p['sourceImage'] == page and p['category'] != '套装']
    cols, cw, ch = 4, 270, 270
    sheet = Image.new('RGB', (cols * cw, ((len(subset) + cols - 1) // cols) * ch), '#f0f2f4')
    draw = ImageDraw.Draw(sheet)
    for index, product in enumerate(subset):
        im = Image.open(ROOT / 'dist' / product['image']['src']).convert('RGB')
        im.thumbnail((254, 218))
        x, y = (index % cols) * cw, (index // cols) * ch
        sheet.paste(im, (x + (cw - im.width) // 2, y + 5 + (218 - im.height) // 2))
        label = product['name'].replace('妄想特调·', '')
        draw.text((x + 6, y + 226), label[:16], font=font, fill='#152030')
        second = label[16:30] + (f" · {product['price']}元/{product['unit']}" if product['price'] is not None else ' · 满赠')
        draw.text((x + 6, y + 247), second, font=font, fill='#152030')
    sheet.save(review / f'contact-sheet-p{page}.jpg', quality=94)
print(json.dumps(result['counts'], ensure_ascii=False))
