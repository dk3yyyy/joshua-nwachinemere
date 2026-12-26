import json
from hashlib import sha256
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
IMAGES = PUBLIC / "images"

PROJECT_IMAGES = [
    "volyx-lens-current-e3d14fb2.jpg",
    "local-review-intelligence-dashboard-5b174ed3.jpg",
    "football-forecasting-dashboard-12cff076.jpg",
]

ABOUT_IMAGES = {
    "joshua-nwachinemere-portrait.jpg": (240, 480, 800, 1080, 1200, 1600),
    "joshua-nwachinemere-at-work.jpg": (480, 800, 1200, 1600),
    "joshua-nwachinemere-presenting.jpg": (480, 800, 1200, 1600),
    "joshua-nwachinemere-grainger-market.jpg": (480, 800, 1200, 1600),
}
# The portrait is the About page's largest paint on phones, so keep its 1080w
# variant lighter than the below-fold photos while remaining visually sharp.
ABOUT_QUALITY = {"joshua-nwachinemere-portrait.jpg": 72}


def build_icons() -> None:
    """Write favicon.ico from the 512px render.

    The PNGs themselves come from scripts/render_icons.mjs, which appends a
    content hash to their names because the manifest serves them immutable.
    """
    matches = sorted((PUBLIC / "icons").glob("icon-512-*.png"))
    if not matches:
        raise SystemExit("no hashed 512 icon: run `node scripts/render_icons.mjs` first")
    with Image.open(matches[0]) as image:
        image.save(
            PUBLIC / "favicon.ico",
            format="ICO",
            sizes=[(16, 16), (32, 32), (48, 48)],
        )


def build_responsive_images() -> None:
    for filename in PROJECT_IMAGES:
        source = IMAGES / filename
        with Image.open(source) as image:
            image = image.convert("RGB")
            for width in (480, 800, 1200):
                if width > image.width:
                    continue
                height = round(image.height * width / image.width)
                resized = image.resize((width, height), Image.Resampling.LANCZOS)
                destination = IMAGES / f"{source.stem}-{width}.webp"
                resized.save(destination, "WEBP", quality=82, method=6)


def build_about_images() -> None:
    """Responsive WebP variants for the About-page and homepage portraits."""
    about = PUBLIC / "about" / "media"
    for filename, widths in ABOUT_IMAGES.items():
        source = about / filename
        quality = ABOUT_QUALITY.get(filename, 82)
        with Image.open(source) as image:
            image = image.convert("RGB")
            for width in widths:
                if width > image.width:
                    continue
                height = round(image.height * width / image.width)
                resized = image.resize((width, height), Image.Resampling.LANCZOS)
                destination = about / f"{source.stem}-{width}.webp"
                resized.save(destination, "WEBP", quality=quality, method=6)


def build_writing_images() -> None:
    """Responsive WebP variants for the figures embedded in the essays.

    Also records every source and variant hash in articles/figure-variants.json
    so the article build can refuse stale or missing variants before publishing.
    """
    articles = ROOT / "articles"
    manifest = {}
    for source in sorted(articles.rglob("*")):
        if not source.is_file() or source.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
            continue
        relative = source.relative_to(articles)
        destination_dir = IMAGES / "writing" / relative.parent
        destination_dir.mkdir(parents=True, exist_ok=True)
        variants = {}
        with Image.open(source) as image:
            if image.mode not in {"RGB", "RGBA"}:
                image = image.convert("RGBA" if "transparency" in image.info else "RGB")
            widths = sorted({480, 800, 1200, min(1440, image.width)})
            for width in widths:
                if width > image.width:
                    continue
                height = round(image.height * width / image.width)
                resized = image.resize((width, height), Image.Resampling.LANCZOS)
                destination = destination_dir / f"{source.stem}-{width}.webp"
                resized.save(destination, "WEBP", quality=82, method=6)
                variants[str(width)] = {
                    "path": f"/{destination.relative_to(PUBLIC).as_posix()}",
                    "sha256": sha256(destination.read_bytes()).hexdigest(),
                }
        manifest[relative.as_posix()] = {
            "source_sha256": sha256(source.read_bytes()).hexdigest(),
            "variants": variants,
        }
    manifest_path = articles / "figure-variants.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    build_icons()
    build_responsive_images()
    build_about_images()
    build_writing_images()
