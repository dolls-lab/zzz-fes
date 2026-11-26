#!/usr/bin/env python3
"""保存B04一打柯基参展预告原图；本帖未公布商品菜单，不虚构制品。"""
from pathlib import Path
from PIL import Image
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/b04-corgi'
ASSETS = ROOT / 'dist/assets/b04-corgi'
ASSETS.mkdir(parents=True, exist_ok=True)
source = json.loads((EVIDENCE / 'source.json').read_text())
posters, manifest = [], []
for n in range(1, 8):
    original = EVIDENCE / f'menu-{n}.webp'
    target = ASSETS / f'menu-{n}.webp'
    shutil.copyfile(original, target)
    assert original.read_bytes() == target.read_bytes()
    with Image.open(original) as im:
        dimensions = list(im.size)
    digest = hashlib.sha256(original.read_bytes()).hexdigest()
    posters.append(dict(src=f'assets/b04-corgi/menu-{n}.webp', page=n, type='announcement_art',
                        width=dimensions[0], height=dimensions[1],
                        description='参展确认插画；印有创作者一打柯基、B04、杭州大会展中心。没有商品名称、类型、售价或获取条件。'))
    manifest.append(dict(id=f'b04-corgi-announcement-{n}', kind='unchanged_original',
                         source=f'evidence/b04-corgi/menu-{n}.webp', output=f'dist/assets/b04-corgi/menu-{n}.webp',
                         sourceSize=dimensions, outputSize=dimensions,
                         sourceSha256=digest, outputSha256=hashlib.sha256(target.read_bytes()).hexdigest(), byteMatch=True))

creator = dict(name='一打柯基', xhsId=source.get('xhsId'), profileUrl=source['profileUrl'])
result = dict(
    boothFacts=dict(number='B04', name='猫毛过敏中心', event='绝区零FES2026',
                    venue='杭州大会展中心', dates=['2026-11-27', '2026-11-28', '2026-11-29'],
                    creator=creator, sourceUrl=source['url'],
                    coCreators=['艾比里德尔', '-茗明竹-'],
                    source='七张预告均明确B04、一打柯基和杭州大会展中心；帖子正文确认摊名、11.27—11.29及合摊作者。'),
    status='awaiting_product_menu',
    description='已确认B04猫毛过敏中心及作者一打柯基；本帖只有参展插画，商品菜单待补。',
    missing=['逐款制品菜单', '商品价格与单位', '赠品及活动条件'],
    products=[], posters=posters,
    unreadable=[dict(field='products_and_prices', sourceImages=list(range(1, 8)),
                    reason='这7张是参展确认插画，不是商品菜单。未给出制品名称、载体、款式、价格或赠品活动条件；不能将插画人物拆分为可购买谷子。',
                    nextEvidenceNeeded='作者或联合摊位后续发布的制品菜单、价格表和活动规则。')],
    counts=dict(products=0, independentProductImages=0, sale=0, gift=0, free=0, activities=0, savedOriginals=7),
    method='逐张视觉核对，保留7张完整原图并逐字节校验。没有可据以裁切独立实物制品的展示图，因此未生成伪商品图。')
(EVIDENCE / 'catalogue.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(EVIDENCE / 'products-manifest.json').write_text(json.dumps(dict(records=manifest, productCrops=[]), ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result['counts'], ensure_ascii=False))
