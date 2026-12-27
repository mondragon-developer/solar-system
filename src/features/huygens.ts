/**
 * Huygens descent sequence — the first landing in the outer solar system.
 *
 * A button appears when Titan is focused. It opens a full-screen overlay with
 * its own three.js scene: ESA's Huygens probe drifts down under its parachute
 * through Titan's thick orange haze while a HUD tracks altitude and the brutal
 * cold. On touchdown it settles onto the pebble-strewn plain the real probe
 * imaged in 2005 — rounded ice cobbles beside a methane channel — with the
 * mission's story.
 *
 * Same standalone pattern as the Venera module: owns its scene, reads only
 * window.HELIOS_APP for the reactive state.
 */
// @ts-nocheck
import * as THREE from 'three';

// Real Huygens surface image (public domain, ESA/NASA), loaded at runtime; the
// bundled stylized Titan surface is the always-available backdrop.
const PANO_IMGS = [
  'https://commons.wikimedia.org/wiki/Special:FilePath/Titan_surface.jpg?width=1024',
  'https://commons.wikimedia.org/wiki/Special:FilePath/Huygens_surface_color.jpg?width=1024',
];

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER DESCENSO DE HUYGENS' : 'WATCH HUYGENS DESCENT'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  alt: () => (isES() ? 'ALTITUD' : 'ALTITUDE'),
  temp: () => (isES() ? 'TEMPERATURA' : 'TEMPERATURE'),
  title: () => 'HUYGENS',
  subtitle: () =>
    isES()
      ? 'Descenso a la superficie de Titán · 14 de enero de 2005'
      : 'Descent to the surface of Titan · 14 January 2005',
  phases: () =>
    isES()
      ? ['ENTRADA ATMOSFÉRICA', 'BAJO PARACAÍDAS', 'ATRAVESANDO LA NIEBLA', 'CONTACTO']
      : ['ATMOSPHERIC ENTRY', 'PARACHUTE DESCENT', 'THROUGH THE HAZE', 'TOUCHDOWN'],
  landed: () => (isES() ? 'SUPERFICIE DE TITÁN' : 'SURFACE OF TITAN'),
  survived: () =>
    isES()
      ? 'El primer aterrizaje en el sistema solar exterior. Transmitió 72 minutos desde una llanura de guijarros de hielo junto a cauces de metano.'
      : 'The first landing in the outer solar system. It transmitted for 72 minutes from a plain of ice pebbles beside channels carved by liquid methane.',
  caption: () =>
    isES()
      ? 'A −179 °C, Titán tiene ríos, lluvia y lagos — pero de metano, no de agua. Huygens, ESA/NASA.'
      : 'At −179 °C, Titan has rivers, rain and lakes — of methane, not water. Huygens, ESA/NASA.',
};

let running = false;
let autoOffered = false;

export function initHuygens(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initHuygens, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'huygens-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="hb-ico">▼</span><span class="hb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openHuygensSequence());
  document.body.appendChild(btn);

  const isTitan = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'titan');
  };
  const refresh = () => {
    btn.querySelector('.hb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isTitan() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isTitan() && !running && !autoOffered) {
      autoOffered = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

export function openHuygensSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('huygens-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'huygens-overlay';
  root.innerHTML = `
    <canvas class="ho-canvas"></canvas>
    <div class="ho-vignette"></div>
    <div class="ho-hud">
      <div class="ho-phase"></div>
      <div class="ho-gauges">
        <div class="ho-gauge"><label>${T.alt()}</label><b class="ho-alt">150 km</b></div>
        <div class="ho-gauge"><label>${T.temp()}</label><b class="ho-temp">−120 °C</b></div>
      </div>
    </div>
    <div class="ho-photo"><img alt="Titan surface — Huygens"/>
      <div class="ho-plate">
        <h3>${T.landed()}</h3>
        <p class="ho-sv">${T.survived()}</p>
        <p class="ho-cap">${T.caption()}</p>
      </div>
    </div>
    <div class="ho-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="ho-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.ho-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.ho-phase') as HTMLElement;
  const altEl = root.querySelector('.ho-alt') as HTMLElement;
  const tempEl = root.querySelector('.ho-temp') as HTMLElement;
  const skipBtn = root.querySelector('.ho-skip') as HTMLButtonElement;

  const S = buildDescentScene();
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
  setTimeout(() => root.querySelector('.ho-titlecard')!.classList.add('fade'), 2600);

  const phases = T.phases();
  const DURATION = 8.8;
  const start = performance.now();
  let raf = 0;
  let landed = false;

  const finish = () => {
    if (landed) return;
    landed = true;
    phaseEl.textContent = phases[3];
    root.classList.add('touchdown');
    setTimeout(() => root.classList.add('show-photo'), 700);
    const img = root.querySelector('.ho-photo img') as HTMLImageElement;
    let i = 0;
    const tryNext = () => {
      if (i >= PANO_IMGS.length) return;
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
    const eased = p * p * (3 - 2 * p);

    S.update(eased, t);
    renderer.render(S.scene, S.camera);

    const altKm = 150 * (1 - eased);
    altEl.textContent = altKm > 1 ? `${altKm.toFixed(0)} km` : `${(altKm * 1000).toFixed(0)} m`;
    const temp = Math.round(-120 - 59 * eased); // -120 high -> -179 at surface
    tempEl.textContent = `${temp} °C`;
    const phase = eased < 0.1 ? phases[0] : eased < 0.55 ? phases[1] : eased < 0.97 ? phases[2] : phases[3];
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
      S.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      const app = (window as any).HELIOS_APP;
      if (app?.state?.get('selected')?.def?.id === 'titan') document.getElementById('huygens-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildDescentScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1d0c);
  scene.fog = new THREE.FogExp2(0xa5793a, 0.05);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  camera.position.set(2.6, 1.4, 6.6);
  camera.lookAt(0, 0.4, 0);

  scene.add(new THREE.HemisphereLight(0xdcae6e, 0x4a3015, 0.9));
  const sun = new THREE.DirectionalLight(0xffe4b0, 0.4);
  sun.position.set(2, 7, 3);
  scene.add(sun);

  // ---- Huygens probe (shallow saucer / heat-shield lens) ----
  const probe = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0xcbc3b0, metalness: 0.4, roughness: 0.6, emissive: 0x2a2113, emissiveIntensity: 1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b45a, metalness: 0.7, roughness: 0.45, emissive: 0x3a2c10, emissiveIntensity: 1 });
  // main lens body (two shallow cones base-to-base)
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.55, 40), gold);
  top.position.y = 0.2;
  probe.add(top);
  const bottom = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.7, 40), shell);
  bottom.rotation.z = Math.PI;
  bottom.position.y = -0.18;
  probe.add(bottom);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 10, 40), shell);
  rim.rotation.x = Math.PI / 2;
  probe.add(rim);
  probe.position.y = 0.2;
  scene.add(probe);

  // ---- Parachute (stays deployed the whole descent) ----
  const chute = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe6d6b2, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, emissive: 0x241c10, emissiveIntensity: 1 })
  );
  canopy.position.y = 3.2;
  chute.add(canopy);
  // suspension lines up to the canopy
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 2.6, 5),
      new THREE.MeshBasicMaterial({ color: 0xbfae88 })
    );
    cord.position.set(Math.cos(a) * 1.15, 1.9, Math.sin(a) * 1.15);
    cord.rotation.z = Math.cos(a) * 0.42;
    cord.rotation.x = -Math.sin(a) * 0.42;
    chute.add(cord);
  }
  scene.add(chute);

  // ---- Streaming haze layers ----
  const haze: THREE.Mesh[] = [];
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0xc08f45, transparent: true, opacity: 0.08, depthWrite: false });
  for (let k = 0; k < 18; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 32), hazeMat.clone());
    m.position.set((Math.random() - 0.5) * 8, k * 5.2 - 22, -7 - Math.random() * 9);
    (m.material as any).opacity = 0.035 + Math.random() * 0.07;
    haze.push(m);
    scene.add(m);
  }

  // ---- Ground (rises into view) ----
  const groundTex = makeTitanGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -42;
  scene.add(ground);

  const update = (eased: number, t: number) => {
    // Pendulum swing under the parachute (Huygens swung noticeably).
    const swing = Math.sin(t * 1.1) * (0.18 * (1 - eased * 0.6));
    probe.rotation.z = swing;
    probe.position.x = Math.sin(t * 1.1) * 0.5 * (1 - eased * 0.6);
    probe.rotation.y = t * 0.2;
    chute.position.x = probe.position.x * 1.15;
    chute.rotation.z = swing * 0.7;
    // Parachute stays until the very end, then slackens.
    chute.visible = eased < 0.95;
    canopy.scale.setScalar(0.85 + Math.sin(t * 2) * 0.03);

    const speed = 18 * (1 - eased * 0.55);
    for (const m of haze) {
      m.position.y -= speed * 0.016;
      if (m.position.y < -28) m.position.y += 96;
    }

    ground.position.y = -42 + eased * eased * 41.2;
    (scene.fog as THREE.FogExp2).density = 0.062 - eased * 0.03;
    (scene.background as THREE.Color).setHex(eased > 0.82 ? 0x5a3f1c : 0x2a1d0c);

    camera.position.set(2.6 - eased * 1.0, 1.4 - eased * 0.9, 6.6 - eased * 1.7);
    camera.lookAt(probe.position.x * 0.5, 0.4 - eased * 0.4, 0);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    groundTex.dispose();
  };

  return { scene, camera, update, dispose };
}

/** Pale pebble-strewn Titan plain. */
function makeTitanGroundTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#a07838';
  g.fillRect(0, 0, 512, 512);
  // rounded ice pebbles
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 8;
    const sh = 120 + Math.random() * 60;
    g.beginPath();
    g.fillStyle = `rgb(${sh | 0},${(sh * 0.9) | 0},${(sh * 0.78) | 0})`;
    g.ellipse(x, y, r, r * 0.8, 0, 0, 6.28);
    g.fill();
    g.beginPath();
    g.fillStyle = 'rgba(60,42,20,0.3)';
    g.ellipse(x, y + r * 0.6, r * 1.05, r * 0.3, 0, 0, 6.28);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #huygens-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#f0d49a;
    background:linear-gradient(180deg,rgba(54,38,14,.92),rgba(28,18,6,.94));
    border:1px solid rgba(230,185,110,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5),inset 0 0 18px rgba(230,170,80,.12);backdrop-filter:blur(6px);}
  #huygens-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #huygens-btn:hover{color:#fff;border-color:rgba(240,205,150,.8);}
  #huygens-btn .hb-ico{font-size:11px;opacity:.85;animation:hbobb 1.8s ease-in-out infinite;}
  #huygens-btn.pulse{animation:hpulse 1.1s ease-in-out infinite;}
  @keyframes hbobb{0%,100%{transform:translateY(-1px)}50%{transform:translateY(2px)}}
  @keyframes hpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(230,180,90,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(230,180,90,0)}}

  #huygens-overlay{position:fixed;inset:0;z-index:200;background:#1a1206;opacity:0;transition:opacity .55s ease;}
  #huygens-overlay.visible{opacity:1;}
  #huygens-overlay .ho-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #huygens-overlay.show-photo .ho-canvas{opacity:0;transition:opacity 1s ease;}
  #huygens-overlay .ho-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 42%,transparent 54%,rgba(10,6,2,.72) 100%);}
  #huygens-overlay .ho-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f3dcae;background:linear-gradient(0deg,rgba(14,9,3,.8),transparent);}
  #huygens-overlay .ho-phase{font-size:13px;letter-spacing:.3em;opacity:.9;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #huygens-overlay .ho-gauges{display:flex;gap:34px;}
  #huygens-overlay .ho-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #huygens-overlay .ho-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);}

  #huygens-overlay .ho-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #huygens-overlay .ho-titlecard.fade{opacity:0;}
  #huygens-overlay .ho-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #huygens-overlay .ho-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #huygens-overlay .ho-photo{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease;
    display:flex;align-items:flex-end;justify-content:center;
    background:#1a1206 url('/assets/textures/titan_surface.jpg') center/cover no-repeat;}
  #huygens-overlay.show-photo .ho-photo{opacity:1;}
  #huygens-overlay.show-photo .ho-hud{opacity:0;transition:opacity .8s;}
  #huygens-overlay .ho-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;opacity:0;transition:opacity 1s ease;}
  #huygens-overlay .ho-photo img.loaded{opacity:1;}
  #huygens-overlay .ho-plate{position:relative;z-index:2;max-width:640px;margin:0 auto 7vh;padding:22px 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f6e6c6;
    background:linear-gradient(0deg,rgba(16,10,4,.86),rgba(16,10,4,.5));border-top:1px solid rgba(230,185,120,.3);
    backdrop-filter:blur(3px);border-radius:10px;}
  #huygens-overlay .ho-plate h3{margin:0 0 10px;font-size:15px;letter-spacing:.3em;color:#f0cf96;}
  #huygens-overlay .ho-plate .ho-sv{margin:0 0 8px;font-size:15px;line-height:1.5;}
  #huygens-overlay .ho-plate .ho-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #huygens-overlay .ho-skip{position:absolute;top:22px;right:24px;z-index:3;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#f0d49a;cursor:pointer;
    background:rgba(22,14,6,.7);border:1px solid rgba(230,185,110,.35);backdrop-filter:blur(6px);}
  #huygens-overlay .ho-skip:hover{color:#fff;border-color:rgba(240,205,150,.75);}
  @media (max-width:640px){#huygens-overlay .ho-titlecard h2{font-size:30px}
    #huygens-overlay .ho-gauge b{font-size:20px}#huygens-overlay .ho-gauges{gap:20px}}
  `;
  document.head.appendChild(s);
}
