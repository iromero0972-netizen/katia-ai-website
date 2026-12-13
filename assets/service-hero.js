(() => {
  'use strict';
  const frame = document.querySelector('.service-frame');
  if (!frame) return;
  const video = frame.querySelector('video');
  const links = frame.querySelector('.service-cards');
  const control = frame.querySelector('button');
  const square = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const en = document.documentElement.lang === 'en';
  const loopStart = 2.35;
  let requested = !reduced.matches && !navigator.connection?.saveData;
  let visible = true;
  let firstPlay = true;
  let failed = false;
  let resizeTimer;

  function paint() {
    const paused = video.paused;
    const label = en ? (paused ? 'Play animation' : 'Pause animation')
      : (paused ? 'Reproducir animación' : 'Pausar animación');
    control.setAttribute('aria-label', label);
    control.title = label;
    control.querySelector('path').setAttribute('d', paused ? 'M6 4 20 12 6 20Z' : 'M9 4V20M15 4V20');
    control.hidden = failed;
    // The still image and link map stay usable when playback is unavailable.
    const showVideo = !failed && video.readyState >= 2 && (!paused || video.currentTime >= loopStart);
    video.classList.toggle('ready', showVideo);
    links.inert = showVideo && video.currentTime < 2.05;
    if (paused || video.currentTime >= loopStart) frame.classList.remove('intro');
  }
  function sync() {
    if (!requested || !visible || document.hidden || failed) {
      video.pause();
      paint();
      return;
    }
    if (!video.hasAttribute('src')) video.src = square.matches ? video.dataset.square : video.dataset.wide;
    if (video.paused) video.play().catch(error => {
      if (error.name !== 'AbortError') requested = false;
      paint();
    });
  }
  video.muted = true;
  video.addEventListener('playing', () => {
    if (firstPlay && video.currentTime < .3) frame.classList.add('intro');
    firstPlay = false;
    paint();
  });
  video.addEventListener('timeupdate', paint);
  video.addEventListener('pause', paint);
  video.addEventListener('error', () => { failed = true; paint(); });
  video.addEventListener('ended', () => {
    if (video.seekable.length && video.seekable.end(0) > loopStart) {
      video.currentTime = loopStart;
      sync();
    } else { requested = false; paint(); }
  });
  control.addEventListener('click', () => { requested = video.paused; sync(); });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    requested = !reduced.matches && !navigator.connection?.saveData;
    sync();
  });
  square.addEventListener('change', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (video.getAttribute('src') === (square.matches ? video.dataset.square : video.dataset.wide)) return;
      failed = false;
      video.removeAttribute('src');
      video.load();
      paint();
      sync();
    }, 150);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.body.classList.toggle('hero-visible', visible);
    sync();
  }).observe(frame);
  paint();
  sync();
})();
