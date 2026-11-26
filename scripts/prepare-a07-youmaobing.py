# -*- coding: utf-8 -*-
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1];E=R/'evidence/a07-youmaobing';S=json.loads((E/'source.json').read_text());rows=[]
def add(k,n,cat,price,page,box,chars=(),note='',acq='sale',unit=''):
 rows.append(dict(id='a07-youmaobing-'+k,name=n,category=cat,price=price,unit=unit,characters=list(chars),note=note,acquisition=acq,sourceImage=page,box=box))
animals=[
 ['仪玄','浅羽悠真','星见雅','艾莲','莱卡恩','耀嘉音','伊芙琳','简','雨果','薇薇安','妮可'],
 ['浮波柚叶','爱丽丝','橘福福','安比','月城柳','扳机','莱特','赛斯','青衣','伊德海莉','般岳'],
 ['奥菲丝','哲','铃','琉音','叶瞬光','照','席德','真斗','普罗米娅','诺姆','星辉·比利'],
 ['爱芮','千夏','南宫羽','蕾米埃尔（黑）','蕾米埃尔（白）','希希芙','维琳娜',None,'知更鸟','卡芙卡'],
 ['林德薇恩','艾尔妲','德蕾琪娜','克拉蕾','洛克茜','卢西娅','柏妮思','菲欧妮','希格莉德','赛维里安']]
ybands=[(319,414),(434,526),(539,626),(642,728),(747,833)];animal_count=0
for r,names in enumerate(animals):
 for c,ch in enumerate(names):
  if not ch:continue
  animal_count+=1;x0=(99 if r<4 else 199)+c*78;x1=x0+78;y0,y1=ybands[r];box=[x0,y0,x1,y1]
  base=ch.split('（')[0];note='菜单共用角色图，分别提供冰箱贴与厚立两种工艺；未把相同角色的工艺合并。'
  if ch in ['知更鸟','卡芙卡']:note+='原图标注星铁联动。'
  for key,n,cat,pr in [('magnet','无边亚克力冰箱贴','生活用品',10),('thick','无边彩窗亚克力厚立','摆件',12)]:add(f'animal-{animal_count:02}-{key}',f'动物凶萌·{ch}·{n}',cat,pr,3,box,[base],note)
assert animal_count==52,animal_count
# Remiel art variants, pairs remain separate optional purchase units.
for i,(v,stand,board,badge,card) in enumerate([
 ('白',[88,951,209,1137],[355,959,470,1135],[767,941,861,1059],[596,944,663,1140]),
 ('黑',[211,951,327,1138],[473,960,588,1136],[860,941,950,1059],[663,944,733,1140])],1):
 for k,n,cat,pr,b in [('stand','彩窗亚克力双插立牌','摆件',36,stand),('board','包边色纸','色纸',15,board),('badge','双闪浮雕椭圆徽章','徽章',16,badge),('card','烫色羽毛透卡','卡片',10,card)]:add(f'feather-{k}-{i}',f'羽影和旋·蕾米埃尔（{v}）·{n}',cat,pr,3,b,['蕾米埃尔'])
for k,n,cat,pr,b in [('stand','彩窗亚克力双插立牌一对','摆件',70,[88,951,327,1138]),('board','包边色纸一对','色纸',28,[355,959,588,1136]),('badge','双闪浮雕椭圆徽章一对','徽章',30,[767,941,950,1059]),('card','烫色羽毛透卡一对','卡片',18,[596,944,733,1140])]:add('feather-pair-'+k,'羽影和旋·'+n,cat,pr,3,b,['蕾米埃尔'],'黑白两款优惠对装；与单款是不同购买方案。',unit='对')
add('fall-board','羽落烬·蕾米埃尔包边色纸','色纸',15,3,[84,1203,203,1374],['蕾米埃尔'])
add('fall-stand','羽落烬·蕾米埃尔单插亚克力立牌','摆件',28,3,[205,1195,395,1377],['蕾米埃尔'])
add('summer-board','夏日特调·蕾米埃尔包边色纸','色纸',15,3,[437,1203,558,1373],['蕾米埃尔'])
add('summer-stand','夏日特调·蕾米埃尔桌边亚克力立牌','摆件',20,3,[594,1205,727,1369],['蕾米埃尔'])
add('trio-stand','三挽昼·彩窗亚克力四插立牌','摆件',68,8,[4,247,1073,1352],['林德薇恩','艾尔妲','德蕾琪娜'],'FES首发；售价取正式总菜单第3张，图片使用本人第8张实物照。')
rows[-1]['priceSourcePoster']='assets/a07-youmaobing/menu-3.webp'
add('gift-bag','有猫饼满50赠·蕾米埃尔双面纸袋','满赠',None,4,[153,184,291,501],['蕾米埃尔'],'仅有猫饼同人社制品满50元；双面纸袋×1，未将两面拆开。','gift')
rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':50,'stacking':'unspecified'}
mat_rows=[['叶瞬光','艾莲','莱卡恩','莱特','雨果','薇薇安','星见雅','浅羽悠真'],['浮波柚叶','爱丽丝','爱芮','千夏','南宫羽','简','赛斯','赛维里安'],['希希芙','林德薇恩','艾尔妲','德蕾琪娜','蕾米埃尔（黑）','蕾米埃尔（白）','菲欧妮','维琳娜']]
for r,names in enumerate(mat_rows):
 for c,ch in enumerate(names):
  i=r*8+c+1;box=[312+c*83,[176,277,376][r],394+c*83,[275,374,478][r]];base=ch.split('（')[0]
  add(f'gift-mat-{i:02}',f'有猫饼满88赠·超大毛毡板·{ch}','满赠',None,4,box,[base],'仅有猫饼同人社制品满88元档，可叠加；默认随机，想指定需提前向作者说明，心愿标记不保证指定有货。','gift')
  rows[-1]['giftCondition']={'creatorName':S['author'],'minimumSpend':88,'repeatable':True,'selection':'default-random-request-in-advance'}
  add(f'addon-mat-{i:02}',f'随单加购·超大毛毡板·{ch}','生活用品',15,4,box,[base],'原图另写可15元/个随单加购；须与有猫饼订单一起购买，不是无条件单售。',unit='个')
  rows[-1]['priceLabel']='15元/个（随单加购）';rows[-1]['purchaseCondition']='仅随有猫饼订单加购'
spec=dict(boothFacts=dict(number='A07',zone='A',name='三分甜麦麦薯饼',event='绝区零FES2026',creator=dict(name=S['author'],xhsId=S['xhsId'],profileUrl=S['profileUrl'],verifiedAt='2026-11-26'),sourceUrl=S['url'],sourceImageCount=9,note='正式菜单白色标题为有猫饼同人社；已排除同图中三甜/麦麦作品，动物款两种工艺分别录入，套餐不当作单款重复售卖。'),products=rows,checkedAt='2026-11-26',unreadable=[dict(field='跨档满赠',note='满88毛毡板注明可叠加；满50与88档能否同时领取未明确，不自动承诺。')])
(E/'crop-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n');print(len(rows),'products,',animal_count,'animal designs')
