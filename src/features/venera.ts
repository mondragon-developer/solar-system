/**
 * Venera descent sequence — a self-contained cinematic overlay.
 *
 * When the user is focused on Venus they get a button (and, on reaching the
 * surface level, an auto-offer) to "watch the Venera descent". It opens a
 * full-screen overlay with a small dedicated three.js scene: a Soviet Venera
 * descent craft falls through the sulfuric-acid haze toward the surface while a
 * HUD tracks altitude, temperature and pressure. On touchdown it cross-fades to
 * the real Venera 13 surface panorama (public-domain, loaded at runtime) with
 * the mission's brutal stats — 127 minutes before the heat and pressure
 * destroyed it.
 *
 * Deliberately decoupled from the legacy engine: it only reads `window.HELIOS_APP`
 * for the reactive state (to know when Venus is focused) and otherwise owns its
 * own scene, so it can never destabilise the main simulation.
 */
// @ts-nocheck
import * as THREE from 'three';

// Real Venera 13 surface panorama (public domain), loaded at runtime like the
// app's postcards. If the network can't reach it, the bundled stylized surface
// backdrop stands in — so the sequence always resolves to a Venusian surface.
const PANO_IMGS = [
  'https://commons.wikimedia.org/wiki/Special:FilePath/Venera_13_lander.jpg?width=1024',
  'https://commons.wikimedia.org/wiki/Special:FilePath/Venera_13_lander.jpg?width=640',
];

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER DESCENSO DE VENERA' : 'WATCH VENERA DESCENT'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  alt: () => (isES() ? 'ALTITUD' : 'ALTITUDE'),
  temp: () => (isES() ? 'TEMPERATURA' : 'TEMPERATURE'),
  press: () => (isES() ? 'PRESIÓN' : 'PRESSURE'),
  title: () => 'VENERA 13',
  subtitle: () =>
    isES()
      ? 'Descenso a la superficie de Venus · 1 de marzo de 1982'
      : 'Descent to the surface of Venus · 1 March 1982',
  phases: () =>
    isES()
      ? ['INTERFAZ ATMOSFÉRICA', 'PARACAÍDAS DESPLEGADO', 'FRENADO AERODINÁMICO', 'CONTACTO']
      : ['ATMOSPHERIC INTERFACE', 'PARACHUTE DEPLOYED', 'AEROBRAKE DESCENT', 'TOUCHDOWN'],
  landed: () => (isES() ? 'SUPERFICIE DE VENUS' : 'SURFACE OF VENUS'),
  survived: () =>
    isES()
      ? 'Sobrevivió 127 minutos antes de que 464 °C y 92 atmósferas la destruyeran.'
      : 'Survived 127 minutes before 464 °C and 92 atmospheres destroyed it.',
  caption: () =>
    isES()
      ? 'Primera imagen en color de la superficie de otro planeta. Venera 13, URSS.'
      : 'First color image from the surface of another planet. Venera 13, USSR.',
};

let running = false;
let autoOfferedThisSelection = false;

/** Install the trigger button + state wiring. Call once after the app starts. */
export function initVenera(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    // App not ready yet — retry shortly.
    setTimeout(initVenera, 400);
    return;
  }

  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'venera-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="vb-ico">▼</span><span class="vb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openVeneraSequence());
  document.body.appendChild(btn);

  const isVenus = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'venus');
  };
  const refresh = () => {
    btn.querySelector('.vb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isVenus() && !running);
  };

  app.state.on('selected', () => {
    autoOfferedThisSelection = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    // Auto-offer at the surface: pulse the button to draw the eye (once per selection).
    if (lvl >= 2 && isVenus() && !running && !autoOfferedThisSelection) {
      autoOfferedThisSelection = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

/** Open the full descent → panorama sequence. Safe to call directly (e.g. for testing). */
export function openVeneraSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('venera-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'venera-overlay';
  root.innerHTML = `
    <canvas class="vo-canvas"></canvas>
    <div class="vo-vignette"></div>
    <figure class="vo-real">
      <img src="/assets/textures/venera_real.jpg" alt="Venera lander" loading="eager">
      <figcaption>${isES() ? 'La sonda real · Venera, URSS' : 'The real lander · Venera, USSR'}</figcaption>
    </figure>
    <div class="vo-hud">
      <div class="vo-phase"></div>
      <div class="vo-gauges">
        <div class="vo-gauge"><label>${T.alt()}</label><b class="vo-alt">62.0 km</b></div>
        <div class="vo-gauge"><label>${T.temp()}</label><b class="vo-temp">18 °C</b></div>
        <div class="vo-gauge"><label>${T.press()}</label><b class="vo-press">1.0 atm</b></div>
      </div>
    </div>
    <div class="vo-photo"><img alt="Venera 13 — surface of Venus"/>
      <div class="vo-plate">
        <h3>${T.landed()}</h3>
        <p class="vo-sv">${T.survived()}</p>
        <p class="vo-cap">${T.caption()}</p>
      </div>
    </div>
    <div class="vo-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="vo-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.vo-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.vo-phase') as HTMLElement;
  const altEl = root.querySelector('.vo-alt') as HTMLElement;
  const tempEl = root.querySelector('.vo-temp') as HTMLElement;
  const pressEl = root.querySelector('.vo-press') as HTMLElement;
  const skipBtn = root.querySelector('.vo-skip') as HTMLButtonElement;

  const scene = buildDescentScene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    scene.camera.aspect = w / h;
    scene.camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.vo-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-real'), 3100);

  const phases = T.phases();
  const DURATION = 8.4; // seconds of descent
  const start = performance.now();
  let raf = 0;
  let landed = false;

  const finish = () => {
    if (landed) return;
    landed = true;
    phaseEl.textContent = phases[3];
    root.classList.add('touchdown');
    // Reveal the panorama panel immediately — the bundled stylized surface is the
    // always-available backdrop; the real Venera photo fades in on top if it loads.
    setTimeout(() => root.classList.add('show-photo'), 700);
    const img = root.querySelector('.vo-photo img') as HTMLImageElement;
    let i = 0;
    const tryNext = () => {
      if (i >= PANO_IMGS.length) return; // keep the stylized backdrop
      img.onload = () => img.classList.add('loaded');
      img.onerror = () => {
        i++;
        tryNext();
      };
      img.src = PANO_IMGS[i];
    };
    tryNext();
    setTimeout(() => (skipBtn.textContent = `${T.close()} ✕`), 900);
  };

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = p * p * (3 - 2 * p); // smoothstep

    scene.update(eased, t);
    renderer.render(scene.scene, scene.camera);

    // HUD read-outs
    const altKm = 62 * (1 - eased);
    altEl.textContent = `${altKm.toFixed(1)} km`;
    const temp = Math.round(18 + (464 - 18) * Math.pow(eased, 1.3));
    tempEl.textContent = `${temp} °C`;
    const press = (1 + 91 * Math.pow(eased, 1.7)).toFixed(1);
    pressEl.textContent = `${press} atm`;
    const phase = eased < 0.12 ? phases[0] : eased < 0.4 ? phases[1] : eased < 0.97 ? phases[2] : phases[3];
    if (phaseEl.textContent !== phase) phaseEl.textContent = phase;

    if (p >= 1) {
      finish();
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      scene.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      // Re-show the button if still on Venus.
      const app = (window as any).HELIOS_APP;
      const sel = app?.state?.get('selected');
      if (sel?.def?.id === 'venus') document.getElementById('venera-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

/** A tiny self-contained scene: the descent craft, streaming haze, rising ground. */
function buildDescentScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x30200f);
  // Thick sulfuric haze: light is deeply diffuse on Venus, so the far field fades
  // to orange murk rather than brightening.
  scene.fog = new THREE.FogExp2(0xb07e3a, 0.042);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  camera.position.set(2.4, 1.6, 6.2);
  camera.lookAt(0, 0.3, 0);

  // Lighting — Venus's surface gets almost no direct sun through the clouds, so
  // lean on a soft amber hemisphere glow with only a faint directional key.
  scene.add(new THREE.HemisphereLight(0xe7b273, 0x512e12, 0.85));
  const sun = new THREE.DirectionalLight(0xffdca6, 0.35);
  sun.position.set(2, 7, 3);
  scene.add(sun);

  // ---- The probe (Venera descent craft) ----
  const probe = new THREE.Group();
  // Subtle warm emissive stands in for the diffuse Venusian glow filling shadows,
  // so the craft's shadowed faces (e.g. the aerobrake underside) don't read black.
  const metal = new THREE.MeshStandardMaterial({
    color: 0xc3bcae, metalness: 0.55, roughness: 0.5, emissive: 0x2a2014, emissiveIntensity: 1,
  });
  const metalDark = new THREE.MeshStandardMaterial({
    color: 0x8f887c, metalness: 0.45, roughness: 0.62, emissive: 0x332614, emissiveIntensity: 1,
  });

  const metalRib = new THREE.MeshStandardMaterial({
    color: 0x6f685c, metalness: 0.5, roughness: 0.68, emissive: 0x241a0e, emissiveIntensity: 1,
  });

  // Modelled on the real Venera 9–14 descent craft (museum lander): a bulbous
  // titanium pressure vessel sitting in a wide ring landing gear, a broad
  // aerobrake "brim" disc around the middle, and a ribbed antenna drum + dome
  // on top.
  // Bulbous pressure vessel (slightly flattened sphere)
  const vessel = new THREE.Mesh(new THREE.SphereGeometry(0.9, 44, 30), metal);
  vessel.scale.set(1, 0.92, 1);
  vessel.position.y = -0.15;
  probe.add(vessel);
  // shoulders / neck up to the brim
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 0.5, 32), metal);
  neck.position.y = 0.5;
  probe.add(neck);
  // wide aerobrake brim disc (the sombrero ring)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.9, 0.08, 48), metalDark);
  brim.position.y = 0.62;
  probe.add(brim);
  const brimLip = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.05, 10, 48), metalDark);
  brimLip.rotation.x = Math.PI / 2;
  brimLip.position.y = 0.62;
  probe.add(brimLip);
  // ribbed antenna / transmitter drum on top
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 36), metalRib);
  drum.position.y = 1.2;
  probe.add(drum);
  for (let r = 0; r < 6; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.035, 8, 36), metalDark);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.82 + r * 0.155;
    probe.add(rib);
  }
  // dome cap + small antenna sphere on top
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), metal);
  dome.position.y = 1.67;
  probe.add(dome);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), metalDark);
  tip.position.y = 1.95;
  probe.add(tip);
  // wide landing ring (the craft rests on this) + base platform
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.13, 16, 48), metalDark);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.08;
  probe.add(ring);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.05, 48), metalRib);
  plate.position.y = -1.12;
  probe.add(plate);
  // struts from the vessel out to the landing ring
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), metalDark);
    strut.position.set(Math.cos(a) * 0.9, -0.75, Math.sin(a) * 0.9);
    strut.rotation.z = Math.cos(a) * 0.5;
    strut.rotation.x = -Math.sin(a) * 0.5;
    probe.add(strut);
  }
  probe.position.y = 0.4;
  scene.add(probe);

  // ---- Parachute (visible early, detaches) ----
  const chute = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe8d7b0, roughness: 0.9, metalness: 0, side: THREE.DoubleSide })
  );
  canopy.position.y = 3.6;
  chute.add(canopy);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 2.6, 5),
      new THREE.MeshBasicMaterial({ color: 0xb9a885 })
    );
    cord.position.set(Math.cos(a) * 1.0, 2.3, Math.sin(a) * 1.0);
    cord.rotation.z = Math.cos(a) * 0.38;
    cord.rotation.x = -Math.sin(a) * 0.38;
    chute.add(cord);
  }
  scene.add(chute);

  // ---- Streaming haze layers (convey falling) ----
  const haze: THREE.Mesh[] = [];
  const hazeMat = new THREE.MeshBasicMaterial({
    color: 0xd59a4c,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  for (let k = 0; k < 14; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), hazeMat.clone());
    m.position.set((Math.random() - 0.5) * 10, k * 6 - 20, -6 - Math.random() * 8);
    (m.material as THREE.Material as any).opacity = 0.08 + Math.random() * 0.14;
    haze.push(m);
    scene.add(m);
  }

  // ---- The ground (rises into view at the end) ----
  const groundTex = makeVenusGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120, 1, 1),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -40; // far below; rises as we descend
  scene.add(ground);

  const update = (eased: number, t: number) => {
    probe.rotation.y = t * 0.35;
    probe.position.x = Math.sin(t * 0.6) * 0.12;

    // Parachute present for the first ~40%, then detaches and drifts up out of frame.
    const chuteP = Math.max(0, (0.42 - eased) / 0.42);
    chute.visible = eased < 0.52;
    chute.position.y = probe.position.y + (eased < 0.42 ? 0 : (eased - 0.42) * 40);
    canopy.scale.setScalar(0.6 + chuteP * 0.6);
    chute.position.x = probe.position.x + Math.sin(t * 0.9) * 0.2;

    // Haze streams upward past the camera, faster early (higher speed), looping.
    const speed = 22 * (1 - eased * 0.5);
    for (const m of haze) {
      m.position.y -= (speed * 0.016) as number;
      if (m.position.y < -26) m.position.y += 84;
    }

    // Ground rises into view over the last third; atmosphere clears a touch near surface.
    const gy = -40 + eased * eased * 39.2; // reaches ~ -0.8 at touchdown
    ground.position.y = gy;
    (scene.fog as THREE.FogExp2).density = 0.055 - eased * 0.028;
    (scene.background as THREE.Color).setHex(eased > 0.8 ? 0x6b4620 : 0x3a2410);

    // Camera eases closer + lower as it lands.
    camera.position.set(2.4 - eased * 0.9, 1.6 - eased * 0.9, 6.2 - eased * 1.6);
    camera.lookAt(0, 0.3 - eased * 0.3, 0);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      if (o.geometry) o.geometry.dispose?.();
      if (o.material) {
        const mm = Array.isArray(o.material) ? o.material : [o.material];
        mm.forEach((x: any) => {
          x.map?.dispose?.();
          x.dispose?.();
        });
      }
    });
    groundTex.dispose();
  };

  return { scene, camera, update, dispose };
}

/** Procedural orange, rocky Venus ground (basaltic plains, Venera-style tint). */
function makeVenusGroundTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8a5e2c';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 16;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark
      ? `rgba(74,46,20,${0.06 + Math.random() * 0.1})`
      : `rgba(186,146,92,${0.05 + Math.random() * 0.11})`;
    g.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  // flat flagstone-like slabs (Venera 13 imaged layered rock)
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 20 + Math.random() * 50;
    const h = 10 + Math.random() * 24;
    g.strokeStyle = `rgba(70,44,20,${0.12 + Math.random() * 0.14})`;
    g.lineWidth = 1 + Math.random();
    g.strokeRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #venera-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffe3b0;
    background:linear-gradient(180deg,rgba(60,40,16,.92),rgba(30,18,6,.94));
    border:1px solid rgba(255,190,110,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5),inset 0 0 18px rgba(255,170,80,.12);backdrop-filter:blur(6px);}
  #venera-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #venera-btn:hover{color:#fff;border-color:rgba(255,210,150,.8);box-shadow:0 8px 30px rgba(0,0,0,.55),inset 0 0 22px rgba(255,180,90,.22);}
  #venera-btn .vb-ico{font-size:11px;opacity:.85;animation:vbobb 1.8s ease-in-out infinite;}
  #venera-btn.pulse{animation:vpulse 1.1s ease-in-out infinite;}
  @keyframes vbobb{0%,100%{transform:translateY(-1px)}50%{transform:translateY(2px)}}
  @keyframes vpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(255,180,90,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(255,180,90,0)}}

  #venera-overlay{position:fixed;inset:0;z-index:200;background:#17100a;opacity:0;transition:opacity .55s ease;}
  #venera-overlay.visible{opacity:1;}
  #venera-overlay .vo-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #venera-overlay .vo-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 42%,transparent 54%,rgba(10,6,2,.72) 100%);}
  #venera-overlay .vo-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffe6bf;
    background:linear-gradient(0deg,rgba(12,7,3,.8),transparent);}
  #venera-overlay .vo-phase{font-size:13px;letter-spacing:.3em;opacity:.9;margin-bottom:12px;
    text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #venera-overlay .vo-gauges{display:flex;gap:34px;}
  #venera-overlay .vo-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #venera-overlay .vo-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;
    text-shadow:0 2px 10px rgba(0,0,0,.7);}
  #venera-overlay.touchdown .vo-temp{color:#ff8a4c;}
  #venera-overlay.touchdown .vo-press{color:#ff8a4c;}

  #venera-overlay .vo-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #venera-overlay .vo-titlecard.fade{opacity:0;}
  #venera-overlay .vo-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #venera-overlay .vo-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #venera-overlay .vo-photo{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease;
    display:flex;align-items:flex-end;justify-content:center;
    background:#120b06 url('/assets/textures/venera_surface.jpg') center/cover no-repeat;}
  #venera-overlay.show-photo .vo-photo{opacity:1;}
  #venera-overlay.show-photo .vo-canvas{opacity:0;transition:opacity 1s ease;}
  #venera-overlay.show-photo .vo-hud{opacity:0;transition:opacity .8s;}
  #venera-overlay .vo-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;
    object-position:center;opacity:0;transition:opacity 1s ease;}
  #venera-overlay .vo-photo img.loaded{opacity:1;}
  #venera-overlay .vo-plate{position:relative;z-index:2;max-width:620px;margin:0 auto 7vh;padding:22px 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffeccf;
    background:linear-gradient(0deg,rgba(14,8,4,.86),rgba(14,8,4,.5));border-top:1px solid rgba(255,190,120,.3);
    backdrop-filter:blur(3px);border-radius:10px;}
  #venera-overlay .vo-plate h3{margin:0 0 10px;font-size:15px;letter-spacing:.3em;color:#ffd79a;}
  #venera-overlay .vo-plate .vo-sv{margin:0 0 8px;font-size:15px;line-height:1.5;}
  #venera-overlay .vo-plate .vo-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #venera-overlay .vo-skip{position:absolute;top:22px;right:24px;z-index:3;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffe3b0;cursor:pointer;
    background:rgba(20,12,6,.7);border:1px solid rgba(255,190,110,.35);backdrop-filter:blur(6px);}
  #venera-overlay .vo-skip:hover{color:#fff;border-color:rgba(255,210,150,.75);}
  #venera-overlay .vo-real{position:absolute;top:70px;right:24px;z-index:3;margin:0;width:158px;
    opacity:0;transform:translateY(-6px);transition:opacity .9s ease,transform .9s ease;pointer-events:none;
    border:1px solid rgba(255,190,110,.4);border-radius:10px;overflow:hidden;background:rgba(18,10,4,.6);
    box-shadow:0 8px 28px rgba(0,0,0,.55);backdrop-filter:blur(4px);}
  #venera-overlay.show-real .vo-real{opacity:1;transform:translateY(0);}
  #venera-overlay.show-photo .vo-real{opacity:0;}
  #venera-overlay .vo-real img{display:block;width:100%;height:auto;}
  #venera-overlay .vo-real figcaption{padding:6px 9px;font:600 9px/1.3 'IBM Plex Mono',ui-monospace,monospace;
    letter-spacing:.1em;color:#ffdca6;text-align:center;}
  @media (max-width:640px){#venera-overlay .vo-titlecard h2{font-size:30px}
    #venera-overlay .vo-gauge b{font-size:20px}#venera-overlay .vo-gauges{gap:20px}
    #venera-overlay .vo-real{width:108px;top:58px;right:14px;}}
  `;
  document.head.appendChild(s);
}
