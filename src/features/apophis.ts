/**
 * Apophis 2029 flyby — the closest approach of a large asteroid in modern times.
 *
 * A button appears when Apophis is focused. The overlay runs its own scene:
 * Earth with its ring of geostationary satellites, and asteroid 99942 Apophis
 * streaking past *inside* that ring — closer than the satellites that carry our
 * TV and weather feeds — on 13 April 2029. A HUD counts the range down to the
 * record 31,600 km closest approach, then the scene settles into the story: a
 * naked-eye pass, and no impact risk for over a century.
 *
 * Standalone module like the other mission animations.
 */
// @ts-nocheck
import * as THREE from 'three';

const EARTH_TEX = '/assets/textures/map_02_a0a40e90cf.jpg';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER SOBREVUELO 2029' : 'WATCH 2029 FLYBY'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  range: () => (isES() ? 'DISTANCIA A LA TIERRA' : 'RANGE TO EARTH'),
  clock: () => (isES() ? '13 ABR 2029' : '13 APR 2029'),
  title: () => 'APOPHIS',
  subtitle: () =>
    isES()
      ? 'Máximo acercamiento · 13 de abril de 2029'
      : 'Closest approach · 13 April 2029',
  phases: () =>
    isES()
      ? ['APROXIMACIÓN', 'DENTRO DE LA ÓRBITA GEOESTACIONARIA', 'ALEJÁNDOSE']
      : ['INBOUND', 'INSIDE GEOSTATIONARY ORBIT', 'OUTBOUND'],
  satLabel: () => (isES() ? 'satélites geoestacionarios · 35 786 km' : 'geostationary satellites · 35,786 km'),
  resultTitle: () => (isES() ? 'SIN RIESGO DE IMPACTO' : 'NO IMPACT RISK'),
  result: () =>
    isES()
      ? 'Una roca de 375 m pasará a solo 31 600 km — más cerca que los satélites de TV. Será visible a simple vista desde Europa y África. No hay riesgo de impacto por más de 100 años.'
      : 'A 375 m rock will pass just 31,600 km away — closer than our TV satellites. It will be visible to the naked eye from Europe and Africa. No impact risk for over 100 years.',
  caption: () =>
    isES()
      ? 'Named for the Egyptian serpent of chaos. 99942 Apophis.'
      : 'Named for the Egyptian serpent of chaos. 99942 Apophis.',
};

let running = false;
let autoOffered = false;

export function initApophis(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initApophis, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'apophis-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="ab-ico">☄</span><span class="ab-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openApophisSequence());
  document.body.appendChild(btn);

  const isApophis = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'apophis');
  };
  const refresh = () => {
    btn.querySelector('.ab-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isApophis() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isApophis() && !running && !autoOffered) {
      autoOffered = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

export function openApophisSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('apophis-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'apophis-overlay';
  root.innerHTML = `
    <canvas class="ao-canvas"></canvas>
    <div class="ao-vignette"></div>
    <div class="ao-hud">
      <div class="ao-top"><span class="ao-clock">${T.clock()}</span><span class="ao-satnote">${T.satLabel()}</span></div>
      <div class="ao-phase"></div>
      <div class="ao-gauges">
        <div class="ao-gauge"><label>${T.range()}</label><b class="ao-range">96,000 km</b></div>
      </div>
    </div>
    <div class="ao-result">
      <h3>${T.resultTitle()}</h3>
      <p class="ao-rt">${T.result()}</p>
      <p class="ao-cap">${T.caption()}</p>
    </div>
    <div class="ao-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="ao-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.ao-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.ao-phase') as HTMLElement;
  const rangeEl = root.querySelector('.ao-range') as HTMLElement;
  const skipBtn = root.querySelector('.ao-skip') as HTMLButtonElement;

  const S = buildFlybyScene();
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
  setTimeout(() => root.querySelector('.ao-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 9.2;
  const start = performance.now();
  let raf = 0;
  let done = false;

  const fmt = (km: number) => `${Math.round(km).toLocaleString('en-US')} km`;

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    S.update(p, t);
    renderer.render(S.scene, S.camera);

    // Range: parabolic dip to 31,600 km at mid-pass.
    const dip = 1 - Math.pow(Math.abs(p - 0.5) * 2, 1.4);
    const km = 96000 - (96000 - 31600) * dip;
    rangeEl.textContent = fmt(km);
    rangeEl.classList.toggle('close', p > 0.4 && p < 0.6);
    const phase = p < 0.4 ? phases[0] : p < 0.62 ? phases[1] : phases[2];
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
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'apophis')
        document.getElementById('apophis-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildFlybyScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 3000);
  camera.position.set(0, 3, 26);
  camera.lookAt(-2, 0, 0);

  scene.add(new THREE.AmbientLight(0x2a3250, 0.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
  sun.position.set(14, 6, 10);
  scene.add(sun);

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const sN = 1600;
  const sp = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    const r = 400 + Math.random() * 500;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 2 - 1);
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    sp[i * 3 + 2] = r * Math.cos(ph);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.3, sizeAttenuation: false }));
  scene.add(stars);

  // ---- Earth ----
  const ER = 6;
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(ER, 64, 48),
    new THREE.MeshStandardMaterial({ color: 0x8faad0, roughness: 1, metalness: 0 })
  );
  earth.position.set(-9, -1, -2);
  scene.add(earth);
  const earthTex = new THREE.TextureLoader().load(EARTH_TEX, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    (earth.material as any).map = tx;
    (earth.material as any).color.set(0xffffff);
    (earth.material as any).needsUpdate = true;
  });
  // atmosphere rim
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(ER * 1.045, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { c: { value: new THREE.Color(0x5aa0ff) } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;uniform vec3 c;void main(){float i=pow(1.-abs(vN.z),2.4);gl_FragColor=vec4(c,i*0.9);}',
    })
  );
  atmo.position.copy(earth.position);
  scene.add(atmo);

  // ---- Geostationary satellite ring (points on a tilted circle around Earth) ----
  const GEO_R = ER * 2.7; // ~35,786 km relative to Earth's 6,371 km radius ≈ 5.6 R; compressed for framing
  const satN = 60;
  const satGeo = new THREE.BufferGeometry();
  const satPos = new Float32Array(satN * 3);
  const tilt = 0.5;
  for (let i = 0; i < satN; i++) {
    const a = (i / satN) * Math.PI * 2;
    const x = Math.cos(a) * GEO_R;
    const z = Math.sin(a) * GEO_R;
    satPos[i * 3] = earth.position.x + x;
    satPos[i * 3 + 1] = earth.position.y + z * Math.sin(tilt);
    satPos[i * 3 + 2] = earth.position.z + z * Math.cos(tilt) - 0;
  }
  satGeo.setAttribute('position', new THREE.BufferAttribute(satPos, 3));
  const sats = new THREE.Points(satGeo, new THREE.PointsMaterial({ color: 0x9fd4ff, size: 3.2, map: makeDot(0xbfe3ff), transparent: true, depthWrite: false }));
  scene.add(sats);
  // faint ring line through the satellites
  const ringCurve = new THREE.EllipseCurve(0, 0, GEO_R, GEO_R, 0, Math.PI * 2);
  const ringPts = ringCurve.getPoints(128).map((pt) => new THREE.Vector3(
    earth.position.x + pt.x,
    earth.position.y + pt.y * Math.sin(tilt),
    earth.position.z + pt.y * Math.cos(tilt)
  ));
  const ringLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(ringPts),
    new THREE.LineBasicMaterial({ color: 0x3f6da0, transparent: true, opacity: 0.4 })
  );
  scene.add(ringLine);

  // ---- Apophis (elongated rubble body) passing INSIDE the ring ----
  const apoGeo = new THREE.IcosahedronGeometry(0.62, 3);
  deform(apoGeo, 0.5, [1.7, 0.78, 0.66]);
  const apophis = new THREE.Mesh(
    apoGeo,
    new THREE.MeshStandardMaterial({ map: makeRock(), color: 0x8a8076, roughness: 1, metalness: 0 })
  );
  scene.add(apophis);
  // a short motion trail
  const trailGeo = new THREE.BufferGeometry();
  const TN = 40;
  trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 3), 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x6fb0ff, transparent: true, opacity: 0.5 }));
  scene.add(trail);
  const trailHist: THREE.Vector3[] = [];

  // Apophis path: a chord that dips close to Earth (inside GEO_R) at mid-pass.
  const PASS_R = ER * 1.55; // closest approach radius — well inside the sat ring
  const pathPoint = (p: number, out: THREE.Vector3) => {
    const ang = (p - 0.5) * 2.4; // sweep across
    const r = PASS_R + Math.pow(Math.abs(p - 0.5) * 2, 1.3) * (GEO_R * 1.9);
    out.set(
      earth.position.x + Math.sin(ang) * r * 1.15,
      earth.position.y + 2.0 + (p - 0.5) * 2,
      earth.position.z + Math.cos(ang) * r * 0.5 + 6
    );
  };

  const update = (p: number, t: number) => {
    stars.rotation.y = t * 0.003;
    earth.rotation.y = 0.4 + t * 0.03;
    sats.rotation.y; // (static ring; satellites co-rotate negligibly over seconds)

    pathPoint(p, apophis.position);
    apophis.rotation.x = t * 0.8;
    apophis.rotation.y = t * 1.1;

    trailHist.push(apophis.position.clone());
    if (trailHist.length > TN) trailHist.shift();
    const tp = trailGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < TN; i++) {
      const v = trailHist[Math.min(i, trailHist.length - 1)] || apophis.position;
      tp[i * 3] = v.x;
      tp[i * 3 + 1] = v.y;
      tp[i * 3 + 2] = v.z;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, trailHist.length);

    // Camera slowly tracks the pass for drama.
    camera.position.set(2 + Math.sin(t * 0.1) * 1.5, 3 + p * 1.2, 26 - p * 3);
    camera.lookAt(-3 + p * 2, 0.5, 0);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    earthTex?.dispose?.();
  };

  return { scene, camera, update, dispose };
}

function makeDot(color: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const col = new THREE.Color(color);
  const r = (col.r * 255) | 0, gg = (col.g * 255) | 0, b = (col.b * 255) | 0;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, `rgba(255,255,255,1)`);
  grad.addColorStop(0.4, `rgba(${r},${gg},${b},0.9)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(16, 16, 16, 0, 6.28);
  g.fill();
  return new THREE.CanvasTexture(c);
}

function makeRock(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#857b70';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 1 + Math.random() * 6;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark ? `rgba(58,52,46,${0.06 + Math.random() * 0.12})` : `rgba(176,168,156,${0.05 + Math.random() * 0.1})`;
    g.ellipse(x, y, r, r * 0.7, Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

function deform(geo: THREE.BufferGeometry, amp: number, ellipsoid: number[]): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const axes = Array.from({ length: 5 }, () => ({
    a: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
    f: 1.3 + Math.random() * 2.2,
    p: Math.random() * 6.28,
  }));
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    let b = 0;
    for (const o of axes) b += (amp / axes.length) * Math.sin(d.dot(o.a) * o.f * 2 + o.p);
    const s = 1 + b;
    pos.setXYZ(i, v.x * s * ellipsoid[0], v.y * s * ellipsoid[1], v.z * s * ellipsoid[2]);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #apophis-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfe0ff;
    background:linear-gradient(180deg,rgba(14,26,48,.92),rgba(6,12,24,.94));
    border:1px solid rgba(120,180,255,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5),inset 0 0 18px rgba(90,150,255,.12);backdrop-filter:blur(6px);}
  #apophis-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #apophis-btn:hover{color:#fff;border-color:rgba(160,205,255,.8);}
  #apophis-btn .ab-ico{font-size:13px;opacity:.9;}
  #apophis-btn.pulse{animation:apulse 1.1s ease-in-out infinite;}
  @keyframes apulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(110,170,255,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(110,170,255,0)}}

  #apophis-overlay{position:fixed;inset:0;z-index:200;background:#05070d;opacity:0;transition:opacity .55s ease;}
  #apophis-overlay.visible{opacity:1;}
  #apophis-overlay .ao-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #apophis-overlay .ao-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 46%,transparent 58%,rgba(2,3,6,.7) 100%);}
  #apophis-overlay .ao-hud{position:absolute;inset:0;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#cfe4ff;}
  #apophis-overlay .ao-top{position:absolute;top:24px;left:30px;display:flex;flex-direction:column;gap:6px;}
  #apophis-overlay .ao-clock{font-size:15px;letter-spacing:.24em;color:#9fd0ff;}
  #apophis-overlay .ao-satnote{font-size:11px;letter-spacing:.12em;opacity:.6;}
  #apophis-overlay .ao-phase{position:absolute;left:30px;bottom:116px;font-size:13px;letter-spacing:.3em;opacity:.9;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #apophis-overlay .ao-gauges{position:absolute;left:30px;bottom:30px;}
  #apophis-overlay .ao-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #apophis-overlay .ao-gauge b{font-size:30px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);transition:color .3s;}
  #apophis-overlay .ao-gauge b.close{color:#ff8a4c;}

  #apophis-overlay .ao-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #apophis-overlay .ao-titlecard.fade{opacity:0;}
  #apophis-overlay .ao-titlecard h2{font-size:52px;letter-spacing:.34em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #apophis-overlay .ao-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #apophis-overlay .ao-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:680px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#dceaff;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #apophis-overlay.show-result .ao-result{opacity:1;transform:translateY(0);}
  #apophis-overlay.show-result .ao-hud .ao-phase,#apophis-overlay.show-result .ao-hud .ao-gauges{opacity:0;transition:opacity .6s;}
  #apophis-overlay .ao-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.34em;color:#9fd0ff;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #apophis-overlay .ao-result .ao-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #apophis-overlay .ao-result .ao-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #apophis-overlay .ao-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfe0ff;cursor:pointer;
    background:rgba(8,14,26,.7);border:1px solid rgba(120,180,255,.35);backdrop-filter:blur(6px);}
  #apophis-overlay .ao-skip:hover{color:#fff;border-color:rgba(160,205,255,.75);}
  @media (max-width:640px){#apophis-overlay .ao-titlecard h2{font-size:34px}
    #apophis-overlay .ao-gauge b{font-size:22px}}
  `;
  document.head.appendChild(s);
}
