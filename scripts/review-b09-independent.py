import json
from pathlib import Path
p=Path('evidence/b09-xumengmeng/crop-spec.json');a=json.loads(p.read_text());formal=json.load(open('evidence/b09-xumengmeng-formal/source.json'))
by={x['id']:x for x in a['products']}
# Tight cell crops include complete figure/base without most neighboring figures.
xs=[[331,415,507,591,665,752,838,925],[330,417,505,589,672,755,837,925],[330,417,505,589,673,758,842,927],[329,418,505,586,674,758,842,925]]
rights=[[416,507,591,668,752,836,925,1006],[417,506,591,672,756,838,925,1009],[416,505,591,673,758,845,929,1010],[416,504,587,675,760,842,926,1014]]
ys=[[36,184],[186,316],[327,451],[457,601]]
for i in range(32):
 r,c=divmod(i,8);by[f'b09-xmm-stand{i}']['box']=[xs[r][c],ys[r][0],rights[r][c],ys[r][1]]
keyboxes=[[12,227,70,352],[70,227,128,352],[129,227,189,352],[188,227,245,352],[244,227,304,352],[12,353,71,434],[72,353,131,434],[131,353,189,434],[188,353,245,434],[244,353,309,434],[12,434,70,521],[69,434,128,521],[128,434,189,521],[188,434,247,521],[247,434,316,521],[12,522,71,600],[71,522,130,600],[131,522,191,600],[190,522,250,600],[248,522,312,600],[12,600,75,685],[74,600,136,685],[131,600,192,685],[188,600,255,685]]
for i,b in enumerate(keyboxes):by[f'b09-xmm-key{i}']['box']=b
for x in a['products']:
 if '可琳' in x.get('characters',[]):
  x['name']=x['name'].replace('可琳','丽娜');x['characters']=['丽娜' if c=='可琳' else c for c in x['characters']]
 if '派派' in x.get('characters',[]):
  x['name']=x['name'].replace('派派','浅金发白衣角色（待核）');x['characters']=[];x['note']+=' 该浅金发白衣角色原图未标姓名，复核后移除原不可靠角色标签。'
 if '棕发眼镜角色（待核）' in x['name']:
  x['name']=x['name'].replace('棕发眼镜角色（待核）','叶释渊');x['characters']=['叶释渊'];x['note']+=' 角色名由正式摊宣第3图同柄明信片文字“叶释渊”核定。';x['additionalSourceUrl']=formal['url']
 if x['id'].startswith('b09-xmm-gift-sticker'):
  x['note']='任意消费可自选1张；每满10元可多选1张，满100元全套（正式摊宣第3图明确规则）；数量有限送完为止。';x['additionalSourceUrl']=formal['url']
by['b09-xmm-gift-postcard2'].update(name='自选纪念明信片·叶氏兄妹',characters=['叶释渊','叶瞬光'],note='任意消费可自选1张；正式摊宣第3图标明“叶氏兄妹”。',additionalSourceUrl=formal['url'])
by['b09-xmm-gift-postcard3'].update(name='自选纪念明信片·法厄同兄妹',characters=['哲','铃'],note='任意消费可自选1张；正式摊宣第3图标明“法厄同兄妹”。',additionalSourceUrl=formal['url'])
by['b09-xmm-gift-pouch60-0'].update(name='人造革无料双面收纳包·薇薇安/雨果',characters=['薇薇安','雨果'],note='消费满60元赠双面收纳包及蕾米埃尔双面大纸袋；正式摊宣第4图标“图案均为正反面”，两角色为同一件的正反面。高满赠含低满赠，数量有限送完为止。',sourceFile='formal-4.webp',sourceUrl=formal['url'],box=[426,832,754,1411])
by['b09-xmm-gift-pouch100-0'].update(name='法厄同人造革双面无料收纳包·哲/铃',characters=['哲','铃'],note='消费满100元赠送；正式摊宣第5图标“图案为正反面”，哲/铃是同一件的两面。并附赠所有无料；提前点单满100元赠角色签绘。数量有限送完为止。',sourceFile='formal-5.webp',sourceUrl=formal['url'],box=[137,218,1007,602])
by['b09-xmm-gift-bag60']['note']='消费满60元：薇薇安/雨果双面收纳包+蕾米埃尔双面大纸袋；图案均为正反面，纸袋不重复计数。高满赠含低满赠。'
a['products']=[x for x in a['products'] if x['id'] not in ['b09-xmm-gift-pouch60-1','b09-xmm-gift-pouch100-1']]
a['unreadable']=[x for x in a['unreadable'] if '收纳包同页' not in str(x)]
a['review']={'method':'独立逐页复核最新大菜单2/5、正式摊宣3/4/5/7/9及14张联系表；修正主体裁切、明确角色名、赠品正反合并与领取规则。','countBefore':273,'countAfter':271,'mergedItems':['gift-pouch60-1 -> gift-pouch60-0','gift-pouch100-1 -> gift-pouch100-0']}
p.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
