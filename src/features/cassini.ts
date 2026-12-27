/**
 * Cassini's Grand Finale — the plunge into Saturn (2017).
 *
 * A button appears when Saturn is focused. The overlay runs its own scene:
 * Cassini threads the gap between Saturn and its rings, then dives into the
 * cloud tops and burns up as a meteor — a deliberate end so the probe could
 * never contaminate the ocean moons it discovered. A HUD counts the altitude
 * and the mounting speed. It resolves to the story: after 13 years at Saturn,
 * the spacecraft became part of the planet it had studied.
 *
 * Standalone module like the other mission animations.
 */
// @ts-nocheck
import * as THREE from 'three';

const SATURN_TEX = '/assets/textures/saturn.jpg';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER EL GRAN FINAL DE CASSINI' : "WATCH CASSINI'S GRAND FINALE"),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  alt: () => (isES() ? 'ALTITUD SOBRE LAS NUBES' : 'ALTITUDE ABOVE CLOUDS'),
  speed: () => (isES() ? 'VELOCIDAD' : 'SPEED'),
  title: () => 'CASSINI',
  subtitle: () => (isES() ? 'El Gran Final · 15 de septiembre de 2017' : 'The Grand Finale · 15 September 2017'),
  phases: () => (isES() ? ['ENTRE EL PLANETA Y LOS ANILLOS', 'ENTRADA ATMOSFÉRICA', 'PARTE DE SATURNO'] : ['BETWEEN PLANET AND RINGS', 'ATMOSPHERIC ENTRY', 'PART OF SATURN']),
  resultTitle: () => (isES() ? 'PARTE DE SATURNO' : 'PART OF SATURN'),
  result: () =>
    isES()
      ? 'Tras 13 años orbitando Saturno, a Cassini se le acababa el combustible. Para no contaminar nunca los océanos de Encélado o Titán, se le ordenó zambullirse en el planeta — transmitiendo hasta el último segundo.'
      : 'After 13 years orbiting Saturn, Cassini was running out of fuel. To be sure it could never contaminate the oceans of Enceladus or Titan, it was commanded to dive into the planet — transmitting to the last second.',
  caption: () =>
    isES()
      ? 'Descubrió mares en Titán y géiseres en Encélado. Se convirtió en un meteoro sobre Saturno. NASA/ESA.'
      : 'It found seas on Titan and geysers on Enceladus. It ended as a meteor over Saturn. NASA/ESA.',
};

let running = false;
let autoOffered = false;

export function initCassini(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initCassini, 400);
    return;
  }
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'cassini-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="csb-ico">✦</span><span class="csb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isSaturn = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'saturn');
  };
  const refresh = () => {
    btn.querySelector('.csb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isSaturn() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isSaturn() && !running && !autoOffered) {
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
  document.getElementById('cassini-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'cassini-overlay';
  root.innerHTML = `
    <canvas class="cs-canvas"></canvas>
    <div class="cs-vignette"></div>
    <div class="cs-hud">
      <div class="cs-phase"></div>
      <div class="cs-gauges">
        <div class="cs-gauge"><label>${T.alt()}</label><b class="cs-alt">1,900 km</b></div>
        <div class="cs-gauge"><label>${T.speed()}</label><b class="cs-speed">113,000 km/h</b></div>
      </div>
    </div>
    <div class="cs-result">
      <h3>${T.resultTitle()}</h3>
      <p class="cs-rt">${T.result()}</p>
      <p class="cs-cap">${T.caption()}</p>
    </div>
    <div class="cs-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="cs-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.cs-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.cs-phase') as HTMLElement;
  const altEl = root.querySelector('.cs-alt') as HTMLElement;
  const speedEl = root.querySelector('.cs-speed') as HTMLElement;
  const skipBtn = root.querySelector('.cs-skip') as HTMLButtonElement;

  const S = buildScene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.cs-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 9.0;
  const start = performance.now();
  let raf = 0;
  let done = false;
  const fmt = (km: number) => (km > 0 ? `${Math.round(km).toLocaleString('en-US')} km` : `0 km`);

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = Math.pow(p, 1.4);
    S.update(eased, t);
    renderer.render(S.scene, S.camera);

    const altKm = Math.max(0, 1900 * (1 - eased));
    altEl.textContent = fmt(altKm);
    const sp = Math.round((113000 + 40000 * eased) / 1000) * 1000;
    speedEl.textContent = `${sp.toLocaleString('en-US')} km/h`;
    speedEl.classList.toggle('hot', eased > 0.75);
    const phase = eased < 0.55 ? phases[0] : eased < 0.92 ? phases[1] : phases[2];
    if (phaseEl.textContent !== phase) phaseEl.textContent = phase;

    if (p >= 1 && !done) {
      done = true;
      root.classList.add('show-result');
      setTimeout(() => (skipBtn.textContent = `${T.close()} ✕`), 300);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      S.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'saturn')
        document.getElementById('cassini-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 4000);
  camera.position.set(0, 6, 26);
  camera.lookAt(-4, -2, 0);

  scene.add(new THREE.AmbientLight(0x3a4056, 0.42));
  const sun = new THREE.DirectionalLight(0xffeccd, 1.05);
  sun.position.set(-10, 8, 12);
  scene.add(sun);

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const sN = 1200;
  const sp = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    const r = 500 + Math.random() * 400;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 2 - 1);
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    sp[i * 3 + 2] = r * Math.cos(ph);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.2, sizeAttenuation: false })));

  // ---- Saturn (large, filling the lower-left) ----
  const SR = 17;
  const saturn = new THREE.Mesh(
    new THREE.SphereGeometry(SR, 64, 48),
    new THREE.MeshStandardMaterial({ color: 0xd8c89a, roughness: 1, metalness: 0 })
  );
  saturn.position.set(-8, -9, -26);
  saturn.rotation.z = 0.26;
  scene.add(saturn);
  const saturnTex = new THREE.TextureLoader().load(SATURN_TEX, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    (saturn.material as any).map = tx;
    (saturn.material as any).color.set(0xffffff);
    (saturn.material as any).needsUpdate = true;
  });

  // ---- Rings (flat disc with a banded radial texture) ----
  const ringTex = makeRingTexture();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(SR * 1.2, SR * 2.3, 128),
    new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.95 })
  );
  // orient the ring in Saturn's equatorial plane (match the tilt)
  ring.rotation.x = Math.PI / 2 - 0.35;
  ring.rotation.z = 0.26;
  ring.position.copy(saturn.position);
  scene.add(ring);

  // ---- Cassini spacecraft (bus + big dish + boom) ----
  const cas = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xcabf9f, metalness: 0.5, roughness: 0.5, emissive: 0x24200f });
  const dark = new THREE.MeshStandardMaterial({ color: 0x8a8378, metalness: 0.5, roughness: 0.6, emissive: 0x201c12 });
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.0, 8), body);
  cas.add(bus);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.3), body);
  dish.position.y = 0.8;
  dish.scale.y = 0.5;
  cas.add(dish);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), dark);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-1.3, -0.4, 0);
  cas.add(boom);
  cas.scale.setScalar(0.7);
  cas.position.set(6, 4, 8);
  scene.add(cas);

  // ---- Burn-up meteor trail (appears at atmospheric entry) ----
  const TN = 60;
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 3), 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  scene.add(trail);
  const trailHist: THREE.Vector3[] = [];
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(2);
  scene.add(glow);

  // Cassini path: threads the gap, then curves down into the cloud tops.
  const casPath = (p: number, out: THREE.Vector3) => {
    // from upper-right, sweeping down-left toward Saturn's near limb
    out.set(6 - p * 10, 4 - p * 11, 8 - p * 5);
  };
  const look = new THREE.Vector3();

  const update = (eased: number, t: number) => {
    saturn.rotation.y = t * 0.03;

    casPath(eased, cas.position);
    casPath(Math.min(1, eased + 0.02), look);
    cas.lookAt(look);
    cas.rotation.z += Math.sin(t) * 0.02;

    // atmospheric entry: fade out craft, ignite meteor trail + glow
    const entry = Math.max(0, (eased - 0.58) / 0.42);
    cas.visible = eased < 0.82;
    glow.position.copy(cas.position);
    (glow.material as any).opacity = entry * 0.9;
    glow.scale.setScalar(1.2 + entry * 4);
    trailHist.push(cas.position.clone());
    if (trailHist.length > TN) trailHist.shift();
    const tp = trailGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < TN; i++) {
      const v = trailHist[Math.min(i, trailHist.length - 1)] || cas.position;
      tp[i * 3] = v.x;
      tp[i * 3 + 1] = v.y;
      tp[i * 3 + 2] = v.z;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, trailHist.length);
    (trail.material as any).opacity = entry * 0.8;

    camera.position.set(2 + Math.sin(t * 0.12) * 1.5, 6 - eased * 2, 26 - eased * 4);
    camera.lookAt(cas.position.x * 0.4 - 4, cas.position.y * 0.4 - 2, 0);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    saturnTex?.dispose?.();
    ringTex.dispose();
  };

  return { scene, camera, update, dispose };
}

function makeRingTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 4;
  const g = c.getContext('2d')!;
  for (let x = 0; x < 1024; x++) {
    const tt = x / 1024;
    // banded brightness with a dark Cassini division ~ 0.52
    let b = 0.55 + 0.35 * Math.sin(tt * 60) * Math.sin(tt * 13);
    if (tt > 0.5 && tt < 0.56) b *= 0.25; // Cassini division
    if (tt < 0.08) b *= 0.5;
    const v = Math.max(0, Math.min(1, b));
    const a = tt < 0.04 ? 0 : 0.9;
    g.fillStyle = `rgba(${210 * v + 30},${195 * v + 28},${160 * v + 22},${a})`;
    g.fillRect(x, 0, 1, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.rotation = Math.PI / 2;
  tex.center.set(0.5, 0.5);
  return tex;
}

function dotTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,235,190,1)');
  grad.addColorStop(0.4, 'rgba(255,170,80,0.7)');
  grad.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(32, 32, 32, 0, 6.28);
  g.fill();
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #cassini-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#f0e0b8;
    background:linear-gradient(180deg,rgba(44,38,20,.92),rgba(24,20,10,.94));
    border:1px solid rgba(220,195,130,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #cassini-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #cassini-btn:hover{color:#fff;border-color:rgba(235,215,160,.8);}
  #cassini-btn .csb-ico{font-size:12px;opacity:.9;}
  #cassini-btn.pulse{animation:cspulse 1.1s ease-in-out infinite;}
  @keyframes cspulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(220,195,130,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(220,195,130,0)}}

  #cassini-overlay{position:fixed;inset:0;z-index:200;background:#05060a;opacity:0;transition:opacity .55s ease;}
  #cassini-overlay.visible{opacity:1;}
  #cassini-overlay .cs-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #cassini-overlay .cs-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 46%,transparent 58%,rgba(2,3,6,.7) 100%);}
  #cassini-overlay .cs-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f4e6c2;background:linear-gradient(0deg,rgba(6,5,2,.8),transparent);transition:opacity .6s;}
  #cassini-overlay.show-result .cs-hud{opacity:0;}
  #cassini-overlay .cs-phase{font-size:13px;letter-spacing:.3em;opacity:.95;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #cassini-overlay .cs-gauges{display:flex;gap:34px;}
  #cassini-overlay .cs-gauge label{display:block;font-size:10px;letter-spacing:.2em;opacity:.6;margin-bottom:4px;}
  #cassini-overlay .cs-gauge b{font-size:25px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);transition:color .3s;}
  #cassini-overlay .cs-gauge b.hot{color:#ff8a4c;}

  #cassini-overlay .cs-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #cassini-overlay .cs-titlecard.fade{opacity:0;}
  #cassini-overlay .cs-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #cassini-overlay .cs-titlecard p{font-size:14px;letter-spacing:.12em;opacity:.85;margin-top:12px;}

  #cassini-overlay .cs-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:700px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f6ecd4;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #cassini-overlay.show-result .cs-result{opacity:1;transform:translateY(0);}
  #cassini-overlay .cs-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#f0cf8c;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #cassini-overlay .cs-result .cs-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #cassini-overlay .cs-result .cs-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #cassini-overlay .cs-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#f0e0b8;cursor:pointer;
    background:rgba(24,20,10,.7);border:1px solid rgba(220,195,130,.35);backdrop-filter:blur(6px);}
  #cassini-overlay .cs-skip:hover{color:#fff;border-color:rgba(235,215,160,.75);}
  @media (max-width:640px){#cassini-overlay .cs-titlecard h2{font-size:30px}#cassini-overlay .cs-gauge b{font-size:19px}}
  `;
  document.head.appendChild(s);
}
