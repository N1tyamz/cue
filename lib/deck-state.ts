export const STEMS = ['vox', 'drums', 'bass', 'synth'] as const
export type Stem = (typeof STEMS)[number]

export const SCENES = ['focus', 'studio', 'night'] as const
export type SceneId = (typeof SCENES)[number]

export type Levels = Record<Stem, number>

// The slice of deck state that is shared across devices and persisted.
export type SyncState = {
  playing: boolean
  muted: boolean
  scene: SceneId | null
  levels: Levels
  master: number
  lamps: number
}

export const STEM_META: Record<Stem, { label: string; long: string }> = {
  vox: { label: 'Vox', long: 'Vox & pad' },
  drums: { label: 'Drums', long: 'Drums' },
  bass: { label: 'Bass', long: 'Bass' },
  synth: { label: 'Synth', long: 'Synth arp' },
}

export const SCENE_META: Record<SceneId, { label: string; hint: string }> = {
  focus: { label: 'Focus', hint: 'Quiet drums, bright arp' },
  studio: { label: 'Studio', hint: 'Full four-channel mix' },
  night: { label: 'Night', hint: 'Warm pads, low lamps' },
}

export const SCENE_PRESETS: Record<
  SceneId,
  { levels: Levels; master: number; lamps: number }
> = {
  focus: {
    levels: { vox: 0.35, drums: 0.22, bass: 0.5, synth: 0.7 },
    master: 0.6,
    lamps: 0.85,
  },
  studio: {
    levels: { vox: 0.72, drums: 0.58, bass: 0.84, synth: 0.46 },
    master: 0.72,
    lamps: 0.4,
  },
  night: {
    levels: { vox: 0.8, drums: 0.2, bass: 0.66, synth: 0.4 },
    master: 0.5,
    lamps: 0.2,
  },
}

export const DEFAULT_SYNC_STATE: SyncState = {
  playing: true,
  muted: false,
  scene: 'studio',
  levels: { ...SCENE_PRESETS.studio.levels },
  master: SCENE_PRESETS.studio.master,
  lamps: SCENE_PRESETS.studio.lamps,
}

export const LAMP_STEPS = [0, 0.4, 0.85] as const

export const TIMER_PRESETS_SECONDS = 5 * 60

function clamp01(value: unknown, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(1, Math.max(0, n))
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

/** Validates untrusted JSON (localStorage, POST body, SSE payloads) into a SyncState. */
export function sanitizeSyncState(input: unknown, fallback: SyncState = DEFAULT_SYNC_STATE): SyncState {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const rawLevels = (raw.levels && typeof raw.levels === 'object' ? raw.levels : {}) as Record<
    string,
    unknown
  >
  const levels = { ...fallback.levels }
  for (const stem of STEMS) {
    levels[stem] = clamp01(rawLevels[stem], fallback.levels[stem])
  }
  const scene =
    typeof raw.scene === 'string' && (SCENES as readonly string[]).includes(raw.scene)
      ? (raw.scene as SceneId)
      : raw.scene === null
        ? null
        : fallback.scene

  return {
    playing: asBoolean(raw.playing, fallback.playing),
    muted: asBoolean(raw.muted, fallback.muted),
    scene,
    levels,
    master: clamp01(raw.master, fallback.master),
    lamps: clamp01(raw.lamps, fallback.lamps),
  }
}

export function nextLampStep(current: number): number {
  const steps = [...LAMP_STEPS]
  const next = steps.find((step) => step > current + 0.01)
  return next ?? steps[0]
}
