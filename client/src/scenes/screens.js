// Glass that glows: the arcade's games, and the theatre's televisions, which hiss before
// something comes out of them. And the arcade's band: the ones that really are only machines.
import * as THREE from 'three';
import { createMonster } from './monsters.js';

const CELL = 128, ACROSS = 4, DOWN = 2, STATIC = 9;
let sheet = null;
// Eight pictures: the games, waiting for somebody to play them.
function pictures() {
  if (sheet) return sheet;
  const c = document.createElement('canvas'); c.width = CELL * ACROSS; c.height = CELL * DOWN; const g = c.getContext('2d');
  const text = (t, y, size, color) => { g.fillStyle = color; g.font = `${size}px "Jersey 10", monospace`; g.textAlign = 'center'; g.fillText(t, CELL / 2, y); }, dot = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const bear = (x, y, k, color) => { for (const [a, b, w, h] of [[1, 0, 2, 2], [6, 0, 2, 2], [1, 1, 7, 6], [2, 7, 5, 4]]) dot(x + a * k, y + b * k, w * k, h * k, color); dot(x + 2.6 * k, y + 3 * k, k, k, '#120810'); dot(x + 5.4 * k, y + 3 * k, k, k, '#120810'); dot(x + 2 * k, y + 5 * k, 5 * k, k * 0.9, '#e8dcc0'); };
  [
    () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) dot(14 + i * 18, 18 + r * 16, 10, 8, ['#e05a7a', '#e0a040', '#6a90e0'][r]); dot(56, 106, 16, 8, '#c8c0d8'); dot(63, 60, 3, 14, '#ffd070'); },
    () => { text('HIGH SCORES', 22, 20, '#f0b050'); ['AAA 9990', 'YOU 9120', 'YOU 8800', 'YOU 0'].forEach((t, i) => text(t, 48 + i * 19, 18, ['#e08090', '#8aa8e8', '#8aa8e8', '#6a70a0'][i])); },
    () => { bear(38, 18, 6, '#b06a34'); text('PLAY WITH ME', 112, 20, '#f0b050'); }, () => { text('INSERT', 52, 30, '#e8a040'); text('COIN', 82, 30, '#e8a040'); },
    () => { g.strokeStyle = '#5a78d8'; g.lineWidth = 5; g.strokeRect(12, 12, 104, 104); g.strokeRect(34, 34, 60, 24); g.strokeRect(34, 72, 60, 24); for (let i = 0; i < 9; i++) dot(24 + i * 10, 64, 3, 3, '#e8c890'); dot(22, 60, 10, 10, '#e0a040'); },
    () => { for (let i = 0; i < 12; i++) dot(0, i * 11, CELL, 5, ['#402c58', '#6a3450', '#2c3c60'][i % 3]); text('GAME OVER', 70, 24, '#e86070'); },
    () => { g.strokeStyle = '#8c6ad0'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(64, 50); g.lineTo(i * 32 - 64, 128); g.stroke(); dot(0, 54 + i * i, CELL, 2, '#8c6ad0'); } dot(48, 98, 32, 12, '#d04858'); },
    () => { bear(20, 4, 10, '#7c3c28'); }, // only his face, and close
  ].forEach((draw, i) => { g.save(); g.translate((i % ACROSS) * CELL, Math.floor(i / ACROSS) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); dot(0, 0, CELL, CELL, '#140c1c'); draw(); g.restore(); });
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; return sheet;
}

export function createScreens(level, scene, preset) {
  const list = level.screens || [], figures = level.figures || [];
  if (!list.length && !figures.length) return null;
  const uTime = { value: 0 }; let mesh = null, state = null, glow = null, time = 0, odd = -1, until = 0;
  if (list.length) {
    const plane = new THREE.PlaneGeometry(1, 1); state = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); state.setUsage(THREE.DynamicDrawUsage); plane.setAttribute('aShow', state); // picture, how bright, its own number
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff }), tPictures = { value: pictures() };
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime, tPictures });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aShow; varying vec3 vShow; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShow = aShow; vAt = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShow; varying vec2 vAt; uniform float uTime; uniform sampler2D tPictures; float speck( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }')
        .replace('#include <color_fragment>', `vec2 at = vAt; vec3 shown; float tick = floor( uTime * 18.0 );
          float slip = step( 0.985, speck( vec2( floor( uTime * 7.0 ), vShow.z ) ) ); at.x = fract( at.x + slip * 0.2 * sin( at.y * 30.0 ) );
          if ( vShow.x < 8.5 ) { vec2 cell = vec2( mod( vShow.x, 4.0 ), 1.0 - floor( vShow.x / 4.0 ) ); shown = texture2D( tPictures, ( cell + clamp( at, 0.01, 0.99 ) ) / vec2( 4.0, 2.0 ) ).rgb; }
          else { float n = speck( floor( at * vec2( 96.0, 72.0 ) ) + tick * 1.7 + vShow.z ), roll = smoothstep( 0.0, 0.12, abs( fract( at.y - uTime * 0.23 + vShow.z ) - 0.5 ) ); shown = vec3( 0.62, 0.7, 0.78 ) * n * n * ( 0.55 + 0.45 * roll ); }
          vec2 edge = abs( vAt - 0.5 ) * 2.0; float glass = 1.0 - pow( max( edge.x, edge.y ), 9.0 ) * 0.85;
          diffuseColor.rgb = shown * vShow.y * glass * ( 0.86 + 0.14 * sin( vAt.y * 260.0 ) ) + 0.006;`);
    };
    mesh = new THREE.InstancedMesh(plane, material, list.length); mesh.name = 'screens'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    list.forEach((s, i) => { q.setFromAxisAngle(up, Math.atan2(s.face[0], s.face[1])); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...s.pos), q, new THREE.Vector3(s.wide, s.high, 1))); });
    scene.add(mesh);
    if (list.some((s) => s.set)) { glow = new THREE.PointLight(0xa8c4e0, 0, 9, 1.6); scene.add(glow); }
  }
  // Standing just like he does.
  const band = figures.map((f, i) => { const one = createMonster('mascot', preset); one.f = { kind: 'mascot', x: f.pos[0], y: f.pos[1], z: f.pos[2], yaw: f.yaw + ((i * 0.37) % 0.3) - 0.15, state: 'roam', speed: 0, frozen: true, puppet: i + 1 }; one.room = f.room; one.root.visible = false; scene.add(one.root); return one; });

  return {
    warm() { for (const b of band) b.root.visible = true; return () => { for (const b of band) b.root.visible = false; }; },
    // One of them does something by itself for a while: a game shows only his face, a set finds a picture.
    wake(i, secs) { odd = i; until = time + secs; },
    // monsters: all of them, also the one that is nowhere but in a set.
    update(dt, seen, monsters) {
      time += dt; uTime.value = time % 600;
      for (const b of band) { b.root.visible = seen.has(b.room); if (b.root.visible || !b.posed) b.posed = b.update(b.f, dt); }
      if (!mesh) return;
      const her = monsters.find((m) => (m.state === 'tune' || m.state === 'emerge') && m.kind !== 'clown'), at = her && list.reduce((a, s) => (s.set && (!a || Math.hypot(s.pos[0] - her.x, s.pos[2] - her.z) < Math.hypot(a.pos[0] - her.x, a.pos[2] - her.z)) ? s : a), null);
      list.forEach((s, i) => {
        const own = (i * 0.618) % 1;
        if (i === odd && time < until) { const on = Math.sin(time * 37) * Math.sin(time * 5.3) > -0.4; state.setXYZ(i, s.set || level.site !== 'arcade' ? STATIC : 7, on ? 1.6 : 0.1, own * 40); return; }
        if (!s.set && level.site === 'arcade') state.setXYZ(i, Math.floor(((i * 7) % 8) + (own > 0.7 ? Math.floor(time / 5 + own * 9) : 0)) % 8, Math.sin(time * 9 + i * 5) > 0.97 ? 0.35 : 1.15, own * 40);
        else { const hiss = s === at, ship = level.site === 'ship'; state.setXYZ(i, STATIC, hiss ? 1.6 + Math.sin(time * 31) * 0.5 : own < (ship ? 0.6 : 0.25) ? (ship ? 0.4 : 0.22) : 0.025, own * 40); }
      });
      state.needsUpdate = true;
      if (glow) { glow.intensity = at ? 7 + Math.sin(time * 47) * Math.sin(time * 13) * 4 : 0; if (at) glow.position.set(at.pos[0] + at.face[0] * 0.5, at.pos[1] + 0.1, at.pos[2] + at.face[1] * 0.5); }
    },
    dispose() { for (const b of band) b.dispose(); },
  };
}
