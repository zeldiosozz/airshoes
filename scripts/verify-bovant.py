"""Audit the local Bovant catalog and optionally check every route over HTTP."""
import argparse
import concurrent.futures
import json
import pathlib
import urllib.parse
import urllib.request
from html.parser import HTMLParser

root = pathlib.Path(__file__).resolve().parents[1]
catalog = root / "src/components/sites/bovant/catalog"
products = json.loads((catalog / "products.json").read_text())
collections = json.loads((catalog / "collections.json").read_text())
policies = json.loads((catalog / "policies.json").read_text())
handles = {p["handle"] for p in products}
assert len(handles) == len(products), "Duplicate product handle"
for p in products:
    assert p["variants"], p["handle"]
    for image in p["images"]:
        assert (root / "public" / image.lstrip("/")).is_file(), image
for c in collections:
    assert set(c["products"]) <= handles, c["handle"]
    if c["image"]:
        assert (root / "public" / c["image"].lstrip("/")).is_file(), c["image"]

routes = ["/", "/search?q=Nike", "/cart", "/checkout", "/account", "/pages/contact", "/pages/shopify", "/collections/all"]
routes += ["/products/" + p["handle"] for p in products]
routes += ["/collections/" + c["handle"] for c in collections]
routes += ["/policies/" + p for p in policies]
known = {urllib.parse.urlsplit(route).path for route in routes}

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.links.extend(value for key, value in attrs if key == "href" and value)

def check_route(base, route):
    with urllib.request.urlopen(base.rstrip("/") + route, timeout=60) as response:
        assert response.status == 200, route
        parser = Links()
        parser.feed(response.read().decode("utf-8"))
    for href in parser.links:
        parsed = urllib.parse.urlsplit(urllib.parse.urljoin(base + route, href))
        assert parsed.hostname != "bovant.com" and not (parsed.hostname or "").endswith(".bovant.com"), (route, href)
        if parsed.netloc == urllib.parse.urlsplit(base).netloc and parsed.path not in known:
            assert parsed.path.startswith("/_next/"), (route, href)

if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--base", help="Local server URL, such as http://127.0.0.1:3000")
    options = args.parse_args()
    if options.base:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(lambda route: check_route(options.base, route), routes))
    print(f"Verified {len(products)} products, {len(collections)} collections, {len(policies)} policies"
          + (f" and {len(routes)} HTTP routes." if options.base else " and local asset references."))
