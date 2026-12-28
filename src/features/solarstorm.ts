/**
 * Solar storm — space weather from flare to aurora.
 *
 * A cinematic in five beats, launched from the Sun: a churning active region
 * brightens, a solar flare erupts in a white X-class flash, a coronal mass
 * ejection balloons off the surface, the plasma cloud crosses 150 million km,
 * and it slams into Earth's magnetosphere, lighting the poles with aurora.
 *
 * Two WebGL scenes (Sun close-up and Earth) with a crossfade on the journey.
 * Pure overlay — reads only window.HELIOS_APP. Bilingual.
 */
// @ts-nocheck
import * as THREE from 'three';
import { createSun } from '../materials/sun';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

let running = false;
let autoOffered = false;

const T = {
  watch: () => (isES() ? 'TORMENTA SOLAR' : 'SOLAR STORM'),
};

export function initSolarStorm(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initSolarStorm, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'storm-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="stormb-ico">🌩</span><span class="stormb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isSun = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'sol');
  };
  const refresh = () => {
    btn.querySelector('.stormb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isSun() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isSun() && !running && !autoOffered) {
      autoOffered = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

export function openSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('storm-btn')?.classList.remove('show');
  const es = isES();

  const beats = es
    ? [
        { t: 'REGIÓN ACTIVA', s: 'campos magnéticos retorcidos se tensan' },
        { t: 'FULGURACIÓN SOLAR · CLASE X', s: 'una explosión más brillante que mil millones de bombas' },
        { t: 'EYECCIÓN DE MASA CORONAL', s: 'mil millones de toneladas de plasma salen disparadas' },
        { t: 'VIAJE · 150 000 000 km', s: 'la nube cruza el espacio en ~2 días' },
        { t: 'AURORA', s: 'el escudo magnético de la Tierra enciende los polos' },
      ]
    : [
        { t: 'ACTIVE REGION', s: 'twisted magnetic fields wind tight' },
        { t: 'SOLAR FLARE · X-CLASS', s: 'a blast brighter than a billion bombs' },
        { t: 'CORONAL MASS EJECTION', s: 'a billion tons of plasma hurled outward' },
        { t: 'JOURNEY · 150 000 000 km', s: 'the cloud crosses space in ~2 days' },
        { t: 'AURORA', s: 'Earth’s magnetic shield lights up the poles' },
      ];

  const root = document.createElement('div');
  root.id = 'storm-overlay';
  root.innerHTML = `
    <canvas class="storm-canvas"></canvas>
    <div class="storm-hud"><div class="storm-beat"></div><div class="storm-sub"></div></div>
    <div class="storm-result"><h3>${es ? 'EL CLIMA ESPACIAL' : 'SPACE WEATHER'}</h3>
      <p>${es
        ? 'Las tormentas solares son reales y constantes. Las más fuertes pueden tumbar redes eléctricas y satélites — en 1859, el evento Carrington incendió telégrafos y pintó auroras hasta el Caribe. Hoy las vigilamos día y noche: unas horas de aviso pueden salvar la red eléctrica de un continente.'
        : 'Solar storms are real and constant. The strongest can knock out power grids and satellites — in 1859 the Carrington Event set telegraph lines on fire and painted auroras as far as the Caribbean. We now watch the Sun around the clock: a few hours of warning can save a continent’s power grid.'}</p></div>
    <div class="storm-titlecard"><h2>${es ? 'TORMENTA SOLAR' : 'SOLAR STORM'}</h2><p>${es ? 'del Sol a las auroras de la Tierra' : 'from the Sun to Earth’s auroras'}</p></div>
    <button class="storm-skip" type="button">${es ? 'Saltar' : 'Skip'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.storm-canvas') as HTMLCanvasElement;
  const beatEl = root.querySelector('.storm-beat') as HTMLElement;
  const subEl = root.querySelector('.storm-sub') as HTMLElement;
  const skipBtn = root.querySelector('.storm-skip') as HTMLButtonElement;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.autoClear = false;

  const SUN = buildSun();
  const EARTH = buildEarth();

  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    SUN.camera.aspect = w / h; SUN.camera.updateProjectionMatrix();
    EARTH.camera.aspect = w / h; EARTH.camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.storm-titlecard')!.classList.add('fade'), 2600);

  const DURATION = 20;
  const start = performance.now();
  let raf = 0;
  let lastBeat = -1;
  let done = false;

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);

    // beat index by progress
    let beat = 0;
    if (p < 0.22) beat = 0;
    else if (p < 0.4) beat = 1;
    else if (p < 0.6) beat = 2;
    else if (p < 0.78) beat = 3;
    else beat = 4;
    if (beat !== lastBeat) {
      lastBeat = beat;
      beatEl.textContent = beats[beat].t;
      subEl.textContent = beats[beat].s;
    }

    // crossfade sun -> earth around p=0.70..0.80
    const earthMix = Math.max(0, Math.min(1, (p - 0.7) / 0.1));

    renderer.clear();
    if (earthMix < 1) {
      SUN.update(p, t);
      renderer.render(SUN.scene, SUN.camera);
    }
    if (earthMix > 0) {
      EARTH.update(p, t, earthMix);
      renderer.render(EARTH.scene, EARTH.camera);
    }

    if (p >= 1 && !done) {
      done = true;
      root.classList.add('show-result');
      setTimeout(() => (skipBtn.textContent = `${es ? 'Cerrar' : 'Close'} ✕`), 300);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      SUN.dispose(); EARTH.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'sol')
        document.getElementById('storm-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

/* ---------------- SUN SCENE ---------------- */
function buildSun() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060206);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 600);
  camera.position.set(0, 0, 30);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 1));

  // The SAME real photosphere + corona as the main scene (real SDO sun.jpg,
  // convective shimmer, limb darkening, animated prominences) — consistent look.
  const sun = createSun(10);
  scene.add(sun);
  sun.children.forEach((ch: any) => { if (ch.isSprite) ch.scale.multiplyScalar(0.5); });

  // active-region glow that swells during the build-up (brightens the flare site)
  const arGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  arGlow.position.set(4.5, 2.6, 7.6); arGlow.scale.setScalar(5); scene.add(arGlow);

  // active-region / flare flash (additive sprite anchored on the limb toward camera)
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.position.set(4.5, 2.6, 7.5);
  flash.scale.setScalar(10);
  scene.add(flash);

  // coronal loop (arc) at the active region
  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.18, 12, 48, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  loop.position.set(4.5, 2.6, 6.8);
  loop.rotation.z = -0.5;
  scene.add(loop);

  // CME shell — expanding additive cloud launched toward camera
  const cme = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uT: { value: 0 }, uA: { value: 0 } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;uniform float uT,uA;void main(){float e=pow(1.-abs(vN.z),1.4);float n=0.6+0.4*sin(vN.x*14.+uT*3.)*sin(vN.y*12.-uT*2.);gl_FragColor=vec4(1.0,0.55,0.75,e*n*uA);}',
    })
  );
  cme.visible = false;
  scene.add(cme);

  const update = (p: number, t: number) => {
    sun.rotation.y = t * 0.03; // photosphere self-animates via onBeforeRender
    // active region brightens p .1->.3, swelling the glow at the flare site
    const ar = Math.max(0, Math.min(1, (p - 0.12) / 0.14));

    // flare flash p .28->.42 (sharp peak)
    const fl = p > 0.26 && p < 0.44 ? Math.sin(((p - 0.26) / 0.18) * Math.PI) : 0;
    (flash.material as any).opacity = fl * 1.6;
    (arGlow.material as any).opacity = Math.max(ar * 0.6, fl * 0.9);
    arGlow.scale.setScalar(5 + ar * 3 + fl * 6);
    (loop.material as any).opacity = Math.max(0, Math.min(1, (p - 0.24) / 0.1)) * (1 - Math.max(0, (p - 0.5) / 0.15)) * 0.9;

    // CME launch p .44 -> .72, expands toward camera and fades
    if (p > 0.42) {
      cme.visible = true;
      const cp = Math.min(1, (p - 0.42) / 0.3);
      const sc = 1.5 + cp * 16;
      cme.scale.set(sc, sc, sc * 0.8);
      cme.position.set(2.0 + cp * 5, 1.2 + cp * 3, 6 + cp * 16); // toward camera
      (cme.material as any).uniforms.uT.value = t;
      (cme.material as any).uniforms.uA.value = Math.sin(cp * Math.PI) * 0.9;
    } else cme.visible = false;

    // slow zoom toward the active region during buildup
    const z = 30 - Math.max(0, Math.min(1, (p) / 0.42)) * 8;
    camera.position.set(0, 0, z);
    camera.lookAt(1.5, 1.0, 0);
  };

  const dispose = () => disposeScene(scene);
  return { scene, camera, update, dispose };
}

/* ---------------- EARTH SCENE ---------------- */
function buildEarth() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 600);
  camera.position.set(0, 3, 26);
  camera.lookAt(0, 0, 0);

  // stars
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) { sp[i * 3] = (Math.random() - 0.5) * 300; sp[i * 3 + 1] = (Math.random() - 0.5) * 220; sp[i * 3 + 2] = -40 - Math.random() * 120; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.85 })));

  scene.add(new THREE.AmbientLight(0x2a3250, 0.5));
  const sunlight = new THREE.DirectionalLight(0xffffff, 1.6);
  sunlight.position.set(-6, 2, 6);
  scene.add(sunlight);

  const eTex = new THREE.TextureLoader().load('/assets/textures/earth_day.jpg');
  eTex.encoding = THREE.sRGBEncoding;
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 64, 48),
    new THREE.MeshStandardMaterial({ map: eTex, roughness: 0.92, metalness: 0, emissive: 0x0a1424, emissiveIntensity: 0.35 })
  );
  scene.add(earth);

  // atmosphere rim
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: {}, vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;void main(){float e=pow(1.-abs(vN.z),3.0);gl_FragColor=vec4(0.3,0.55,1.0,e*0.8);}',
    })
  );
  atmo.scale.setScalar(1.08);
  scene.add(atmo);

  // bow shock — the glow where the solar wind piles up against the magnetosphere
  // on the Sun-facing (-X) side; brightens as the storm hits.
  const bowMat = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.FrontSide, depthWrite: false,
    uniforms: { uT: { value: 0 }, uI: { value: 0 } },
    vertexShader: 'varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;varying vec3 vN;uniform float uT,uI;
      void main(){ vec3 pn=normalize(vP);
        float day=smoothstep(-0.25,0.7,-pn.x);
        float rim=pow(max(1.-abs(vN.z),0.0),1.6);
        float ripple=0.65+0.35*sin(pn.y*16.+pn.z*16.-uT*5.0);
        float a=day*rim*ripple*uI*1.9;
        vec3 col=mix(vec3(0.55,0.85,1.0), vec3(1.0,0.95,0.9), day*0.5);
        gl_FragColor=vec4(col, a); }`,
  });
  const bow = new THREE.Mesh(new THREE.SphereGeometry(6.7, 48, 32), bowMat);
  scene.add(bow);

  // magnetosphere field lines (compressed on the sun side, -X)
  const field = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pts = [];
    for (let j = 0; j <= 40; j++) {
      const u = j / 40;
      const lat = (u - 0.5) * Math.PI; // pole to pole
      const rr = 5.6 + Math.sin(u * Math.PI) * (6.5 + 3 * Math.cos(a));
      const x = -Math.cos(lat) * rr * 0.6;
      const y = Math.sin(lat) * 7.0;
      const z = Math.cos(lat) * rr * Math.sin(a) * 0.5;
      pts.push(new THREE.Vector3(x + Math.cos(a) * 0.5, y, z));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x5fa0ff, transparent: true, opacity: 0.0 })
    );
    field.add(line);
  }
  scene.add(field);

  // incoming solar wind / CME plasma: fine fast streaks flowing from the Sun side
  // (-X) that bow around the magnetosphere instead of hitting Earth — a real
  // solar-wind look, not round dots.
  const M = 900;
  const streakLen = 3.2;
  const streamGeo = new THREE.BufferGeometry();
  const segPos = new Float32Array(M * 2 * 3);
  const segCol = new Float32Array(M * 2 * 3);
  const heads: any[] = [];
  for (let i = 0; i < M; i++) {
    const ang = Math.random() * Math.PI * 2;
    const baseR = 0.4 + Math.random() * 17;
    heads.push({ x: -36 - Math.random() * 46, ang, baseR, spd: 0.7 + Math.random() * 0.6 });
  }
  streamGeo.setAttribute('position', new THREE.BufferAttribute(segPos, 3));
  streamGeo.setAttribute('color', new THREE.BufferAttribute(segCol, 3));
  const stream = new THREE.LineSegments(streamGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(stream);

  // aurora rings at the poles
  const auroras = [];
  for (const sgn of [1, -1]) {
    const au = new THREE.Mesh(
      new THREE.TorusGeometry(1.7, 0.9, 16, 60),
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uA: { value: 0 } },
        vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 vU;uniform float uT,uA;void main(){float curt=0.5+0.5*sin(vU.x*60.+uT*4.0);float band=smoothstep(0.2,0.5,vU.y)*smoothstep(0.8,0.5,vU.y);vec3 c=mix(vec3(0.1,1.0,0.5),vec3(0.6,0.2,1.0),vU.y);gl_FragColor=vec4(c,band*curt*uA);}',
      })
    );
    au.position.y = sgn * 4.4;
    au.rotation.x = Math.PI / 2;
    au.scale.set(1.4, 1.4, 1.4);
    scene.add(au);
    auroras.push(au);
  }

  const update = (p: number, t: number, mix: number) => {
    earth.rotation.y = t * 0.12;
    // field lines appear as earth scene comes in
    field.children.forEach((l: any, i: number) => { l.material.opacity = 0.28 * mix; });
    // CME stream sweeps in p .72 -> .9, deflecting around the magnetosphere
    const cp = Math.max(0, Math.min(1, (p - 0.72) / 0.18));
    (stream.material as any).opacity = Math.sin(cp * Math.PI) * 0.95 * mix;
    const spd = 0.9 + cp * 1.4;
    for (let i = 0; i < M; i++) {
      const h = heads[i];
      h.x += h.spd * spd;
      if (h.x > 12) h.x = -40 - Math.random() * 30; // recycle far on the Sun side
      // bow-shock deflection: streaks that would hit Earth bow outward near the dayside
      const near = Math.max(0, 1 - Math.abs(h.x) / 11);
      let r = h.baseR;
      if (r < 7.2) r += near * (7.2 - r) * 1.15;
      const y = Math.sin(h.ang) * r, z = Math.cos(h.ang) * r;
      const b = i * 6;
      // head (bright pale-blue plasma) -> tail (faint pink), trailing in -X
      segPos[b] = h.x; segPos[b + 1] = y; segPos[b + 2] = z;
      segPos[b + 3] = h.x - streakLen; segPos[b + 4] = y; segPos[b + 5] = z;
      segCol[b] = 1.0; segCol[b + 1] = 1.0; segCol[b + 2] = 1.0;
      segCol[b + 3] = 0.55; segCol[b + 4] = 0.3; segCol[b + 5] = 0.6;
    }
    streamGeo.attributes.position.needsUpdate = true;
    streamGeo.attributes.color.needsUpdate = true;
    // bow-shock glow intensifies through the impact
    bowMat.uniforms.uT.value = t;
    bowMat.uniforms.uI.value = Math.sin(cp * Math.PI) * 0.9 * mix;
    // aurora intensifies p .82 -> 1
    const ap = Math.max(0, Math.min(1, (p - 0.8) / 0.2));
    auroras.forEach((a: any) => { a.material.uniforms.uT.value = t; a.material.uniforms.uA.value = ap * mix; });
  };

  const dispose = () => disposeScene(scene);
  return { scene, camera, update, dispose };
}

const SUN_FRAG = `
precision highp float;
varying vec3 vP; varying vec3 vN;
uniform float uT, uFlare;
float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0.,a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.05+vec3(1.3); a*=0.5;} return v; }
void main(){
  vec3 p=normalize(vP);
  float f=fbm(p*3.2+vec3(0.0,0.0,uT*0.25));
  f=f*0.7+fbm(p*7.0-vec3(uT*0.15))*0.3;
  vec3 col=mix(vec3(0.55,0.08,0.0), vec3(1.0,0.55,0.08), smoothstep(0.2,0.7,f));
  col=mix(col, vec3(1.0,0.95,0.7), smoothstep(0.72,0.95,f));
  // active region near (0.45,0.3,1) brightens to white
  float ar=smoothstep(0.55,0.95,dot(p,normalize(vec3(0.45,0.3,1.0))));
  col=mix(col, vec3(1.0,1.0,0.92), ar*uFlare);
  col*=0.55+0.45*max(0.,vN.z);  // limb darkening
  gl_FragColor=vec4(col,1.0);
}
`;

function earthTex(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  const og = g.createLinearGradient(0, 0, 0, 256);
  og.addColorStop(0, '#bfe6f5'); og.addColorStop(0.25, '#245a9e'); og.addColorStop(0.5, '#153f78');
  og.addColorStop(0.75, '#245a9e'); og.addColorStop(1, '#bfe6f5');
  g.fillStyle = og; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 512, y = 36 + Math.random() * 184, r = 10 + Math.random() * 38;
    g.beginPath();
    g.fillStyle = Math.random() < 0.6 ? `rgba(${50 + Math.random() * 40},${110 + Math.random() * 50},${45 + Math.random() * 30},0.9)` : `rgba(${150 + Math.random() * 40},${130 + Math.random() * 40},${80 + Math.random() * 25},0.85)`;
    g.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 0, 512, 18); g.fillRect(0, 238, 512, 18);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
}

function glowTex(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,240,220,0.6)'); grad.addColorStop(1, 'rgba(255,240,220,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 32, 0, 6.28); g.fill();
  return new THREE.CanvasTexture(c);
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((o: any) => {
    o.geometry?.dispose?.();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); });
  });
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #storm-btn{position:fixed;left:50%;bottom:148px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffd0dd;
    background:linear-gradient(180deg,rgba(54,20,34,.92),rgba(28,10,18,.94));
    border:1px solid rgba(240,120,160,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #storm-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #storm-btn:hover{color:#fff;border-color:rgba(255,150,185,.85);}
  #storm-btn .stormb-ico{font-size:15px;}
  #storm-btn.pulse{animation:stormpulse 1.1s ease-in-out infinite;}
  @keyframes stormpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(240,120,160,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(240,120,160,0)}}

  #storm-overlay{position:fixed;inset:0;z-index:201;background:#05030a;opacity:0;transition:opacity .55s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #storm-overlay.visible{opacity:1;}
  #storm-overlay .storm-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}

  #storm-overlay .storm-hud{position:absolute;left:30px;bottom:30px;z-index:3;color:#ffe9f0;text-shadow:0 2px 10px rgba(0,0,0,.9);transition:opacity .5s;}
  #storm-overlay.show-result .storm-hud{opacity:0;}
  #storm-overlay .storm-beat{font-size:23px;font-weight:600;letter-spacing:.1em;}
  #storm-overlay .storm-sub{font-size:13px;opacity:.78;margin-top:6px;}

  #storm-overlay .storm-titlecard{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #storm-overlay .storm-titlecard.fade{opacity:0;}
  #storm-overlay .storm-titlecard h2{font-size:40px;letter-spacing:.2em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #storm-overlay .storm-titlecard p{font-size:13px;letter-spacing:.14em;opacity:.88;margin-top:12px;}

  #storm-overlay .storm-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:720px;margin:0 auto;padding:0 28px;
    text-align:center;color:#fdeef4;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #storm-overlay.show-result .storm-result{opacity:1;transform:translateY(0);}
  #storm-overlay .storm-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.24em;color:#ff9ec0;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #storm-overlay .storm-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}

  #storm-overlay .storm-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffd6e3;cursor:pointer;
    background:rgba(20,8,14,.6);border:1px solid rgba(240,140,175,.4);backdrop-filter:blur(6px);}
  #storm-overlay .storm-skip:hover{color:#fff;border-color:rgba(255,170,200,.8);}
  @media (max-width:640px){#storm-overlay .storm-titlecard h2{font-size:25px}#storm-overlay .storm-beat{font-size:17px}}
  `;
  document.head.appendChild(s);
}
