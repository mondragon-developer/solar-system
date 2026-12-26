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
  photosphere.add(glowSprite(radius));

  photosphere.onBeforeRender = () => {
    photoMat.uniforms.uTime.value = performance.now() / 1000;
  };

  return photosphere;
}
