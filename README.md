# Transcriptor_chrome

Chrome/Edge Manifest V3 extension for speech-to-text in a browser extension window, powered by the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`).

**🧩 DOWNLOAD FROM Chrome Web Store:**
https://chromewebstore.google.com/detail/transcriptor/fpgdnlmjjocgihdlfkamjogknmbpaoma

**Languages / Языки:** English · [Русский](README.ru.md)

---

Speech-to-text from an audio source, in an extension window, via the Web Speech API.
Completely free, no sign-up, no SMS!

The extension recognizes speech and shows the transcript in a separate extension window. It supports multiple sessions, live interim text, copy and `.txt` export.

## What it does

- Opens a separate extension window from the extension action button.
- Captures audio directly from the browser tab opened through the extension action.
- Optionally supports a virtual-microphone workflow through a selected tab output device.
- Creates transcript lines by pause segmentation (1.5s silence threshold).
- Shows live interim text and finalized transcript lines.
- Stores sessions and settings in `localStorage`.
- Supports multiple sessions (create/delete and switch with tabs).
- Supports 100 speech-recognition language options backed by Web Speech-compatible language tags.
- Supports copy and `.txt` export.

## How to transcribe current tab audio

By default, the extension captures audio from the source browser tab with `chrome.tabCapture` and sends that audio track directly to `SpeechRecognition.start(audioTrack)`. No VB-CABLE or virtual microphone setup is required for this mode.

1. Open the browser tab that plays the audio you want to transcribe.
2. Click the Transcriptor extension action button.
3. In the opened extension window, choose the recognition language.
4. Press `Start`.

Result: tab audio → captured audio track → Web Speech API → text in the extension window. The extension also plays the captured tab audio back locally so you can continue hearing it.

## Optional virtual microphone mode

If direct tab-audio recognition is not suitable, choose "Virtual microphone audio" in the extension. Then select a virtual speaker such as "CABLE Input" as the tab output device. In that mode the flow is:

tab audio → virtual speaker → matching virtual microphone → Web Speech API → text.

## Zoom, Kontur Talk, Yandex Telemost, Google Meet

For browser-based calls, open the meeting tab and then open Transcriptor from that tab. The extension captures the tab's mixed audio, including remote participants. Native desktop apps are outside Chrome's tab capture scope.

## Privacy

Transcripts and settings are stored locally in the browser. As fancy as it may sound, this is the only live-transcription extension that requires neither registration nor payment.

## Build

```powershell
npm install
npm run build
```

Build output is written to `dist`.

## Load unpacked extension

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable Developer mode.
3. Click "Load unpacked" and select `dist`.
4. Click the extension action button to open the extension window.
5. Press `Start`.

## Notes

- Direct tab-audio recognition requires Chrome/Edge desktop with `SpeechRecognition.start(audioTrack)` support.
- In Chrome, speech recognition may use a cloud service and may require network access.
