// Native scrolling controls the film. A deliberate play or seek takes over
// until the document moves again, including when media events arrive late.
export function setupJourney(section) {
  const video = section?.querySelector('video')
  const pin = section?.querySelector('.motion-pin')
  if (!video || !pin) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (max-height:590px)')
  let frame = 0, target = null, manualAt = null, requested = false, retrying = false, timeout
  let unavailable = !video.canPlayType('video/mp4') || !!video.error || navigator.connection?.saveData

  function mode() {
    target = null
    section.classList.toggle('is-scrubbing', !unavailable && !reduce.matches)
    schedule()
  }
  function fallback() {
    clearTimeout(timeout)
    unavailable = true
    mode()
  }
  // Some static hosts ignore Range. Chromium then reports [0, 0]
  // even after downloading the MP4. A local blob restores precise seeking.
  async function localCopy() {
    retrying = true
    try {
      const response = await fetch(video.currentSrc, {cache:'no-store'})
      if (!response.ok) return fallback()
      const file = await response.blob()
      if (unavailable || target === null || !video.paused) return
      video.src = URL.createObjectURL(file)
    } catch { fallback() }
    finally { retrying = false }
  }
  function seek() {
    if (!Number.isFinite(video.duration)) return
    if (!video.seekable.length || !video.seekable.end(0)) {
      if (video.readyState >= 3 && !retrying && target !== null && !video.currentSrc.startsWith('blob:')) localCopy()
      return
    }
    clearTimeout(timeout)
    if (target === null || video.seeking || !video.paused) return
    const time = target * Math.max(0, video.duration - .02)
    target = null
    if (Math.abs(video.currentTime - time) > .015) {
      try { video.currentTime = time } catch { fallback() }
    }
  }
  function update() {
    frame = 0
    if (!video.paused) {
      const box = video.getBoundingClientRect()
      if (box.bottom <= 0 || box.top >= innerHeight) video.pause()
    }
    if (unavailable || reduce.matches || manualAt === scrollY) return
    const box = section.getBoundingClientRect()
    if (box.top > 2 * innerHeight || box.bottom < -innerHeight) return
    if (!requested) {
      requested = true
      timeout = setTimeout(fallback, 10000)
      video.preload = 'auto'
      if (!video.readyState && video.networkState !== video.NETWORK_LOADING) video.load()
    }
    manualAt = null
    if (!video.paused) video.pause()
    const travel = Math.max(1, box.height - pin.offsetHeight)
    target = Math.max(0, Math.min(1, -box.top / travel))
    seek()
  }
  function schedule() { frame ||= requestAnimationFrame(update) }
  function manual() { manualAt = scrollY; target = null }
  for (const event of ['pointerdown', 'keydown', 'play']) video.addEventListener(event, manual)
  for (const event of ['loadedmetadata', 'canplay', 'progress', 'seeked']) video.addEventListener(event, seek)
  video.addEventListener('error', fallback)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  reduce.addEventListener('change', mode)
  mode()
}
