#!/usr/bin/env python3
"""Build independent WebP assets for the Xiaohongshu HTML mini-tool.

Source artwork is never rewritten. All used product crops keep their original
assets/ paths; the container can load each image when its product is displayed.
Requires Python 3, Pillow and Node. Run from any directory:
    python3 scripts/build-xhs-images.py
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import tempfile
import time
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
REPORT = ROOT / "test-results" / "xhs-image-build-report.json"
IMAGE_ZIP_BUDGET = 9_500_000
ASSET_PATH = re.compile(r"assets/[A-Za-z0-9_-]+/products/[A-Za-z0-9_.-]+\.webp")

# Keep dense sets larger than single-item crops. A higher-quality profile is
# selected only when its exact archive size, including file names, fits.
PROFILES = [
    {"name": "180-320-q38", "single": (180, 38), "set": (320, 38)},
    {"name": "180-320-q32", "single": (180, 32), "set": (320, 32)},
    {"name": "170-300-q35", "single": (170, 35), "set": (300, 32)},
    {"name": "160-320-q35", "single": (160, 35), "set": (320, 32)},
    {"name": "160-280-q35", "single": (160, 35), "set": (280, 32)},
    {"name": "150-260-q30", "single": (150, 30), "set": (260, 28)},
    {"name": "144-240-q28", "single": (144, 28), "set": (240, 26)},
    {"name": "128-220-q25", "single": (128, 25), "set": (220, 25)},
]


def catalogue_images():
    javascript = r"""
import { booths } from './dist/data.js';
const images = new Map();
for (const booth of booths) for (const product of booth.products || []) {
  const src = product.image?.src;
  if (!src) continue;
  const isSet = (product.componentIds?.length || 0) > 3 || /全套|全员|套组|set|套装/i.test(product.name || '');
  const old = images.get(src);
  images.set(src, {src, isSet:isSet || Boolean(old?.isSet)});
}
process.stdout.write(JSON.stringify([...images.values()].sort((a,b)=>a.src.localeCompare(b.src))));
"""
    result = subprocess.run(
        ["node", "--input-type=module", "--eval", javascript],
        cwd=ROOT, capture_output=True, text=True, check=True,
    )
    records = json.loads(result.stdout)
    if not records:
        raise ValueError("Catalogue does not reference any product images")
    for record in records:
        src = record["src"]
        if not ASSET_PATH.fullmatch(src):
            raise ValueError(f"Unsafe or unsupported image path: {src}")
        path = (DIST / src).resolve()
        path.relative_to(DIST.resolve())
        raw = path.read_bytes()
        record["raw"] = raw
        record["sourceSha256"] = hashlib.sha256(raw).hexdigest()
    return records


def encode(record, profile):
    side, quality = profile["set" if record["isSet"] else "single"]
    with Image.open(BytesIO(record["raw"])) as source:
        image = ImageOps.exif_transpose(source)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
        image.thumbnail((side, side), Image.Resampling.LANCZOS)
        target = BytesIO()
        image.save(target, "WEBP", quality=quality, method=6)
        data = target.getvalue()
        # Never enlarge an existing crop or replace a smaller original WebP
        # with a larger recompression when both meet the selected dimensions.
        if max(source.size) <= side and len(record["raw"]) <= len(data):
            data = record["raw"]
        with Image.open(BytesIO(data)) as packed:
            width, height = packed.size
        return {"src": record["src"], "data": data, "width": width, "height": height}


def zipped_size(encoded):
    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for image in encoded:
            archive.writestr(image["src"], image["data"])
    return len(output.getvalue())


def validate(encoded, records):
    expected = {record["src"] for record in records}
    actual = {image["src"] for image in encoded}
    if len(actual) != len(encoded) or actual != expected:
        raise ValueError(f"Image map mismatch; missing={len(expected-actual)}, extra={len(actual-expected)}")
    for packed in encoded:
        with Image.open(BytesIO(packed["data"])) as image:
            if image.format != "WEBP" or image.size != (packed["width"], packed["height"]):
                raise ValueError(f"Unexpected image format or dimensions: {packed['src']}")
            image.load()
    for record in records:
        if hashlib.sha256((DIST / record["src"]).read_bytes()).hexdigest() != record["sourceSha256"]:
            raise ValueError(f"Source image changed during build: {record['src']}")


def write_images(output, encoded):
    output.mkdir(parents=True, exist_ok=True)
    expected = {image["src"] for image in encoded}
    for image in encoded:
        (output / image["src"]).resolve().relative_to(output)
    # Stage complete validated images before replacing generated assets.
    with tempfile.TemporaryDirectory(prefix=".xhs-images-", dir=output) as temp:
        staging = Path(temp)
        for image in encoded:
            path = staging / image["src"]
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(image["data"])
        for image in encoded:
            target = output / image["src"]
            target.parent.mkdir(parents=True, exist_ok=True)
            (staging / image["src"]).replace(target)
    # Remove obsolete assets in the product-crop namespace and only the old
    # Base64 pack files emitted by the prior version of this same builder.
    for old in (output / "assets").glob("*/products/*.webp"):
        if old.relative_to(output).as_posix() not in expected:
            old.unlink()
    for old in output.glob("image-data-*.js"):
        if re.fullmatch(r"image-data-\d+\.js", old.name):
            old.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "xhs-upload")
    parser.add_argument("--max-image-zip-bytes", type=int, default=IMAGE_ZIP_BUDGET)
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()
    if not 1 <= args.workers <= 32 or args.max_image_zip_bytes <= 0:
        parser.error("workers must be 1..32 and the image budget must be positive")
    output = args.output.resolve()
    if output == DIST or DIST in output.parents or output in DIST.parents:
        parser.error("output must be separate from source assets and the dist directory")
    started = time.monotonic()
    records = catalogue_images()
    attempts = []
    chosen = None
    for profile in PROFILES:
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            encoded = list(pool.map(lambda record: encode(record, profile), records))
        size = zipped_size(encoded)
        attempts.append({"profile": profile["name"], "imageBytes": sum(len(image["data"]) for image in encoded), "imageZipBytes": size})
        print(json.dumps(attempts[-1]), flush=True)
        if size <= args.max_image_zip_bytes:
            chosen = profile
            break
    if chosen is None:
        raise ValueError(f"No acceptable image profile fits {args.max_image_zip_bytes} bytes; source and existing output are unchanged")
    validate(encoded, records)
    write_images(output, encoded)
    for packed in encoded:
        if (output / packed["src"]).read_bytes() != packed["data"]:
            raise ValueError(f"Written asset differs from validated image: {packed['src']}")
    report = {
        "images": len(records), "profile": chosen, "format": "independent-webp",
        "imageZipBytes": size, "imageZipBudget": args.max_image_zip_bytes,
        "assetFiles": len(encoded), "scriptFiles": 0,
        "allImagesMapped": True, "allImagesDecode": True, "sourceImagesUnchanged": True,
        "sourceBytes": sum(len(record["raw"]) for record in records),
        "packedImageBytes": sum(len(image["data"]) for image in encoded),
        "dimensions": {image["src"]: {"width": image["width"], "height": image["height"], "bytes": len(image["data"])} for image in encoded},
        "attempts": attempts, "elapsedSeconds": round(time.monotonic() - started, 2),
    }
    REPORT.parent.mkdir(exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: report[key] for key in ["images", "profile", "imageZipBytes", "assetFiles", "allImagesMapped", "sourceImagesUnchanged", "elapsedSeconds"]}), flush=True)


if __name__ == "__main__":
    main()
