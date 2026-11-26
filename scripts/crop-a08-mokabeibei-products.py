#!/usr/bin/env python3
"""A08 摩卡北北：总表与八篇逐款菜单对照转录，保留原始像素及出处。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/a08-mokabeibei'
ASSETS = ROOT / 'dist/assets/a08-mokabeibei'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
sources, images, posters = {}, {}, []
for part in range(9):
    folder = 'a08-mokabeibei' + (f'-part{part}' if part else '')
    evidence = ROOT / 'evidence' / folder
    target = ROOT / 'dist/assets' / folder
    target.mkdir(parents=True, exist_ok=True)
    sources[part] = json.loads((evidence / 'source.json').read_text())
    for sourcefile in sorted(evidence.glob('menu-*.webp')):
        page = int(sourcefile.stem.split('-')[1])
        images[part, page] = Image.open(sourcefile).convert('RGB')
        shutil.copyfile(sourcefile, target / sourcefile.name)
        assert sourcefile.read_bytes() == (target / sourcefile.name).read_bytes()
        posters.append(dict(part=part, page=page, src=f'assets/{folder}/{sourcefile.name}'))
products, manifest = [], []

def add(slug, name, category, price, unit, part, page, box, characters=None, note='', acquisition='sale', component_ids=None):
    pid = 'a08-moka-' + slug
    x, y, width, height = box
    original = images[part, page]
    assert 0 <= x < x + width <= original.width and 0 <= y < y + height <= original.height, pid
    cropped = original.crop((x, y, x + width, y + height))
    target = OUT / f'{pid}.webp'
    cropped.save(target, 'WEBP', lossless=True, method=6)
    with Image.open(target) as decoded:
        assert decoded.size == (width, height) and decoded.convert('RGB').tobytes() == cropped.tobytes(), pid
    folder = 'a08-mokabeibei' + (f'-part{part}' if part else '')
    origin = ROOT / 'evidence' / folder / f'menu-{page}.webp'
    manifest.append(dict(id=pid, productId=pid, source=f'evidence/{folder}/menu-{page}.webp',
                         sourceSize=list(original.size), crop=dict(x=x, y=y, width=width, height=height),
                         output=f'dist/assets/a08-mokabeibei/products/{pid}.webp', outputSize=[width, height],
                         sourceSha256=hashlib.sha256(origin.read_bytes()).hexdigest(),
                         outputSha256=hashlib.sha256(target.read_bytes()).hexdigest(), pixelMatch=True))
    p = dict(id=pid, name=name, category=category, acquisition=acquisition,
             characters=characters or [], price=price, unit=unit, note=note,
             sourceImage=page, sourcePart=part, creatorName='摩卡北北', sourceUrl=sources[part]['url'],
             image=dict(src=f'assets/a08-mokabeibei/products/{pid}.webp', alt=f'{name} · 原摊宣独立裁图',
                        sourceWidth=width, sourceHeight=height, sourcePoster=f'assets/{folder}/menu-{page}.webp'))
    if component_ids:
        p['componentIds'] = ['a08-moka-' + s for s in component_ids]
    products.append(p)

# 第1弹：薇薇安小美人；每个暗色效果展示属于左侧同款，不重复录入。
add('beauty-vivian-badge-01', 'Little Beauty·薇薇安双闪吧唧01·幻彩紫', '徽章', 15, '枚', 1, 3,
    (226, 515, 357, 357), ['薇薇安'], '75mm；幻彩紫工艺。右侧为同款工艺效果，不是额外款式。')
add('beauty-vivian-badge-02', 'Little Beauty·薇薇安双闪吧唧02·白瓷', '徽章', 15, '枚', 1, 3,
    (230, 975, 354, 355), ['薇薇安'], '75mm；白瓷工艺。')
add('beauty-vivian-stand-standing', 'Little Beauty·薇薇安满版立牌·持伞站姿', '立牌', 37, '个', 1, 4,
    (14, 194, 608, 993), ['薇薇安'], '175×215mm；素面镭射。选择组装示意作为商品图；右侧平铺版为同一款。')
add('beauty-vivian-stand-seated', 'Little Beauty·薇薇安满版立牌·气球坐姿', '立牌', 35, '个', 1, 5,
    (5, 300, 677, 741), ['薇薇安'], '160×215mm；素面镭射。')
add('beauty-vivian-small-card', 'Little Beauty·薇薇安双面小卡', '卡片', 8, '张', 1, 6,
    (296, 88, 681, 535), ['薇薇安'], '86×54mm；双面。小图完整保留同一张卡的正背面。')
add('beauty-vivian-clear-card', 'Little Beauty·薇薇安透卡', '卡片', 12, '张', 1, 6,
    (329, 747, 702, 475), ['薇薇安'], '75×100mm；透光亚克力。')
add('beauty-vivian-set', 'Little Beauty·薇薇安六件套组', '套装', 112, '套', 1, 2,
    (38, 268, 1019, 786), ['薇薇安'], '第1弹明确套组112元；图示2款立牌、2枚吧唧、小卡和透卡，共6件。',
    component_ids=['beauty-vivian-badge-01', 'beauty-vivian-badge-02', 'beauty-vivian-stand-standing', 'beauty-vivian-stand-seated', 'beauty-vivian-small-card', 'beauty-vivian-clear-card'])

# 第2弹：简。
add('beauty-jane-badge', 'Little Beauty·简双闪吧唧', '徽章', 15, '枚', 2, 3,
    (244, 335, 310, 310), ['简·杜'], '75mm；镭射闪点。')
add('beauty-jane-stand', 'Little Beauty·简满版立牌', '立牌', 37, '个', 2, 3,
    (252, 690, 451, 678), ['简·杜'], '175×215mm；素面镭射。')
add('beauty-jane-set', 'Little Beauty·简立牌吧唧套组', '套装', 49, '套', 2, 2,
    (34, 329, 1033, 824), ['简·杜'], '套组包含该款满版立牌和双闪吧唧各1件，合计49元。',
    component_ids=['beauty-jane-badge', 'beauty-jane-stand'])

# 第3—4弹：角色姓名由各分篇正文确认。
add('beauty-velina-badge', 'Little Beauty·维琳娜双闪吧唧', '徽章', 15, '枚', 3, 3,
    (228, 321, 301, 301), ['维琳娜'], '75mm；幻彩银杏。')
add('beauty-velina-stand', 'Little Beauty·维琳娜满版立牌', '立牌', 37, '个', 3, 3,
    (207, 674, 340, 654), ['维琳娜'], '175×215mm；素面镭射。')
add('beauty-velina-set', 'Little Beauty·维琳娜立牌吧唧套组', '套装', 49, '套', 3, 2,
    (33, 332, 1037, 824), ['维琳娜'], '满版立牌和双闪吧唧各1件。',
    component_ids=['beauty-velina-badge', 'beauty-velina-stand'])
add('beauty-miyabi-badge', 'Little Beauty·星见雅双闪吧唧', '徽章', 15, '枚', 4, 3,
    (244, 337, 314, 312), ['星见雅'], '75mm；幻彩珠光。')
add('beauty-miyabi-stand', 'Little Beauty·星见雅满版立牌', '立牌', 37, '个', 4, 3,
    (256, 678, 422, 717), ['星见雅'], '175×215mm；素面镭射。')
add('beauty-miyabi-set', 'Little Beauty·星见雅立牌吧唧套组', '套装', 49, '套', 4, 2,
    (33, 330, 1035, 830), ['星见雅'], '满版立牌和双闪吧唧各1件。',
    component_ids=['beauty-miyabi-badge', 'beauty-miyabi-stand'])

# 第5弹：谨贺新年，单人套组不含明信片；明信片明确按2张套装售卖。
add('newyear-miyabi-badge', '谨贺新年·星见雅双闪吧唧', '徽章', 15, '个', 5, 3,
    (268, 119, 298, 300), ['星见雅'], '75mm。')
add('newyear-harumasa-badge', '谨贺新年·浅羽悠真双闪吧唧', '徽章', 15, '个', 5, 3,
    (597, 121, 300, 300), ['浅羽悠真'], '75mm。')
add('newyear-postcard-set', '谨贺新年·双彩明信片两张套装', '卡片', 12, '套', 5, 3,
    (186, 757, 735, 347), ['星见雅', '浅羽悠真'], '15×10cm；珠光工艺。每套2张；小图四个面是两张卡的正背面展示。')
add('newyear-harumasa-stand', '谨贺新年·浅羽悠真满版烫金立牌', '立牌', 40, '个', 5, 4,
    (143, 76, 363, 663), ['浅羽悠真'], '21.5×17.5cm；柯式印刷，烫金。')
add('newyear-miyabi-stand', '谨贺新年·星见雅满版烫金立牌', '立牌', 40, '个', 5, 4,
    (600, 447, 419, 644), ['星见雅'], '21.5×17.5cm；柯式印刷，烫金。')
add('newyear-miyabi-charm', '谨贺新年·星见雅亚克力御守', '挂件', 18, '个', 5, 5,
    (202, 226, 319, 719), ['星见雅'], '5.7×8cm；双面印刷，附挂绳。FES首发，菜单注明最终规格以实物为准。')
add('newyear-harumasa-charm', '谨贺新年·浅羽悠真亚克力御守', '挂件', 18, '个', 5, 5,
    (574, 227, 314, 719), ['浅羽悠真'], '5.7×8cm；双面印刷，附挂绳。图中首发文字遮住绳圈顶部，保留原图原貌。')
add('newyear-full-set', '谨贺新年·大全套组', '套装', 150, '套', 5, 2,
    (101, 266, 877, 735), ['星见雅', '浅羽悠真'], '包含双人立牌、双人吧唧、双人御守及明信片1套（2张）；8件实物。',
    component_ids=['newyear-harumasa-stand', 'newyear-miyabi-stand', 'newyear-miyabi-badge', 'newyear-harumasa-badge', 'newyear-miyabi-charm', 'newyear-harumasa-charm', 'newyear-postcard-set'])

# 第6弹：浅羽悠真多插大立牌。
add('large-harumasa-badge', '大立牌系列·浅羽悠真双闪吧唧', '徽章', 15, '枚', 6, 3,
    (224, 306, 356, 358), ['浅羽悠真'], '75mm；素面镭射。')
add('large-harumasa-stand', '浅羽悠真多插大立牌', '立牌', 46, '个', 6, 3,
    (249, 762, 666, 635), ['浅羽悠真'], '21.5×27cm；双面印刷。多插结构为1件完整商品。')
add('large-harumasa-set', '浅羽悠真大立牌吧唧套组', '套装', 58, '套', 6, 1,
    (24, 478, 1038, 665), ['浅羽悠真'], '多插大立牌和双闪吧唧各1件，套组58元。',
    component_ids=['large-harumasa-badge', 'large-harumasa-stand'])

# 第7弹：白/黑是不同款式；第1/9张是打样照片，不用于替代最终菜单设计。
for color, label, badge_box, lace_box, stand_box in [
    ('white', '白色', (274, 359, 289, 418), (271, 881, 295, 453), (16, 827, 596, 529)),
    ('black', '黑色', (591, 358, 291, 418), (588, 881, 298, 453), (440, 350, 588, 547)),
]:
    add(f'remielle-badge-{color}', f'蕾米埃尔·白瓷双闪吧唧·{label}款', '徽章', 15, '个', 7, 3,
        badge_box, ['蕾米埃尔'], '96×63mm；白瓷工艺；FES限定价格。')
    add(f'remielle-lace-card-{color}', f'蕾米埃尔·蕾丝卡·{label}款', '卡片', 12, '张', 7, 3,
        lace_box, ['蕾米埃尔'], '140×100mm；白瓷光膜；FES限定价格。')
    add(f'remielle-large-stand-{color}', f'蕾米埃尔·贝壳光多插大立牌·{label}款', '立牌', 75, '个', 7, 4,
        stand_box, ['蕾米埃尔'], '22×26cm；贝壳光，正文补充大货柯式印刷及前插UV。按菜单最终设计裁图，未使用缺少工艺的打样照片。黑白款可组合；FES限定价格。')
    add(f'remielle-single-set-{color}', f'蕾米埃尔·{label}三件套组', '套装', 96, '套', 7, 5,
        (62, 166, 889, 509) if color == 'white' else (147, 610, 917, 539), ['蕾米埃尔'],
        '同色蕾丝卡、双闪吧唧和多插大立牌各1件；FES限定价格。',
        component_ids=[f'remielle-badge-{color}', f'remielle-lace-card-{color}', f'remielle-large-stand-{color}'])
add('remielle-dual-stand-set', '蕾米埃尔·黑白大立牌套组', '套装', 140, '套', 7, 4,
    (16, 350, 1012, 1008), ['蕾米埃尔'], '仅包含黑白多插大立牌各1件，可组合；FES限定价格140元。',
    component_ids=['remielle-large-stand-white', 'remielle-large-stand-black'])
add('remielle-double-set', '蕾米埃尔·黑白六件套组', '套装', 182, '套', 7, 5,
    (62, 166, 1003, 983), ['蕾米埃尔'], '菜单名为双人套组：黑白蕾丝卡各1、黑白双闪吧唧各1、黑白多插大立牌各1，共6件；FES限定价。',
    component_ids=[f'remielle-{kind}-{color}' for kind in ['badge', 'lace-card', 'large-stand'] for color in ['white', 'black']])
add('remielle-shell-shikishi', '蕾米埃尔·贝壳银亚克力色纸', '色纸', 28, '张', 7, 6,
    (379, 1011, 577, 328), ['蕾米埃尔'], '250×140mm；贝壳银烫色，FES限定价。选用同页无标题遮挡的完整工艺效果图。')

# 第8弹：404系列，角色正背面/平铺版与组装版都只算一个单品。
angel_rows = [
    ('nangong', '南宫羽', (117, 120, 254, 478), (41, 151, 397, 397), (61, 142, 590, 476)),
    ('sunna', '千夏', (742, 418, 288, 481), (558, 535, 399, 397), (495, 548, 564, 438)),
    ('aria', '爱芮', (134, 823, 280, 547), (42, 939, 397, 397), (74, 916, 556, 452)),
]
for slug, char, stand_box, badge_box, instax_box in angel_rows:
    add(f'404-stand-{slug}', f'404系列·满版立牌·{char}款', '立牌', 37, '个', 8, 2,
        stand_box, [char], '17.5×21.5cm；平铺板和组装示意是同一款，保留组装图。')
    add(f'404-badge-{slug}', f'404系列·双闪徽章·{char}款', '徽章', 15, '个', 8, 3,
        badge_box, [char], '7.5cm。')
    add(f'404-instax-{slug}', f'404系列·拍立得·{char}款', '卡片', 8, '个', 8, 4,
        instax_box, [char], '7×10cm；同一张卡的正背面展示，未拆为两张。原菜单单位为个。')

# 这八篇没有Z系列的详细页；如实使用全品总表中的独立图，不拼造高清画面。
for slug, char, stand_box, badge_box in [
    ('harumasa', '浅羽悠真', (38, 695, 154, 186), (583, 722, 88, 86)),
    ('miyabi', '星见雅', (228, 697, 147, 184), (582, 803, 87, 83)),
    ('ellen', '艾莲', (387, 699, 126, 184), (650, 758, 87, 87)),
]:
    add(f'z-stand-{slug}', f'Z系列·满版立牌·{char}款', '立牌', 39, '个', 0, 1,
        stand_box, [char], '价格来自全品总表；当前所存八篇详细菜单未包含此系列，仅保留总表原生像素小图，不虚增尺寸或工艺。')
    add(f'z-badge-{slug}', f'Z系列·吧唧·{char}款', '徽章', 15, '枚', 0, 1,
        badge_box, [char], '价格来自全品总表；尺寸/工艺未列。')
add('remielle-random-postcard-gift', '蕾米埃尔随机明信片（消费赠品）', '卡片', None, '枚', 0, 1,
    (802, 1370, 231, 138), ['蕾米埃尔'], '购买任何商品均随机赠送蕾米埃尔明信片1枚；预览为黑白2款，原文明确随机，不拆为可自选款。', 'gift')

def component_set(slug, name, price, part, page, ids, characters):
    """原菜单只有双人集合图时，按明确的套组内容拼接原生裁图，不生成画面。"""
    pid = 'a08-moka-' + slug
    by_id = {p['id']: p for p in products}
    parts = [by_id['a08-moka-' + s] for s in ids]
    ims = [Image.open(ROOT / 'dist' / p['image']['src']).convert('RGB') for p in parts]
    cw = max(im.width for im in ims) + 20
    ch = max(im.height for im in ims) + 44
    sheet = Image.new('RGB', (cw * len(ims), ch), '#fffaf2')
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 18)
    placements = []
    for i, (p, im) in enumerate(zip(parts, ims)):
        x, y = i * cw + (cw - im.width) // 2, (ch - 34 - im.height) // 2
        sheet.paste(im, (x, y))
        draw.text((i * cw + 10, ch - 28), p['name'].split('·')[-1] + ' ×1', font=font, fill='#502838')
        placements.append(dict(productId=p['id'], source=p['image']['src'], x=x, y=y, width=im.width, height=im.height))
    target = OUT / f'{pid}.webp'
    sheet.save(target, 'WEBP', lossless=True, method=6)
    decoded = Image.open(target).convert('RGB')
    assert decoded.tobytes() == sheet.tobytes()
    for item, im in zip(placements, ims):
        assert decoded.crop((item['x'], item['y'], item['x'] + item['width'], item['y'] + item['height'])).tobytes() == im.tobytes()
    manifest.append(dict(id=pid, productId=pid, kind='component_overview', components=placements,
                         output=f'dist/assets/a08-mokabeibei/products/{pid}.webp', outputSize=list(sheet.size),
                         outputSha256=hashlib.sha256(target.read_bytes()).hexdigest(), pixelMatch=True))
    products.append(dict(id=pid, name=name, category='套装', price=price, unit='套', acquisition='sale',
                         characters=characters, sourcePart=part, sourceImage=page, creatorName='摩卡北北',
                         sourceUrl=sources[part]['url'], componentIds=[p['id'] for p in parts],
                         note='单人套组：该角色立牌、吧唧、御守各1件，不含明信片。总览由3件实际菜单裁图原尺寸排版，非原帖集合照。',
                         image=dict(src=f'assets/a08-mokabeibei/products/{pid}.webp', alt=name+' · 三件真实裁图总览',
                                    sourceWidth=sheet.width, sourceHeight=sheet.height,
                                    sourcePoster=f'assets/a08-mokabeibei-part{part}/menu-{page}.webp', kind='component_overview')))

for slug, char in [('miyabi', '星见雅'), ('harumasa', '浅羽悠真')]:
    component_set(f'newyear-single-set-{slug}', f'谨贺新年·{char}单人套组', 69, 5, 2,
                  [f'newyear-{slug}-stand', f'newyear-{slug}-badge', f'newyear-{slug}-charm'], [char])

assert len(products) == 56, len(products)
assert len(manifest) == len(products)
assert len({p['id'] for p in products}) == len(products)
assert len(posters) == 37, len(posters)
all_ids = {p['id'] for p in products}
for p in products:
    assert all(cid in all_ids for cid in p.get('componentIds', []))
result = dict(
    boothFacts=dict(number='A08', name='摩卡北北', event='绝区零FES2026', venue='杭州大会展中心',
                    dates=['2026-11-27', '2026-11-28', '2026-11-29'],
                    creator=dict(name='摩卡北北', xhsId=sources[0]['xhsId'], profileUrl=sources[0]['profileUrl']),
                    sourceUrl=sources[0]['url'], source='总表头部明确A08、2026.11.27—29、杭州大会展中心；每件优先链接逐款分篇。'),
    products=products, posters=posters,
    unreadable=[dict(productIds=[f'a08-moka-z-{kind}-{char}' for kind in ['stand', 'badge'] for char in ['harumasa', 'miyabi', 'ellen']],
                    field='higher_resolution_and_specs', reason='现有八篇详细菜单未含Z系列；六款均有总表独立小图和明确价格，尺寸工艺待补。')],
    counts=dict(products=len(products), independentProductImages=len(manifest), sale=55, gift=1, free=0,
                exactCropImages=54, componentOverviewImages=2, savedOriginals=len(posters)),
    method='全品总表与8篇36张分篇图交叉核对，按实际购买选项去重；54张原生像素裁图及2张三件套组总览逐像素验证。原始水印保留，打样照片不充当最终设计。',
    deduplication='总表与分篇同款合并；同款暗色工艺、正背面、组装及平铺图不重复计数。新增分篇明确标价的12个套组选项。')
(EVIDENCE / 'catalogue.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(EVIDENCE / 'products-manifest.json').write_text(json.dumps(dict(records=manifest), ensure_ascii=False, indent=2) + '\n')

review = EVIDENCE / 'review'
review.mkdir(exist_ok=True)
font = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 15)
for part in range(9):
    subset = [p for p in products if p['sourcePart'] == part]
    cols, cw, ch = 4, 270, 270
    sheet = Image.new('RGB', (cols * cw, ((len(subset) + cols - 1) // cols) * ch), '#f0f2f4')
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(subset):
        im = Image.open(ROOT / 'dist' / p['image']['src']).convert('RGB')
        im.thumbnail((254, 218))
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.paste(im, (x + (cw - im.width) // 2, y + 5 + (218 - im.height) // 2))
        label = p['name'].replace('Little Beauty·', '').replace('谨贺新年·', '')
        draw.text((x + 6, y + 226), label[:16], font=font, fill='#152030')
        second = label[16:32] + (f" · {p['price']}元/{p['unit']}" if p['price'] is not None else ' · 消费赠品')
        draw.text((x + 6, y + 247), second, font=font, fill='#152030')
    sheet.save(review / f'contact-sheet-part{part}.jpg', quality=94)
print(json.dumps(result['counts'], ensure_ascii=False))
