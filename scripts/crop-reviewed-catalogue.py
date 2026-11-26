"""Materialize manually reviewed crop-spec.json into local product files."""
import sys, json, shutil, hashlib
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
folder = sys.argv[1]
evidence = root/'evidence'/folder
source = json.loads((evidence/'source.json').read_text())
spec = json.loads((evidence/'crop-spec.json').read_text())
assets = root/'dist/assets'/folder
(assets/'products').mkdir(parents=True, exist_ok=True)
products=[]; manifest=[]; cache={}
for row in spec['products']:
    p=dict(row); box=p.pop('box',None); page=p.get('sourceImage',1); filename=p.pop('sourceFile',f'menu-{page}.webp')
    p.setdefault('sourceUrl',source['url']); p.setdefault('creatorName',source['author'])
    p.setdefault('characters',[]);p.setdefault('note','');p.setdefault('unit','');p.setdefault('price',None)
    if box is None:
        products.append(p)
        continue
    if filename not in cache:
        cache[filename]=Image.open(evidence/filename).convert('RGB')
        cache[filename].save(assets/filename,lossless=True) if not filename.endswith('.webp') else shutil.copy2(evidence/filename,assets/filename)
    original=cache[filename]
    assert 0<=box[0]<box[2]<=original.width and 0<=box[1]<box[3]<=original.height
    crop=original.crop(box); out=assets/'products'/(p['id']+'.webp');crop.save(out,lossless=True)
    assert Image.open(out).convert('RGB').tobytes()==crop.tobytes()
    p.update(image={'src':f'assets/{folder}/products/{p["id"]}.webp','alt':p['name']+' · 原摊宣独立裁图','sourceWidth':crop.width,'sourceHeight':crop.height,'sourcePoster':f'assets/{folder}/{filename}'})
    p.setdefault('characters',[]);p.setdefault('note','');p.setdefault('unit','');p.setdefault('price',None)
    products.append(p);manifest.append({'id':p['id'],'source':filename,'box':box,'file':p['image']['src'],'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
for i in range(1,len(source['images'])+1):
    shutil.copy2(evidence/f'menu-{i}.webp',assets/f'menu-{i}.webp')
catalogue={k:v for k,v in spec.items() if k!='products'};catalogue['products']=products;catalogue['counts']={'products':len(products),'independentProductImages':len(manifest)};catalogue['method']='人工逐项读取图片及价格，原图坐标精确裁切并逐像素验证独立WebP。'
(evidence/'catalogue.json').write_text(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n')
(evidence/'products-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
for start in range(0,len(products),20):
    batch=products[start:start+20];sheet=Image.new('RGB',(1000,230*((len(batch)+4)//5)),'#eeeeee');draw=ImageDraw.Draw(sheet)
    for j,p in enumerate(batch):
        if not p.get('image'): continue
        im=Image.open(root/'dist'/p['image']['src']);im.thumbnail((188,195));x=(j%5)*200;y=(j//5)*230;sheet.paste(im,(x+5,y+27));draw.text((x+3,y+5),p['id'],fill='black')
    sheet.save(evidence/f'contact-products-{start//20+1}.jpg')
print(folder,len(products),'products, pixel verification passed')
