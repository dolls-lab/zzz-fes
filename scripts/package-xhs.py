"""Package and verify the exact generated MiniTool, without project sources."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'xhs-upload'
OUTPUT = ROOT / '绝区零FES-小红书小工具.zip'
ALLOWED = {'.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2'}
files = sorted(p for p in SOURCE.rglob('*') if p.is_file())
for path in files:
    if path.suffix not in ALLOWED or path.is_symlink():
        raise ValueError(f'Unexpected artifact: {path}')
html = (SOURCE / 'index.html').read_text()
if 'type="module"' in html or re.search(r'<script(?![^>]*\bsrc=)', html):
    raise ValueError('Classic external scripts required')
for ref in re.findall(r'(?:src|href)="(\./[^"?#]+)(?:\?[^"#]*)?"', html):
    if not (SOURCE / ref).is_file(): raise ValueError(f'Missing entry resource: {ref}')
catalog = (SOURCE / 'catalog.js').read_text()
images = set(re.findall(r'assets/[A-Za-z0-9_/.-]+\.(?:webp|png|jpe?g)', catalog))
for src in images:
    if not (SOURCE / src).is_file(): raise ValueError(f'Missing product image: {src}')
with ZipFile(OUTPUT, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
    for path in files: archive.write(path, path.relative_to(SOURCE).as_posix())
with ZipFile(OUTPUT) as archive:
    if archive.testzip() is not None: raise ValueError('ZIP CRC check failed')
    if 'index.html' not in archive.namelist(): raise ValueError('Entry not at root')
size = OUTPUT.stat().st_size
if size > 10 * 1024 * 1024: raise ValueError(f'ZIP exceeds 10 MiB: {size}')
report = {'zip': OUTPUT.name, 'bytes': size, 'files': len(files), 'productImages': len(images),
          'unpackedBytes': sum(p.stat().st_size for p in files),
          'sha256': hashlib.sha256(OUTPUT.read_bytes()).hexdigest(), 'crc': 'passed',
          'entry': 'index.html', 'syntax': 'ES2017 / Chrome 61 (static)',
          'pending': ['creator platform simulator', 'Android device', 'iOS device', 'Chrome 61 CSS/device performance']}
(ROOT / 'test-results').mkdir(exist_ok=True)
(ROOT / 'test-results/xhs-package-check.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
print(json.dumps(report, ensure_ascii=False, indent=2))
