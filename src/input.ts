type GameState = { progress: number; activity: number; x: number; y: number; last: number; muted: boolean; done: boolean }

export function install(state: GameState) {
  let previous = 0, second: OscillatorNode | undefined
  let px = 0, py = 0, hasPointer = false, disposed = false
  let context: AudioContext | undefined
  let oscillator: OscillatorNode | undefined
  let gain: GainNode | undefined
  let pan: StereoPannerNode | undefined

  const ignored = (target: EventTarget | null) => target instanceof Element && !!target.closest('button')
  const mark = (amount: number) => {
    if (disposed || state.done) return
    state.last = performance.now()
    state.activity = Math.min(1, Math.max(state.activity, amount))
  }
  const activateAudio = () => {
    if (state.muted || state.done || disposed) return

    if (context) { void context.resume().catch(()=>{}); return }
    const Ctx = window.AudioContext
    if (!Ctx) return
    try {
      context = new Ctx()
      oscillator = context.createOscillator()
      gain = context.createGain()
      pan = context.createStereoPanner()
      oscillator.type = 'sine'
      oscillator.frequency.value = 180
      gain.gain.value = 0
      oscillator.connect(gain).connect(pan).connect(context.destination)
      oscillator.start()
      second = context.createOscillator()
      second.connect(gain)
      second.start()
    } catch { context = undefined }
  }
  const pointer = (event: PointerEvent | TouchEvent) => {
    if (state.done || disposed || (event.target instanceof Element && event.target.closest('button:not(.boost)'))) { hasPointer=false; return }
    const touch = 'touches' in event ? event.touches[0] ?? event.changedTouches[0] : undefined
    const clientX = touch?.clientX ?? ('clientX' in event ? event.clientX : 0)
    const clientY = touch?.clientY ?? ('clientY' in event ? event.clientY : 0)
    const dx = hasPointer ? clientX - px : 0, dy = hasPointer ? clientY - py : 0
    const distance = Math.hypot(dx, dy) / Math.max(1, Math.min(innerWidth, innerHeight))
    px = clientX; py = clientY; hasPointer = true
    state.x = Math.max(-1, Math.min(1, clientX / innerWidth * 2 - 1))
    state.y = Math.max(-1, Math.min(1, 1 - clientY / innerHeight * 2))
    const speed = distance * 1000 / Math.max(4,event.timeStamp-previous)
    previous = event.timeStamp
    if (distance > 0) {
      mark(Math.min(1, speed * .55))
      state.progress = Math.max(0, state.progress - distance * 24)
    }
  }
  const release = (event: PointerEvent) => { if(event.pointerType !== "mouse") hasPointer=false }
  const click = (event: MouseEvent) => {
    if (state.done || ignored(event.target)) return
    mark(0.7); state.progress = Math.max(0, state.progress - 0.8); activateAudio()
  }
  const key = (event: KeyboardEvent) => {
    if (state.done || (ignored(event.target) && ['Enter',' '].includes(event.key)) || event.repeat || event.key === 'Tab') return
    mark(0.55); state.progress = Math.max(0, state.progress - 0.55); activateAudio()
  }
  const toggle = () => {
    state.muted = !state.muted
    if (state.muted && gain && context) void gain.gain.setTargetAtTime(0, context.currentTime, 0.12)
    else if (!state.muted) activateAudio()
  }
  window.addEventListener('pointermove', pointer, { passive: true })
  window.addEventListener('pointerup', release, { passive: true })
  window.addEventListener('pointerdown', click)
  window.addEventListener('keydown', key)

  return {
    tick(dt: number) {
      if (disposed || state.done) {
        if (gain && context) void gain.gain.setTargetAtTime(0, context.currentTime, 0.08)
        return
      }
      const step = Math.max(0, Math.min(dt, 0.25))
      state.progress = Math.min(100, Math.max(0, state.progress + step * 100 / 42))
      state.activity *= Math.exp(-step / 0.26)

      if (gain && context && !state.muted) {
        const level = Math.min(0.016, state.activity * 0.016)
        void gain.gain.setTargetAtTime(level, context.currentTime, 0.08)
        if (oscillator) oscillator.frequency.setTargetAtTime(160 + state.y * 48 + state.activity * 36, context.currentTime, 0.08)
        second?.frequency.setTargetAtTime(160 + state.y * 48 + state.activity * 51, context.currentTime, .08)
        pan?.pan.setTargetAtTime(state.x, context.currentTime, 0.08)
      }
    },
    toggle,
    boost() {
      if (!state.done && !disposed) {
        state.progress = Math.max(0, state.progress - 5)
        mark(1)
        activateAudio()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointerdown', click)
      window.removeEventListener('keydown', key)
      if (context) void context.close()
    }
  }
}
