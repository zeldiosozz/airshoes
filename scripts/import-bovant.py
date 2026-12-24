"""Refresh the local public Bovant catalog. Run from the repository root."""
import concurrent.futures
import hashlib
import html
import json
import pathlib
import re
import shutil
import subprocess
import sys
import time
from html.parser import HTMLParser

ROOT = pathlib.Path.cwd()
CACHE = pathlib.Path("/tmp/bovant-crawl")
OUTPUT = ROOT / "public/sites/bovant/catalog"
DATA = ROOT / "src/components/sites/bovant/catalog"
OUTPUT.mkdir(parents=True, exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)

def fetch(url, target):
    if target.exists() and target.stat().st_size > 100:
        return
    for attempt in range(5):
        result = subprocess.run(
            ["curl", "-fLsS", "--max-time", "45", "--retry", "2", "--retry-delay", "1", url, "-o", str(target) + ".part"],
            capture_output=True,
        )
        if result.returncode == 0:
            pathlib.Path(str(target) + ".part").replace(target)
            return
        time.sleep(min(2 ** attempt, 10))
    raise RuntimeError(f"Download failed: {url}: {result.stderr.decode()[:160]}")

class SafeHTML(HTMLParser):
    allowed = {"p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "h2", "h3", "h4", "div", "span", "table", "thead", "tbody", "tr", "td", "th"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style", "iframe"}:
            self.skip += 1
        elif not self.skip and tag in self.allowed:
            self.parts.append(f"<{tag}>")
    def handle_endtag(self, tag):
        if tag in {"script", "style", "iframe"}:
            self.skip = max(0, self.skip - 1)
        elif not self.skip and tag in self.allowed and tag != "br":
            self.parts.append(f"</{tag}>")
    def handle_data(self, data):
        if not self.skip:
            self.parts.append(html.escape(data))

def safe_html(value):
    parser = SafeHTML()
    parser.feed(value or "")
    return re.sub("bovant", "AiryShoes", "".join(parser.parts), flags=re.IGNORECASE)

CACHE.mkdir(parents=True, exist_ok=True)
fetch("https://bovant.com/products.json?limit=250", CACHE / "products.json_limit_250")
fetch("https://bovant.com/collections.json?limit=250", CACHE / "collections.json_limit_250")
products = json.loads((CACHE / "products.json_limit_250").read_text())["products"]
collections = json.loads((CACHE / "collections.json_limit_250").read_text())["collections"]
def collection_items(collection):
    handle = collection["handle"]
    path = CACHE / ("membership-" + handle + ".json")
    fetch(f"https://bovant.com/collections/{handle}/products.json?limit=250", path)
    return handle, [p["handle"] for p in json.loads(path.read_text())["products"]]

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    membership = dict(pool.map(collection_items, collections))

urls = sorted({image["src"] for product in products for image in product["images"]} |
              {c["image"]["src"] for c in collections if c.get("image")})
def image_name(url):
    return hashlib.sha256(url.encode()).hexdigest()[:20]

def download_image(url):
    name = image_name(url)
    existing = list(OUTPUT.glob(name + ".*"))
    if existing:
        return url, "/sites/bovant/catalog/" + existing[0].name
    tmp = CACHE / ("image-" + name)
    fetch(url + ("&" if "?" in url else "?") + "width=1000", tmp)
    magic = tmp.read_bytes()[:12]
    ext = "jpg" if magic.startswith(b"\xff\xd8") else "png" if magic.startswith(b"\x89PNG") else "webp" if magic.startswith(b"RIFF") else None
    if not ext:
        raise RuntimeError(f"Unexpected image format: {url} {magic!r}")
    target = OUTPUT / (name + "." + ext)
    shutil.copyfile(tmp, target)
    return url, "/sites/bovant/catalog/" + target.name

with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    images = dict(pool.map(download_image, urls))

result = []
for p in products:
    result.append({
        "handle": p["handle"], "title": p["title"], "vendor": re.sub("bovant", "AiryShoes", p["vendor"], flags=re.IGNORECASE), "createdAt": p["created_at"],
        "description": safe_html(p.get("body_html")),
        "images": [images[i["src"]] for i in p["images"]],
        "options": [{"name": o["name"], "values": o["values"]} for o in p["options"]],
        "variants": [{
            "id": v["id"], "title": v["title"], "available": v["available"],
            "price": v["price"], "compareAtPrice": v["compare_at_price"],
            "options": [v.get("option1"), v.get("option2"), v.get("option3")],
        } for v in p["variants"]],
    })
collection_data = [{"handle": c["handle"], "title": c["title"],
                    "description": safe_html(c["description"]),
                    "image": images.get(c["image"]["src"]) if c.get("image") else None,
                    "products": membership[c["handle"]]} for c in collections]
(DATA / "products.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
(DATA / "collections.json").write_text(json.dumps(collection_data, ensure_ascii=False, separators=(",", ":")))
(ROOT / "docs/research/bovant/catalog-assets.json").write_text(json.dumps(images, indent=2))
print(f"Imported {len(result)} products, {len(collection_data)} collections, {len(images)} images")
