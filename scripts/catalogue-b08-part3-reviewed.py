import json
from pathlib import Path
ps=[]
def a(k,n,page,b,price,cat,cs=['蕾米埃尔'],note='',label=None):
 p=dict(id='b08-kkr-'+k,name=n,sourceImage=page,box=b,price=price,category=cat,characters=cs,note=note,acquisition='sale',unit='个',creatorName='カケルKKR不会画画')
 if label:p['priceLabel']=label
 ps.append(p)
styles=['白瓷闪底','银葱闪底','白瓷闪底','白素闪底','银色云纹','白瓷闪底']
for i,b in enumerate([[163,224,402,463],[419,225,659,463],[673,224,914,463],[164,506,404,748],[420,506,660,748],[674,506,915,748]]):a('lumi-badge-'+str(i+1),f'绘梦映像·蕾米埃尔·LUMI {i+1:02d}双闪徽章',1,b,12,'吧唧',note='58mm；'+styles[i]+'。')
for i,b in enumerate([[111,872,260,1092],[263,872,413,1092],[416,872,565,1092],[569,872,715,1092],[718,872,866,1092],[868,872,1016,1092]]):a('lumi-postcard-'+str(i+1),f'绘梦映像·蕾米埃尔·LUMI {i+1:02d}明信片（套组内单张）',1,b,None,'明信片',note='10×15cm；原图为6款明信片套组23元，单张仅作图鉴目标，未标可单卖；边角被原摊宣装饰遮挡者保持原图。',label='23元/六张套组')
for i,(c,b) in enumerate([('爱芮',[38,289,333,591]),('千夏',[375,289,668,592]),('南宫羽',[710,289,1003,591])]):a('maid-badge-'+str(i),'女仆系列·'+c+'·双闪徽章',2,b,12,'吧唧',[c],'58mm；白素闪底。该页下方单价12元，页头另标SET48元；套组内容与单价关系未解释，套组价格待核对。')
for i,(nums,b) in enumerate([('04/02',[121,286,363,1012]),('05/03',[414,292,653,1012]),('06/01',[705,288,945,1012])]):a('lumi-charm-'+str(i),f'绘梦映像·蕾米埃尔·LUMI {nums}亚克力钥匙扣',3,b,18,'挂件',note='70mm；每列上下两图及连接环作为同组展示，按一件钥匙扣收录，避免将正反或连挂组件重复算件。')
for num,b in [(6,[98,290,384,610]),(2,[405,304,685,613]),(3,[700,303,992,615]),(4,[106,660,385,1001]),(1,[405,682,677,1001]),(5,[696,668,975,1001])]:a('lumi-stand-'+str(num),f'绘梦映像·蕾米埃尔·LUMI {num:02d}亚克力立牌',4,b,38,'立牌',note='160mm。')
s={'boothFacts':{'number':'B08','name':'反应过来已是豪饮'},'products':ps,'unreadable':[{'field':'女仆系列套组','reason':'原菜单同时标SET48元、单个58mm12元，仅展示3款；单款按明确12元录入，未推测套组所含内容。'},{'field':'钥匙扣正反/连挂结构','reason':'原图每列展示两张面板与连接环，按3列3件收录；若后续实物确认可独立购买再拆分。'}]}
Path('evidence/b08-lvtu-part3/crop-spec.json').write_text(json.dumps(s,ensure_ascii=False,indent=2)+'\n')
