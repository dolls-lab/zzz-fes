#!/usr/bin/env python3
"""A01 第1—3页的人工视觉转录与精确裁图；不修改原图、不补画商品。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/a01'
ASSETS = ROOT / 'dist/assets/a01'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
IMAGES = {n: Image.open(EVIDENCE / f'menu-{n}.webp').convert('RGB') for n in (1, 2, 3)}
for n in IMAGES:
    shutil.copyfile(EVIDENCE / f'menu-{n}.webp', ASSETS / f'menu-{n}.webp')

products, manifest = [], []
unreadable = []

def add(pid, name, category, price, unit, page, box=None, characters=None, note='', acquisition='sale', image_status=None):
    p = dict(id=pid, name=name, category=category, acquisition=acquisition,
             characters=characters or [], price=price, unit=unit, note=note,
             sourceImage=page)
    if image_status:
        p['imageStatus'] = image_status
    if box:
        x, y, width, height = box
        original = IMAGES[page]
        assert 0 <= x < x + width <= original.width and 0 <= y < y + height <= original.height, pid
        cropped = original.crop((x, y, x + width, y + height))
        target = OUT / f'{pid}.webp'
        cropped.save(target, 'WEBP', lossless=True, method=6)
        with Image.open(target) as decoded:
            assert decoded.size == (width, height) and decoded.convert('RGB').tobytes() == cropped.tobytes(), pid
        p['image'] = dict(src=f'assets/a01/products/{pid}.webp', alt=f'{name} · 原摊宣独立裁图',
                          sourceWidth=width, sourceHeight=height,
                          sourcePoster=f'assets/a01/menu-{page}.webp')
        manifest.append(dict(productId=pid, source=f'evidence/a01/menu-{page}.webp',
                             sourceSize=list(original.size), crop=dict(x=x,y=y,width=width,height=height),
                             output=f'dist/assets/a01/products/{pid}.webp', outputSize=[width,height],
                             sourceSha256=hashlib.sha256((EVIDENCE/f'menu-{page}.webp').read_bytes()).hexdigest(),
                             outputSha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                             pixelMatch=True))
    products.append(p)

# 图1：色纸图中文字/英文缩写与名言条底部名字共同对应12款。
grid = [('astra','耀嘉音'),('yeshunguang','叶瞬光'),('yuzuha','浮波柚叶'),('yanagi','月城柳'),
        ('yixuan','仪玄'),('alice','爱丽丝'),('evelyn','伊芙琳'),('harumasa','浅羽悠真'),
        ('miyabi','星见雅'),('jane','简·杜'),('hugo','雨果'),('vivian','薇薇安')]
for i,(slug,char) in enumerate(grid):
    row,col=divmod(i,4)
    add(f'a01-p1-badge-{slug}',f'零号底片·双闪吧唧·{char}款','徽章',12,'枚',1,
        ([49,175,301,427][col],[224,350,477][row],123,123),[char],
        '58mm；银白葱底，赠背卡。图示单款12元/枚。')
    add(f'a01-p1-instax-{slug}',f'零号底片·双面拍立得·{char}款','卡片',5,'张',1,
        ([584,697,810,923][col],[219,346,474][row],72,114),[char],
        '6.5×10cm；单面浮雕冷烫金/银，双面覆触感膜。小图展示正面，背面见完整原图。')
    add(f'a01-p1-shikishi-{slug}',f'零号底片·触感银色纸·{char}款','色纸',25,'张',1,
        ([414,569,724,880][col],[680,785,891][row],149,97),[char],
        '14×21cm；亮银底，覆触感膜，流沙黑包边。')

charm_order=[grid[i] for i in [0,2,3,1,4,5,6,8,9,7,10,11]]
for i,(slug,char) in enumerate(charm_order):
    add(f'a01-p1-quote-charm-{slug}',f'零号底片·名言条挂件·{char}款','挂件',16,'个',1,
        (50+82*i,1066,74,322),[char],
        '2×9cm，1cm厚；全彩窗亚克力CNC切割，配银色珠链。原图另标全套12款168元。')
add('a01-p1-instax-set','零号底片·双面拍立得套装','套装',52,'套',1,
    (582,217,450,400),[c for _,c in grid],
    '原图同时标注5元/张、52元/套，展示12款；套装按原图整体保留，具体内容以现场为准。')
add('a01-p1-quote-charm-set','零号底片·名言条挂件全套12款','套装',168,'套',1,
    (49,1065,977,326),[c for _,c in charm_order],
    '原图明确全套12款168元；与单款16元/个作为不同购买选项。')

# 图2：满赠不叠加；消费门槛属于领取条件，不能作为商品单价。
gift_common='满赠不叠加，先到先得，赠完即止。'
add('a01-p2-matte-card','哑光小卡（消费赠品）','卡片',None,'张',2,(74,585,237,145),
    note='摊位任意消费赠1张；33/66/99元档均含小卡1张。标示总数1000张。'+gift_common,acquisition='gift')
gift_instax=[('red','红夜光拍立得',(346,589,211,141)),('gold-a','浮雕烫金拍立得·A款',(571,592,208,138)),('gold-b','浮雕烫金拍立得·B款',(792,591,209,139))]
for slug,title,box in gift_instax:
    add('a01-p2-instax-'+slug,title+'（满赠）','卡片',None,'张',2,box,
        note='消费满33元档：小卡1张+拍立得1张；66/99元档也含拍立得1张。三款各100张，可指定款式，不指定则随机。'+gift_common,acquisition='gift')
add('a01-p2-bag-winter','纸袋·冬日妄想款（满赠）','生活用品',None,'个',2,(76,843,255,225),
    note='消费满66元档：小卡1张+拍立得1张+纸袋1个；99元档也含纸袋1个。纸袋两款各50个，可指定款式；图中为同一款的不同面展示。'+gift_common,acquisition='gift')
add('a01-p2-bag-negative','纸袋·零号底片款（满赠）','生活用品',None,'个',2,(358,842,299,222),
    note='消费满66元档：小卡1张+拍立得1张+纸袋1个；99元档也含纸袋1个。纸袋两款各50个，可指定款式；图中为同一款的不同面展示。'+gift_common,acquisition='gift')
add('a01-p2-handdrawn-shikishi','手绘小色纸（满赠，样图未公布）','色纸',None,'张',2,
    note='消费满99元档：小卡1张+拍立得1张+纸袋1个+手绘小色纸1张。每日3—10张，单人单日限1；预制而非现场签绘。原图仅问号预告，没有可裁切的实际制品图。'+gift_common,
    acquisition='gift',image_status='not_published')
add('a01-p2-mini-squishy','迷你捏捏（关注无料，可自选角色）','其他',None,'个',2,(555,272,459,187),
    note='关注小红书「万谷丰登」赠1个，可自选角色；总数500个，三日分量。照片为多件混放样张，未列完整款名，因此暂不按不清晰款式拆条。',
    acquisition='free',image_status='source_group_sample')
unreadable.extend([
    {'productIds':['a01-p2-handdrawn-shikishi'],'field':'image','reason':'原摊宣仅问号预告，未发布具体手绘图案；没有编造商品图。'},
    {'productIds':['a01-p2-mini-squishy'],'field':'variant_names_and_individual_images','reason':'原图写可自选角色，但实物照片为多件混放且无款名；暂用原图样张，不推断完整可选款数。'},
])

# 图3：妄想天使对应同页海报上的 ARIA / NANGONG / SUNNA 标注。
angels=[('aria','爱芮','ARIA'),('nangong','南宫羽','NANGONG'),('sunna','千夏','SUNNA')]
for i,(slug,char,english) in enumerate(angels):
    add(f'a01-p3-winter-badge-{slug}',f'冬日妄想曲·彩绘浮雕双闪吧唧·{char}款','徽章',16,'枚',3,
        ([48,211,375][i],216,154,155),[char],
        f'75mm；仿彩绘浮雕工艺，幻彩蓝光星星底，赠背卡。角色对应同页海报英文标注{english}。')
    add(f'a01-p3-winter-instax-{slug}',f'冬日妄想曲·双面拍立得·{char}款','卡片',6,'张',3,
        ([50,213,377][i],460,113,177),[char],
        '6.5×10cm；单面满烫浮雕镭射银，双面覆触感膜。小图保留正面，背面可查看原图。')
    add(f'a01-p3-winter-clear-charm-{slug}',f'冬日妄想曲·透卡挂件·{char}款','挂件',25,'个',3,
        ([50,216,377][i],751,[164,154,163][i],280),[char],
        '本体7.7×13.6cm；亚克力，果冻星星挂绳+仿獭兔毛球，配件均可拆卸。')
    stand_boxes=[(47,1115,143,278),(191,1115,131,278),(328,1115,109,278)]
    add(f'a01-p3-winter-stand-{slug}',f'冬日妄想曲·单插立牌·{char}款','立牌',28,'个',3,
        stand_boxes[i],[char],'本体15cm，底座约6.5cm；亚克力。')

style_variants=[('dark-blue-yellow','深蓝发黄眼款'),('blue-green','蓝发绿眼款'),('white-wolf','白狼款'),
                ('green-gold','绿发金眼款'),('red-robot','红衣机器人款'),('blond-heterochromia','金发异色瞳款')]
puppet_boxes=[(550,211,76,249),(624,211,74,249),(698,211,71,249),(769,211,76,249),(845,211,74,249),(919,211,78,249)]
magnet_boxes=[(542,567,103,82),(649,567,105,84),(755,562,109,117),(563,651,78,138),(756,681,110,110),(643,651,111,139)]
uncertain_style=[]
for i,(slug,label) in enumerate(style_variants):
    pid=f'a01-p3-puppet-{slug}'
    add(pid,f'丽都STYLE·甩甩人偶挂件·{label}','挂件',28,'只',3,puppet_boxes[i],
        note='本体10cm+扣4.5cm；亚克力星星扣，赠长背卡。菜单未写角色名字，以独立图片选款，角色名待核。')
    uncertain_style.append(pid)
    pid=f'a01-p3-magnet-{slug}'
    add(pid,f'丽都STYLE·亚克力冰箱贴·{label}','生活用品',16,'个',3,magnet_boxes[i],
        note='约6.7—8.7cm；亚克力，背面满磁，赠背卡。菜单未写角色名字，以图片选款，角色名待核。')
    uncertain_style.append(pid)
for slug,label,box in [('dark-blue-yellow','深蓝发黄眼款',(557,856,223,157)),('blue-green','蓝发绿眼款',(809,854,223,160))]:
    pid=f'a01-p3-felt-board-{slug}'
    add(pid,f'丽都STYLE·大毛毡板·{label}（场限）','生活用品',20,'个',3,box,
        note='场限；21×30cm；毛毡。菜单未写角色名字，以图片选款，角色名待核。')
    uncertain_style.append(pid)
add('a01-p3-winter-a3-poster','冬日妄想曲·A3海报（场限）','海报',33,'张',3,(651,1040,382,278),
    [c for _,c,_ in angels],note='场限；29×40cm；艺术微喷，珠光铜面纸，配海报筒包装。')
unreadable.append({'productIds':uncertain_style,'field':'characters','reason':'该页14个丽都STYLE选项未标角色姓名；用原图外观描述区分，并各自裁图，不凭不确定记忆填角色名。'})

assert len(products)==85, len(products)
assert len(manifest)==84, len(manifest)
assert len({p['id'] for p in products})==len(products)
source=json.loads((EVIDENCE/'source.json').read_text())
result={'boothFacts':{'number':'A01','name':'万谷丰登','hall':'4号馆同人区','event':'绝区零FES2026',
        'source':'各页顶部印有绝区零FES2026、4号馆同人区、A01、万谷丰登；具体日期未在这三页单独标出。',
        'creator':{'name':'万谷丰登','xhsId':'6786535142','profileUrl':source['profileUrl']},
        'creatorVerification':'小红书号由root通过作者主页直接核对后提供。',
        'sourceUrl':source['url']},
        'products':products,'unreadable':unreadable,
        'counts':{'products':len(products),'independentImages':len(manifest),'sale':sum(p['acquisition']=='sale' for p in products),
                  'gift':sum(p['acquisition']=='gift' for p in products),'free':sum(p['acquisition']=='free' for p in products)},
        'method':'逐页视觉读取；原生像素范围精确裁切，lossless WebP；每张输出重新解码与原图对应像素逐一一致校验。'}
(EVIDENCE/'catalogue-1-3.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(EVIDENCE/'products-manifest-1-3.json').write_text(json.dumps({'records':manifest},ensure_ascii=False,indent=2)+'\n')

# 仅供人工复核的联系表，不替代独立商品图片。
font_path='/System/Library/Fonts/PingFang.ttc'
try:
    font=ImageFont.truetype(font_path,14)
except OSError:
    font=ImageFont.load_default()
review=EVIDENCE/'review'
review.mkdir(exist_ok=True)
for page in (1,2,3):
    subset=[p for p in products if p['sourceImage']==page and p.get('image')]
    cols=6; cw,ch=180,190
    sheet=Image.new('RGB',(cols*cw,((len(subset)+cols-1)//cols)*ch),'#f3f5f7')
    draw=ImageDraw.Draw(sheet)
    for index,p in enumerate(subset):
        im=Image.open(ROOT/'dist'/p['image']['src']).convert('RGB')
        im.thumbnail((166,145))
        x=(index%cols)*cw; y=(index//cols)*ch
        sheet.paste(im,(x+(cw-im.width)//2,y+4+(145-im.height)//2))
        label=p['name'].replace('零号底片·','').replace('冬日妄想曲·','').replace('丽都STYLE·','')
        draw.text((x+6,y+152),label[:12],font=font,fill='#1d2230')
        draw.text((x+6,y+171),label[12:24],font=font,fill='#1d2230')
    sheet.save(review/f'contact-sheet-p{page}.jpg',quality=93)
print(json.dumps(result['counts'],ensure_ascii=False))
