// Inside a vent: you crawl through a square tunnel of sheet steel with your suit lamp on. One small shader
// works out the four walls, their seams and rivets, the dents, the rust and the dust. And now and then,
// further on, where the light ends, two eyes.
const VERTEX = 'attribute vec2 at; void main() { gl_Position = vec4( at, 0.0, 1.0 ); }';
const FRAGMENT = `precision highp float; uniform vec2 size; uniform float gone, warned, time;
float hash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float noise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + 1.0 ), f.x ), f.y ); }
float cloud( vec2 p ) { return noise( p ) * 0.55 + noise( p * 2.3 + 7.0 ) * 0.3 + noise( p * 5.1 ) * 0.15; }
const vec2 HALF = vec2( 0.62, 0.42 ); const float SHEET = 1.25;
// How high the metal stands at a place on a wall. w.x: along the tunnel, w.y: across (-1 to 1), w.z: which wall.
float relief( vec3 w ) {
  float s = abs( fract( w.x / SHEET ) - 0.5 ) * SHEET, sheet = floor( w.x / SHEET ) + w.z * 17.0, seam = smoothstep( 0.075, 0.055, SHEET * 0.5 - s ) , cross_ = abs( abs( w.y ) - ( 0.5 - s / SHEET ) * 2.0 );
  float bolts = 0.0; vec2 r = vec2( SHEET * 0.5 - s - 0.045, ( fract( w.y * 2.5 ) - 0.5 ) / 2.5 * 0.55 ); bolts = smoothstep( 0.019, 0.011, length( r ) );
  return seam * 0.014 + bolts * 0.013 - smoothstep( 0.05, 0.0, cross_ ) * 0.004 + ( cloud( w.xy * vec2( 1.7, 2.1 ) + sheet * 3.1 ) - 0.5 ) * 0.055 + noise( w.xy * vec2( 60.0, 5.0 ) ) * 0.0012;
}
void main() {
  vec2 uv = ( gl_FragCoord.xy - 0.5 * size ) / size.y; float beat = gone * 2.4;
  uv.x += sin( beat ) * 0.018; float roll = sin( beat ) * 0.028; uv = mat2( cos( roll ), sin( roll ), -sin( roll ), cos( roll ) ) * uv;
  vec3 eye = vec3( sin( beat ) * 0.045, -0.06 + abs( cos( beat ) ) * 0.035, 0.0 ), ray = normalize( vec3( uv * 1.35, 1.0 ) );
  vec2 side = ( sign( ray.xy ) * HALF - eye.xy ) / ( ray.xy + step( abs( ray.xy ), vec2( 1e-5 ) ) * 1e-5 ); float far = min( side.x, side.y ); bool wall = side.x < side.y; vec3 hit = eye + ray * far;
  float z = hit.z + gone; vec3 on = wall ? vec3( z, hit.y / HALF.y, ray.x > 0.0 ? 1.0 : 2.0 ) : vec3( z, hit.x / HALF.x, ray.y > 0.0 ? 3.0 : 4.0 );
  vec2 e = vec2( 0.004 + far * 0.0016, 0.0 ); float k = wall ? HALF.y : HALF.x, h = relief( on ), dz = ( relief( on + e.xyy ) - h ) / e.x, dc = ( relief( on + e.yxy / k ) - h ) / e.x;
  vec3 out_ = wall ? vec3( -sign( ray.x ), 0, 0 ) : vec3( 0, -sign( ray.y ), 0 ), along = wall ? vec3( 0, 1, 0 ) : vec3( 1, 0, 0 ), n = normalize( out_ - vec3( 0, 0, 1 ) * dz - along * dc );
  vec3 lamp = eye + vec3( 0.12, 0.2, -0.1 ), l = lamp - hit; float d = length( l ); l /= d;
  float spot = smoothstep( 0.72, 0.1, length( uv - vec2( 0.03, -0.02 ) ) ) * 0.85 + 0.15, lit = max( 0.0, dot( n, l ) ) * spot * 2.7 / ( 0.35 + d * d * 0.75 ), shine = pow( max( 0.0, dot( reflect( -l, n ), -ray ) ), 22.0 ) * spot * 1.1 / ( 0.4 + d * 0.8 );
  float old = cloud( on.xy * vec2( 1.1, 1.6 ) + on.z * 9.0 ), nearSeam = smoothstep( 0.3, 0.0, SHEET * 0.5 - abs( fract( z / SHEET ) - 0.5 ) * SHEET ), rust = smoothstep( 0.5, 0.72, old + nearSeam * 0.16 ), corner = smoothstep( 0.0, 0.32, 1.0 - abs( on.y ) );
  vec3 metal = mix( vec3( 0.47, 0.52, 0.54 ), vec3( 0.36, 0.2, 0.11 ), rust ) * ( 0.75 + 0.5 * noise( on.xy * vec2( 5.0, 70.0 ) ) ); if ( on.z > 3.5 ) metal = mix( metal, vec3( 0.3, 0.27, 0.22 ), 0.55 * cloud( on.xy * 6.0 ) + 0.15 ); // dust on the floor of it
  float pencil = smoothstep( 0.35, 0.65, noise( vec2( ( gl_FragCoord.x + gl_FragCoord.y * 0.8 ) * 0.42, ( gl_FragCoord.x - gl_FragCoord.y ) * 0.02 ) ) ); // the pencil, in the shadows
  vec3 c = metal * lit * ( 0.45 + 0.55 * corner ) + vec3( 0.75, 0.8, 0.78 ) * shine * ( 1.0 - rust ) * 0.55; float dark = 1.0 - smoothstep( 0.0, 0.4, dot( c, vec3( 0.333 ) ) ); c *= 1.0 - pencil * dark * 0.45;
  c += vec3( 0.5, 0.47, 0.4 ) * step( 0.9965, noise( uv * 90.0 + vec2( time * 0.7, gone * 3.0 ) ) ) * 0.25 * spot; // motes
  c *= exp( -far * 0.2 );
  if ( warned > 0.0 ) { float g = min( 1.0, warned / 1.1 ); g *= g; for ( int i = 0; i < 2; i++ ) { vec2 p = uv - vec2( ( i == 0 ? -1.0 : 1.0 ) * ( 0.014 + g * 0.115 ), 0.015 ); p.y /= sin( warned * 7.0 ) > 0.96 ? 0.12 : 0.66; float r = 0.006 + g * 0.042, in_ = smoothstep( r, r * 0.82, length( p ) ); c += vec3( 0.55, 0.42, 0.2 ) * exp( -length( p ) / ( r * 1.4 ) ) * 0.5; c = mix( c, vec3( 0.95, 0.88, 0.66 ) * ( 0.55 + 0.45 * noise( p * 160.0 ) ), in_ ); c *= 1.0 - in_ * smoothstep( r * 0.24, r * 0.16, abs( p.x ) ) * 0.97; } }
  gl_FragColor = vec4( pow( c, vec3( 0.72 ) ), 1.0 );
}`;

export function createDuct(canvas) {
  canvas.width = 960; canvas.height = 540; let gone = 0, warned = 0, time = 0, gl = null, u = null;
  function start() { // once, behind the loading screen of a place with vents in it
    gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return; const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('duct:', gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
    gl.linkProgram(program); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); u = Object.fromEntries(['size', 'gone', 'warned', 'time'].map((k) => [k, gl.getUniformLocation(program, k)])); gl.viewport(0, 0, canvas.width, canvas.height); draw();
  }
  const draw = () => { gl.uniform2f(u.size, canvas.width, canvas.height); gl.uniform1f(u.gone, gone % 1000); gl.uniform1f(u.warned, warned); gl.uniform1f(u.time, time % 100); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; });
  return {
    warm() { if (!gl) start(); },
    // d: your crawl (p.dig), or null when you are out. seen: 0..1 how far in you are.
    update(dt, d, seen) {
      canvas.hidden = !seen; canvas.style.opacity = seen; if (!d) { warned = 0; return; }
      gone += dt * 1.9; time += dt; warned = d.warn ? warned + dt : 0; if (!gl) start(); if (gl) draw();
    },
  };
}
