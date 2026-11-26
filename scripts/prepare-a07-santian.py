# -*- coding: utf-8 -*-
import json,shutil
from pathlib import Path
R=Path(__file__).resolve().parents[1];E=R/'evidence/a07-santian';S=json.loads((E/'source.json').read_text());C=json.loads((R/'evidence/a07-youmaobing/source.json').read_text());rows=[]
for n in [4,5]:shutil.copy2(R/f'evidence/a07-youmaobing/menu-{n}.webp',E/f'common-menu-{n}.webp')
def add(k,n,cat,price,page,box,chars=(),note='',acq='sale',common=False,unit=''):
 p=dict(id='a07-santian-'+k,name=n,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=page if not common else 1,box=box)
 if common:p.update(sourceFile=f'common-menu-{page}.webp',sourceUrl=C['url'])
 rows.append(p)
photos=[('琉音',[35,241,308,611]),('照',[304,248,579,610]),('普罗米娅',[575,248,858,614]),('莱卡恩',[7,613,282,977]),('艾莲',[278,611,556,979]),('雨果',[540,613,815,979]),('露西',[797,610,1078,978]),('橘福福',[9,983,280,1355]),('仪玄',[275,985,550,1356]),('维琳娜',[534,994,809,1360])]
hearts=[('橘福福',[77,223,349,462]),('仪玄',[407,222,678,461]),('照',[746,221,1023,462]),('露西',[76,500,351,742]),('普罗米娅',[409,498,679,741]),('琉音',[747,498,1022,743]),('莱卡恩',[75,776,351,1022]),('艾莲',[409,776,679,1024]),('维琳娜',[746,777,1023,1022]),('雨果',[79,1080,349,1328])]
for i,(ch,b) in enumerate(photos,1):
 add(f'lidu-photo-{i}',f'丽都一瞬·{ch}·双烫拍立得','卡片',6,2,b,[ch],'价格取A07正式总菜单该系列均价6元；本作者细节图补全露西款。')
 rows[-1]['priceSourceUrl']=C['url'];rows[-1]['priceSourcePoster']='assets/a07-santian/common-menu-4.webp'
for i,(ch,b) in enumerate(hearts,1):
 add(f'lidu-heart-{i}',f'丽都一瞬·{ch}·爱心双闪徽章','徽章',16,3,b,[ch],'价格取A07正式总菜单该系列均价16元；本作者细节图补全露西款。')
 rows[-1]['priceSourceUrl']=C['url'];rows[-1]['priceSourcePoster']='assets/a07-santian/common-menu-4.webp'
for i,(ch,badge,card,stand) in enumerate([('浅羽悠真',[101,167,147,284],[166,219,254,380],[588,163,680,345]),('月城柳',[258,167,303,284],[315,219,404,380],[700,162,807,345]),('星见雅',[409,166,458,284],[460,216,550,379],[831,161,932,346])],1):
 for k,n,cat,pr,b in [('badge','长条徽章','徽章',16,badge),('card','双闪小卡','卡片',4,card),('stand','双插立牌','摆件',29,stand)]:add(f'work-{k}-{i}',f'加班威龙·{ch}·{n}',cat,pr,5,b,[ch],'三甜作品，金额不与合摊作者累计。',common=True)
for i,(v,b,cloth) in enumerate([('黑',[102,476,278,618],[479,481,612,604]),('白',[279,464,452,619],[622,481,749,602])],1):
 add(f'remiel-heart-{i}',f'月与雨之夜·蕾米埃尔（{v}）·心形立牌','摆件',35,5,b,['蕾米埃尔'],common=True)
 add(f'remiel-cloth-{i}',f'月与雨之夜·蕾米埃尔（{v}）·布料团子','生活用品',20,5,cloth,['蕾米埃尔'],common=True)
add('remiel-bookmarks','月与雨之夜·蕾米埃尔书签套组','卡片',16,5,[813,454,935,620],['蕾米埃尔'],'黑白双款为一组。',common=True,unit='组')
add('anby-badge-set','安比·毛绒汉堡徽章套组','徽章',18,5,[765,714,982,838],['安比'],'原帖按组售卖，双面/两枚共同展示。',common=True,unit='组')
for k,n,ch,b in [('peloyis','佩洛伊斯',['佩洛伊斯'],[104,999,256,1138]),('wise-belle','哲铃和猫',['哲','铃'],[307,1016,469,1127]),('eous','伊埃斯',['伊埃斯'],[95,1173,249,1245]),('fairy','FAIRY',['Fairy'],[353,1164,440,1249])]:add('patch-'+k,'录像店的好朋友·'+n+'·魔术贴','生活用品',6,4,b,ch,common=True)
for i,(ch,b) in enumerate([('南宫羽',[510,1031,548,1202]),('千夏',[555,1031,595,1202]),('爱芮',[603,1031,644,1202])],1):add(f'angels-strap-{i}',f'天使加载中·{ch}·手机绳','生活用品',9,4,b,[ch],common=True,unit='根')
add('angels-sticky','天使加载中·四联便利贴','生活用品',10,4,[672,1025,783,1204],['南宫羽','千夏','爱芮'],'四联为一套。',common=True,unit='套')
add('angels-tissue','天使加载中·抽纸盒','生活用品',30,4,[793,1013,1006,1209],['南宫羽','千夏','爱芮'],common=True)
for k,n,ch,threshold,b in [('velina-stamp','维琳娜邮票',['维琳娜'],30,[134,734,206,844]),('remiel-bag','蕾米纸袋',['蕾米埃尔'],50,[244,728,358,875]),('remiel-badge','蕾米徽章',['蕾米埃尔'],80,[448,756,524,832]),('phaethon-bag','哲铃便携购物袋',['哲','铃'],100,[571,716,689,874])]:
 add('gift-'+k,f'三甜满{threshold}赠·'+n,'满赠',None,5,b,ch,f'仅三甜制品满{threshold}元；其他作者金额不合并。原图未说明跨档是否叠加。',acq='gift',common=True)
 rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':threshold,'stacking':'unspecified'}
spec=dict(boothFacts=dict(number='A07',zone='A',name='三分甜麦麦薯饼',event='绝区零FES2026',creator=dict(name=S['author'],xhsId=S['xhsId'],profileUrl=S['profileUrl'],verifiedAt='2026-11-26'),sourceUrl=S['url'],additionalSourceUrls=[C['url']],sourceImageCount=3,note='正式总菜单黄色标题为三甜作品；本目录合并本人丽都一瞬细节图及黄色总菜单，未重复录入相同款。三作者满赠分别累计。'),products=rows,checkedAt='2026-11-26',unreadable=[dict(field='满赠叠加规则',note='门槛30/50/80/100明确；未明确跨档能否同时领取。')])
(E/'crop-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n');print(len(rows))
