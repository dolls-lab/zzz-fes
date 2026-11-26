# -*- coding: utf-8 -*-
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1];E=R/'evidence/a07-hamburger-part2';S=json.loads((E/'source.json').read_text());rows=[]
A=['爱芮','千夏','南宫羽'];P=['哲','铃'];T=['林德薇恩','艾尔妲','德蕾琪娜']
def add(k,n,cat,price,page,box,chars=(),note='',acq='sale',unit=''):
 rows.append(dict(id='a07-hamburger-'+k,name=n,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=page,box=box))
add('angels-badge','妄想天使·双闪徽章','徽章',16,2,[102,176,203,288],A)
add('angels-wallcloth','妄想天使·挂布','海报',24,2,[207,168,484,301],A)
add('angels-sticker-pack','妄想天使·闪砂贴纸包','贴纸',12,2,[509,176,662,307],A,'按整包售卖，不拆开图中角色。',unit='包')
for i,(ch,b,magnet) in enumerate([('爱芮',[704,168,797,305],[329,356,427,453]),('千夏',[804,167,901,305],[285,435,385,532]),('南宫羽',[905,167,1005,307],[387,431,487,533])],1):
 add(f'angels-stand-{i}',f'妄想天使·{ch}·变色龙亚克力立牌','摆件',25,2,b,[ch])
 add(f'angels-magnet-{i}',f'妄想天使·{ch}·磨砂板亚克力冰箱贴','生活用品',19,2,magnet,[ch])
add('angels-transfer','妄想天使·转印贴＋半切闪砂贴纸','贴纸',12,2,[107,351,255,535],A,'原帖按套售卖。',unit='套')
add('angels-porcelain-cards','妄想天使·白瓷小卡组合装','卡片',16,2,[515,350,757,525],A,'正反图共同展示，整套16元，不拆单卡。',unit='套')
add('angels-egg-badges','妄想天使·双闪蛋形徽章套组','徽章',28,2,[775,381,983,495],A,'三枚一套。',unit='套')
add('trio-hot-card','挽挽挽昼·烫色小卡','卡片',6,2,[110,583,206,718],[],'小卡图示单角色尚未可靠对应姓名，暂不猜填。',unit='张')
for i,(ch,b) in enumerate([('艾尔妲',[202,610,313,718]),('林德薇恩',[307,592,408,713]),('德蕾琪娜',[399,571,558,648])],1):add(f'trio-stick-{i}',f'挽挽挽昼·{ch}·木制打卡棒','生活用品',15,2,b,[ch])
for i,(ch,coaster,stand) in enumerate([('蕾米埃尔',[575,587,664,663],[526,660,614,729]),('可可',[665,586,756,665],[634,660,714,730])],1):
 add(f'milk-coaster-{i}',f'奶茶时间·{ch}·杯垫','生活用品',16,2,coaster,[ch])
 add(f'milk-stand-{i}',f'奶茶时间·{ch}·彩窗厚立','摆件',15,2,stand,[ch])
add('milk-stamp-set','奶茶时间·双烫邮票组','卡片',8,2,[790,590,924,693],['蕾米埃尔','可可'],'两张一套。',unit='套')
add('vampire-cd-card','克拉蕾＆洛克茜·双烫CD明信片','明信片',6,2,[91,797,245,913],['克拉蕾','洛克茜'],'原图同一件卡片的双面/外包装展示。')
add('card-holder','布梦卡套（原款名待核）','生活用品',15,2,[283,789,419,918],[],'款名字体小；15元与卡套类型清楚，前后为同一件。')
for i,(ch,b) in enumerate([('雨果',[454,1014,781,1435]),('薇薇安',[741,978,1068,1399])],1):
 add(f'manager-card-{i}',f'一日店长·{ch}·触感膜小卡','卡片',4,3,b,[ch],'寄售：黄发带温水手洗红围巾；5.4×8.5cm，双面对裱触感膜。原帖声明以宣图/现场实物为准，不能按旧总菜单设计稿认货。',unit='张')
 rows[-1]['creatorName']='黄发带温水手洗红围巾（寄售）';rows[-1]['promotionExclusion']='麦麦满赠仅限本人制品；寄售商品不擅自计入。'
add('calydon-cards','卡吕冬之子·异形双烫明信片套组','明信片',8,5,[21,852,995,1425],['凯撒','露西','派派','莱特','柏妮思','波可娜'],'唱片形9.8×9.8cm一张，拨片形3.2×2.6cm两张，三张为一组。',unit='组')
add('green-mini-badge','绿色角色图示款·双闪迷你徽章','徽章',6,2,[834,742,932,839],[],'角色名称小字尚未可靠辨清，保留原图待核。')
add('piper-badge','派派·双闪长方徽章','徽章',12,5,[132,67,391,446],['派派'],'4.4×7cm，红铜拉丝闪底；少量余量。')
add('piper-card','派派·哑膜小卡','卡片',4,5,[480,353,1080,896],['派派'],'5.4×8.5cm，哑膜对裱小卡；正反为同一张。')
for i,b in enumerate([[30,51,379,337],[397,68,737,336]],1):add(f'phaethon-thick-{i}',f'法厄同·彩窗厚亚克力立牌·图示款{i}','摆件',15,4,b,P,'9×7cm；两种双人图案分别售卖。')
add('phaethon-stickers','法厄同·闪砂全切贴纸包','贴纸',8,4,[73,522,601,931],P,'6×8cm，一套两张。',unit='包')
add('phaethon-fan','法厄同·彩窗透扇','生活用品',8,4,[595,309,1078,1014],P,'17.5×17.5cm，少量余量。',unit='把')
add('phaethon-cd','法厄同·仿CD亚克力套组','摆件',28,4,[227,1053,1078,1395],P,'13.8×11.8cm亚克力CD盒、11×11cm仿CD彩窗亚克力、棉彩纸明信片，整组28元。',unit='组')
add('concert-stand','演奏时间！·彩窗满版三插立牌','摆件',38,3,[551,338,1078,652],P+['伊埃斯'],'14×21cm；使用第二弹明确最终宣图，不重复录入旧总菜单设计稿。')
add('concert-stamps','演奏时间！·双烫邮票组','卡片',8,3,[60,679,513,994],P,'4.5×6.5cm，一套两张。',unit='套')
for k,n,cat,pr,b in [('badge','大椭圆徽章','徽章',16,[558,1183,657,1333]),('tag','花边标签','卡片',6,[668,1192,745,1316]),('syringe','针筒邮票套组','卡片',15,[757,1184,871,1331]),('capsule','药丸徽章套组','徽章',18,[872,1203,1001,1319])]:add('fione-'+k,'菲欧妮·'+n,cat,pr,8,b,['菲欧妮'],'针筒/药丸两种图案按套组，不拆成单张或单枚。' if k in ['syringe','capsule'] else '')
# Only the blue-author promotion. Consignment items above have a separate creator.
add('gift-follow-card','关注麦麦小红书赠·哲铃明信片','满赠',None,2,[101,1132,206,1249],P,'关注麦O劳美味大汉堡小红书领取1张；原图两面不拆开。','gift')
rows[-1]['giftCondition']={'creatorName':S['author'],'type':'follow-account'}
for i,(ch,b) in enumerate([('蕾米埃尔',[213,1132,350,1189]),('可可',[211,1193,350,1255])],1):
 add(f'gift-cupsleeve-{i}',f'麦麦随单附赠·{ch}杯套','满赠',None,2,b,[ch],'随单附赠；原图写蕾米、可可杯套各×1。','gift');rows[-1]['giftCondition']={'creatorName':S['author'],'type':'with-order'}
for i,(label,ch,b) in enumerate([('妄想天使',A,[379,1106,578,1177]),('法厄同',P,[404,1171,608,1247]),('三挽昼',T,[381,1243,577,1313])],1):
 add(f'gift-cards-{i}',f'麦麦满50赠·方卡套组·{label}','满赠',None,2,b,ch,'仅麦麦本人制品满50元；方卡三套选一，可叠加，并赠白卡纸袋一个。','gift',unit='套');rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':50,'repeatable':True,'chooseOneGroup':'a07-hamburger-cards'}
add('gift-bag','麦麦满50赠·白卡纸袋','满赠',None,2,[612,1115,819,1311],A+['蕾米埃尔'],'仅麦麦本人制品满50元；与三选一方卡同时赠送，原图正反面合为一个。','gift');rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':50,'repeatable':True}
add('gift-stamps','麦麦满100赠·烫色邮票套组','满赠',None,2,[846,1105,977,1189],A,'仅麦麦本人制品满100元；未说明100档与50档是否叠加。','gift',unit='套');rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':100,'stacking':'unspecified'}
add('gift-sketch','麦麦满129赠·随机签绘卡','满赠',None,2,[847,1217,979,1314],[],'仅麦麦本人制品满129元，每日15份，随机签绘；原图只有问号占位示意，不是实际签绘图案。','gift');rows[-1]['imageStatus']='placeholder';rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':129,'dailyLimit':15,'selection':'random'}
spec=dict(boothFacts=dict(number='A07',zone='A',name='三分甜麦麦薯饼',event='绝区零FES2026',creator=dict(name=S['author'],xhsId=S['xhsId'],profileUrl=S['profileUrl'],verifiedAt='2026-11-26'),sourceUrl=S['url'],sourceImageCount=8,note='完整总菜单中蓝色标题为麦麦；第二弹细节图优先于旧总菜单，排除了其他作者重复作品。两款一日店长小卡另标寄售作者，不自动计入麦麦满赠。'),products=rows,checkedAt='2026-11-26',unreadable=[dict(field='部分角色与卡套名',note='两处角色、卡套原名未可靠辨清，明确保留待核，不填猜测。'),dict(field='签绘实际图案',note='作者仅提供问号示意；已标placeholder。'),dict(field='满赠叠加规则',note='50档可叠加；100/129与其他档能否同时领取未明确。')])
(E/'crop-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n');print(len(rows))
