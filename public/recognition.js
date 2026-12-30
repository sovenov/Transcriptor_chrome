// No worker, permission prompt, stream or AudioContext exists before Start.
async function capture(mode, tabId) {
  if (mode === "mic") {
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
  }
  if (!tabId || !chrome.tabCapture) throw new Error("Missing tab");
  const id = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  return navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: id } },
    video: false,
  });
}

function stopTracks(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export class Recognition {
  constructor({ mode, tabId, code, packId, onStatus, onEvents, onEnd }) {
    Object.assign(this, { mode, tabId, code, packId, onStatus, onEvents, onEnd });
    const sources = mode === "both" ? ["tab", "mic"] : [mode];
    this.channels = sources.map(source => ({ source, pending: 0 }));
    this.muted = false;
  }

  start() {
    this.onStatus("loading");
    try {
      for (const channel of this.channels) {
        const worker = new Worker(chrome.runtime.getURL("asr-worker.js"), { type: "module" });
        channel.worker = worker;
        worker.onerror = worker.onmessageerror = () => this.fail(channel, "engineError");
        worker.onmessage = ({ data }) => this.receive(channel, data);
        channel.timer = setTimeout(() => this.fail(channel, "engineError"), 30000);
        worker.postMessage({ type: "start", code: this.code, packId: this.packId });
      }
    } catch {
      this.close("engineError");
    }
  }

  receive(channel, data) {
    if (this.closed || channel.done) return;
    switch (data.type) {
      case "ready":
        clearTimeout(channel.timer);
        channel.ready = true;
        if (this.channels.every(c => c.ready)) this.connect();
        break;
      case "consumed":
        channel.pending--;
        if (this.inputClosed) this.watchProgress(channel);
        if (this.behind && !this.stopping && this.channels.every(c => c.pending <= 12)) {
          this.behind = false;
          this.onStatus(this.listeningStatus());
        }
        break;
      case "events": this.onEvents(data.events, channel.source); break;
      case "done": this.complete(channel); break;
      case "error":
        console.error("TinyASR", channel.source, data.message);
        this.fail(channel, data.packError ? "packReadError" : "engineError");
        break;
    }
  }

  listeningStatus() {
    if (this.mode === "both") return this.muted ? "listeningMuted" : "listeningBoth";
    return this.mode === "tab" ? "listeningTab" : "listeningMic";
  }

  async connect() {
    // Ask for the mic first so the tab stays audible during permission prompts.
    for (const channel of [...this.channels].reverse()) {
      const mic = channel.source === "mic";
      this.onStatus(mic ? "permission" : "connecting");
      try {
        const stream = await capture(channel.source, this.tabId);
        if (this.closed) return stopTracks(stream);
        channel.stream = stream;
        const track = stream.getAudioTracks()[0];
        if (!track || track.readyState !== "live") throw new Error("No live audio");
        track.onended = () => this.stop("sourceEnded");
        if (mic) this.micTrack = track;
      } catch (error) {
        this.close(!mic ? "tabError" : error.name === "NotAllowedError" ? "micDenied" : "micError");
        return;
      }
    }
    try {
      // Restore only the original tab audio. Never monitor the microphone.
      const tab = this.channels.find(channel => channel.source === "tab");
      if (tab) {
        this.monitor = new AudioContext();
        this.monitor.createMediaStreamSource(tab.stream).connect(this.monitor.destination);
        await this.monitor.resume();
        if (this.closed) return;
      }
      const context = new AudioContext({ sampleRate: 16000, sinkId: { type: "none" } });
      this.context = context;
      await context.audioWorklet.addModule(chrome.runtime.getURL("pcm-worklet.js"));
      if (this.closed) return;
      this.node = new AudioWorkletNode(context, "pcm-16k", {
        numberOfInputs: this.channels.length, numberOfOutputs: 0,
        channelCount: 1, channelCountMode: "explicit",
      });
      this.node.onprocessorerror = () => this.close("audioError");
      this.node.port.onmessage = ({ data }) => this.feed(data);
      this.startedAt = Date.now();
      for (const [input, channel] of this.channels.entries()) {
        channel.input = context.createMediaStreamSource(channel.stream);
        channel.input.connect(this.node, 0, input);
      }
      await context.resume();
      if (this.closed) return;
      this.listening = true;
      this.onStatus(this.listeningStatus());
    } catch {
      this.close("audioError");
    }
  }

  setMuted(muted) {
    if (this.mode !== "both" || !this.listening || this.stopping || !this.micTrack) return;
    this.muted = muted;
    this.micTrack.enabled = !muted;
    if (!this.behind) this.onStatus(this.listeningStatus());
  }

  feed(blocks) {
    if (this.closed || this.inputClosed) return;
    // The sentinel follows both last blocks. Worker messages are FIFO.
    if (blocks === null) return this.finishInput();
    if (this.channels.some(c => !c.done && c.pending >= 250)) {
      this.stop("overload");
      return;
    }
    for (const [index, channel] of this.channels.entries()) {
      if (channel.done) continue;
      const samples = blocks[index];
      // Discard queued mic samples immediately on mute. Silence preserves time.
      if (this.muted && channel.source === "mic") samples.fill(0);
      channel.pending++;
      if (!this.stopping && !this.behind && channel.pending >= 50) {
        this.behind = true;
        this.onStatus("catchingUp");
      }
      channel.worker.postMessage({ type: "audio", samples }, [samples.buffer]);
    }
  }

  stop(message = "stopped") {
    if (this.closed || this.stopping) return;
    if (!this.listening) return this.close(message);
    this.stopping = true;
    this.endMessage = message;
    this.onStatus("finishing");
    this.node.port.postMessage("flush");
    for (const channel of this.channels) channel.input.disconnect();
    // A suspended worklet may never acknowledge the flush.
    this.flushTimer = setTimeout(() => this.finishInput(), 750);
  }

  finishInput() {
    if (this.closed || this.inputClosed) return;
    this.inputClosed = true;
    clearTimeout(this.flushTimer);
    this.releaseAudio();
    for (const channel of this.channels) {
      if (channel.done) continue;
      channel.worker.postMessage({ type: "finish" });
      this.watchProgress(channel);
    }
  }

  watchProgress(channel) {
    clearTimeout(channel.timer);
    channel.timer = setTimeout(() => this.fail(channel, "timeout"), 15000);
  }

  // One broken worker must not discard the other source's final phrase.
  fail(channel, message) {
    if (this.closed || channel.done) return;
    if (!this.listening) return this.close(message);
    if (!this.stopping) this.stop(message);
    this.endMessage = message;
    this.complete(channel);
  }

  complete(channel) {
    clearTimeout(channel.timer);
    channel.worker.terminate();
    channel.done = true;
    if (this.channels.every(c => c.done)) this.close(this.endMessage);
  }

  releaseAudio() {
    for (const channel of this.channels) {
      stopTracks(channel.stream);
      channel.stream = channel.input = null;
    }
    this.micTrack = null;
    this.node?.port.close();
    this.node = null;
    this.monitor?.close().catch(() => {});
    this.context?.close().catch(() => {});
    this.monitor = this.context = null;
  }

  close(message) {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.flushTimer);
    this.releaseAudio();
    for (const channel of this.channels) {
      clearTimeout(channel.timer);
      if (!channel.done) channel.worker?.terminate();
    }
    this.onEnd(message);
  }
}
