# Transcriptor 2.1.1

English · [Русский](README.ru.md) · [Chrome Web Store listing](https://chromewebstore.google.com/detail/transcriptor/fpgdnlmjjocgihdlfkamjogknmbpaoma)

Offline transcription for desktop Chromium 133+ (Manifest V3). Choose a browser tab, the default microphone, or both together. Russian, Ukrainian and English work from the first launch with the bundled TinyASR model.

## Install and use

1. Clone the repository or use **Code → Download ZIP** on GitHub. Extract the archive to a permanent location.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the [public](public/) folder containing `manifest.json`. The extension is ready to use without a build or additional downloads.
3. Open the tab you want to transcribe and click the Transcriptor toolbar icon.
4. A fresh installation defaults to the tab. Select an audio source and one spoken language. Transcriptor remembers both choices. Press **Start**. Allow microphone access when prompted if using the microphone.
5. Press **Stop** and wait for the last phrase before closing the window. Copy the transcript or export it as a TXT file.

To **update an existing install**, keep the same folder and browser profile to retain your sessions. If you previously loaded `dist`, run `npm run build` after updating the checkout. If you use a packaged ZIP, extract its contents to your existing extension folder. Then reload the extension in `chrome://extensions`.

## Transcript formats

Use the format control next to **Transcript** at any time, including during recording. **Timestamps** (default) shows each segment on its own line with its time. **Continuous text** joins the segments with spaces in a single paragraph without timestamps. The selected format applies to all sessions, copied text and TXT exports. The app remembers your choice and retains the original timestamps. **Dialogue** groups adjacent phrases by source without timestamps. It appears when both sources are selected or a session includes dual-source lines. Legacy lines keep their original text without speaker labels.

## Tab + microphone

**Me** represents microphone input. **Other side** represents all sound from the selected tab. This groups all remote participants together. Both sources use the same selected language. Final lines are sorted by speech onset, so an earlier phrase can arrive later and move into place above an existing line.

During dual capture, the microphone button next to **Stop** mutes the microphone in Transcriptor until you press it again or start a new capture. Muting a call and muting Transcriptor are independent. The extension requests browser echo cancellation and noise suppression. Headphones help prevent speaker audio from appearing twice. Both sources must be available to begin. Closing the tab or disconnecting a source stops both streams.

Tab capture keeps the tab audible. It includes remote participants in a browser call and any local speech actually played by that tab. Other applications and browser settings pages cannot be captured. Microphone mode uses the browser's default input without monitoring it. Stop before switching languages, sources or sessions. To retarget another tab, stop and click the icon on that tab.

## Privacy and storage

There are no content scripts or host permissions. Browsing does not load the speech engine. The toolbar icon opens the panel. Only **Start** creates one dedicated worker per selected source and starts audio capture. Dual mode uses more CPU and memory as each worker loads its own instance of the same local model. AudioWorklet feeds separate 16 kHz mono channels on one clock. **Stop** releases the audio devices, flushes the last phrase for each channel and terminates the workers.

Audio stays in memory. The extension makes no remote requests. Streaming sites and online meetings may still require internet access. Transcripts and settings stay in `localStorage` with a 5 MB history budget. Storage is specific to the extension ID and profile. Store and unpacked installs may have different IDs. Export important sessions before uninstalling.

## Continuous speech

During a monologue TinyASR looks for a word boundary after about six seconds and saves the earlier words. The most recent one or two seconds usually remain provisional. The decoder keeps context across boundaries, though word or punctuation errors are possible. Natural pauses can end a phrase earlier.

A catch-up message means capture is still running. **Stop** waits for queued audio to finish processing. After 15 seconds without progress during shutdown, any visible provisional text is saved with a **Draft** label. Check the end of that transcript. If about ten seconds of audio build up in the queue, capture stops with an overload warning.

## Language packs

The bundled EN/RU/UK model (33.4 MB), Silero VAD and both TinyASR WebAssembly builds are included in [public/tinyasr](public/tinyasr/NOTICES.txt). Browsers supporting Relaxed SIMD use the accelerated build.

The language pack dialog previews future packs. Downloads are disabled in 2.1.1. [public/packs.js](public/packs.js) reserves `language-packs/` at the repository root for a future catalog.

## Development

Edit the files in `public/` and reload the extension. Node.js 22+ and npm run the tests and build with no third-party packages. ZIP packaging also uses Python 3.8+ with its standard library.

```sh
npm test
npm run package
```

- `npm run build` verifies the version and SHA-256 hashes of the four TinyASR assets, then recreates `dist/` with the extension files.
- `npm run watch` rebuilds `dist/` as you edit the extension.
- `npm run package` builds and checks `dist/dist.zip`. Its root contains `manifest.json`. Build output stays outside Git.

See [browser tests](tests/README.md) for the optional offline integration test and [WASM rebuild instructions](tools/README.md) to modify the engine.
