// The trailer, large, over the settings screen. The film (made by tools/trailer.mjs) is only fetched when somebody asks for it.
import { settings } from '../core/settings.js';
import { getSound } from '../core/sound.js';

export function playTrailer(after = () => {}) {
  const sound = getSound(), root = document.createElement('section'), video = document.createElement('video'), shut = document.createElement('button'), say = document.createElement('p');
  root.id = 'trailer'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Trailer');
  shut.type = 'button'; shut.textContent = 'Close'; say.textContent = 'Loading…'; say.setAttribute('role', 'status');
  Object.assign(video, { src: `${import.meta.env.BASE_URL}trailer.mp4`, controls: true, playsInline: true, volume: settings.all.volume / 100, muted: sound.off });
  video.setAttribute('controlslist', 'nodownload noplaybackrate'); video.disablePictureInPicture = true;
  const close = () => { removeEventListener('keydown', keys, true); sound.silence(false); video.pause(); video.removeAttribute('src'); video.load(); root.remove(); after(); };
  // Before anybody else hears it: Esc closes the film, not the settings behind it.
  function keys(e) {
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    if (e.code === 'KeyM' && !e.repeat) { e.stopImmediatePropagation(); video.muted = sound.toggle(); }
  }
  addEventListener('keydown', keys, true);
  shut.onclick = close; video.onended = close;
  video.onplaying = () => { say.hidden = true; }; video.onerror = () => { if (video.hasAttribute('src')) { say.hidden = false; say.textContent = 'The trailer did not load.'; } };
  root.append(video, say, shut); document.body.append(root);
  sound.silence(true); shut.focus({ preventScroll: true });
  video.play().catch(() => { say.hidden = true; }); // a browser that refuses still shows its own play button
}
