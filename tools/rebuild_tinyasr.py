"""Optional, offline rebuild of the two bundled WASM files. See README."""
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
REVISION = "c2e03f26442ab2e4b9e14c3919a85eede2f86d84"
SOURCE_SHA256 = "13ad76bbf63d93dbbb67d7ffd40cbd23b1e3cec0c790ee37c5b4b87937eb54e4"


def copy_sources(source, dest):
    # Copy just the pinned compiler inputs. Leave the upstream checkout alone.
    files = ["LICENSE", "Cargo.toml", "web/wasm/Cargo.toml"]
    for folder in ["src", "web/wasm/src"]:
        files.extend(p.relative_to(source).as_posix() for p in (source / folder).rglob("*.rs"))
    digest = hashlib.sha256()
    for name in sorted(files):
        data = (source / name).read_bytes().replace(b"\r\n", b"\n")
        digest.update(name.encode() + b"\0" + hashlib.sha256(data).digest())
        out = dest / name
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(data)
    if digest.hexdigest() != SOURCE_SHA256:
        raise SystemExit("Expected TinyASR sources at " + REVISION)
    patch = Path(__file__).with_name("tinyasr-live.patch").read_bytes().replace(b"\r\n", b"\n")
    subprocess.run(["git", "apply", "--no-index", "-"], input=patch, cwd=dest, check=True)


def build(work):
    crate = work / "web/wasm"
    target = "wasm32-unknown-unknown"
    builds = [("tinyasr.wasm", "+simd128"), ("tinyasr-relaxed.wasm", "+simd128,+relaxed-simd")]
    for name, features in builds:
        env = os.environ.copy()
        env["CARGO_TARGET_DIR"] = str(work / "target")
        # Keep host paths out of the published binaries.
        flags = [f"--remap-path-prefix={Path.home()}=/build", f"--remap-path-prefix={work}=tinyasr",
                 "-C", f"target-feature={features}"]
        env["CARGO_ENCODED_RUSTFLAGS"] = "\x1f".join(filter(None, [
            env.get("CARGO_ENCODED_RUSTFLAGS"), *flags]))
        subprocess.run(["cargo", "build", "--release", "--offline", "--target", target],
                       env=env, cwd=crate, check=True)
        shutil.copyfile(work / "target" / target / "release/tinyasr_web.wasm", work / name)
    for name, _ in builds:
        module = (work / name).read_bytes()
        if work.name.encode() in module:
            raise SystemExit("Non-reproducible build path leaked into " + name)
        print(name, hashlib.sha256(module).hexdigest())
        shutil.copyfile(work / name, ROOT / "public/tinyasr" / name)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tools/rebuild_tinyasr.py <TinyASR checkout>")
    with tempfile.TemporaryDirectory(prefix="transcriptor-wasm-") as directory:
        copy_sources(Path(sys.argv[1]).resolve(), Path(directory))
        build(Path(directory))
