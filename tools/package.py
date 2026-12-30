"""Create a reproducible ZIP from a fresh dist/ without local file timestamps."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

dist = Path(__file__).resolve().parents[1] / "dist"
archive = dist / "dist.zip"
files = sorted(p.relative_to(dist).as_posix() for p in dist.rglob("*") if p.is_file() and p != archive)
with ZipFile(archive, "w") as output:
    for name in files:
        entry = ZipInfo(name)  # Fixed ZIP epoch and permissions on all platforms.
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        entry.compress_type = ZIP_STORED if name.endswith(".gz") else ZIP_DEFLATED
        output.writestr(entry, (dist / name).read_bytes())

with ZipFile(archive) as output:
    if output.testzip() is not None or "dist.zip" in output.namelist():
        raise SystemExit("ZIP verification failed")
    manifest = json.loads(output.read("manifest.json"))
    if manifest["manifest_version"] != 3:
        raise SystemExit("Expected a Manifest V3 extension")
    print(f"Transcriptor {manifest['version']} - {archive} ({archive.stat().st_size} bytes)")
