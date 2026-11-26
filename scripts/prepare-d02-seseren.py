import json
from pathlib import Path
E=Path(__file__).resolve().parents[1]/'evidence/d02-seseren'
s=json.loads((E/'source.json').read_text());rows=[]
def add(k,name,cat,price,box,chars=(),note='',creator=None):
 p=dict(id='d02-seseren-'+k,name=name,category=cat,acquisition='sale',price=price,characters=list(chars),note=note,sourceImage=1,box=box)
 if creator:p['creatorName']=creator
 rows.append(p)
for k,n,b in [('fufu','橘福福',[56,413,207,551]),('cissia','希希芙',[209,414,345,552]),('norm','诺姆',[347,414,480,552])]:add('mahjong-'+k,'亚克力麻将·'+n,'摆件',30,b,[n],'可以放笔。')
add('bangboo-phone','邦布手机架子钥匙扣','挂件',30,[546,430,698,585],['伊埃斯'],'手机架与钥匙扣为同一商品。')
add('eous-plush-keychain','伊埃斯·毛绒钥匙扣','挂件',35,[786,404,935,487],['伊埃斯'],'原图展示正反面，合为同一件。')
add('shiyou-plush-keychain','狮耶·毛绒钥匙扣','挂件',35,[786,491,935,562],['狮耶'],'原图展示正反面，合为同一件。')
add('eous-hat','伊埃斯毛绒帽子','生活用品',120,[49,669,217,814],['伊埃斯'],'可戴60号；原图正反面合为同款。')
add('fione-accident','追尾事故菲欧妮','摆件',30,[326,703,457,819],['菲欧妮'],'原文：可以贴在角落里。未标明具体材质。')
add('vivian-pillow','薇薇安立体抱枕','生活用品',120,[524,673,739,824],['薇薇安'],'原图展示两个表情，未标明为两款，保留一个购买项。')
add('dreqina-badge','德蕾琪娜妈妈·金属徽章','徽章',35,[810,675,889,761],[],'名称按原摊宣录入。')
add('random-play-pull-badge','Random play 抽拉金属徽章','徽章',50,[805,815,910,908],['伊埃斯'])
add('cissia-rotating','被抓住的希希芙·转转亚克力立牌','摆件',35,[58,888,138,1028],['希希芙'])
for k,n,b,ch in [
 ('phaethon','铃＆哲',[322,961,416,1064],['铃','哲']),
 ('siblings','叶瞬光＆叶释渊',[422,958,529,1064],['叶瞬光','叶释渊']),
 ('zhao-damian','照＆达米安',[534,962,642,1064],['照','达米安']),
 ('corin','可琳',[642,958,756,1064],['可琳']),
 ('alice','爱丽丝',[323,1090,420,1200],['爱丽丝']),
 ('yuzuha-manato','柚叶＆真斗',[421,1090,530,1200],['柚叶','真斗']),
 ('vivian-hugo','薇薇安＆雨果',[532,1090,641,1200],['薇薇安','雨果']),
 ('sigrid','希格莉德',[642,1090,757,1200],['希格莉德'])]:add('magnetic-'+k,'磁吸亚克力立牌冰箱贴·'+n,'摆件',35,b,ch,'可以贴在冰箱或有铁的地方；图中同一件上的所有可确认角色均已记录。')
add('eous-toast-badge','伊埃斯吐司姿势·毛绒吧唧','徽章',25,[63,1088,189,1207],['伊埃斯'])
add('random-play-wallet','Random play 钱包','生活用品',25,[802,1006,1010,1205],[],'正反面为同一件。')
for k,n,b in [('miyabi','星见雅',[87,1331,199,1475]),('ellen','艾莲',[199,1328,313,1475]),('harumasa','浅羽悠真',[311,1331,429,1475])]:add('chop-band-'+k,'CHOP 乐队多插亚克力立牌·'+n,'摆件',85,b,[n],'代理售卖；85元/款。',creator='CHOP（Seseren代理）')
add('shark-cabinet','鲨鱼柜·多插立体拼装亚克力立牌','摆件',150,[584,1340,712,1476],['艾莲'],'代理售卖；可亮灯，纽扣电池CR2032需自行购买；可变光栅板、人物追视眼、立体盒子结构。')
spec=dict(boothFacts=dict(number='D02',zone='D',name='那个S什么N的',event='绝区零FES2026',creator=dict(name=s['author'],xhsId=s['xhsId'],profileUrl=s['profileUrl'],verifiedAt='2026-11-25'),sourceUrl=s['url'],sourceImageCount=1,note='Seseren最终修订菜单；与SuperApple同摊的独立作者来源。'),products=rows,checkedAt='2026-11-25',unreadable=[dict(field='部分图示角色与材质',note='没有可靠文字或形象依据时未猜填。')])
(E/'crop-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n')
print(len(rows))
