#!/usr/bin/env python3
"""Build only visually reviewed reference crops; never replace catalogue previews."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess
from io import BytesIO
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
EVIDENCE = ROOT / 'evidence/real-photos-20261127'
DIST = ROOT / 'dist'
PREFIX = 'assets/reference-photos/'
REPORT = ROOT / 'test-results/photo-reference-build-report.json'


def reviewed_matches(verify_sources=True):
    catalogue = json.loads(subprocess.run(['node', '--input-type=module', '--eval',
        "import {booths} from './dist/data.js'; process.stdout.write(JSON.stringify(booths.flatMap(b=>b.products.map(p=>({key:b.id+'/'+p.id,name:p.name,hasImage:!!p.image})))));"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    products = {p['key']: p for p in catalogue}
    sources = {p['file']: p for p in json.loads((EVIDENCE / 'sources.json').read_text())}
    matches = []
    reviews = []
    seen = set()
    for part in ('01-18', '19-36', '37-54'):
        data = json.loads((EVIDENCE / f'matches-{part}.json').read_text())
        reviews.extend(data['sources'])
        for row in data['matches']:
            key = row['boothId'] + '/' + row['productId']
            if key not in products or not products[key]['hasImage']:
                raise ValueError(f'Unknown product or missing preview: {key}')
            if row['photo'] not in sources or not row.get('evidence', '').strip():
                raise ValueError(f'Missing source or visual evidence: {row}')
            source = sources[row['photo']]
            box = row['box']
            if len(box) != 4 or any(type(v) is not int for v in box):
                raise ValueError(f'Non-integer source crop: {row}')
            x, y, w, h = box
            if min(x, y) < 0 or min(w, h) < 30 or x+w > source['width'] or y+h > source['height']:
                raise ValueError(f'Crop outside source: {row}')
            crop_id = source['sha256'] + ':' + ','.join(map(str, box))
            if (key, crop_id) in seen:
                continue
            seen.add((key, crop_id))
            matches.append({**row, 'key': key, 'name': products[key]['name'],
                            'src': PREFIX + 'photo-' + hashlib.sha256(crop_id.encode()).hexdigest()[:16] + '.webp'})
    if set(row['file'] for row in reviews) != set(sources):
        raise ValueError('Every supplied photo must be reviewed, including skipped and duplicates')
    if verify_sources:
        for source in sources.values():
            if hashlib.sha256((ROOT / source['file']).read_bytes()).hexdigest() != source['sha256']:
                raise ValueError(f"Source photo changed: {source['file']}")
    return sorted(matches, key=lambda r: (r['key'], r['src'])), sources, reviews


def references_for(matches):
    references = defaultdict(list)
    for row in matches:
        references[row['key']].append({'src': row['src']})
    return dict(references)


def load_reviewed_crops(matches):
    """Validate committed crop assets without requiring the local camera archive."""
    references = references_for(matches)
    published = json.loads(subprocess.run(['node', '--input-type=module', '--eval',
        "import {photoReferences} from './dist/photo-references.js'; process.stdout.write(JSON.stringify(photoReferences));"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    summary = json.loads((EVIDENCE / 'review-summary.json').read_text())
    if published != references or summary.get('webReferences') != references:
        raise ValueError('Published reference mapping differs from reviewed product/crop links')
    hashes = summary.get('webHashes', {})
    if set(hashes) != {row['src'] for row in matches}:
        raise ValueError('Reviewed crop hashes do not cover the exact reference mapping')
    records = []
    for src, expected in hashes.items():
        if not re.fullmatch(r'assets/reference-photos/photo-[0-9a-f]{16}\.webp', src):
            raise ValueError(f'Invalid reviewed crop path: {src}')
        target = DIST / src
        if target.resolve() != DIST.resolve() / src or not target.is_file():
            raise ValueError(f'Missing or redirected reviewed crop: {src}')
        data = target.read_bytes()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f'Reviewed crop changed: {src}')
        with Image.open(BytesIO(data)) as image:
            if image.format != 'WEBP' or min(image.size) < 1 or max(image.size) > 640:
                raise ValueError(f'Invalid reviewed WebP dimensions: {src}')
            records.append({'src': src, 'image': image.convert('RGBA'), 'sourceSha256': expected})
    return records, references


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--web-only', action='store_true')
    parser.add_argument('--from-crops', action='store_true', help='Use hash-checked committed crops, without the original photo archive')
    parser.add_argument('--budget', type=int, default=1_100_000)
    parser.add_argument('--max-atlases', type=int, default=48)
    args = parser.parse_args()
    matches, sources, reviews = reviewed_matches(verify_sources=not args.from_crops)
    if not matches:
        raise ValueError('No confirmed reference crops')
    by_photo = defaultdict(dict)
    for match in matches:
        by_photo[match['photo']][match['src']] = match
    records = []
    created = set()
    target = DIST / PREFIX
    if args.from_crops:
        records, references = load_reviewed_crops(matches)
    else:
        target.mkdir(parents=True, exist_ok=True)
    for photo, crops in ([] if args.from_crops else sorted(by_photo.items())):
        with Image.open(ROOT / photo) as raw:
            original = ImageOps.exif_transpose(raw).convert('RGB')
            if original.size != (sources[photo]['width'], sources[photo]['height']):
                raise ValueError(f'EXIF-oriented source size changed: {photo}')
            for src, match in sorted(crops.items()):
                if src in created:
                    continue
                created.add(src)
                x, y, w, h = match['box']
                crop = original.crop((x, y, x+w, y+h))
                crop.thumbnail((640, 640), Image.Resampling.LANCZOS)
                buffer = BytesIO()
                crop.save(buffer, 'WEBP', quality=76, method=6)
                data = buffer.getvalue()
                (DIST / src).write_bytes(data)
                records.append({'src': src, 'image': crop.convert('RGBA'),
                                'sourceSha256': hashlib.sha256(data).hexdigest()})
    if not args.from_crops:
        keep = {r['src'] for r in records}
        for old in target.glob('photo-*.webp'):
            if old.relative_to(DIST).as_posix() not in keep:
                old.unlink()
        references = references_for(matches)
        (DIST / 'photo-references.js').write_text('// Generated from visually reviewed real-photo crops. Preview images stay in data.js.\nexport const photoReferences = ' + json.dumps(references, ensure_ascii=False, separators=(',', ':')) + ';\n')
    basic = {'suppliedPhotos': len(sources), 'matchedSourcePhotos': len(by_photo), 'products': len(references),
             'references': len(matches), 'uniqueCrops': len(records), 'reviews': reviews,
             'sourceHashes': {key: value['sha256'] for key, value in sources.items()},
             'webHashes': {r['src']: r['sourceSha256'] for r in records}, 'webReferences': references}
    if not args.from_crops:
        (EVIDENCE / 'review-summary.json').write_text(json.dumps(basic, ensure_ascii=False, indent=2)+'\n')
    if args.web_only:
        print(json.dumps({k: basic[k] for k in ('suppliedPhotos','matchedSourcePhotos','products','uniqueCrops')}))
        return

    spec = importlib.util.spec_from_file_location('reference_atlas', ROOT / 'scripts/build-xhs-images.py')
    atlas = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(atlas)
    attempts = []
    for side, quality in [(448,68),(384,62),(320,56),(288,48),(256,42),(256,36),(224,38),(208,38)]:
        profile = {'side': side, 'quality': quality, 'maxSide': 768}
        thumbs = []
        for record in records:
            image = record['image'].copy()
            image.thumbnail((side,side), Image.Resampling.LANCZOS)
            thumbs.append({'src':record['src'], 'image':image, 'width':image.width, 'height':image.height})
        pages = atlas.pack(thumbs, profile)
        for index, page in enumerate(pages, 1):
            page['src'] = PREFIX + f'photo-atlas-{index:03d}.webp'
        if len(pages) > args.max_atlases:
            attempts.append({**profile, 'files':len(pages), 'rejected':'file count'})
            continue
        with ThreadPoolExecutor(max_workers=8) as pool:
            encoded = list(pool.map(lambda page: atlas.encode_atlas(page, profile), pages))
        size = atlas.zipped_size(encoded)
        attempts.append({**profile, 'files':len(pages), 'bytes':size})
        if size <= args.budget:
            break
    else:
        raise ValueError(f'Reference images exceed budget; original photos and previews unchanged: {attempts}')
    manifest, similarity = atlas.validate(encoded, pages, records)
    if args.from_crops:
        for record in records:
            if hashlib.sha256((DIST / record['src']).read_bytes()).hexdigest() != record['sourceSha256']:
                raise ValueError(f"Reviewed crop changed during build: {record['src']}")
    else:
        for source in sources.values():
            if hashlib.sha256((ROOT / source['file']).read_bytes()).hexdigest() != source['sha256']:
                raise ValueError(f"Source photo changed during build: {source['file']}")
    output = ROOT / 'xhs-upload'
    destination = output / PREFIX
    destination.mkdir(parents=True, exist_ok=True)
    for item in encoded:
        (output / item['src']).write_bytes(item['data'])
    for old in destination.glob('photo-atlas-*.webp'):
        if old.relative_to(output).as_posix() not in {i['src'] for i in encoded}:
            old.unlink()
    packed = {key:[manifest[image['src']] for image in images] for key,images in references.items()}
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({**basic, 'profile': profile, 'attempts': attempts, 'manifest': manifest,
        'packedReferences': packed, 'imageZipBytes':size, 'imageZipBudget':args.budget, 'assetFiles':len(encoded),
        'atlasHashes':{i['src']:hashlib.sha256(i['data']).hexdigest() for i in encoded}, 'cropSimilarity':similarity,
        'allCropsInBounds':True, 'allCropsNonOverlapping':True, 'sourcePhotosUnchanged':None if args.from_crops else True,
        'inputMode': 'reviewed-crops' if args.from_crops else 'original-photos',
        'originalPhotoHashesVerified': not args.from_crops}, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps({k:basic[k] for k in ('products','references','uniqueCrops')} | {'profile':profile,'atlasFiles':len(encoded),'imageZipBytes':size}))


if __name__ == '__main__':
    main()
