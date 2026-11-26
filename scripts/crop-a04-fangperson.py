#!/usr/bin/env python3
"""方person也 A04：人工视觉转录和原图无损裁切，可重复执行。"""
from pathlib import Path
from collections import Counter
from PIL import Image, ImageOps, ImageDraw
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence/a04-fangperson'
ASSETS = ROOT / 'dist/assets/a04-fangperson'
OUT = ASSETS / 'products'
OUT.mkdir(parents=True, exist_ok=True)
images = {p: Image.open(EVIDENCE / f'menu-{p}.webp').convert('RGB') for p in range(1, 5)}
for p in images:
    shutil.copyfile(EVIDENCE / f'menu-{p}.webp', ASSETS / f'menu-{p}.webp')
products, manifest = [], []

def add(p, key, name, category, price, unit, box, *, characters=(), note='', acquisition='sale', group=None):
    pid = f'a04-fp-p{p}-{key}'
    x, y, w, h = box
    assert min(x, y) >= 0 and min(w, h) > 0 and x+w <= images[p].width and y+h <= images[p].height, (pid, box)
    crop = images[p].crop((x,y,x+w,y+h))
    target = OUT / f'{pid}.webp'
    crop.save(target, 'WEBP', lossless=True, method=6)
    with Image.open(target) as check:
        assert check.size == (w, h) and check.convert('RGB').tobytes() == crop.tobytes(), pid
    rel = target.relative_to(ROOT/'dist').as_posix()
    suffix = f'原摊宣图{p}；图片为原图实际裁切，宣图示意以实物为准。'
    if not characters:
        suffix += '原图未提供清晰可核对的中文角色名，按图示款号记录，角色待确认。'
    products.append(dict(id=pid, name=name, category=category, acquisition=acquisition,
        characters=list(characters), price=price, unit=unit, note=(note+'；' if note else '')+suffix,
        sourceImage=p, groupId=group or f'a04-fp-p{p}-{key}',
        image=dict(src=rel, alt=name+' · 原摊宣切图', sourceWidth=w, sourceHeight=h,
                   sourcePoster=f'assets/a04-fangperson/menu-{p}.webp')))
    manifest.append(dict(productId=pid, source=f'evidence/a04-fangperson/menu-{p}.webp',
                         crop=dict(x=x,y=y,width=w,height=h), output=rel, width=w,height=h))

def variants(p, key, series, kind, category, price, unit, boxes, note='', characters=None):
    for i, box in enumerate(boxes, 1):
        chars = characters[i-1] if characters else ()
        suffix = '·'+'／'.join(chars) if chars else f'·款{i:02}'
        add(p, f'{key}-{i:02}', f'{series}·{kind}{suffix}', category, price, unit, box,
            characters=chars, note=note, group=f'a04-fp-p{p}-{key}')

# 第1张为封面，照片中的摆件已在第3张菜单录入，不重复作为商品。
# 第2张为补丁，明示纸质杯垫6/A3海报18/薇薇安明信片6。
add(2, 'crush-coaster', 'Crush·莱卡恩纸质杯垫', '生活用品', 6, '张', (127,256,385,383), characters=('莱卡恩',))
add(2, 'crush-poster', 'Crush·莱卡恩A3海报', '海报／挂画', 18, '张', (568,248,391,550), characters=('莱卡恩',))
add(2, 'vivian-postcard', '薇薇安·明信片', '明信片', 6, '张', (347,926,315,470), characters=('薇薇安',))

# 第3张正式菜单，左栏。
variants(3,'midsummer-badge','仲夏晴光','双闪吧唧','徽章',16,'枚',[(34,73,87,89),(125,73,90,89)])
variants(3,'midsummer-acrylic','仲夏晴光','亚克力立牌','立牌',30,'个',[(34,168,78,109),(115,168,78,109)],
         note='原图该项写“亚克力普牌”（小字待复核），此处以亚克力立牌归类。')
summer_paper=[(220,70,107,140),(329,70,109,141)]
variants(3,'midsummer-postcard','仲夏晴光','触感银明信片','明信片',8,'张',summer_paper,note='同款前后叠放为正反面示意，未拆成两个商品。')
variants(3,'midsummer-wallart','仲夏晴光','白画布挂画','海报／挂画',45,'幅',summer_paper,
         note='原图列有挂画价格，但未给独立实物图；暂使用同系列对应画面示意，挂画成品形式待确认。')
variants(3,'supper-badge','最后的晚宴','双闪吧唧','徽章',16,'枚',[(34,331,91,93),(128,331,92,93)])
variants(3,'supper-polaroid','最后的晚宴','逆向镭射拍立得','拍立得／卡片',6,'张',[(226,319,102,111),(331,319,101,111)],note='前后叠放为同款正反面。')
variants(3,'supper-clearcard','最后的晚宴','亚克力透卡','透卡',25,'张',[(34,434,136,134),(173,434,134,134)])
variants(3,'season-polaroid','季隙','拍立得','拍立得／卡片',6,'张',[(43,628,88,115),(137,629,77,114)],note='工艺修饰词在源图过小，未强行转录。')
variants(3,'season-postcard','季隙','触感银明信片','明信片',8,'张',[(222,615,107,143),(329,615,105,143)])
variants(3,'season-fridge','季隙','冰箱贴摆件','生活用品',28,'个',[(34,758,124,115),(163,758,129,115)],note='同款图示含主件及配件，按完整一件保留。')

# 第3张中栏。
add(3,'drift-badge','游离态·双闪吧唧','徽章',16,'枚',(510,74,90,91))
add(3,'drift-polaroid','游离态·逆向镭射拍立得','拍立得／卡片',6,'张',(609,74,123,90),note='前后叠放为同款正反面。')
add(3,'drift-shikishi','游离态·艺术微喷色纸','色纸',25,'张',(475,169,189,108))
add(3,'dream-badge','清醒梦·双闪吧唧','徽章',16,'枚',(466,330,119,116))
add(3,'dream-polaroid','清醒梦·拍立得','拍立得／卡片',6,'张',(594,334,73,112),note='工艺修饰词在源图过小，未强行转录。')
add(3,'dream-postcard','清醒梦·触感银明信片','明信片',8,'张',(675,319,101,129))
add(3,'writeprotect-charm','写保护·仿软盘挂件','挂件',20,'个',(555,531,132,89),note='同一挂件正反面示意，不拆为两款。')
add(3,'writeprotect-polaroid','写保护·逆向镭射拍立得','拍立得／卡片',6,'张',(693,533,84,86))
variants(3,'wonder-card','Wonder','方卡','拍立得／卡片',6,'张',[(565,673,94,95),(668,673,96,95),(565,773,94,95),(668,773,96,95)])

# 第3张右栏。小天使款独立标价，其余13款45；补丁明确PVC摆件不参与满赠。
variants(3,'one-badge','the One','双闪吧唧','徽章',16,'枚',[(988,59,85,86),(1083,59,86,86)])
variants(3,'one-polaroid','the One','触感银拍立得','拍立得／卡片',6,'张',[(806,152,91,123),(900,152,92,123),(995,152,91,123),(1088,152,91,123)])
pvc_boxes=[(820,334,59,84),(887,349,61,70),(961,348,60,72),(1029,349,61,71),
           (819,426,61,74),(890,430,59,70),(957,428,65,73),(1028,426,60,76),
           (819,517,63,69),(887,515,61,71),(957,505,65,81),(1030,512,61,75),(1103,511,63,75)]
variants(3,'pvc','PVC摆件','普通款','摆件',45,'个',pvc_boxes,note='第2张补充说明：PVC摆件不参与满赠；款号依菜单先上后下、从左到右。')
add(3,'pvc-angel','PVC摆件·小天使款','摆件',52,'个',(1104,382,65,99),note='原图单独标注小天使款52R；PVC摆件不参与满赠。',group='a04-fp-p3-pvc')
variants(3,'summer-box','悠悠夏日','亚克力盒子（单人）','摆件',25,'个',[(810,658,104,119),(934,636,55,66),(914,703,58,68),(976,703,45,68)],
         note='原图给一个盒子成品和其余单人图案；图案示意的款式尚无独立成品照片。')
add(3,'summer-cardset','悠悠夏日·小卡套组（4人）','拍立得／卡片',12,'套',(1022,644,151,213),note='原图明示4人套组，四张完整保留，不拆单张。')

# 第3张满赠。套组组成/选择范围未详述的保留整体，不能据展示图推成可自选单片。
add(3,'gift-paper','满38·任意纸片套组','拍立得／卡片',0,'套',(1213,122,333,292),acquisition='gift',
    note='消费满38赠任意纸片套组一套；图片展示多种纸片，具体套组组成、可选范围未写明，因此整组记录，不拆售。PVC摆件不参与满赠。')
add(3,'gift-fes-set','满68·FES限定异亚＋杯垫套组','生活用品',0,'套',(1270,464,196,97),acquisition='gift',
    note='消费满68赠FES限定异亚＋杯垫一套；“异亚”沿用原图写法，套组完整保留。PVC摆件不参与满赠。')
for i,b in enumerate([(1208,631,186,145),(1403,591,138,188)],1):
    add(3,f'gift-bag-{i:02}',f'满38·白卡纸袋·款{i:02}','生活用品',0,'份',b,acquisition='gift',
        note='消费满38赠任意白卡纸袋一份；同款多只/正反面仅为示意。PVC摆件不参与满赠。',group='a04-fp-p3-gift-bag')
add(3,'gift-stand','满128·亚克力立牌','立牌',0,'份',(1317,825,106,158),acquisition='gift',
    note='消费满128赠亚克力立牌一份；PVC摆件不参与满赠。')

# 第4张左栏。
add(4,'relax-postcard','放空日·触感银明信片','明信片',8,'张',(37,77,130,95))
add(4,'relax-shikishi','放空日·双闪色纸','色纸',25,'张',(173,79,137,94))
add(4,'relax-album','放空日·皮质卡册','收纳',45,'本',(37,183,115,109),note='同一卡册前后视图。')
add(4,'relax-wallart','放空日·白画布挂画','海报／挂画',45,'幅',(160,185,149,104))
add(4,'curtain-postcard','银幕之间·逆向镭射明信片','明信片',8,'张',(35,394,128,94))
add(4,'curtain-shikishi','银幕之间·无边色纸','色纸',20,'张',(172,397,134,90))
add(4,'curtain-film','银幕之间·菲林胶片','拍立得／卡片',12,'张',(35,496,111,82))
add(4,'curtain-wallart','银幕之间·白画布挂画','海报／挂画',45,'幅',(151,493,157,110))
variants(4,'hatching-fridge','天使孵化中','亚克力冰箱贴','生活用品',12,'个',[(43,718,65,71),(109,719,63,70),(44,790,61,60),(109,788,59,64)])
variants(4,'hatching-charm','天使孵化中','仿拓麻歌子挂件','挂件',20,'个',[(176,728,63,75),(242,729,62,73),(210,801,63,66)])

# 第4张妄想色心跳：明信片标明“套组15”，保持三张一套。
variants(4,'heartbeat-card','妄想色心跳','对裱小卡','拍立得／卡片',4,'张',[(344,76,70,91),(417,75,72,91),(375,134,69,84)],
         note='同款正反两面叠放；第一款在源图下部被第三款卡片遮挡，保留源图实际可见部分。')
variants(4,'heartbeat-clearcard','妄想色心跳','爱心透卡','透卡',12,'张',[(542,77,98,68),(497,139,98,78),(590,143,98,74)])
variants(4,'heartbeat-stand','妄想色心跳','亚克力立牌','立牌',25,'个',[(686,52,70,169),(759,52,70,169),(833,52,78,169)])
add(4,'heartbeat-postcardset','妄想色心跳·明信片套组','明信片',15,'套',(535,237,254,113),note='原图明示“明信片套组15R”，按展示的三张整体记录，不拆单张。')
variants(4,'heartbeat-photostick','妄想色心跳','Q版打卡棒','拍照道具',10,'个',[(342,222,60,125),(409,222,61,125),(473,222,60,126)])

# 第4张限时邀约：五款独立周边；小卡为每个人物的大小形象两张套组。
variants(4,'invite-badge','限时邀约','双闪吧唧','徽章',16,'枚',[(339,415,57,57),(398,415,56,57),(455,415,56,57),(511,415,58,57),(568,415,57,57)])
variants(4,'invite-polaroid','限时邀约','拍立得','拍立得／卡片',6,'张',[(339,479,56,81),(397,479,55,81),(454,479,55,81),(511,479,55,81),(569,479,55,81)],note='工艺修饰词在源图过小，未强行转录。')
variants(4,'invite-stand','限时邀约','亚克力立牌','立牌',25,'个',[(337,567,70,108),(407,567,68,108),(474,567,68,108),(542,567,68,108),(610,567,68,108)])
variants(4,'invite-qstand','限时邀约','Q版立牌','立牌',10,'个',[(636,397,56,80),(693,397,56,80),(751,397,56,80),(809,397,56,80),(866,397,56,80)])
variants(4,'invite-cardset','限时邀约','小卡套组','拍立得／卡片',8,'套',[(631,479,99,71),(730,479,100,71),(831,479,93,71),(730,550,100,73),(831,550,93,73)],
         note='每款保留原图相邻的同人物普通版与Q版两张；原图标注小卡套组8R，未拆为单张。')

# 第4张海岸绮梦：四个组装展示＋一个完整板件展示，均按满版立牌30。
variants(4,'coast-card','海岸绮梦','逆镭小卡','拍立得／卡片',8,'张',[(969,277,49,72),(1053,277,49,74),(1137,276,48,77),(1010,332,45,70),(1096,330,46,74)],
         note='同款正反面在原图叠放，此处切取正面可见区域；少量边角被邻近款式遮挡。')
variants(4,'coast-stand','海岸绮梦','满版立牌','立牌',30,'个',[(961,405,75,132),(1037,404,57,133),(1098,406,55,131),(1161,406,68,132),(972,537,163,139)],
         note='第五款展示整版未组装板件，按一个完整立牌记录。')

# 第4张甜梦之约卡面印有Vivian / Ellen，中文名采用已核对对应。
ve=[('薇薇安',),('艾莲',)]
variants(4,'sweet-badge','甜梦之约','双闪吧唧','徽章',16,'枚',[(1262,78,65,65),(1327,78,66,65)],characters=ve)
variants(4,'sweet-polaroid','甜梦之约','触感银拍立得','拍立得／卡片',6,'张',[(1262,146,64,84),(1327,146,67,84)],characters=ve)
variants(4,'sweet-stand','甜梦之约','亚克力立牌','立牌',25,'个',[(1394,56,78,161),(1471,56,77,161)],characters=ve)
variants(4,'sweet-lacecard','甜梦之约','白瓷蕾丝卡','拍立得／卡片',68,'张',[(1398,217,74,101),(1473,217,74,101)],characters=[('艾莲',),('薇薇安',)])

# 第4张影池独舞、圣骑士。
add(4,'dance-postcard','影池独舞·触感银明信片','明信片',12,'张',(1281,390,103,130))
add(4,'dance-stand','影池独舞·立体立牌','立牌',68,'个',(1278,525,126,143))
add(4,'dance-shikishi','影池独舞·双闪色纸','色纸',25,'张',(1407,373,122,178))
add(4,'knight-cardset','圣骑士·触感银拍立得＋异形卡','拍立得／卡片',12,'套',(1283,731,95,222),note='原图价格写为拍立得＋异形卡12R，完整两件组合，未拆单卖；异形卡的工艺小字待确认。')
add(4,'knight-stand','圣骑士·双插立牌','立牌',68,'个',(1397,712,130,173))

# 第4张天使来电。仿拓麻歌子制品按手机链35、挂件12区分。
variants(4,'call-card','天使来电','逆镭小卡','拍立得／卡片',8,'张',[(346,752,44,72),(428,751,44,74),(388,803,44,68)],
         note='原图为正反面示意，此处切取正面可见区域；后排卡片有少量边角被前排局部遮挡。')
variants(4,'call-bag','天使来电','果冻包','包袋',45,'个',[(535,732,88,88),(627,733,100,88),(580,781,101,88)],
         note='后排包在原图局部被前排包遮挡，保留实际可见原图。')
variants(4,'call-fridgestand','天使来电','手机支架冰箱贴','生活用品',16,'个',[(772,755,66,76),(801,799,67,74),(859,744,61,131)],
         note='每款为一个手机支架冰箱贴；绿色款源图下部被粉色款遮挡。')
add(4,'call-phonechain','天使来电·拓麻歌子手机链','挂件',35,'个',(933,727,105,147))
variants(4,'call-charm','天使来电','拓麻歌子挂件','挂件',12,'个',[(1034,765,63,104),(1097,806,54,63),(1153,806,52,63)],
         note='左款显示金属挂扣，另外两款为机身图示；售价均按原图挂件12R。')
for i,b in enumerate([(792,900,108,149),(900,895,111,155)],1):
    add(4,f'free-arrival-{i:02}',f'到摊无料·图示款{i:02}','拍立得／卡片',0,'份',b,acquisition='free',
        note='原图只标“到摊无料”，未写材质、尺寸、领取数量及是否可自选，需摊位现场确认。',group='a04-fp-p4-free-arrival')

assert len({p['id'] for p in products}) == len(products)
counts=Counter(p['sourceImage'] for p in products)
catalogue=dict(
    boothFacts=dict(number='A04', name='吼吼方薯八重奏', author='方person也', creatorXhsId='6138737789',
        event='绝区零FES2026', dates=['2026-11-27','2026-11-28','2026-11-29'], sourcePages=[1,2,3,4],
        sourceNoteId='6b056287000000002203a3e6', notes=['第1张为封面；第2张补充菜单；第3、4张正式菜单。','PVC摆件不参与满赠。']),
    products=products,
    unreadable=[
        dict(page=3, field='仲夏晴光亚克力商品工艺名', detail='30R标签疑似“亚克力普牌”；按亚克力立牌录入，完整原图保留。'),
        dict(page=3, field='季隙及清醒梦拍立得工艺词', detail='6R明确，前缀小字未能可靠辨别，使用通用拍立得名称。'),
        dict(page=4, field='限时邀约拍立得工艺词', detail='6R明确，前缀小字未能可靠辨别，使用通用拍立得名称。'),
        dict(page=4, field='圣骑士异形卡工艺词', detail='与触感银拍立得合售12R明确，异形卡的工艺小字待确认。'),
        dict(page=[3,4], field='多数角色名字', detail='无清晰可核对文字时以款号记录，characters留空；未凭外观强行猜测。'),
        dict(page=3, field='满38纸片套组', detail='套组具体组成、是否自选、各款领取规则未写明；以完整赠品选项记录。'),
        dict(page=4, field='到摊无料', detail='两张预览图但未写材质、尺寸、是否自选及每人数量。'),
    ],
    counts=dict(total=len(products), page2=counts[2], page3=counts[3], page4=counts[4],
                sale=sum(p['acquisition']=='sale' for p in products), gift=sum(p['acquisition']=='gift' for p in products), free=sum(p['acquisition']=='free' for p in products)),
    reviewNotes=['图片均以原始像素裁切保存，不重绘、不凭空补全被遮挡部分。','同一件的前后面保持在一张图；明确套组保持整体。','仲夏晴光挂画未单独展示成品，采用对应画面预览并注明。','部分小卡、果冻包、手机支架原海报存在遮挡，商品注释中标记。'])
(EVIDENCE/'catalogue.json').write_text(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n')
(EVIDENCE/'products-manifest.json').write_text(json.dumps(dict(schemaVersion=1,products=manifest),ensure_ascii=False,indent=2)+'\n')

# 复核索引图只用于审查；应用读取的是每个商品的独立WebP。
for page in [2,3,4]:
    entries=[p for p in products if p['sourceImage']==page]
    cols,cellw,cellh=8,160,185
    sheet=Image.new('RGB',(cols*cellw,((len(entries)+cols-1)//cols)*cellh),'#e8e8e8')
    draw=ImageDraw.Draw(sheet)
    for i,p in enumerate(entries):
        im=Image.open(ROOT/'dist'/p['image']['src']).convert('RGB')
        thumb=ImageOps.contain(im,(150,153))
        x,y=(i%cols)*cellw,(i//cols)*cellh
        sheet.paste(thumb,(x+(cellw-thumb.width)//2,y+(156-thumb.height)//2))
        label=p['id'].replace('a04-fp-','')
        draw.text((x+4,y+157),label,fill='black')
        draw.text((x+4,y+171),f"{p['price']} / {p['acquisition']}",fill='black')
    sheet.save(EVIDENCE/f'review-crops-p{page}.jpg',quality=92)
print(json.dumps(catalogue['counts'],ensure_ascii=False))
