/**
 * New Horizons flyby of Pluto — the first and only visit (2015).
 *
 * A button appears when Pluto is focused. The overlay runs its own scene: the
 * New Horizons spacecraft (bus + big high-gain dish + RTG boom) streaks past
 * Pluto as the dwarf planet rotates its nitrogen-ice heart into view, while a
 * HUD counts the range down to the 12,500 km closest approach on 14 July 2015.
 * It resolves to the story: 5 billion km from home, it revealed the heart,
 * glaciers and blue skies of a world we had only ever seen as a few pixels.
 *
 * Standalone module like the other mission animations.
 */
// @ts-nocheck
import * as THREE from 'three';

const PLUTO_TEX = '/assets/textures/pluto.jpg';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER SOBREVUELO NEW HORIZONS' : 'WATCH NEW HORIZONS FLYBY'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  range: () => (isES() ? 'DISTANCIA A PLUTÓN' : 'RANGE TO PLUTO'),
  speed: () => (isES() ? 'VELOCIDAD' : 'SPEED'),
  title: () => 'NEW HORIZONS',
  subtitle: () =>
    isES()
      ? 'Sobrevuelo de Plutón · 14 de julio de 2015'
      : 'Pluto flyby · 14 July 2015',
  phases: () =>
    isES() ? ['APROXIMACIÓN', 'MÁXIMO ACERCAMIENTO', 'ALEJÁNDOSE'] : ['APPROACH', 'CLOSEST APPROACH', 'DEPARTURE'],
  resultTitle: () => (isES() ? 'UN MUNDO REVELADO' : 'A WORLD REVEALED'),
  result: () =>
    isES()
      ? 'A 5 000 millones de km de casa, New Horizons reveló en horas lo que nunca habíamos visto: el corazón de hielo de nitrógeno, glaciares que fluyen, montañas de hielo de agua y cielos azules.'
      : 'Five billion km from home, New Horizons revealed in hours what we had never seen: the nitrogen-ice heart, flowing glaciers, mountains of water ice and blue skies.',
  caption: () =>
    isES()
      ? 'Viajó 9 años y medio para un único vistazo a 14 km/s. Antes, Plutón eran solo unos pocos píxeles.'
      : 'It travelled 9½ years for a single glimpse at 14 km/s. Before it, Pluto was just a few pixels.',
};

let running = false;
let autoOffered = false;

export function initNewHorizons(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initNewHorizons, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'nh-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="nhb-ico">✦</span><span class="nhb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isPluto = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'pluto');
  };
  const refresh = () => {
    btn.querySelector('.nhb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isPluto() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isPluto() && !running && !autoOffered) {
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
  document.getElementById('nh-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'nh-overlay';
  root.innerHTML = `
    <canvas class="nh-canvas"></canvas>
    <div class="nh-vignette"></div>
    <div class="nh-hud">
      <div class="nh-phase"></div>
      <div class="nh-gauges">
        <div class="nh-gauge"><label>${T.range()}</label><b class="nh-range">1,200,000 km</b></div>
        <div class="nh-gauge"><label>${T.speed()}</label><b class="nh-speed">13.8 km/s</b></div>
      </div>
    </div>
    <div class="nh-result">
      <h3>${T.resultTitle()}</h3>
      <p class="nh-rt">${T.result()}</p>
      <p class="nh-cap">${T.caption()}</p>
    </div>
    <div class="nh-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="nh-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.nh-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.nh-phase') as HTMLElement;
  const rangeEl = root.querySelector('.nh-range') as HTMLElement;
  const skipBtn = root.querySelector('.nh-skip') as HTMLButtonElement;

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
  setTimeout(() => root.querySelector('.nh-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 9.0;
  const start = performance.now();
  let raf = 0;
  let done = false;
  const fmt = (km: number) => (km >= 1000 ? `${Math.round(km).toLocaleString('en-US')} km` : `${Math.round(km)} km`);

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    S.update(p, t);
    renderer.render(S.scene, S.camera);

    const dip = 1 - Math.pow(Math.abs(p - 0.5) * 2, 1.5);
    const km = 1200000 - (1200000 - 12500) * dip;
    rangeEl.textContent = fmt(km);
    rangeEl.classList.toggle('close', p > 0.42 && p < 0.58);
    const phase = p < 0.42 ? phases[0] : p < 0.6 ? phases[1] : phases[2];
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
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'pluto')
        document.getElementById('nh-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04050a);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 3000);
  camera.position.set(0, 2, 20);
  camera.lookAt(-1, 0, -4);

  scene.add(new THREE.AmbientLight(0x2a3048, 0.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
  sun.position.set(10, 5, 12);
  scene.add(sun);

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const sN = 1500;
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

  // ---- Pluto (uses the stylized texture with the heart) ----
  const pluto = new THREE.Mesh(
    new THREE.SphereGeometry(5, 64, 48),
    new THREE.MeshStandardMaterial({ color: 0xb8a890, roughness: 1, metalness: 0 })
  );
  pluto.position.set(-2.5, -0.5, -6);
  // start rotated so the heart swings into view near closest approach
  pluto.rotation.y = -2.2;
  scene.add(pluto);
  const plutoTex = new THREE.TextureLoader().load(PLUTO_TEX, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    (pluto.material as any).map = tx;
    (pluto.material as any).color.set(0xffffff);
    (pluto.material as any).needsUpdate = true;
  });
  // thin blue haze (Pluto really has a bluish atmosphere)
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(5 * 1.03, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(0x8fb4e8) } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;uniform vec3 c;void main(){float i=pow(1.-abs(vN.z),3.0);gl_FragColor=vec4(c,i*0.6);}',
    })
  );
  haze.position.copy(pluto.position);
  scene.add(haze);

  // ---- New Horizons spacecraft (bus + high-gain dish + RTG) ----
  const nh = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xcabf9f, metalness: 0.5, roughness: 0.5, emissive: 0x24200f });
  const dark = new THREE.MeshStandardMaterial({ color: 0x8a8378, metalness: 0.5, roughness: 0.6, emissive: 0x201c12 });
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.5, 6), body);
  bus.rotation.x = Math.PI / 2;
  nh.add(bus);
  // high-gain dish (the signature feature)
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2.4), body);
  dish.rotation.x = -Math.PI / 2;
  dish.position.z = 0.5;
  dish.scale.y = 0.5;
  nh.add(dish);
  const feed = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 8), dark);
  feed.position.z = 0.9;
  feed.rotation.x = Math.PI / 2;
  nh.add(feed);
  // RTG on a boom
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), dark);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-0.9, 0, -0.1);
  nh.add(boom);
  const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 10), dark);
  rtg.rotation.z = Math.PI / 2;
  rtg.position.set(-1.7, 0, -0.1);
  nh.add(rtg);
  nh.scale.setScalar(0.7);
  scene.add(nh);

  // flight path: NH sweeps across the foreground, passing Pluto's near side.
  const nhPath = (p: number, out: THREE.Vector3) => {
    out.set(9 - p * 20, 1.5 - p * 1.2, 7 + Math.sin(p * Math.PI) * 1.5);
  };
  const look = new THREE.Vector3();

  const update = (p: number, t: number) => {
    stars.rotation.y = t * 0.003;
    // Pluto rotates its heart toward us, peaking at closest approach.
    pluto.rotation.y = -2.2 + p * 2.4;

    nhPath(p, nh.position);
    nhPath(Math.min(1, p + 0.02), look);
    nh.lookAt(look);
    nh.rotation.z += Math.sin(t) * 0.02;

    // Camera drifts for parallax, keeping Pluto and the pass framed.
    camera.position.set(1 + Math.sin(t * 0.15) * 1.2, 2 + p * 0.6, 20 - p * 4);
    camera.lookAt(pluto.position.x + 0.5, pluto.position.y + 0.3, pluto.position.z);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    plutoTex?.dispose?.();
  };

  return { scene, camera, update, dispose };
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #nh-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#cfe0ff;
    background:linear-gradient(180deg,rgba(18,26,44,.92),rgba(8,12,22,.94));
    border:1px solid rgba(150,180,240,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #nh-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #nh-btn:hover{color:#fff;border-color:rgba(180,205,255,.8);}
  #nh-btn .nhb-ico{font-size:12px;opacity:.9;}
  #nh-btn.pulse{animation:nhpulse 1.1s ease-in-out infinite;}
  @keyframes nhpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(150,180,240,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(150,180,240,0)}}

  #nh-overlay{position:fixed;inset:0;z-index:200;background:#04050a;opacity:0;transition:opacity .55s ease;}
  #nh-overlay.visible{opacity:1;}
  #nh-overlay .nh-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #nh-overlay .nh-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 46%,transparent 58%,rgba(2,3,6,.7) 100%);}
  #nh-overlay .nh-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#d6e4ff;background:linear-gradient(0deg,rgba(4,6,12,.8),transparent);transition:opacity .6s;}
  #nh-overlay.show-result .nh-hud{opacity:0;}
  #nh-overlay .nh-phase{font-size:13px;letter-spacing:.3em;opacity:.9;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #nh-overlay .nh-gauges{display:flex;gap:34px;}
  #nh-overlay .nh-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #nh-overlay .nh-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);transition:color .3s;}
  #nh-overlay .nh-gauge b.close{color:#9fd0ff;}

  #nh-overlay .nh-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #nh-overlay .nh-titlecard.fade{opacity:0;}
  #nh-overlay .nh-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #nh-overlay .nh-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #nh-overlay .nh-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:680px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#dceaff;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #nh-overlay.show-result .nh-result{opacity:1;transform:translateY(0);}
  #nh-overlay .nh-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#9fd0ff;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #nh-overlay .nh-result .nh-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #nh-overlay .nh-result .nh-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #nh-overlay .nh-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#cfe0ff;cursor:pointer;
    background:rgba(8,12,22,.7);border:1px solid rgba(150,180,240,.35);backdrop-filter:blur(6px);}
  #nh-overlay .nh-skip:hover{color:#fff;border-color:rgba(180,205,255,.75);}
  @media (max-width:640px){#nh-overlay .nh-titlecard h2{font-size:30px}#nh-overlay .nh-gauge b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
