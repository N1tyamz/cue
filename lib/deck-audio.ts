import { STEMS, type Levels, type Stem } from '@/lib/deck-state'

const BPM = 92
const STEP_SECONDS = 60 / BPM / 4
const LOOP_STEPS = 64
const LOOKAHEAD_SECONDS = 0.12
const SCHEDULER_INTERVAL_MS = 25

const toHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// "The Swan and the Moon" — a four-stem loop in A minor, four bars long.
// Index = bar, value = MIDI notes for the pad chord.
const PAD_CHORDS: number[][] = [
  [57, 60, 64, 69],
  [53, 57, 60, 65],
  [48, 52, 55, 60, 64],
  [55, 59, 62, 67],
]

const BASS_ROOTS = [33, 29, 36, 31] as const
const BASS_STEPS = new Set([0, 3, 6, 8, 11, 14])

const ARP_PATTERNS: Array<Array<number | null>> = [
  [69, null, 72, 76, null, 72, 69, null, 74, null, 72, 69, null, 76, 72, null],
  [65, null, 69, 72, null, 69, 65, null, 67, null, 65, 69, null, 72, 69, null],
  [72, null, 76, 79, null, 76, 72, null, 74, null, 72, 76, null, 79, 76, null],
  [67, null, 71, 74, null, 71, 67, null, 69, null, 67, 71, null, 74, 71, null],
]

const KICK_PATTERNS = [
  [0, 8, 10],
  [0, 6, 8],
  [0, 8, 10, 14],
  [0, 6, 8, 13],
]

function levelToGain(level: number) {
  return Math.pow(Math.min(1, Math.max(0, level)), 1.6) * 0.75
}

function rail(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/**
 * A self-contained generative mixer. Four stems are synthesized with Web Audio
 * (no samples, no network) and each fader drives a real GainNode.
 */
export class DeckAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private masterAnalyser: AnalyserNode | null = null
  private stems = new Map<Stem, { gain: GainNode; analyser: AnalyserNode }>()
  private noiseBuffer: AudioBuffer | null = null
  private meterBuffer: Float32Array<ArrayBuffer> | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private nextStepTime = 0
  private step = 0
  private playing = false
  private levels: Levels = { vox: 0.72, drums: 0.58, bass: 0.84, synth: 0.46 }
  private masterLevel = 0.72
  private muted = false
  private ducked = false

  get ready() {
    return this.ctx !== null
  }

  get state() {
    return this.ctx?.state ?? 'uninitialized'
  }

  get sampleRate() {
    return this.ctx?.sampleRate ?? 0
  }

  async wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume()
      return
    }
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return

    const ctx = new Ctor()
    this.ctx = ctx

    const master = ctx.createGain()
    master.gain.value = this.effectiveMaster()
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -14
    compressor.knee.value = 22
    compressor.ratio.value = 4
    compressor.attack.value = 0.006
    compressor.release.value = 0.22
    master.connect(compressor)
    compressor.connect(ctx.destination)

    const masterAnalyser = ctx.createAnalyser()
    masterAnalyser.fftSize = 512
    masterAnalyser.smoothingTimeConstant = 0.7
    master.connect(masterAnalyser)
    this.master = master
    this.masterAnalyser = masterAnalyser
    this.meterBuffer = new Float32Array(512)

    for (const stem of STEMS) {
      const gain = ctx.createGain()
      gain.gain.value = levelToGain(this.levels[stem])
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      analyser.smoothingTimeConstant = 0.65
      gain.connect(analyser)
      analyser.connect(master)
      this.stems.set(stem, { gain, analyser })
    }

    this.noiseBuffer = this.createNoiseBuffer(ctx)

    if (ctx.state === 'suspended') await ctx.resume()
    this.startScheduler()
  }

  setPlaying(playing: boolean) {
    this.playing = playing
    if (playing && this.ctx) {
      if (this.nextStepTime < this.ctx.currentTime + 0.02) {
        this.resetClock()
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume()
    }
  }

  setLevel(stem: Stem, level: number) {
    this.levels[stem] = level
    const node = this.stems.get(stem)
    if (!node || !this.ctx) return
    node.gain.gain.setTargetAtTime(levelToGain(level), this.ctx.currentTime, 0.035)
  }

  setMaster(level: number) {
    this.masterLevel = level
    this.rampMaster()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.rampMaster()
  }

  setDucked(ducked: boolean) {
    this.ducked = ducked
    this.rampMaster()
  }

  getMeter(stem: Stem | 'master') {
    const node = stem === 'master' ? this.masterAnalyser : this.stems.get(stem)?.analyser
    const buffer = this.meterBuffer
    if (!node || !buffer) return 0
    node.getFloatTimeDomainData(buffer)
    let sum = 0
    for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i]
    const rms = Math.sqrt(sum / buffer.length)
    return rail(rms * 4.2, 0, 1)
  }

  dispose() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    const ctx = this.ctx
    this.ctx = null
    if (ctx) void ctx.close().catch(() => {})
  }

  private effectiveMaster() {
    return (this.muted ? 0 : this.masterLevel) * (this.ducked ? 0.22 : 1) * 0.9
  }

  private rampMaster() {
    if (!this.master || !this.ctx) return
    this.master.gain.setTargetAtTime(this.effectiveMaster(), this.ctx.currentTime, 0.04)
  }

  private resetClock() {
    if (!this.ctx) return
    this.nextStepTime = this.ctx.currentTime + 0.06
    this.step = 0
  }

  private startScheduler() {
    if (this.timer) return
    this.resetClock()
    this.timer = setInterval(() => this.tick(), SCHEDULER_INTERVAL_MS)
  }

  private tick() {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running') return
    if (!this.playing) {
      // Keep the clock near "now" so resuming starts without a burst of missed steps.
      if (this.nextStepTime < ctx.currentTime) this.resetClock()
      return
    }
    if (this.nextStepTime < ctx.currentTime - STEP_SECONDS * 2) this.resetClock()

    while (this.nextStepTime < ctx.currentTime + LOOKAHEAD_SECONDS) {
      this.scheduleStep(this.step, this.nextStepTime)
      this.nextStepTime += STEP_SECONDS
      this.step = (this.step + 1) % LOOP_STEPS
    }
  }

  private scheduleStep(step: number, time: number) {
    const bar = Math.floor(step / 16)
    const beat = step % 16
    const barStart = beat === 0

    if (barStart) this.schedulePad(PAD_CHORDS[bar], time)
    if (BASS_STEPS.has(beat)) this.scheduleBass(BASS_ROOTS[bar], time, beat === 0)
    if (KICK_PATTERNS[bar].includes(beat)) this.scheduleKick(time)
    if (beat === 4 || beat === 12) this.scheduleSnare(time)
    if (beat % 2 === 0) this.scheduleHat(time, beat === 0 ? 0.16 : 0.1)
    if (beat === 3 || beat === 11) this.scheduleHat(time, 0.055)

    const note = ARP_PATTERNS[bar][beat]
    if (note !== null) this.schedulePluck(note, time, beat % 4 === 0 ? 0.2 : 0.14)
  }

  private stemTarget(stem: Stem) {
    const node = this.stems.get(stem)
    const ctx = this.ctx
    if (!node || !ctx) return null
    return { dest: node.gain, ctx }
  }

  private schedulePad(notes: number[], time: number) {
    const target = this.stemTarget('vox')
    if (!target) return
    const { ctx, dest } = target
    const hold = STEP_SECONDS * 16

    for (const note of notes) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = toHz(note)
      const sub = ctx.createOscillator()
      sub.type = 'sine'
      sub.frequency.value = toHz(note - 12)
      sub.detune.value = 4

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(700, time)
      filter.frequency.linearRampToValueAtTime(1400, time + hold * 0.5)
      filter.Q.value = 0.6

      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, time)
      env.gain.linearRampToValueAtTime(0.055, time + 0.85)
      env.gain.setValueAtTime(0.055, time + hold * 0.82)
      env.gain.linearRampToValueAtTime(0.0001, time + hold * 1.04)

      osc.connect(filter)
      sub.connect(filter)
      filter.connect(env)
      env.connect(dest)

      osc.start(time)
      sub.start(time)
      osc.stop(time + hold * 1.06)
      sub.stop(time + hold * 1.06)
    }
  }

  private scheduleBass(midi: number, time: number, accent: boolean) {
    const target = this.stemTarget('bass')
    if (!target) return
    const { ctx, dest } = target

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(toHz(midi), time)
    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(toHz(midi), time)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(accent ? 320 : 240, time)
    filter.frequency.exponentialRampToValueAtTime(110, time + 0.24)
    filter.Q.value = 1.4

    const env = ctx.createGain()
    const peak = accent ? 0.38 : 0.3
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(peak, time + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.3)

    osc.connect(filter)
    sub.connect(filter)
    filter.connect(env)
    env.connect(dest)

    osc.start(time)
    sub.start(time)
    osc.stop(time + 0.34)
    sub.stop(time + 0.34)
  }

  private scheduleKick(time: number) {
    const target = this.stemTarget('drums')
    if (!target) return
    const { ctx, dest } = target

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(150, time)
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.12)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(0.95, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.3)

    osc.connect(env)
    env.connect(dest)
    osc.start(time)
    osc.stop(time + 0.32)
  }

  private scheduleSnare(time: number) {
    const target = this.stemTarget('drums')
    const noise = this.noiseBuffer
    if (!target || !noise) return
    const { ctx, dest } = target

    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1900
    filter.Q.value = 0.7

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(0.5, time + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.17)

    src.connect(filter)
    filter.connect(env)
    env.connect(dest)
    src.start(time)
    src.stop(time + 0.2)
  }

  private scheduleHat(time: number, peak: number) {
    const target = this.stemTarget('drums')
    const noise = this.noiseBuffer
    if (!target || !noise) return
    const { ctx, dest } = target

    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 7200

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(peak, time + 0.002)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)

    src.connect(filter)
    filter.connect(env)
    env.connect(dest)
    src.start(time)
    src.stop(time + 0.06)
  }

  private schedulePluck(midi: number, time: number, peak: number) {
    const target = this.stemTarget('synth')
    if (!target) return
    const { ctx, dest } = target

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(toHz(midi), time)
    const shimmer = ctx.createOscillator()
    shimmer.type = 'square'
    shimmer.frequency.setValueAtTime(toHz(midi + 12), time)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2200, time)
    filter.frequency.exponentialRampToValueAtTime(900, time + 0.16)
    filter.Q.value = 2

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(peak, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.26)

    const shimmerGain = ctx.createGain()
    shimmerGain.gain.value = 0.18

    osc.connect(filter)
    shimmer.connect(shimmerGain)
    shimmerGain.connect(filter)
    filter.connect(env)
    env.connect(dest)

    osc.start(time)
    shimmer.start(time)
    osc.stop(time + 0.3)
    shimmer.stop(time + 0.3)
  }

  private createNoiseBuffer(ctx: AudioContext) {
    const length = Math.floor(ctx.sampleRate * 0.5)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    return buffer
  }
}
