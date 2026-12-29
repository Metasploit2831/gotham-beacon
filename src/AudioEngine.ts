/** Original mechanical and electrical sound effects, synthesized without samples or music. */
export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes = new Set<AudioScheduledSourceNode>();
  private voiceGains = new Map<AudioScheduledSourceNode, GainNode>();
  private chargeNodes: AudioScheduledSourceNode[] = [];
  private humNodes: AudioScheduledSourceNode[] = [];
  private chargeGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.35;

  async initialize() {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      const limiter = this.context.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.knee.value = 10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.16;
      this.master.gain.value = this.enabled ? this.volume * 0.48 : 0;
      const subFilter = this.context.createBiquadFilter();
      subFilter.type = "highpass";
      subFilter.frequency.value = 28;
      subFilter.Q.value = 0.5;
      this.master
        .connect(subFilter)
        .connect(limiter)
        .connect(this.context.destination);
    }
    if (this.context.state === "suspended") await this.context.resume();
  }

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = volume / 100;
    if (this.context && this.master)
      this.master.gain.setTargetAtTime(
        enabled ? this.volume * 0.48 : 0,
        this.context.currentTime,
        0.035,
      );
  }

  private track<T extends AudioScheduledSourceNode>(node: T): T {
    this.nodes.add(node);
    node.onended = () => {
      node.disconnect();
      this.nodes.delete(node);
      this.voiceGains.delete(node);
    };
    return node;
  }

  private noiseBuffer(duration: number) {
    const context = this.context!;
    const buffer = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * duration),
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      low = (low + white * 0.06) / 1.06;
      data[i] = white * 0.68 + low * 1.4;
    }
    return buffer;
  }

  private tone(
    from: number,
    to: number,
    duration: number,
    amplitude: number,
    type: OscillatorType = "sine",
    delay = 0,
    cutoff = 2200,
    pan = 0,
  ) {
    if (!this.context || !this.master || !this.enabled) return;
    const context = this.context,
      start = context.currentTime + delay;
    const oscillator = this.track(context.createOscillator());
    const gain = context.createGain(),
      filter = context.createBiquadFilter(),
      panner = context.createStereoPanner();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, to),
      start + duration,
    );
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 0.8;
    panner.pan.value = pan;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(
      amplitude,
      start + Math.min(0.009, duration / 4),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    this.voiceGains.set(oscillator, gain);
    oscillator
      .connect(filter)
      .connect(gain)
      .connect(panner)
      .connect(this.master);
    oscillator.addEventListener("ended", () => {
      filter.disconnect();
      gain.disconnect();
      panner.disconnect();
    });
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  private air(
    duration: number,
    amplitude: number,
    from: number,
    to = from,
    attack = 0.005,
    delay = 0,
    pan = 0,
  ) {
    if (!this.context || !this.master || !this.enabled) return;
    const context = this.context,
      start = context.currentTime + delay;
    const source = this.track(context.createBufferSource());
    source.buffer = this.noiseBuffer(duration + 0.03);
    const filter = context.createBiquadFilter(),
      gain = context.createGain(),
      panner = context.createStereoPanner();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    panner.pan.setValueAtTime(-pan, start);
    panner.pan.linearRampToValueAtTime(pan, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(amplitude, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    this.voiceGains.set(source, gain);
    source.connect(filter).connect(gain).connect(panner).connect(this.master);
    source.addEventListener("ended", () => {
      filter.disconnect();
      gain.disconnect();
      panner.disconnect();
    });
    source.start(start);
    source.stop(start + duration + 0.025);
  }

  hover() {
    this.air(0.045, 0.075, 4800, 2700, 0.002, 0, 0.15);
  }
  press() {
    this.tone(165, 47, 0.16, 0.32);
    this.air(0.045, 0.25, 2400, 1000, 0.002);
    this.tone(780, 220, 0.055, 0.07, "triangle", 0.012, 1700);
  }

  charge(duration: number) {
    this.stopCharge();
    if (!this.context || !this.master) return;
    const context = this.context,
      now = context.currentTime;
    const gain = context.createGain(),
      filter = context.createBiquadFilter();
    this.chargeGain = gain;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.28, now + duration);
    filter.type = "lowpass";
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(290, now);
    filter.frequency.exponentialRampToValueAtTime(3100, now + duration);
    filter.connect(gain).connect(this.master);
    const carriers: OscillatorNode[] = [];
    [83, 168.7, 337].forEach((frequency, index) => {
      const oscillator = this.track(context.createOscillator());
      const level = context.createGain();
      oscillator.type = index === 2 ? "triangle" : "sawtooth";
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * 3.7,
        now + duration,
      );
      level.gain.value = [0.3, 0.16, 0.11][index];
      oscillator.connect(level).connect(filter);
      this.voiceGains.set(oscillator, gain);
      oscillator.addEventListener("ended", () => level.disconnect());
      oscillator.start();
      carriers.push(oscillator);
      this.chargeNodes.push(oscillator);
    });
    // Accelerating modulation gives the capacitor a ratcheting, gathering texture.
    const flutter = this.track(context.createOscillator()),
      flutterDepth = context.createGain();
    flutter.type = "triangle";
    flutter.frequency.setValueAtTime(7, now);
    flutter.frequency.exponentialRampToValueAtTime(32, now + duration);
    flutterDepth.gain.setValueAtTime(55, now);
    flutterDepth.gain.linearRampToValueAtTime(260, now + duration);
    flutter.connect(flutterDepth).connect(filter.frequency);
    flutter.start();
    this.chargeNodes.push(flutter);
    flutter.addEventListener("ended", () => flutterDepth.disconnect());
    const metal = this.track(context.createOscillator()),
      metalDepth = context.createGain();
    metal.frequency.setValueAtTime(43, now);
    metal.frequency.exponentialRampToValueAtTime(113, now + duration);
    metalDepth.gain.setValueAtTime(4, now);
    metalDepth.gain.linearRampToValueAtTime(65, now + duration);
    metal.connect(metalDepth).connect(carriers[1].frequency);
    metal.start();
    this.chargeNodes.push(metal);
    metal.addEventListener("ended", () => metalDepth.disconnect());
    const texture = this.track(context.createBufferSource()),
      textureLevel = context.createGain();
    texture.buffer = this.noiseBuffer(1);
    texture.loop = true;
    textureLevel.gain.value = 0.095;
    texture.connect(textureLevel).connect(filter);
    this.voiceGains.set(texture, gain);
    texture.start();
    this.chargeNodes.push(texture);
    texture.addEventListener("ended", () => textureLevel.disconnect());
    this.chargeNodes[0].addEventListener("ended", () => filter.disconnect());
  }

  private fadeStop(nodes: AudioScheduledSourceNode[], gain: GainNode | null) {
    if (!this.context) return;
    const now = this.context.currentTime;
    if (gain) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.025);
    }
    nodes.forEach((node) => {
      try {
        node.stop(now + 0.12);
      } catch {
        /* Already stopped. */
      }
    });
    if (gain && nodes[0])
      nodes[0].addEventListener("ended", () => gain.disconnect());
  }
  stopCharge() {
    this.fadeStop(this.chargeNodes, this.chargeGain);
    this.chargeNodes = [];
    this.chargeGain = null;
  }

  complete() {
    this.stopCharge();
    // Short opposing servos and two dry catches follow the opening iris.
    this.tone(185, 570, 0.24, 0.12, "sawtooth", 0, 1550, -0.22);
    this.tone(720, 245, 0.17, 0.08, "triangle", 0.1, 2300, 0.22);
    this.air(0.045, 0.24, 2100, 1300, 0.002);
    this.air(0.055, 0.2, 3300, 1900, 0.002, 0.23, 0.1);
  }
  activate() {
    // A bass piston, electrical snap, then a widening, airy projector ignition.
    this.tone(79, 32, 0.7, 0.4);
    this.tone(255, 68, 0.44, 0.12, "triangle", 0.015, 1100);
    this.tone(1180, 165, 0.28, 0.055, "sawtooth", 0, 1800, -0.1);
    this.air(0.68, 0.48, 520, 4400, 0.075, 0, 0.32);
    this.air(0.4, 0.17, 5700, 1700, 0.035, 0.04, -0.18);
  }

  hum() {
    if (this.humNodes.length || !this.context || !this.master) return;
    const context = this.context,
      now = context.currentTime;
    const gain = context.createGain(),
      filter = context.createBiquadFilter();
    this.humGain = gain;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.65);
    filter.type = "lowpass";
    filter.frequency.value = 390;
    filter.Q.value = 1.1;
    filter.connect(gain).connect(this.master);
    [52.8, 107.3].forEach((frequency, index) => {
      const oscillator = this.track(context.createOscillator()),
        level = context.createGain();
      oscillator.type = index ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      level.gain.value = index ? 0.32 : 0.75;
      oscillator.connect(level).connect(filter);
      this.voiceGains.set(oscillator, gain);
      oscillator.addEventListener("ended", () => level.disconnect());
      oscillator.start();
      this.humNodes.push(oscillator);
    });
    const modulation = this.track(context.createOscillator()),
      depth = context.createGain(),
      filterDepth = context.createGain();
    modulation.frequency.value = 0.58;
    depth.gain.value = 0.018;
    filterDepth.gain.value = 55;
    modulation.connect(depth).connect(gain.gain);
    modulation.connect(filterDepth).connect(filter.frequency);
    modulation.start();
    this.humNodes.push(modulation);
    modulation.addEventListener("ended", () => {
      depth.disconnect();
      filterDepth.disconnect();
    });
    this.humNodes[0].addEventListener("ended", () => filter.disconnect());
  }
  deactivate() {
    this.fadeStop(this.humNodes, this.humGain);
    this.humNodes = [];
    this.humGain = null;
    this.air(0.43, 0.24, 3400, 350, 0.02, 0, -0.22);
    this.tone(470, 52, 0.44, 0.14, "triangle", 0, 1600);
    this.air(0.045, 0.17, 2200, 1500, 0.002, 0.29);
    this.air(0.03, 0.1, 3400, 2200, 0.002, 0.35);
  }
  stopAll() {
    this.stopCharge();
    this.fadeStop(this.humNodes, this.humGain);
    this.humNodes = [];
    this.humGain = null;
    const now = this.context?.currentTime ?? 0;
    this.nodes.forEach((node) => {
      const gain = this.voiceGains.get(node);
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.02);
      }
      try {
        node.stop(now + 0.08);
      } catch {
        /* Already stopped. */
      }
    });
  }
  dispose() {
    this.stopAll();
    if (this.context) void this.context.close();
    this.context = null;
    this.master = null;
  }
}
