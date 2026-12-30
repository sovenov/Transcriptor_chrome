// public/ is already a loadable MV3 extension. Copy only release files to dist/.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, watch } from "node:fs";
import { dirname, join } from "node:path";

const root = import.meta.dirname;
const source = join(root, "public");
const out = join(root, "dist");

// Pin the patched WASM builds and the original weights. No build-time downloads.
const assets = {
  "tinyasr.wasm": "b4bdfd7772c2b0723f79ee7adad3094f12585a1061681e989b1733c4abdb8cf4",
  "tinyasr-relaxed.wasm": "cf9ae37d8f4cb6f13571cef36caae2bc891b4002cfcb423027bad3b86a12ba83",
  "en-ru-uk.tzf.gz": "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53",
  "silero_vad.onnx.gz": "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
};

const files = [
  "manifest.json", "dino_Transcriptor.png", "service-worker.js", "toolbar.js", "history.js",
  "sidepanel.html", "sidepanel.css", "sidepanel.js", "state.js", "packs.js",
  "recognition.js", "asr-worker.js", "pcm-worklet.js",
  "pack-store.js", "pack-download.js", "pack-dialog.js", "language-names.js",
  ...["en", "ru", "uk"].map(language => `_locales/${language}/messages.json`),
  "tinyasr/NOTICES.txt", "tinyasr/LICENSE-Apache-2.0.txt", "tinyasr/LICENSE-Silero.txt",
  ...Object.keys(assets).map(name => "tinyasr/" + name),
];

function build(changes) {
  const manifest = JSON.parse(readFileSync(join(source, "manifest.json"), "utf8"));
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (manifest.version !== pkg.version) throw new Error("Manifest and package versions differ");
  for (const [file, hash] of Object.entries(assets)) {
    if (changes && !changes.has("tinyasr/" + file)) continue;
    const bytes = readFileSync(join(source, "tinyasr", file));
    if (createHash("sha256").update(bytes).digest("hex") !== hash) {
      throw new Error("Corrupt TinyASR asset: " + file);
    }
  }

  // Validate inputs before replacing a previous release. In watch mode a
  // panel edit shouldn't copy the model or interrupt the other loaded files.
  const targets = changes || files;
  for (const file of targets) {
    if (!statSync(join(source, file)).isFile()) throw new Error("Expected file: " + file);
  }
  if (!changes) rmSync(out, { recursive: true, force: true });
  for (const file of targets) {
    const target = join(out, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(source, file), target);
  }
  console.log(`Transcriptor ${manifest.version} -> dist/ (${files.length} files)`);
}

build();
if (process.argv.includes("--watch")) {
  let timer;
  const changed = new Set();
  watch(source, { recursive: true }, (_, name) => {
    const file = name?.replaceAll("\\", "/");
    if (file && !files.includes(file)) return;
    if (file) changed.add(file);
    else for (const path of files) changed.add(path);
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        build(changed);
        changed.clear();
      } catch (err) {
        console.error(err.message);
      }
    }, 150);
  });
  console.log("Watching public/...");
}
