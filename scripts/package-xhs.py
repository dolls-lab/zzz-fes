"""Package the generated MiniTool; publish only a fully validated ZIP."""
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'xhs-upload'
OUTPUT = ROOT / '绝区零FES-小红书小工具.zip'
ALLOWED = {'.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2'}
MAX_FILES = 200
MAX_BYTES = 10_000_000


def check_file_count(count):
    if count > MAX_FILES:
        raise ValueError(f'File count {count} exceeds {MAX_FILES}-file limit')


def artifact_files(source):
    files = []
    for path in source.rglob('*'):
        if path.is_symlink():
            raise ValueError(f'Unexpected symlink: {path}')
        if path.is_file():
            if path.suffix not in ALLOWED:
                raise ValueError(f'Unexpected artifact: {path}')
            files.append(path)
    check_file_count(len(files))
    return sorted(files)


def validate_archive(archive_path, max_bytes=MAX_BYTES):
    """Check the actual archive, independently of the source-file count."""
    size = archive_path.stat().st_size
    if size > max_bytes:
        raise ValueError(f'ZIP exceeds {max_bytes} bytes: {size}')
    with ZipFile(archive_path) as archive:
        entries = archive.infolist()
        files = [entry for entry in entries if not entry.is_dir()]
        check_file_count(len(files))
        if len(files) != len(entries):
            raise ValueError('ZIP must not include directory entries')
        names = [entry.filename for entry in files]
        if len(set(names)) != len(names):
            raise ValueError('Duplicate ZIP paths')
        for name in names:
            path = Path(name)
            if path.is_absolute() or '..' in path.parts or '\\' in name or path.suffix not in ALLOWED:
                raise ValueError(f'Unexpected ZIP path: {name}')
        if 'index.html' not in names:
            raise ValueError('Entry not at root')
        if archive.testzip() is not None:
            raise ValueError('ZIP CRC check failed')
        return {'bytes': size, 'files': len(files),
                'unpackedBytes': sum(entry.file_size for entry in files)}


def create_archive(source, output, max_bytes=MAX_BYTES):
    """An unsuccessful build leaves the previous deliverable untouched."""
    files = artifact_files(source)
    temporary = None
    try:
        with NamedTemporaryFile(prefix=f'.{output.name}.', suffix='.tmp', dir=output.parent, delete=False) as handle:
            temporary = Path(handle.name)
        with ZipFile(temporary, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for path in files:
                archive.write(path, path.relative_to(source).as_posix())
        report = validate_archive(temporary, max_bytes=max_bytes)
        report['sha256'] = hashlib.sha256(temporary.read_bytes()).hexdigest()
        temporary.replace(output)
        return report
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def remove_previous_archives(output):
    """Keep one validated deliverable; only prune this project's known ZIP names."""
    if output.name != OUTPUT.name or output.is_symlink():
        raise ValueError('Cleanup requires the canonical MiniTool ZIP')
    validate_archive(output)
    candidates = list(output.parent.glob(f'{output.stem}-*.zip'))
    # The old standalone HTML archive is reproducible from minitool/ and has
    # been superseded by the current local Web and Xiaohongshu editions.
    candidates.append(output.parent / 'zzz-fes-minitool.zip')
    removed = []
    for archive in sorted(candidates):
        if archive.is_file() and not archive.is_symlink():
            archive.unlink()
            removed.append(archive.name)
    return removed


def webp_dimensions(path):
    """Read the three standard WebP frame headers without image dependencies."""
    data = path.read_bytes()
    if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        raise ValueError(f'Invalid WebP: {path}')
    position = 12
    while position + 8 <= len(data):
        kind = data[position:position + 4]
        length = int.from_bytes(data[position + 4:position + 8], 'little')
        payload = data[position + 8:position + 8 + length]
        if len(payload) != length:
            break
        if kind == b'VP8X' and length >= 10:
            return 1 + int.from_bytes(payload[4:7], 'little'), 1 + int.from_bytes(payload[7:10], 'little')
        if kind == b'VP8L' and length >= 5 and payload[0] == 0x2f:
            bits = int.from_bytes(payload[1:5], 'little')
            return 1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)
        if kind == b'VP8 ' and length >= 10 and payload[3:6] == b'\x9d\x01\x2a':
            return int.from_bytes(payload[6:8], 'little') & 0x3fff, int.from_bytes(payload[8:10], 'little') & 0x3fff
        position += 8 + length + (length % 2)
    raise ValueError(f'Missing WebP frame: {path}')


def validate_image_manifest(source, manifest, image_paths):
    if not isinstance(manifest, dict) or not manifest:
        raise ValueError('Missing image atlas manifest')
    dimensions = {}
    for original, image in manifest.items():
        if not re.fullmatch(r'assets/[A-Za-z0-9_/.-]+\.(?:webp|png|jpe?g)', original) or '..' in Path(original).parts:
            raise ValueError(f'Unsafe original image path: {original}')
        if not isinstance(image, dict) or set(image) != {'src', 'sourceWidth', 'sourceHeight', 'crop'}:
            raise ValueError(f'Invalid atlas mapping: {original}')
        src = image['src']
        if not isinstance(src, str) or not re.fullmatch(r'assets/(?:atlases/atlas-|reference-photos/photo-atlas-)\d+\.webp', src):
            raise ValueError(f'Invalid atlas image path: {src}')
        if src not in dimensions:
            dimensions[src] = webp_dimensions(source / src)
        width, height = dimensions[src]
        if (image['sourceWidth'], image['sourceHeight']) != (width, height):
            raise ValueError(f'Atlas dimensions differ from image: {original}')
        crop = image['crop']
        if not isinstance(crop, dict) or set(crop) != {'x', 'y', 'width', 'height'}:
            raise ValueError(f'Invalid atlas crop: {original}')
        if any(type(value) is not int for value in [image['sourceWidth'], image['sourceHeight'], *crop.values()]):
            raise ValueError(f'Non-integer atlas coordinates: {original}')
        x, y, crop_width, crop_height = (crop[key] for key in ['x', 'y', 'width', 'height'])
        if width <= 0 or height <= 0 or x < 0 or y < 0 or crop_width <= 0 or crop_height <= 0 or x + crop_width > width or y + crop_height > height:
            raise ValueError(f'Atlas crop outside image bounds: {original}')
    if set(dimensions) != image_paths:
        raise ValueError('Atlas manifest resources differ from catalogue resources')


def main():
    # Reject the old thousands-of-files layout before any deliverable is written.
    artifact_files(SOURCE)
    html = (SOURCE / 'index.html').read_text()
    if 'type="module"' in html or re.search(r'<script(?![^>]*\bsrc=)', html):
        raise ValueError('Classic external scripts required')
    for ref in re.findall(r'(?:src|href)="(\./[^"?#]+)(?:\?[^"#]*)?"', html):
        if not (SOURCE / ref).is_file():
            raise ValueError(f'Missing entry resource: {ref}')
    catalog = (SOURCE / 'catalog.js').read_text()
    images = set(re.findall(r'assets/[A-Za-z0-9_/.-]+\.(?:webp|png|jpe?g)', catalog))
    manifest = json.loads((ROOT / 'test-results/xhs-image-build-report.json').read_text())['manifest']
    photos = json.loads((ROOT / 'test-results/photo-reference-build-report.json').read_text())
    validate_image_manifest(SOURCE, {**manifest, **photos['manifest']}, images)
    report = create_archive(SOURCE, OUTPUT)
    removed = remove_previous_archives(OUTPUT)
    report.update({'zip': OUTPUT.name, 'maxFiles': MAX_FILES, 'productImages': len(manifest),
                   'atlasFiles': len({i['src'] for i in manifest.values()}),
                   'referenceImages': photos['uniqueCrops'], 'referenceProducts': photos['products'],
                   'referenceAtlasFiles': photos['assetFiles'], 'crc': 'passed', 'entry': 'index.html',
                   'removedPreviousArchives': removed, 'retention': 'latest-only',
                   'syntax': 'ES2017 / Chrome 61 (static)',
                   'pending': ['creator platform simulator', 'Android device', 'iOS device', 'Chrome 61 CSS/device performance']})
    (ROOT / 'test-results').mkdir(exist_ok=True)
    (ROOT / 'test-results/xhs-package-check.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
