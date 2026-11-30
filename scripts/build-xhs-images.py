#!/usr/bin/env python3
"""Build small WebP atlases for the Xiaohongshu HTML mini-tool.

Source artwork is never rewritten. Each product keeps its own crop, while
nearby products share a small image file to fit the uploader's 200-file limit.
The source-to-atlas manifest is written to the build report, outside the ZIP.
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

from PIL import Image, ImageChops, ImageOps, ImageStat


ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
REPORT = ROOT / "test-results" / "xhs-image-build-report.json"
IMAGE_ZIP_BUDGET = 9_500_000
MAX_ATLASES = 180
GUTTER = 2
ASSET_PATH = re.compile(r"assets/[A-Za-z0-9_-]+/products/[A-Za-z0-9_.-]+\.webp")

# Keep dense sets at twice the single-crop resolution. Prefer 768px sheets
# (at most 2.25 MiB RGBA each), with exact archive size and file-count checks.
# Every sheet is encoded once from the original source crops, never from a
# previously compressed upload asset.
PROFILES = [
    {"name": "160-320-q35-768", "single": 160, "set": 320, "quality": 35, "maxSide": 768},
    {"name": "160-320-q32-768", "single": 160, "set": 320, "quality": 32, "maxSide": 768},
    {"name": "160-320-q28-768", "single": 160, "set": 320, "quality": 28, "maxSide": 768},
    {"name": "160-320-q25-768", "single": 160, "set": 320, "quality": 25, "maxSide": 768},
    {"name": "160-320-q28-1024", "single": 160, "set": 320, "quality": 28, "maxSide": 1024},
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


def thumbnail(record, profile):
    side = profile["set" if record["isSet"] else "single"]
    with Image.open(BytesIO(record["raw"])) as source:
        image = ImageOps.exif_transpose(source)
        image = image.convert("RGBA")
        image.thumbnail((side, side), Image.Resampling.LANCZOS)
        return {"src": record["src"], "image": image, "width": image.width, "height": image.height}


def pack(thumbnails, profile):
    """Deterministic best-fit shelves, keeping each creator's sheets together."""
    groups = {}
    for item in thumbnails:
        groups.setdefault(item["src"].split("/")[1], []).append(item)
    pages = []
    side = profile["maxSide"]
    for group, items in sorted(groups.items()):
        group_pages = []
        for item in sorted(items, key=lambda item: (-item["height"], -item["width"], item["src"])):
            width, height = item["width"] + GUTTER, item["height"] + GUTTER
            if width > side or height > side:
                raise ValueError(f"Crop exceeds atlas dimensions: {item['src']}")
            candidates = []
            for page_index, page in enumerate(group_pages):
                for shelf_index, shelf in enumerate(page["shelves"]):
                    if height <= shelf["height"] and shelf["used"] + width <= side:
                        candidates.append((shelf["height"] - height, side - shelf["used"] - width, page_index, shelf_index))
            if candidates:
                _, _, page_index, shelf_index = min(candidates)
                page = group_pages[page_index]
                shelf = page["shelves"][shelf_index]
            else:
                candidates = [
                    (side - page["height"] - height, index)
                    for index, page in enumerate(group_pages)
                    if page["height"] + height <= side
                ]
                if candidates:
                    _, page_index = min(candidates)
                    page = group_pages[page_index]
                else:
                    page = {"group": group, "height": 0, "width": 0, "shelves": [], "items": []}
                    group_pages.append(page)
                shelf = {"y": page["height"], "height": height, "used": 0}
                page["shelves"].append(shelf)
                page["height"] += height
            # One pixel on each side gives adjacent crops a two-pixel gutter.
            placement = {**item, "x": shelf["used"] + 1, "y": shelf["y"] + 1}
            page["items"].append(placement)
            shelf["used"] += width
            page["width"] = max(page["width"], shelf["used"])
        pages.extend(group_pages)
    for index, page in enumerate(pages, start=1):
        page["src"] = f"assets/atlases/atlas-{index:03d}.webp"
    return pages


def crop_box(item):
    return (item["x"], item["y"], item["x"] + item["width"], item["y"] + item["height"])


def encode_atlas(page, profile):
    canvas = Image.new("RGBA", (page["width"], page["height"]))
    for item in page["items"]:
        image, x, y = item["image"], item["x"], item["y"]
        width, height = image.size
        canvas.paste(image, (x, y))
        # Extrude edge pixels into the gutter to reduce resampling bleed.
        canvas.paste(image.crop((0, 0, 1, height)), (x - 1, y))
        canvas.paste(image.crop((width - 1, 0, width, height)), (x + width, y))
        canvas.paste(image.crop((0, 0, width, 1)), (x, y - 1))
        canvas.paste(image.crop((0, height - 1, width, height)), (x, y + height))
        for dx, dy, sx, sy in [(-1, -1, 0, 0), (width, -1, width - 1, 0), (-1, height, 0, height - 1), (width, height, width - 1, height - 1)]:
            canvas.putpixel((x + dx, y + dy), image.getpixel((sx, sy)))
    # Check packing before the only lossy encoding step. Pixel equality here
    # guarantees the coordinates select the intended complete source crop.
    for item in page["items"]:
        if canvas.crop(crop_box(item)).tobytes() != item["image"].tobytes():
            raise ValueError(f"Atlas pixels do not match source thumbnail: {item['src']}")
    target = BytesIO()
    canvas.save(target, "WEBP", quality=profile["quality"], method=6)
    return {"src": page["src"], "data": target.getvalue(), "width": page["width"], "height": page["height"]}


def zipped_size(encoded):
    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for image in encoded:
            archive.writestr(image["src"], image["data"])
    return len(output.getvalue())


def source_hash(records):
    digest = hashlib.sha256()
    for record in sorted(records, key=lambda record: record["src"]):
        digest.update(record["src"].encode("utf-8"))
        digest.update(b"\0")
        digest.update(record["sourceSha256"].encode("ascii"))
        digest.update(b"\n")
    return digest.hexdigest()


def rgb_on_white(image):
    image = image.convert("RGBA")
    white = Image.new("RGBA", image.size, "white")
    return Image.alpha_composite(white, image).convert("RGB")


def validate(encoded, pages, records):
    if len(encoded) > MAX_ATLASES:
        raise ValueError(f"Atlas count {len(encoded)} exceeds {MAX_ATLASES}")
    expected = {record["src"] for record in records}
    manifest = {}
    errors = []
    total_error = 0
    for packed, page in zip(encoded, pages):
        with Image.open(BytesIO(packed["data"])) as image:
            if image.format != "WEBP" or image.size != (page["width"], page["height"]) or max(image.size) > 1024:
                raise ValueError(f"Unexpected atlas format or dimensions: {packed['src']}")
            image.load()
            for index, item in enumerate(page["items"]):
                src = item["src"]
                x, y, width, height = (item[key] for key in ["x", "y", "width", "height"])
                if src in manifest or min(width, height) <= 0 or min(x, y) < 1 or x + width >= image.width or y + height >= image.height:
                    raise ValueError(f"Duplicate or out-of-bounds crop: {src}")
                for other in page["items"][:index]:
                    # Check both artwork and the required inter-crop gutter.
                    if not (x + width + GUTTER <= other["x"] or other["x"] + other["width"] + GUTTER <= x or y + height + GUTTER <= other["y"] or other["y"] + other["height"] + GUTTER <= y):
                        raise ValueError(f"Overlapping atlas crops: {src}, {other['src']}")
                expected_rgb = rgb_on_white(item["image"])
                actual_rgb = rgb_on_white(image.crop(crop_box(item)))
                difference = ImageStat.Stat(ImageChops.difference(actual_rgb, expected_rgb))
                error = sum(difference.mean) / 3
                rms = (sum(channel ** 2 for channel in difference.rms) / 3) ** 0.5
                if error > 24 or rms > 45:
                    raise ValueError(f"Decoded crop differs excessively from source: {src}; MAE={error:.2f}, RMS={rms:.2f}")
                total_error += error
                errors.append({"src": src, "meanAbsoluteError": round(error, 4), "rms": round(rms, 4)})
                manifest[src] = {
                    "src": packed["src"], "sourceWidth": image.width, "sourceHeight": image.height,
                    "crop": {"x": x, "y": y, "width": width, "height": height},
                }
    actual = set(manifest)
    if actual != expected:
        raise ValueError(f"Image map mismatch; missing={len(expected-actual)}, extra={len(actual-expected)}")
    for record in records:
        if hashlib.sha256((DIST / record["src"]).read_bytes()).hexdigest() != record["sourceSha256"]:
            raise ValueError(f"Source image changed during build: {record['src']}")
    return manifest, {
        "meanAbsoluteError": round(total_error / len(records), 4),
        "maxMeanAbsoluteError": max(item["meanAbsoluteError"] for item in errors),
        "maxRms": max(item["rms"] for item in errors),
        "worstCrops": sorted(errors, key=lambda item: item["meanAbsoluteError"], reverse=True)[:10],
        "losslessPlacementMatches": len(records), "decodedCropChecks": len(records),
    }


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
    # Only remove previous outputs from this builder. The local dist assets,
    # source posters and the upload's four core files are never touched.
    old_images = list((output / "assets").glob("*/products/*.webp")) + list((output / "assets" / "atlases").glob("atlas-*.webp"))
    for old in old_images:
        if old.relative_to(output).as_posix() not in expected:
            old.unlink()
    # Empty old product folders would count as extra ZIP entries in some tools.
    for directory in sorted((output / "assets").rglob("*"), key=lambda path: len(path.parts), reverse=True):
        if directory.is_dir() and not any(directory.iterdir()):
            directory.rmdir()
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
    source_hash_before = source_hash(records)
    attempts = []
    chosen = None
    thumbnail_key = None
    for profile in PROFILES:
        current_key = (profile["single"], profile["set"])
        if current_key != thumbnail_key:
            with ThreadPoolExecutor(max_workers=args.workers) as pool:
                thumbnails = list(pool.map(lambda record: thumbnail(record, profile), records))
            thumbnail_key = current_key
        pages = pack(thumbnails, profile)
        if len(pages) > MAX_ATLASES:
            attempts.append({"profile": profile["name"], "assetFiles": len(pages), "rejected": "file-count"})
            print(json.dumps(attempts[-1]), flush=True)
            continue
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            encoded = list(pool.map(lambda page: encode_atlas(page, profile), pages))
        size = zipped_size(encoded)
        attempts.append({"profile": profile["name"], "assetFiles": len(pages), "imageBytes": sum(len(image["data"]) for image in encoded), "imageZipBytes": size})
        print(json.dumps(attempts[-1]), flush=True)
        if size <= args.max_image_zip_bytes:
            chosen = profile
            break
    if chosen is None:
        raise ValueError(f"No acceptable image profile fits {args.max_image_zip_bytes} bytes; source and existing output are unchanged")
    manifest, similarity = validate(encoded, pages, records)
    write_images(output, encoded)
    for packed in encoded:
        if (output / packed["src"]).read_bytes() != packed["data"]:
            raise ValueError(f"Written asset differs from validated image: {packed['src']}")
    report = {
        "images": len(records), "profile": chosen, "format": "webp-atlas",
        "imageZipBytes": size, "imageZipBudget": args.max_image_zip_bytes,
        "assetFiles": len(encoded), "scriptFiles": 0,
        "allImagesMapped": True, "allImagesDecode": True, "sourceImagesUnchanged": True,
        "allCropsInBounds": True, "allCropsNonOverlapping": True, "allCropsMatchSource": True,
        "sourceHashAggregate": source_hash_before, "sourceHashAlgorithm": "sha256(sorted src + NUL + source sha256 + LF)",
        "sourceHashes": {record["src"]: record["sourceSha256"] for record in records},
        "atlasHashes": {image["src"]: hashlib.sha256(image["data"]).hexdigest() for image in encoded},
        "gutter": GUTTER, "maxAtlasSide": max(max(image["width"], image["height"]) for image in encoded),
        "maxDecodedAtlasBytes": max(image["width"] * image["height"] * 4 for image in encoded),
        "manifest": manifest, "cropSimilarity": similarity,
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
