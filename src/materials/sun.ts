/**
 * A realistic, zoomable Sun.
 *
 * Three layers, all self-animating:
 *  1. Photosphere — the real SDO-derived surface map (Solar System Scope, CC BY
 *     4.0), brought to life with a slow convective shimmer, limb darkening and a
 *     reddish chromospheric rim.
 *  2. Corona — an additive outer shell of animated streamers that brightens at
 *     the limb, visible when you fly close.
 *  3. Glow — a soft additive halo so the Sun still reads as a brilliant point
 *     from across the system.
 *
 * `createSun(radius)` returns the photosphere mesh (with the corona and glow as
 * children, so they scale with it). Time is advanced in onBeforeRender, so no
 * wiring into the main loop is needed.
 */
import * as THREE from 'three';
import { NOISE_GLSL } from '../scene/shaders';

const SUN_TEXTURE_URL = '/assets/textures/sun.jpg';

const VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;
varying vec3 vDir, vNormalW, vPosW;
void main(){
  vUv = uv;
  vDir = normalize(position);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}`;

const PHOTOSPHERE_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uTex;
uniform float uTime;
varying vec2 vUv;
varying vec3 vDir, vNormalW, vPosW;
${NOISE_GLSL}
void main(){
  #include <logdepthbuf_fragment>
  // real solar surface (sRGB jpg -> linear)
  vec3 base = pow(texture2D(uTex, vUv).rgb, vec3(2.2));
  // slow convective flow brings the granulation to life
  float t = uTime * 0.04;
  float flow = fbm(vDir * 9.0 + vec3(0.0, t, t * 0.5));
  float fine = fbm(vDir * 26.0 - vec3(t * 1.7));
  vec3 col = base * (1.0 + 0.18 * flow + 0.10 * fine);
  col += vec3(1.0, 0.72, 0.32) * max(fine, 0.0) * 0.14;   // bright granule cores
  // limb darkening
  vec3 V = normalize(cameraPosition - vPosW);
  float mu = max(dot(normalize(vNormalW), V), 0.0);
  col *= 0.55 + 0.45 * pow(mu, 0.55);
  // chromospheric limb emission
  col += vec3(1.0, 0.33, 0.07) * pow(1.0 - mu, 3.5) * 1.0;
  col *= 1.3;                                              // stellar brightness
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;

// Prominences / coronal loops: flame-like plasma tongues at the limb. Additive,
// so it only adds light (never occludes the scene behind it). The motion is a
// continuous noise drift plus a periodic "breathing" flare, so it loops with no
// visible start or end. Deliberately no ACES tone mapping here — that desaturates
// emissive glows toward grey; we keep the plasma saturated and sRGB-encode only.
const CORONA_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTime;
varying vec3 vDir, vNormalW, vPosW;
${NOISE_GLSL}
void main(){
  #include <logdepthbuf_fragment>
  vec3 V = normalize(cameraPosition - vPosW);
  float mu = max(dot(normalize(vNormalW), V), 0.0);
  float rim = pow(1.0 - mu, 2.0);                 // concentrate at the limb
  float t = uTime * 0.06;
  // domain-warped plasma: arcs and tongues of flame
  vec3 q = vDir * 4.0;
  float warp = fbm(q + vec3(0.0, t, 0.0));
  float plasma = fbm(q * 2.1 + warp * 1.7 + vec3(t * 0.5, 0.0, t * 0.3));
  float tongues = smoothstep(-0.05, 0.55, plasma);
  // slow breathing flares — periodic, so the loop never shows a seam
  float flare = 0.5 + 0.5 * sin(uTime * 0.45 + warp * 6.2831);
  float a = rim * tongues * (0.55 + 0.9 * flare);
  if (a < 0.008) discard;
  // red tips -> orange body -> white-hot flare cores
  vec3 col = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.58, 0.18), tongues);
  col = mix(col, vec3(1.0, 0.95, 0.78), smoothstep(0.65, 1.0, tongues * flare));
  col *= 2.1;
  gl_FragColor = vec4(col * a, a);
  #include <encodings_fragment>
}`;

function glowSprite(radius: number): THREE.Sprite {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255,248,225,0.9)');
  g.addColorStop(0.1, 'rgba(255,214,130,0.6)');
  g.addColorStop(0.32, 'rgba(255,150,60,0.22)');
  g.addColorStop(0.65, 'rgba(255,110,40,0.06)');
  g.addColorStop(1.0, 'rgba(255,100,30,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sprite.scale.setScalar(5 * radius);
  return sprite;
}

export function createSun(radius: number): THREE.Mesh {
  const tex = new THREE.TextureLoader().load(SUN_TEXTURE_URL);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;

  const photoMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex }, uTime: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: PHOTOSPHERE_FRAG,
  });
  const photosphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), photoMat);

  // prominence / coronal-loop shell, hugging the limb
  const coronaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: CORONA_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const corona = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.22, 96, 64), coronaMat);
  photosphere.add(corona);
  photosphere.add(glowSprite(radius));

  photosphere.onBeforeRender = () => {
    const t = performance.now() / 1000;
    photoMat.uniforms.uTime.value = t;
    coronaMat.uniforms.uTime.value = t;
  };

  return photosphere;
}
