#!/usr/bin/env python3
"""D05 寰宇诺亚五弹菜单：保留来源、跨弹去重、精确裁图。"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence/d05-noah';A=ROOT/'dist/assets/d05-noah';OUT=A/'products';OUT.mkdir(parents=True,exist_ok=True);E.mkdir(exist_ok=True)
sources={n:json.loads((ROOT/f'evidence/d05-noah-part{n}/source.json').read_text()) for n in range(1,6)};ims={};originals=[]
for part in sources:
 dest=ROOT/f'dist/assets/d05-noah-part{part}';dest.mkdir(exist_ok=True)
 for f in sorted((ROOT/f'evidence/d05-noah-part{part}').glob('menu-*.webp')):
  page=int(f.stem.split('-')[1]);ims[part,page]=Image.open(f).convert('RGB');shutil.copyfile(f,dest/f.name);assert f.read_bytes()==(dest/f.name).read_bytes();originals.append(str(f.relative_to(ROOT)))
source=dict(sources[1]);source['images']=[];source['sources']=[sources[i] for i in sources];source['body']='布梦嘉年华五弹摊宣合并。2026年11月27—29日，D05寰宇诺亚的小摊儿。';(E/'source.json').write_text(json.dumps(source,ensure_ascii=False,indent=2)+'\n')
products=[];manifest=[];dedup=[]
def add(slug,name,cat,price,unit,part,page,box,chars=None,note='',acq='sale',priceLabel=None):
 pid='d05-noah-'+slug;x,y,w,h=box;im=ims[part,page];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height,(pid,im.size,box)
 cut=im.crop((x,y,x+w,y+h));path=OUT/f'{pid}.webp';cut.save(path,'WEBP',lossless=True,method=6);assert Image.open(path).convert('RGB').tobytes()==cut.tobytes()
 p=dict(id=pid,name=name,category=cat,acquisition=acq,characters=chars or [],price=price,unit=unit,note=note,sourceImage=page,sourcePart=part,creatorName=sources[part]['author'],sourceUrl=sources[part]['url'],image=dict(src=f'assets/d05-noah/products/{pid}.webp',alt=name+' · 原摊宣独立裁图',sourceWidth=w,sourceHeight=h,sourcePoster=f'assets/d05-noah-part{part}/menu-{page}.webp'))
 if priceLabel:p['priceLabel']=priceLabel
 products.append(p);manifest.append(dict(id=pid,kind='exact_crop',source=f'evidence/d05-noah-part{part}/menu-{page}.webp',crop=dict(x=x,y=y,width=w,height=h),output=str(path.relative_to(ROOT)),sourceSize=list(im.size),outputSize=[w,h],sourceSha256=hashlib.sha256((ROOT/f'evidence/d05-noah-part{part}/menu-{page}.webp').read_bytes()).hexdigest(),outputSha256=hashlib.sha256(path.read_bytes()).hexdigest(),pixelMatch=True));return p
# 第一弹：空洞间主题，两种画面；同一制品正背或展开示意不另计。
for slug,label,chars,pc,cd,frame,acrylic in [
 ('vivian','薇薇安夕阳列车',['薇薇安'],(59,216,470,237),(53,187,992,819),(193,185,697,418),(162,210,751,363)),
 ('ellen','艾莲与同学',['艾莲'],(59,468,470,235),(53,1043,992,791),(193,621,697,418),(162,597,751,363))]:
 add('hollow-'+slug+'-postcard','空洞间·'+label+'艺术微喷明信片','卡片',12,'张',1,3,pc,chars,'18×9cm，艺术微喷、羽感纸、哑膜对裱；同页紫/蓝单色图是背面。')
 add('hollow-'+slug+'-cd','空洞间·'+label+'纸夹CD','其他',16,'张',1,4,cd,chars,'13×13cm，珠光纸夹、仿黑胶CD；图为完整包装展开及光盘内容，不是播放音源承诺。')
 add('hollow-'+slug+'-frame','空洞间·'+label+'艺术微喷装裱画','装饰画',46,'张',1,5,frame,chars,'25.7×15.3cm，艺术微喷、蚀刻纸/琉光纸、丝绒框装裱。')
 add('hollow-'+slug+'-acrylic','空洞间·'+label+'亚克力色纸','色纸',45,'张',1,6,acrylic,chars,'28×13cm，柯印、包边、闪底、双层印刷。')
add('hollow-bag','空洞间主题满赠纸袋','包袋',None,'个',1,2,(58,152,940,387),['薇薇安','艾莲'],'第一弹明确消费满40元赠；图示两种画面，未明确是同袋双面还是可选款，暂整体保留。第四弹联合图又列D05纸袋40/89满赠，未分别标对应门槛，领取时以现场确认为准。',acq='gift')
# 第二弹：五位角色单款。
roles=[
 ('hugo','雨果',['雨果'],(180,66,181,183),(209,1075,235,264),(499,1756,172,172),(475,2961,200,198),(341,939,179,456)),
 ('velina','Velina',['Velina'],(398,66,184,183),(488,1172,165,195),(75,1756,169,172),(197,2720,200,199),(172,1425,181,409)),
 ('vivian','薇薇安',['薇薇安'],(73,260,184,182),(164,792,237,262),(392,1962,171,171),(30,2961,200,198),(507,940,235,455)),
 ('claret','Claret',['Claret'],(291,260,185,182),(490,789,165,193),(287,1756,172,172),(251,2961,202,198),(7,985,328,410)),
 ('norma','Norma',['Norma'],(510,260,184,182),(485,972,169,195),(176,1962,172,171),(425,2720,199,199),(405,1428,275,405))]
for slug,label,chars,badge,pc,shikishi,brick,stand in roles:
 add('fes-'+slug+'-badge','2026FES·'+label+'双闪徽章','徽章',15,'个',2,3,badge,chars,'58mm圆，柯式印刷、烫浮雕镭射银、缎彩白闪底；同页折页背卡为设计参考。')
 add('fes-'+slug+'-postcard','2026FES·'+label+'明信片','卡片',6,'张',2,3,pc,chars,'150×100mm，烫银云彩、触感膜。叠放为同一款正背面示意，工艺参考图不重复计款。')
 add('fes-'+slug+'-shikishi','2026FES·'+label+'滚边色纸','色纸',15,'张',2,3,shikishi,chars,'140×140mm，烫银斜沙、滚边银斜沙、触感膜。')
 add('fes-'+slug+'-brick','2026FES·'+label+'亚克力砖','亚克力砖',35,'个',2,3,brick,chars,'100×100×10mm，双层印刷、烫贝壳光、抛光；大图红色烫色工艺参考不另计一款。')
 add('fes-'+slug+'-stand','2026FES·'+label+'立牌','立牌',30,'个',2,4,stand,chars,'高185mm内，底座85×40mm，单插、双层印刷；底座随主体完整保留。')
chars=['雨果','Velina','薇薇安','Claret','Norma']
add('fes-group-postcard','2026FES五人背图明信片','卡片',6,'张',2,4,(188,49,524,526),chars,'150×100mm，烫银云彩、触感膜；正背两张展示为一件。')
add('fes-group-poster','2026FES五人背图A3海报','海报',18,'张',2,4,(357,2201,371,514),chars,'A3，布纹纸。')
add('fes-group-scroll','2026FES五人背图挂画','挂画',55,'副',2,4,(337,2967,412,526),chars,'50×70cm，柔光段、铝杆；与A3纸海报不同制品。')
add('fes-group-micro','2026FES五人艺术微喷色纸','色纸',24,'副',2,2,(571,196,434,601),chars,'14×21cm，艺术微喷、镭射银滚边。')
add('fes-group-acrylic','2026FES五人亚克力色纸','色纸',38,'副',2,2,(573,1047,466,693),chars,'14×21cm，柯式印刷、双层景深、镭射银包边、白葱底纸；分层工艺图不另计制品。')
add('fes-bag','2026FES五人纸袋（满40赠）','包袋',None,'个',2,2,(333,2076,723,610),chars,'FES限定；第二弹明确消费满40元附送，白卡纸袋，尺寸原图写250×200×10mm。图为同袋正背面；第四弹联合图列D05纸袋40/89满赠未逐袋分配，现场核实。',acq='gift')
# 第三弹：周年兄妹套组及餐厅主题。
add('birthday-badge-set','绳匠周年徽章套组（铃与哲）','徽章',26,'套',3,2,(77,273,328,151),['铃','哲'],'58mm圆，触感银、浮雕哑金烫色；两枚一套，未列单枚售价，背卡示意不另计。')
add('birthday-instax','绳匠周年拍立得','卡片',5,'张',3,2,(741,261,268,189),['铃','哲'],'100×68mm，逆向镭射银；正背面为同一张。')
add('birthday-micro','绳匠周年艺术微喷色纸','色纸',24,'张',3,2,(75,573,208,324),['铃','哲'],'13.2×21cm，哑金滚边。')
add('birthday-acrylic','绳匠周年亚克力色纸','色纸',38,'张',3,2,(493,576,167,294),['铃','哲'],'13×23cm，双层印刷、哑金包边、银葱底纸；分层工艺示意不另计。')
add('birthday-scroll','绳匠周年挂画','挂画',65,'张',3,2,(84,1031,232,335),['铃','哲'],'50×80cm，柔光段、铝杆。')
add('bonsai-micro','金发角色盆栽图艺术微喷色纸','色纸',24,'张',3,2,(474,1035,209,323),[],'13.2×21cm，哑金/亮红滚边；本页未标该图角色名，按场景区分。')
add('fione-micro','菲欧妮·黑枝马戏团艺术微喷色纸','色纸',24,'张',4,4,(382,4215,214,331),['菲欧妮'],'210×132mm，琉光纸、亮红滚边。第三弹也有相同画面与售价，合并为本项，使用第四弹清晰大图。')
dedup.append(dict(kept='d05-noah-fione-micro',duplicateSource='evidence/d05-noah-part3/menu-2.webp',reason='同一菲欧妮图，24元微喷色纸，13.2×21cm与210×132mm等价。'))
for slug,name,cat,price,box,note in [
 ('postcard','明信片','卡片',6,(117,615,258,205),'15×10cm，触感膜、烫色。小缩略图为工艺参考，主图正背同一张。'),
 ('badge','双闪徽章','徽章',18,(108,983,171,171),'80mm大正方，柯印。'),
 ('micro','艺术微喷色纸','色纸',28,(59,1356,334,190),'25.4×14cm，艺术微喷、镭射银滚边。'),
 ('acrylic','亚克力色纸','色纸',35,(66,1762,327,187),'23×13cm，柯印、双层印刷、镭射银包边、幻彩珠光蓝底纸。'),
 ('scroll','挂画','挂画',65,(66,2116,320,229),'80×45cm，柔光段、铝杆。')]:
 add('remielle-diner-'+slug,'蕾米埃尔餐厅主题·'+name,cat,price,'张' if cat!='徽章' else '个',3,3,box,['蕾米埃尔'],note)
# 第四弹：非委托日 1.5 B。
for slug,label,chars,box in [('cissia-dessert','希希芙甜点',['希希芙'],(483,1698,269,190)),('cissia-meal','希希芙蛋包饭',['希希芙'],(761,1709,270,187)),('anton','安东便当',['安东'],(461,1953,275,241)),('billy','比利购物',['比利'],(760,1952,267,250))]:
 add('dayoff-'+slug+'-postcard','非委托日·'+label+'烫色明信片','卡片',6,'张',4,2,box,chars,'冷烫镭射银；希希芙款178×100mm，其余160×100mm；叠放为同款正背面。')
for slug,label,price,chars,box,note in [('cissia-dessert','希希芙甜点',28,['希希芙'],(414,2566,320,182),'254×140mm，琉光纸、镭射银滚边。'),('cissia-meal','希希芙蛋包饭',28,['希希芙'],(414,2783,320,183),'254×140mm，琉光纸、镭射金滚边。'),('billy','比利购物',24,['比利'],(758,2566,259,401),'210×132mm，蚀刻纸、镭射银滚边。')]:
 add('dayoff-'+slug+'-micro','非委托日·'+label+'艺术微喷色纸','色纸',price,'张',4,2,box,chars,note)
for slug,label,box in [('cissia-dessert','希希芙甜点',(463,3353,554,317)),('cissia-meal','希希芙蛋包饭',(463,3731,554,320))]:
 add('dayoff-'+slug+'-acrylic','非委托日·'+label+'亚克力色纸','色纸',38,'张',4,2,box,['希希芙'],'230×130mm，柯印、双层景深。')
# 第四弹黑枝马戏团：工艺层示意不当作额外款。
circus=[('promeia','普罗米娅',(533,1683,184,188),(509,2435,191,217),(485,3261,266,279),(618,4216,212,329)),('zhao','照',(433,1917,187,188),(422,2708,201,219),(775,3264,261,276),(845,4216,212,329)),('dialyn','琉音',(632,1917,185,188),(635,2708,187,219),(480,3589,265,247),(506,4615,212,328)),('banyue','般岳',(833,1917,185,188),None,(766,3580,270,252),(794,4615,212,328))]
for slug,label,badge,pc,film,micro in circus:
 add('circus-'+slug+'-badge','黑枝马戏团·'+label+'双闪吧唧','徽章',6,'个',4,4,badge,[label],'58×58mm，柯式印刷、烫银光炬、反光透胶。原图单价明确6元；暗色工艺层参考不另计。')
 if pc:add('circus-'+slug+'-instax','黑枝马戏团·'+label+'对裱拍立得','卡片',5,'张',4,4,pc,[label],'100×65mm，逆向镭射银对裱；同款正背面一起展示。')
 add('circus-'+slug+'-film','黑枝马戏团·'+label+'纸夹胶片','卡片',12,'份',4,4,film,[label],'125×60mm，菲林胶片、柯式印刷；纸夹与抽出胶片为同一份。')
 add('circus-'+slug+'-micro','黑枝马戏团·'+label+'艺术微喷色纸','色纸',24,'张',4,4,micro,[label],'210×132mm，琉光纸及不同滚边；按清晰菜单中文字保留角色名。')
# 往期菜单：同一画面的纸海报与亚克力色纸为不同材质/售价。
oldseries=[('ellen','艾莲旧版',['艾莲'],0),('memory','记忆碎片',[],270),('tea','午茶时间',[],540),('puzzle','回忆拼图',[],810)]
for slug,label,chars,x in oldseries:
 badgebox=(x+17,225,73,76) if slug!='memory' else (x+23,215,93,87)
 add('archive-'+slug+'-badge',label+'·'+('大椭圆双闪徽章' if slug=='memory' else '双闪徽章'),'徽章',18 if slug=='memory' else 15,'个',4,3,badgebox,chars,'往期制品菜单明确在本次D05售卖；尺寸与细小工艺字未能可靠辨清。')
 for kind,name,cat,price,box in [('folder','文件夹','文件夹',18,(x+25,375,220,80)),('postcard','逆向明信片','卡片',8,(x+24,530,221,67)),('poster','艺术微喷海报','海报',12,(x+51,676,174,100)),('acrylic','亚克力色纸','色纸',48,(x+51,676,174,100))]:
  p=add('archive-'+slug+'-'+kind,label+'·'+name,cat,price,'张',4,3,box,chars,'往期制品菜单公开售价；细小尺寸工艺未可靠辨清。'+('菜单共用同一画面示意，海报12元与亚克力色纸48元为不同制品。' if kind in ['poster','acrylic'] else '正背面为一件完整制品。'));p['imageStatus']='low_resolution'
 giftbox=(x+136,225,119,76) if slug!='memory' else (x+135,214,121,90)
 p=add('archive-'+slug+'-fold-gift',label+'·配套折页卡赠品','卡片',None,'份',4,3,giftbox,chars,'原菜单与徽章同栏并标“赠”，具体购买条件未展开；未列单卖售价，领取时向摊主确认。',acq='gift');p['imageStatus']='low_resolution'
for slug,label,chars,x in [('angels','妄想天使',['南宫羽','爱芮','千夏'],0),('robot','随便观合影旧版',['仪玄','潘引壶','橘福福','叶释渊'],270)]:
 for kind,name,cat,price,box in [('folder','文件夹','文件夹',18,(x+25,1116,220,77)),('postcard','逆向明信片','卡片',8,(x+24,1270,223,67)),('poster','艺术微喷海报','海报',12,(x+50,1416,176,103))]:
  box=(x+24,1300,223,67) if slug=='robot' and kind=='postcard' else ((x+50,1456,176,101) if slug=='robot' and kind=='poster' else box)
  p=add('archive-'+slug+'-'+kind,label+'·'+name,cat,price,'张',4,3,box,chars,'往期制品菜单；正背面为同一件，具体尺寸工艺字太小，未猜填。');p['imageStatus']='low_resolution'
 if slug=='angels':
  p=add('archive-angels-acrylic','妄想天使·亚克力色纸','色纸',48,'张',4,3,(50,1416,176,103),chars,'菜单与12元纸海报共用画面示意，48元为亚克力色纸。');p['imageStatus']='low_resolution'
add('archive-lucy-badge','露西旧版·双闪徽章','徽章',15,'个',4,3,(556,1115,77,77),['露西'],'往期菜单，具体细小工艺尺寸未辨清。')
add('archive-lucy-lenticular','露西旧版·光栅卡','卡片',15,'张',4,3,(574,1267,204,99),['露西'],'原图并列为光栅卡不同角度及背面，不拆成额外款。')
add('archive-lucy-fold-gift','露西旧版·配套折页卡赠品','卡片',None,'份',4,3,(676,1115,120,81),['露西'],'原菜单与徽章同栏标“赠”；具体随购条件未展开，现场确认。',acq='gift')
for slug,label,box in [('shark','鲨鱼款',(839,1130,214,66)),('fall','坠落款',(839,1199,214,65)),('thrust','突刺款',(839,1267,214,65))]:
 p=add('archive-action-'+slug,'逆向明信片·'+label,'卡片',8,'张',4,3,box,[],'往期菜单；原图按鲨鱼、坠落、突刺区分，具体角色名未标。正背面展示为一件。');p['imageStatus']='low_resolution'
# B06 & D05 联合物料，明确B06限定的海报/杯垫/工牌不写为D05可领。
free_rule='同时关注所在摊位画师与社团任一平台账号（D05为寰宇诺亚及夜旅），并加入QQ群，之后在摊位上/侧方出示给工作人员可领取2份；多关注可多领取1份。无特殊标注限定的无料/特典两个摊位皆可领取，也欢迎展前互换。'
for row,labels in enumerate([['布丁菜单','咖啡菜单','彩色饮料菜单','吐司饮料菜单'],['串烧菜单','玉米卷菜单','法棍菜单','焦糖布丁菜单']]):
 for col,label in enumerate(labels):
  p=add('bangboo-menu-'+str(row*4+col+1),'BANGBOO’S MENU明信片·'+label,'卡片',None,'张',4,1,(70+col*94,374+row*137,89,134),['邦布'],free_rule+'插画署名染式咖啡；菜单未写单张尺寸。',acq='free');p['imageStatus']='low_resolution'
add('bangboo-photo-card','小邦布合影透卡','卡片',None,'张',4,1,(582,174,140,179),['邦布'],free_rule+'原图说明是美食邦布企划的组合技，插画染式咖啡。',acq='free')
for slug,label,box in [('happy','开心款',(503,718,135,143)),('glasses','眼镜款',(503,861,135,124))]:
 add('tall-bunny-coaster-'+slug,'高耳姬PU皮杯垫特典·'+label,'杯垫',None,'份',4,1,box,['邦布'],'FES现场预订高耳姬努努，并向天才阿松老师出示记录即可领取；是否可自选两种图案未写。并非无条件免费杯垫。原图未标B06限定。',acq='gift')
add('bangboo-menu-bag','BANGBOO’S MENU纸袋（消费即赠）','包袋',None,'个',4,1,(1196,493,202,150),['邦布'],'联合图明确任意摊位消费即赠；图示正背两面整体保留，数量及材质尺寸未写。',acq='gift')
for slug,label,box in [('orange','橙色装束款',(1476,739,103,148)),('white','白色款',(1632,719,107,134)),('shark','鲨鱼款',(1555,833,139,81))]:
 add('bangboo-pillow-'+slug,'小邦布抱枕·'+label,'抱枕',None,'个',4,1,box,['邦布'],'消费满89元赠，数量较少；联合图未限定单摊。图示三款，是否可选及累赠规则未写，现场确认。',acq='gift')
add('montefio-gift-activity','蒙特夫特供纪念品随机领取','活动',None,'次',4,1,(704,669,739,335),['邦布'],'与蒙特夫集团犬匠联合合作的纪念品活动。原图说明每位绳匠将带上“萝卜”进行一次“开箱”，从中随机获取一枚专属战利品，款式仍在开放中。图为活动公告，网格插画与问号不是已确定独立实物；具体载体、全部款式及额外条件未写。'+free_rule,acq='free')
# 第五弹明确只展出、后续开团，不按场贩销售。
for slug,label,box,chars,note in [
 ('sunbringer','SUNBRINGER印象袜',(434,1028,209,315),['SUNBRINGER'],'照片展示正反视图，原图未写售价、尺码。'),
 ('yeshunguang','叶瞬光印象袜',(218,1028,212,315),['叶瞬光'],'照片展示正反视图，原图未写售价、尺码。'),
 ('ellen','艾莲印象袜',(3,1028,212,315),['艾莲'],'照片展示正反视图，原图未写售价、尺码。'),
 ('tiger','神秘虎破王印象袜',(861,1028,217,315),[],'犬匠合作款实物图；角色/图案名称按原帖标注。'),
 ('bangboo-pair','洛克布＆克拉布袜子',(77,650,250,326),['邦布'],'天才阿松合作；原图明确设计中，只有设计示意，尚非成品实拍。')]:
 p=add('socks-'+slug,label,'服饰',None,'款',5,1,box,chars,'本次FES D05带来实物展示，后续开团制作；未声明现场出售。'+note,acq='unknown',priceLabel='仅展示·后续开团');p['imageStatus']='design_preview' if slug=='bangboo-pair' else 'source_photo'
from collections import Counter
assert len(set(p['id'] for p in products))==len(products)
counts=dict(Counter(p['acquisition'] for p in products));counts.update(products=len(products),exactCrops=len(manifest),savedOriginals=len(originals))
result=dict(boothFacts=dict(number='D05',name='寰宇诺亚的小摊儿',event='绝区零FES2026',dates=['2026-11-27','2026-11-28','2026-11-29'],location='杭州大会展中心',creator=dict(name=source['author'],xhsId=source['xhsId'],profileUrl=source['profileUrl']),sourceUrl=sources[1]['url'],sourceUrls=[s['url'] for s in sources.values()],description='布梦嘉年华五弹合集；夜旅社团。B06联合物料按可领取摊位区分；袜子仅展示后续开团。'),products=products,unreadable=[dict(field='characters',reason='Velina、Claret、Norma、SUNBRINGER只保留清晰英文名；旧品未标姓名的画面按系列或场景命名。'),dict(field='priceRule',productIds=['d05-noah-hollow-bag','d05-noah-fes-bag'],reason='第一、二弹各写满40赠纸袋，第四弹联合页写D05纸袋40/89满赠但未逐款分配，保留来源差异，现场确认。'),dict(field='specification',reason='往期菜单细字尺寸工艺无法可靠识别，售价及完整图案可读，未猜填。部分原图以同一画面同时示意纸海报与亚克力色纸，已按两种商品/售价分别录入。'),dict(field='acquisition',reason='旧版配套折页卡只有“赠”字，具体条件未展开；联合物料部分可选规则未写。蒙特夫纪念品作为随机活动记录，不把插画网格和问号拆成商品。'),dict(field='image',reason='洛克布＆克拉布袜子处于设计中，保留设计预览并注明；其余袜子使用实际实拍近图。')],deduplicated=dedup,excluded=[dict(source='evidence/d05-noah-part4/menu-1.webp',reason='B06限定的BANGBOO菜单海报、妄想萃取企划物料、邦布后室电影明信片及怪谈工牌未挂到D05；可作为B06后续补充来源。')],counts=counts,method='18张原图保留；所有独立图片来自实际原图矩形裁剪，逐像素核对。跨弹去重，不对不同销售摊位作全局去重。')
source['images']=[];(E/'source.json').write_text(json.dumps(source,ensure_ascii=False,indent=2)+'\n');(E/'catalogue.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(E/'products-manifest.json').write_text(json.dumps(dict(originals=originals,records=manifest),ensure_ascii=False,indent=2)+'\n')
review=E/'review';review.mkdir(exist_ok=True);font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',15)
for b in range((len(products)+11)//12):
 subset=products[b*12:(b+1)*12];sheet=Image.new('RGB',(1080,((len(subset)+3)//4)*300),'#eeeeee');d=ImageDraw.Draw(sheet)
 for j,p in enumerate(subset):
  im=Image.open(ROOT/'dist'/p['image']['src']);im.thumbnail((254,248));x=(j%4)*270;y=(j//4)*300;sheet.paste(im,(x+(270-im.width)//2,y+(250-im.height)//2));d.text((x+4,y+254),p['id'].replace('d05-noah-',''),font=font,fill='black');d.text((x+4,y+275),p['name'][:17],font=font,fill='black')
 sheet.save(review/f'contact-sheet-{b+1}.jpg',quality=92)
print(json.dumps(counts,ensure_ascii=False))
