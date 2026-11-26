"""Apply the 2026-11-26 visual character review. Dry run unless --apply is passed."""
import collections
import copy
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = [ROOT / f'evidence/bulk-character-{batch}-proposals.json' for batch in ['a01', 'a', 'bd', 'c']]
read = lambda path: json.loads(path.read_text())
dump = lambda obj: json.dumps(obj, ensure_ascii=False, indent=2) + '\n'
documents = [read(path) for path in FILES]
inventory = read(ROOT / 'evidence/unlabelled-character-inventory-20261126.json')
expected = {p['id'] for p in inventory['products'] if p.get('image')}
reviewed = [i for document in documents for i in document['reviewedIds']]
assert len(reviewed) == len(set(reviewed)) == 814 and set(reviewed) == expected
proposals = [p for document in documents for p in document['proposals']]
extras = [p for document in documents for p in document.get('extraProposals', [])]
assert {p['id'] for p in proposals} == expected
accepted = [p for p in proposals + extras if p['status'] in ['confirmed', 'partial'] and p['newCharacters']]
assert len({p['id'] for p in accepted}) == len(accepted)

target = ROOT / 'dist/data.js'
prefix, body = target.read_text().split('export const booths = ', 1)
booths = json.loads(body.rstrip().removesuffix(';'))
products = {p['id']: p for b in booths for p in b['products']}
before = copy.deepcopy(products)
assert len(products) == 4217
sources = {}
locations = collections.defaultdict(list)
for path in sorted((ROOT / 'evidence').glob('*/catalogue*.json')):
    if not re.fullmatch(r'catalogue(?:-\d-\d)?\.json', path.name):
        continue
    sources[path] = read(path)
    for section in ['products', 'activities']:
        for p in sources[path].get(section, []):
            locations[p['id']].append((path, p))

# Five seed D09 entries predate the catalogue importer. Preserve their reviewed
# character data in a separate evidence record, without duplicating products.
legacy_ids = {'freeze-frame-postcards', 'remember-light-postcards', '2026-kv-poster', 'countdown-card', 'character-stamp'}
legacy_path = ROOT / 'evidence/d09/character-identification.json'
sources[legacy_path] = {'date': '2026-11-26', 'products': []}
for pid in legacy_ids:
    assert not locations[pid] and not products[pid].get('sourceKey')
    record = copy.deepcopy(products[pid])
    sources[legacy_path]['products'].append(record)
    locations[pid].append((legacy_path, record))

# Remove only obsolete identification statements from fully identified products.
# Price, purchase, random-draw and gift conditions are preserved.
stale = {
    '原图未提供清晰可核对的中文角色名，按图示款号记录，角色待确认',
    '角色名待逐款复核', '角色名暂待核实，以原图位置识别', '角色名待复核',
    '菜单未写角色名字，以图片选款，角色名待核', '原图角色小字待核',
    '角色小字未能可靠逐款核对，保留原图款号', '角色未逐款写明，款号按从上到下、从左到右',
    '角色未逐款用文字标明，保留原图款号', '单色线稿，角色映射待进一步核验',
    '菜单未写角色名字，以独立图片选款，角色名待核', '角色名未在该商品图旁明确标出，待复核',
    '角色标签受视频分辨率影响尚未核实，未猜填', '此款角色名无法从当前图可靠读取，暂以外观标识',
    '原图无角色文字，暂按系列名收录', '原图角色名单未逐款对应',
    '角色未逐款标名，以原图顺序区分', '逐款角色未标字，以图示款号保留',
    '该区角色名称及部分工艺小字无法可靠辨清，保留图示，不猜填角色',
    '该浅金发白衣角色原图未标姓名，复核后移除原不可靠角色标签',
    '原图未写中文角色名，暂以外观选款', '原图未逐项写中文角色名', '角色名未标清',
    '此页未写该款角色中文名，按外观选款', '原帖此处未标文字角色名，按左至右编号，不猜填角色',
    '原图未标角色名，暂不凭画风推断', '角色款名小字待确认',
    '未可靠识别角色的图示款保留空角色，不猜填', '此处也未标角色名',
    '小卡图示单角色尚未可靠对应姓名，暂不猜填', '角色名称小字尚未可靠辨清，保留原图待核',
    '角色名未清晰标示', '原图角色名不完整，待确认',
    '末款原图英文/中文角色名未完整可读，暂不强认', '角色待核，不能根据其他相似发色强认',
    '白发眼镜角色未在图中文字标名', '白发眼镜角色未在菜单文字标名，未猜填', '角色未逐名标注',
    '像素图与小字有限，未可靠逐款确认的角色不猜填，也不以冰箱贴顺序替代本系列',
}

def clean_note(note):
    chunks = re.findall(r'[^。；]+[。；]?', note)
    kept = [chunk for chunk in chunks if chunk.strip('。； ').strip() not in stale]
    return ''.join(kept).replace('撕开不可逆，角色名待复核', '撕开不可逆').strip('； ')

changed_sources = set()
changes = []
for proposal in accepted:
    pid = proposal['id']
    p = products[pid]
    assert p.get('characters', []) == proposal['oldCharacters'], (pid, p.get('characters'), proposal['oldCharacters'])
    assert len(locations[pid]) == 1, (pid, locations[pid])
    names = proposal['newCharacters']
    assert len(set(names)) == len(names) and all(isinstance(n, str) and n.strip() == n and n for n in names)
    source_path, source_product = locations[pid][0]
    source_before = copy.deepcopy(source_product)
    for record in [p, source_product]:
        record['characters'] = names
        if proposal['status'] == 'partial':
            record['characterIdentification'] = 'partial'
        else:
            record.pop('characterIdentification', None)
            if record.get('note'):
                record['note'] = clean_note(record['note'])
    changed_sources.add(source_path)
    changes.append({'id': pid, 'source': str(source_path.relative_to(ROOT)), 'oldCharacters': proposal['oldCharacters'],
                    'newCharacters': names, 'status': proposal['status'], 'reason': proposal['reason'],
                    'evidence': proposal.get('evidence', []), 'oldNote': before[pid].get('note'), 'newNote': p.get('note')})
    for field in set(source_before) | set(source_product):
        if field not in ['characters', 'characterIdentification', 'note']:
            assert source_before.get(field) == source_product.get(field), (pid, field)
for pid in products:
    for field in set(before[pid]) | set(products[pid]):
        if field not in ['characters', 'characterIdentification', 'note']:
            assert before[pid].get(field) == products[pid].get(field), (pid, field)

summary = {'reviewedWithImages': len(reviewed), 'newlyTagged': sum(not p['oldCharacters'] for p in accepted),
           'correctedExisting': sum(bool(p['oldCharacters']) for p in accepted), 'multiCharacterNew': sum(not p['oldCharacters'] and len(p['newCharacters']) > 1 for p in accepted),
           'reviewStatuses': dict(collections.Counter(p['status'] for p in proposals)), 'changedSourceCatalogues': len(changed_sources),
           'totalProducts': len(products), 'taggedProducts': sum(bool(p.get('characters')) for p in products.values()),
           'untaggedProducts': sum(not p.get('characters') for p in products.values()), 'withImages': sum(bool(p.get('image')) for p in products.values()),
           'partialProducts': sum(p.get('characterIdentification') == 'partial' for p in products.values()),
           'cleanedStaleNotes': sum(c['oldNote'] != c['newNote'] for c in changes), 'idsPricesImagesAndPurchaseRulesPreserved': True}
audit = {'date': '2026-11-26', 'summary': summary, 'proposalFiles': [str(p.relative_to(ROOT)) for p in FILES],
         'reviewedIds': reviewed, 'changes': changes, 'unresolved': [p for p in proposals if p['status'] in ['partial', 'uncertain', 'not-character']]}
print(dump(summary))
if '--apply' in sys.argv:
    target.write_text(prefix + 'export const booths = ' + dump(booths).rstrip() + ';\n')
    for path in changed_sources:
        path.write_text(dump(sources[path]))
    (ROOT / 'evidence/bulk-character-identification-audit-20261126.json').write_text(dump(audit))
    print('Applied reviewed labels to runtime data and source catalogues.')
