#!/usr/bin/env python3
"""Create or verify the 48 D09 product images without altering source posters.

Usage:
  python3 scripts/crop-d09-products.py
  python3 scripts/crop-d09-products.py --verify

Requires Pillow. Coordinates are reviewed evidence, not automatic detections.
"""

import argparse
import hashlib
import json
import re
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence" / "d09"
OUTPUT = ROOT / "dist" / "assets" / "d09" / "products"
MANIFEST = EVIDENCE / "products-manifest.json"
COORDINATE_FILES = ["product-crops-2.json", "product-crops-3-4.json"]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_inputs():
    rows = []
    for filename in COORDINATE_FILES:
        rows.extend(json.loads((EVIDENCE / filename).read_text(encoding="utf-8")))
    ids = [row["productId"] for row in rows]
    if len(ids) != 48 or len(set(ids)) != 48:
        raise ValueError("Expected exactly 48 unique product coordinates")
    originals = {}
    for page in (1, 2, 3, 4):
        filename = f"menu-{page}.webp"
        path = EVIDENCE / filename
        with Image.open(path) as image:
            image.load()
            if image.format != "WEBP":
                raise ValueError(f"Source is not WebP: {filename}")
            originals[filename] = image.copy()
    records = []
    for row in rows:
        product_id = row["productId"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", product_id):
            raise ValueError(f"Unsafe product ID: {product_id}")
        if row["src"] not in [f"assets/d09/menu-{n}.webp" for n in (2, 3, 4)]:
            raise ValueError(f"Unexpected source: {row['src']}")
        filename = Path(row["src"]).name
        source = originals[filename]
        if source.size != (row["sourceWidth"], row["sourceHeight"]):
            raise ValueError(f"Source dimensions changed: {filename}")
        crop = row["crop"]
        if set(crop) != {"x", "y", "width", "height"}:
            raise ValueError(f"Invalid crop keys: {product_id}")
        x, y, width, height = (crop[k] for k in ("x", "y", "width", "height"))
        if any(type(v) is not int for v in (x, y, width, height)):
            raise ValueError(f"Crop coordinates must be integers: {product_id}")
        if x < 0 or y < 0 or width <= 0 or height <= 0 or x + width > source.width or y + height > source.height:
            raise ValueError(f"Crop is outside source: {product_id}")
        records.append({
            "productId": product_id,
            "source": f"evidence/d09/{filename}",
            "sourcePoster": row["src"],
            "sourceDimensions": {"width": source.width, "height": source.height},
            "crop": crop,
            "output": f"dist/assets/d09/products/{product_id}.webp",
            "dimensions": {"width": width, "height": height},
        })
    return records, originals


def verify(records, originals):
    actual_manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if actual_manifest != records:
        raise ValueError("Manifest does not match reviewed crop coordinates; regenerate images")
    actual_names = {path.name for path in OUTPUT.glob("*.webp")}
    expected_names = {Path(record["output"]).name for record in records}
    if actual_names != expected_names:
        raise ValueError("Product directory does not contain exactly the expected 48 WebP files")
    total_bytes = 0
    for record in records:
        path = ROOT / record["output"]
        with Image.open(path) as image:
            image.load()
            expected = record["dimensions"]
            if image.format != "WEBP" or image.size != (expected["width"], expected["height"]):
                raise ValueError(f"Invalid product image: {record['productId']}")
            c = record["crop"]
            source = originals[Path(record["source"]).name]
            region = source.crop((c["x"], c["y"], c["x"] + c["width"], c["y"] + c["height"]))
            if image.convert("RGBA").tobytes() != region.convert("RGBA").tobytes():
                raise ValueError(f"Image pixels do not match source crop: {record['productId']}")
        total_bytes += path.stat().st_size
    return total_bytes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true", help="Verify existing output without writing")
    args = parser.parse_args()
    original_paths = [EVIDENCE / f"menu-{n}.webp" for n in (1, 2, 3, 4)]
    original_hashes = {path: digest(path) for path in original_paths}
    records, originals = load_inputs()
    if not args.verify:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        for record in records:
            c = record["crop"]
            source = originals[Path(record["source"]).name]
            region = source.crop((c["x"], c["y"], c["x"] + c["width"], c["y"] + c["height"]))
            path = ROOT / record["output"]
            temporary = path.with_suffix(".webp.tmp")
            # Lossless preserves the precise pixels of the decoded source poster.
            region.save(temporary, format="WEBP", lossless=True, method=6, exact=True)
            temporary.replace(path)
        temporary = MANIFEST.with_suffix(".json.tmp")
        temporary.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temporary.replace(MANIFEST)
    total_bytes = verify(records, originals)
    if any(digest(path) != before for path, before in original_hashes.items()):
        raise ValueError("A source poster unexpectedly changed")
    print(json.dumps({"verified": len(records), "totalBytes": total_bytes, "manifest": str(MANIFEST), "originalsUnchanged": True}))


if __name__ == "__main__":
    main()
