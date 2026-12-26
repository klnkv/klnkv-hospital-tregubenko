"""Restore the verified 2K source library outside the web build. Python 3.9+."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from urllib.request import Request, urlopen
from zipfile import ZipFile


def download(url):
    request = Request(url, headers={"User-Agent": "Chernovoddya-Textures/1.0"})
    with urlopen(request, timeout=120) as response:
        return response.read()


def restore(output, master):
    manifest = json.loads(Path(__file__).with_name("manifest.json").read_text(encoding="utf8"))
    count = 0
    for material in manifest["materials"]:
        bundle = None
        for item in material["maps"].values():
            path = output / item["path"]
            if output.resolve() not in path.resolve().parents:
                raise ValueError(path)
            if path.exists():
                data = path.read_bytes()
            elif master:
                data = master.read(item["path"])
            elif item["url"].endswith(".zip"):
                if bundle is None:
                    bundle = ZipFile(io.BytesIO(download(item["url"])))
                data = bundle.read(path.name)
            else:
                data = download(item["url"])
            if hashlib.sha256(data).hexdigest() != item["sha256"]:
                raise ValueError(f"Unexpected contents at {path}. No overwrite.")
            path.parent.mkdir(parents=True, exist_ok=True)
            if not path.exists():
                with path.open("xb") as f:
                    f.write(data)
            count += 1
        if bundle:
            bundle.close()
    print(f"Verified {count} original maps in {len(manifest['materials'])} sets")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--zip", type=Path, help="Read the production ZIP instead of downloading")
    opts = parser.parse_args()
    if opts.zip:
        with ZipFile(opts.zip) as master:
            restore(opts.output, master)
    else:
        restore(opts.output, None)
