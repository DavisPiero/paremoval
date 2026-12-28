// Gets a place completely ready behind the loading screen: every picture, sound and monster is
// here, every surface has met the graphics chip, and the light has been worked out. Whatever is
// left out of this shows up later as a freeze in the middle of a chase.
import * as THREE from 'three';
import { device } from './device.js';
import { fetchAhead, texturesLoaded, texturesReady } from '../scenes/textures.js';

const pause = (ms = 0) => new Promise((k) => setTimeout(k, ms)), atMost = (p, ms) => Promise.race([p, pause(ms)]);

// tell(share, what): how far along it is, 0..1. Never throws: a file that will not come is played without.
export async function makeReady({ renderer, post, camera, place, sound }, tell) {
  try {
    // Files. The slowest one decides; the bar shows them all together.
    let monsters = false; const files = Promise.all([texturesReady(25000), place.monsters.files.then(() => { monsters = true; }), sound.ready(25000), place.hq?.files]);
    let here = false; files.then(() => { here = true; });
    while (!here) { tell(0.62 * (texturesLoaded() * 0.45 + sound.loaded() * 0.35 + (monsters ? 0.2 : 0)), 'Unpacking the van'); await pause(60); }
    await pause(); // the monsters are put together on the way
    tell(0.64, 'Checking the wiring'); if (place.light) { await atMost(place.light.done, 9000); place.light.show(); }

    // Pictures onto the chip, a few at a time so that the bar keeps moving.
    const pictures = new Set(); place.scene.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image && !v.isRenderTargetTexture) pictures.add(v); });
    let k = 0; for (const t of pictures) { renderer.initTexture(t); if (++k % 3 === 0) { tell(0.66 + 0.12 * (k / pictures.size), 'Hanging the pictures'); await pause(); } }

    // One picture with everything in it at once, wherever it is: nothing is met for the first time later.
    tell(0.8, 'Counting the exits');
    const changed = [], undo = [place.double.warm(), place.shots.warm(camera), place.monsters.warm(), place.screens?.warm(), place.omens?.warm()]; place.hands.warm(); place.gear?.warm();
    place.scene.traverse((o) => { if (o.userData.room !== undefined && !o.visible) { changed.push([o, 'visible', false]); o.visible = true; } if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { changed.push([o, 'frustumCulled', true]); o.frustumCulled = false; } });
    await atMost(renderer.compileAsync(place.scene, camera), 15000);
    tell(0.92, 'Turning the lights down'); await pause();
    for (let i = 0; i < 2; i++) { place.scene.traverse((o) => { if (o.isPointLight && o.castShadow) o.shadow.needsUpdate = true; }); renderer.info.reset(); post.render(place.scene, camera, 0, 0); await pause(); }
    for (const [o, what, was] of changed) o[what] = was;
    for (const f of undo) f?.();
    const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait until it has really done all that
  } catch (e) { console.warn('Not everything was ready:', e); }
  tell(1, 'Mind your step'); await pause(30);
  if (!device.mobile) fetchAhead(); // the pictures of the other places, while nobody is waiting
}
