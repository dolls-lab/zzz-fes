import json, shutil, hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
FOLDER = 'a09-shangxue'
src = ROOT / 'evidence' / FOLDER
dest = ROOT / 'dist/assets' / FOLDER
(dest/'products').mkdir(parents=True, exist_ok=True)
shutil.copy2(src/'menu-1.webp', dest/'menu-1.webp')
source = json.loads((src/'source.json').read_text())
original = Image.open(src/'menu-1.webp').convert('RGB')
# Coordinates are read directly from the saved announcement; no generated art.
rows = [
 ('stand','无边小立牌','立牌',14,'个',(166,238,295,453),'7 cm 厚亚克力。','sale'),
 ('spoon','咖啡勺','生活用品',16,'把',(486,230,577,474),'17 cm 不锈钢。','sale'),
 ('postcard','明信片','明信片',8,'张',(719,238,934,444),'10×14 cm 触感银对裱；原图两面一并保留。','sale'),
 ('shikishi','对裱琉光色纸','色纸',21,'张',(248,573,419,824),'14×21 cm 单面加固。','sale'),
 ('acrylic','亚克力双闪','色纸',25,'件',(610,601,860,805),'图示蓝色款，幻彩珠光蓝闪底哑银边；两图关系及尺寸待核实，按菜单一项记录。','sale'),
 ('gift-print','艺术微喷明信片·满30赠','明信片',None,'张',(121,1004,285,1243),'10×15 cm。仅此作者消费满30元赠；只限线下场贩领取。','gift'),
 ('gift-follow','珠光纸明信片·消费或关注礼','明信片',None,'张',(811,1004,991,1242),'10×14 cm。消费 OR 关注即领；只限线下场贩领取。','free'),
]
products=[];manifest=[]
for code,name,category,price,unit,box,note,acquisition in rows:
 pid='a09-sx-'+code
 assert 0<=box[0]<box[2]<=original.width and 0<=box[1]<box[3]<=original.height
 crop=original.crop(box); out=dest/'products'/f'{pid}.webp'; crop.save(out,lossless=True)
 assert Image.open(out).convert('RGB').tobytes()==crop.tobytes()
 image={'src':f'assets/{FOLDER}/products/{pid}.webp','alt':name+' · 原摊宣独立裁图','sourceWidth':crop.width,'sourceHeight':crop.height,'sourcePoster':f'assets/{FOLDER}/menu-1.webp'}
 products.append({'id':pid,'name':name,'category':category,'price':price,'unit':unit,'acquisition':acquisition,'characters':[],'creatorName':source['author'],'sourceImage':1,'sourceUrl':source['url'],'note':note,'image':image})
 manifest.append({'id':pid,'source':'menu-1.webp','box':box,'file':image['src'],'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
catalogue={'boothFacts':{'number':'A09','name':'悠咪的漫长假期','creator':{'name':source['author'],'xhsId':source['xhsId'],'profileUrl':source['profileUrl']}},'products':products,'unreadable':[{'field':'acrylic_size_and_variants','reason':'亚克力双闪尺寸及两图关系不明确，保留原菜单单项，不推断单套价格。'},{'field':'character_names','reason':'海报未逐款印角色名；保留制品原名，待后续核对。'}],'counts':{'products':7,'sale':5,'gift':1,'free':1,'independentProductImages':7},'method':'原图精确坐标裁切，独立WebP逐像素校验通过。'}
(src/'catalogue.json').write_text(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n')
(src/'products-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
sheet=Image.new('RGB',(1050,380),'#eeeeee'); draw=ImageDraw.Draw(sheet)
for i,p in enumerate(products):
 im=Image.open(ROOT/'dist'/p['image']['src']); im.thumbnail((140,330)); sheet.paste(im,(i*150+5,35)); draw.text((i*150+5,8),p['id'],fill='black')
sheet.save(src/'contact-products.jpg')
print('A09 殇雪笙桃: 7 products / 7 pixel-verified crops')
