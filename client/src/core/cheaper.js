// The same light for less work, on everything that is lit. Three.js works out every light and its
// shadow for every dot, also when that light is off, too far away or behind the surface: the answer
// is then zero. Here those are skipped. Changes three.js's own shader text once, before any
// material is made (gi.js loads this first).
import * as THREE from 'three';

// Fails loudly if a new version of three.js words it differently, instead of quietly doing nothing.
function change(chunk, from, to) {
  const was = THREE.ShaderChunk[chunk], now = was.replace(from, to);
  if (now === was) console.error(`cheaper.js: ${chunk} has changed in three.js, a shortcut is off`);
  THREE.ShaderChunk[chunk] = now;
}

const FACING = '\n\t\tdirectLight.visible = directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0;';
export const LAMP = 'getPointLightInfo( pointLight, geometryPosition, directLight );', TORCH = 'getSpotLightInfo( spotLight, geometryPosition, directLight );';
change('lights_fragment_begin', LAMP, LAMP + FACING);
change('lights_fragment_begin', TORCH, TORCH + FACING);
change('lights_fragment_begin', /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (.*) : 1\.0;/g, 'if ( directLight.visible && receiveShadow ) { directLight.color *= $1; }');
change('lights_fragment_begin', /^(\s*)(RE_Direct\( .*;)$/gm, '$1if ( directLight.visible ) { $2 }');

// Shadows of the lamps in the room: two looks a little apart instead of five on a ring that took
// a sine, a cosine and a square root each. Each look already blends four dots of the shadow picture.
change('shadowmap_pars_fragment', /vec3 absDir = abs\( bd3D \);[\s\S]*?shadow \*= 0\.2;/, `
			vec3 aside = vec3( interleavedGradientNoise( gl_FragCoord.xy ), interleavedGradientNoise( gl_FragCoord.yx + 17.0 ), interleavedGradientNoise( gl_FragCoord.xy + 41.0 ) ) * 1.4 - 0.7;
			vec3 one = bd3D + aside * texelSize, two = bd3D - aside * texelSize, a1 = abs( one ), a2 = abs( two );
			shadow = 0.5 * ( texture( shadowMap, vec4( one, depthA + depthB / max( max( a1.x, a1.y ), a1.z ) ) ) + texture( shadowMap, vec4( two, depthA + depthB / max( max( a2.x, a2.y ), a2.z ) ) ) );`);
