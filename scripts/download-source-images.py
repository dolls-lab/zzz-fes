"""Save already-observed public announcement images for reproducible local processing."""
import concurrent.futures
import json
from pathlib import Path
import subprocess
import sys
from PIL import Image

folder = Path(sys.argv[1])
source = json.loads((folder / 'source.json').read_text())
def save(pair):
    index, entry = pair
    url = entry if isinstance(entry, str) else entry['src']
    target = folder / f'menu-{index}.webp'
    if not target.exists():
        subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', '--retry', '2', '--max-time', '60', url, '-o', str(target)], check=True)
    with Image.open(target) as image:
        image.load()
        return {'file': str(target), 'width': image.width, 'height': image.height, 'bytes': target.stat().st_size}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    result = list(pool.map(save, enumerate(source['images'], 1)))
(folder / 'originals-manifest.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
print(json.dumps(result, ensure_ascii=False))
