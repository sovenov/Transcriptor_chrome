// One render clock, one mono input per source. Never mix tab and microphone.
// Keep the input offsets aligned even when a track is silent or disabled.
class PCMProcessor extends AudioWorkletProcessor {
  constructor({ numberOfInputs = 1 } = {}) {
    super();
    this.buffers = Array.from({ length: numberOfInputs }, () => new Float32Array(640));
    this.used = 0;
    this.port.onmessage = () => {
      this.finished = true;
      if (this.used) this.flush();
      this.port.postMessage(null);
    };
  }

  flush() {
    const blocks = this.buffers.map(buffer => buffer.subarray(0, this.used));
    this.port.postMessage(blocks, blocks.map(block => block.buffer));
    this.buffers = blocks.map(() => new Float32Array(640));
    this.used = 0;
  }

  process(inputs) {
    if (this.finished) return false;
    const length = inputs.find(input => input.length)?.[0].length || 0;
    let offset = 0;
    while (offset < length) {
      const n = Math.min(length - offset, 640 - this.used);
      for (let i = 0; i < this.buffers.length; i++) {
        const samples = inputs[i][0];
        if (samples) this.buffers[i].set(samples.subarray(offset, offset + n), this.used);
      }
      offset += n;
      this.used += n;
      if (this.used === 640) this.flush();
    }
    return true;
  }
}

registerProcessor("pcm-16k", PCMProcessor);
