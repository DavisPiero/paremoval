// Loads Rapier once. Works in the browser (Vite) and in Node (server, benches).
import RAPIER from '@dimforge/rapier3d-compat';

let ready = null;
export function loadPhysics() {
  if (!ready) ready = RAPIER.init().then(() => RAPIER);
  return ready;
}
