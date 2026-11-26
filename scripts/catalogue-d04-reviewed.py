import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]

def save(folder,ps,unreadable=[]):
 s={'boothFacts':{'number':'D04','name':'心跳第七次'},'products':ps,'unreadable':unreadable}
 (root/'evidence'/folder/'crop-spec.json').write_text(json.dumps(s,ensure_ascii=False,indent=2)+'\n')
def p(id,name,page,box,price,category,chars,note='',acq='sale',unit='个'):
 return dict(id=id,name=name,sourceImage=page,box=box,price=price,category=category,acquisition=acq,characters=chars,note=note,unit=unit)
chars=['蕾米埃尔','Dracaene','Eldreda','Lindverne'];ps=[]
for i,(c,b) in enumerate(zip(chars,[[255,80,530,350],[543,205,819,479],[257,370,530,646],[545,495,818,771]])):
 ps.append(p(f'd04-dream-badge-{i}',f'循旧时梦·{c}·圆形双闪吧唧',5,b,15,'吧唧',[c],'拉丝镭射，58mm。',unit='枚'))
ps.append(p('d04-dream-postcard','循旧时梦·双面触感银明信片',6,[250,90,853,744],8,'明信片',chars,'双面触感银，14×21cm；上下为同款正反面，不重复计数。',unit='张'))
ps.append(p('d04-dream-lenticular','循旧时梦·裸眼3D光栅卡',7,[390,71,763,727],15,'卡片',chars,'3D多帧立体光栅，19×10cm。',unit='张'))
for i,(c,b) in enumerate(zip(chars,[[290,84,495,400],[549,191,752,509],[365,374,569,691],[622,486,833,797]])):
 ps.append(p(f'd04-dream-gem-{i}',f'循旧时梦·{c}·亚克力宝石',8,b,25,'亚克力摆件',[c],'彩窗亚克力，碎玻璃底，6×9cm。',unit='枚'))
ps.append(p('d04-dream-shikishi','循旧时梦·亚克力双闪色纸',9,[342,58,739,776],25,'色纸',chars,'新幻彩珠光，25×14cm。',unit='张'))
save('d04-sevenhz-dream',ps,[{'field':'部分角色中文名','reason':'原菜单标注 Dracaene、Lindverne、Eldreda 英文名，暂按原图保留，待中文映射核验。'},{'field':'满赠去重','reason':'两企划合计满50元赠服设与拼豆图纸，统一列入虹彩甜品来源，不在本篇重复。'},{'field':'摊位名称','reason':'原图写社团漫游轨迹、D04；正式摊名未单独标注。'}])
ps=[]; cs=['南宫羽','千夏','爱芮']; allc=['南宫羽','爱芮','千夏']
for i,(c,b) in enumerate(zip(cs,[[109,245,329,581],[344,245,561,581],[577,246,793,582]])):
 ps.append(p(f'd04-school-badge-{i}',f'虹彩甜品·{c}·长方双闪吧唧',4,b,15,'吧唧',[c],'多层次新幻彩珠光，85×55mm。'))
for i,(c,b) in enumerate(zip(allc,[[140,232,320,604],[364,232,545,604],[588,232,770,604]])):
 ps.append(p(f'd04-school-mahjong-{i}',f'虹彩甜品·{c}·头像景深小麻将',5,b,8,'亚克力摆件',[c],'双层厚亚克力，4×4cm；上下为同款正反面。'))
ps.append(p('d04-school-ticket','虹彩甜品·逆向镭射票',6,[149,212,758,637],10,'票根',allc,'逆向素面镭射票，21×7cm；原图同一品类下展示两面，合为一项。',unit='张'))
ps.append(p('d04-school-shikishi','虹彩甜品·亚克力双闪色纸',7,[87,216,819,610],25,'色纸',allc,'彩烫工艺，25×14cm。',unit='张'))
for i,(c,b) in enumerate(zip(allc,[[122,284,345,534],[350,284,560,536],[566,284,778,534]])):
 ps.append(p(f'd04-school-charm-{i}',f'虹彩甜品·{c}·虹彩亚克力挂件',8,b,8,'挂件',[c],'彩虹板亚克力，5cm。'))
for id,name,b in [('costume','角色服装设计稿',[104,282,439,530]),('beads','角色拼豆图纸',[456,282,791,530])]:
 ps.append(p(f'd04-school-gift-{id}',f'虹彩甜品·{name}（满赠）',9,b,None,'图纸',allc,'《虹彩甜品》《循旧时梦》双企划满50元，赠服设与拼豆图纸；非卖品。'+('原帖拼豆图纸预览故意模糊，保留原样。' if id=='beads' else ''),'gift','张'))
save('d04-sevenhz-school',ps,[{'field':'摊位名称','reason':'原图写社团漫游轨迹、D04；正式摊名未单独标注。'}])
