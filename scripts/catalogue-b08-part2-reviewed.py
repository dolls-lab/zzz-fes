import json
from pathlib import Path
ps=[]
def a(k,n,page,b,price,cat,cs,note='',label=None):
 p=dict(id='b08-yan-'+k,name=n,sourceImage=page,box=b,price=price,category=cat,characters=cs,note=note,acquisition='sale',unit='个',creatorName='YAN034')
 if label:p['priceLabel']=label
 ps.append(p)
for i,(c,b) in enumerate([('伊芙琳',[60,249,248,528]),('耀嘉音',[61,545,249,819])]):a('shikishi-'+str(i),'天琴组·'+c+'·亚克力色纸',1,b,38,'色纸',[c],'14×21cm。')
for i,(c,b) in enumerate([('伊芙琳',[261,299,532,536]),('耀嘉音',[513,317,779,539])]):a('polaroid-'+str(i),'天琴组·'+c+'·烫色拍立得',1,b,5,'拍立得',[c],'6.5×10cm；同一图案的烫色效果展示合并为一项。')
for i,(c,color,b) in enumerate([('伊芙琳','黑白',[269,607,400,819]),('耀嘉音','黑白',[405,607,536,819]),('伊芙琳','彩色',[540,605,671,819]),('耀嘉音','彩色',[673,605,805,819])]):a('badge-set-'+str(i),'天琴组·'+c+'·'+color+'烫色双闪徽章（套组选项）',1,b,None,'吧唧',[c],'8.5×5.5cm；原图标“烫色双闪徽章套组45元”，四款按图鉴目标分别展示，不视为45元单个可售。','45元/四款套组')
for i,(c,b) in enumerate([('耀嘉音',[820,319,982,558]),('伊芙琳',[824,587,985,814])]):a('lightcard-'+str(i),'天琴组·'+c+'·光栅卡',1,b,18,'卡片',[c],'10×15cm。')
a('astra-lentibadge','天琴组·耀嘉音·光栅双闪徽章',1,[295,882,428,1092],15,'吧唧',['耀嘉音'],'4.3×7cm。')
a('astra-lentishikishi','天琴组·耀嘉音·光栅亚克力色纸',1,[627,863,817,1142],38,'色纸',['耀嘉音'],'14×21cm。')
a('bigdog-badge','诶？！大狗！·长条双闪徽章',2,[258,225,401,613],15,'吧唧',[],'4×11cm；原图无角色文字，暂按系列名收录。')
a('bigdog-charm','诶？！大狗！·亚克力钥匙扣',2,[565,146,852,617],18,'挂件',[],'7cm；原图无角色文字，暂按系列名收录。')
a('judgement-badge','裁决将至！·双闪徽章',2,[87,735,318,969],12,'吧唧',[],'58mm；原图无角色文字，暂按系列名收录。')
a('judgement-paper','裁决将至！·微喷色纸',2,[335,748,657,969],19,'色纸',[],'14×21cm；原图无角色文字，暂按系列名收录。')
a('judgement-acrylic','裁决将至！·亚克力色纸',2,[698,748,1018,969],38,'色纸',[],'14×21cm；原图无角色文字，暂按系列名收录。')
s={'boothFacts':{'number':'B08','name':'反应过来已是豪饮'},'products':ps,'unreadable':[{'field':'部分角色名','reason':'诶？！大狗！与裁决将至原菜单无角色文字，保留系列名，不猜测角色。'}]}
Path('evidence/b08-lvtu-part2/crop-spec.json').write_text(json.dumps(s,ensure_ascii=False,indent=2)+'\n')
