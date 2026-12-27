/**
 * Voyage to the edge — a pull-back from the Sun out to the Kuiper Belt.
 *
 * Launched from the Experiences hub (no single body). The camera dollies back
 * from just above the Sun to far beyond Neptune while a distance read-out climbs
 * in AU and billion km and region labels name what we pass (inner planets →
 * asteroid belt → gas giants → Kuiper Belt). The belt is a wide torus of icy
 * points with the real dwarf planets (Pluto, Eris, Haumea, Makemake, Quaoar)
 * tagged. Conveys the sheer scale and cold of the outer system.
 *
 * Pure overlay — reads only window.HELIOS_APP for language. Bilingual.
 */
// @ts-nocheck
import * as THREE from 'three';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

let running = false;

export function openKuiper(): void {
  if (running) return;
  running = true;
  const es = isES();

  const regions = es
    ? [
        { t: 'PLANETAS INTERIORES', s: 'Mercurio · Venus · Tierra · Marte' },
        { t: 'CINTURÓN DE ASTEROIDES', s: 'millones de rocas entre Marte y Júpiter' },
        { t: 'GIGANTES GASEOSOS', s: 'Júpiter · Saturno · Urano · Neptuno' },
        { t: 'CINTURÓN DE KUIPER', s: 'mundos helados en el borde del Sistema Solar' },
      ]
    : [
        { t: 'INNER PLANETS', s: 'Mercury · Venus · Earth · Mars' },
        { t: 'ASTEROID BELT', s: 'millions of rocks between Mars and Jupiter' },
        { t: 'GAS GIANTS', s: 'Jupiter · Saturn · Uranus · Neptune' },
        { t: 'THE KUIPER BELT', s: 'icy worlds at the edge of the Solar System' },
      ];

  const root = document.createElement('div');
  root.id = 'kui-overlay';
  root.innerHTML = `
    <canvas class="kui-canvas"></canvas>
    <div class="kui-hud">
      <div class="kui-region"></div><div class="kui-sub"></div>
      <div class="kui-dist"><label>${es ? 'DISTANCIA AL SOL' : 'DISTANCE FROM THE SUN'}</label><b class="kui-au">0 AU</b><i class="kui-km"></i></div>
    </div>
    <div class="kui-result"><h3>${es ? 'EL BORDE DEL SISTEMA SOLAR' : 'THE EDGE OF THE SOLAR SYSTEM'}</h3>
      <p>${es
        ? 'Más allá de Neptuno, a 4 500 000 000 km del Sol, el cinturón de Kuiper guarda miles de mundos helados — Plutón entre ellos. Allí el Sol es apenas una estrella brillante y la luz tarda más de 5 horas en llegar. Y aún más lejos, mil veces más, nos envuelve la nube de Oort: la verdadera frontera del Sol.'
        : 'Beyond Neptune, 4,500,000,000 km from the Sun, the Kuiper Belt holds thousands of icy worlds — Pluto among them. Out here the Sun is just a bright star and its light takes over 5 hours to arrive. And farther still, a thousand times farther, the Oort Cloud wraps around us all: the Sun’s true frontier.'}</p></div>
    <div class="kui-titlecard"><h2>${es ? 'VIAJE AL BORDE' : 'VOYAGE TO THE EDGE'}</h2><p>${es ? 'del Sol al cinturón de Kuiper' : 'from the Sun to the Kuiper Belt'}</p></div>
    <button class="kui-skip" type="button">${es ? 'Saltar' : 'Skip'} ✕</button>
  `;
  document.body.appendChild(root);
  injectStyles();

  const canvas = root.querySelector('.kui-canvas') as HTMLCanvasElement;
  const regionEl = root.querySelector('.kui-region') as HTMLElement;
  const subEl = root.querySelector('.kui-sub') as HTMLElement;
  const auEl = root.querySelector('.kui-au') as HTMLElement;
  const kmEl = root.querySelector('.kui-km') as HTMLElement;
  const skipBtn = root.querySelector('.kui-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 4000);

  // deep starfield
  const sg = new THREE.BufferGeometry();
  const SN = 1400;
  const spv = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { spv[i * 3] = (Math.random() - 0.5) * 1600; spv[i * 3 + 1] = (Math.random() - 0.5) * 1600; spv[i * 3 + 2] = (Math.random() - 0.5) * 1600; }
  sg.setAttribute('position', new THREE.BufferAttribute(spv, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.85 })));

  // Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 28), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  scene.add(sun);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 28), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, uniforms: {},
    vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vN;void main(){float e=pow(1.-abs(vN.z),2.0);gl_FragColor=vec4(1.0,0.82,0.45,e*0.9);}',
  }));
  glow.scale.setScalar(2.2); scene.add(glow);
  scene.add(new THREE.PointLight(0xffffff, 2, 0, 0));
  scene.add(new THREE.AmbientLight(0x334, 0.5));

  // planet orbit rings (compressed radii) + a planet dot each
  const planetDefs = [
    { r: 7, c: 0xb08b6a }, { r: 10, c: 0xd8a06a }, { r: 13, c: 0x4f8fd0 }, { r: 16, c: 0xd06040 },
    { r: 28, c: 0xd8b088 }, { r: 40, c: 0xe0c088 }, { r: 52, c: 0x9fd8e0 }, { r: 64, c: 0x5a7fe0 },
  ];
  for (const pd of planetDefs) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(pd.r - 0.08, pd.r + 0.08, 160), new THREE.MeshBasicMaterial({ color: 0x33456a, side: THREE.DoubleSide, transparent: true, opacity: 0.4 }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    const ang = Math.random() * 6.28;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(pd.r < 20 ? 0.5 : 1.1, 16, 12), new THREE.MeshStandardMaterial({ color: pd.c, emissive: pd.c, emissiveIntensity: 0.35, roughness: 0.8 }));
    dot.position.set(Math.cos(ang) * pd.r, 0, Math.sin(ang) * pd.r); scene.add(dot);
  }

  // asteroid belt (between r16 and r28)
  const beltGeo = new THREE.BufferGeometry();
  const bN = 1200; const bp = new Float32Array(bN * 3);
  for (let i = 0; i < bN; i++) { const a = Math.random() * 6.28, rr = 19 + Math.random() * 6; bp[i * 3] = Math.cos(a) * rr; bp[i * 3 + 1] = (Math.random() - 0.5) * 1.6; bp[i * 3 + 2] = Math.sin(a) * rr; }
  beltGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  scene.add(new THREE.Points(beltGeo, new THREE.PointsMaterial({ color: 0x9a8a72, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7 })));

  // Kuiper belt torus of icy points (r ~ 78..108)
  const kuiGeo = new THREE.BufferGeometry();
  const kN = 4000; const kp = new Float32Array(kN * 3);
  for (let i = 0; i < kN; i++) { const a = Math.random() * 6.28, rr = 78 + Math.random() * 32; kp[i * 3] = Math.cos(a) * rr; kp[i * 3 + 1] = (Math.random() - 0.5) * 10; kp[i * 3 + 2] = Math.sin(a) * rr; }
  kuiGeo.setAttribute('position', new THREE.BufferAttribute(kp, 3));
  const kuiMat = new THREE.PointsMaterial({ color: 0x9fc6e8, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0 });
  const kuiBelt = new THREE.Points(kuiGeo, kuiMat);
  scene.add(kuiBelt);

  // named dwarf planets in the belt
  const dwarfs = [
    { n: 'Plutón', ne: 'Pluto', r: 84, c: 0xd8c0a0 },
    { n: 'Eris', ne: 'Eris', r: 104, c: 0xd8d8e0 },
    { n: 'Haumea', ne: 'Haumea', r: 92, c: 0xe8e0d0 },
    { n: 'Makemake', ne: 'Makemake', r: 96, c: 0xc89878 },
    { n: 'Quaoar', ne: 'Quaoar', r: 80, c: 0xb0a0c0 },
  ];
  const dwarfTags: any[] = [];
  for (const d of dwarfs) {
    const a = Math.random() * 6.28;
    const pos = new THREE.Vector3(Math.cos(a) * d.r, (Math.random() - 0.5) * 4, Math.sin(a) * d.r);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshStandardMaterial({ color: d.c, emissive: d.c, emissiveIntensity: 0.4, roughness: 0.7 }));
    m.position.copy(pos); scene.add(m);
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(es ? d.n : d.ne), transparent: true, depthWrite: false, opacity: 0 }));
    lbl.position.copy(pos).add(new THREE.Vector3(0, 3, 0)); lbl.scale.set(12, 3.4, 1); scene.add(lbl);
    dwarfTags.push(lbl);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.kui-titlecard')!.classList.add('fade'), 2600);

  // AU scale: ring r=13 is Earth (1 AU) → AU = dist/13. Kuiper ~ r90 ≈ 7 "units"/AU => ~30-50 AU. We label the real feel.
  const DURATION = 19;
  const start = performance.now();
  let raf = 0; let lastRegion = -1; let done = false;
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = p * p * (3 - 2 * p);

    // camera dollies back and up; look at origin
    const dist = 10 + eased * 215;
    camera.position.set(Math.sin(t * 0.05) * dist * 0.1, 18 + eased * 110, dist);
    camera.lookAt(0, 0, 0);

    // region by progress
    let region = 0;
    if (p < 0.28) region = 0; else if (p < 0.5) region = 1; else if (p < 0.72) region = 2; else region = 3;
    if (region !== lastRegion) { lastRegion = region; regionEl.textContent = regions[region].t; subEl.textContent = regions[region].s; }

    // kuiper belt + dwarf labels fade in late
    const kf = Math.max(0, (p - 0.6) / 0.25);
    kuiMat.opacity = Math.min(0.9, kf * 0.9);
    dwarfTags.forEach((l: any) => (l.material.opacity = Math.min(1, kf)));

    // distance read-out (AU roughly from camera framing; map eased → ~0..50 AU)
    const au = Math.round(eased * 48);
    auEl.textContent = au + ' AU';
    kmEl.textContent = (au * 0.1496).toFixed(1) + ' ' + (es ? 'mil millones de km' : 'billion km');

    sun.rotation.y = t * 0.1;
    renderer.render(scene, camera);
    if (p >= 1 && !done) { done = true; root.classList.add('show-result'); setTimeout(() => (skipBtn.textContent = `${es ? 'Cerrar' : 'Close'} ✕`), 300); }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      scene.traverse((o: any) => { o.geometry?.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); }); });
      renderer.dispose(); root.remove(); running = false;
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

function textTex(txt: string): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.font = '600 38px IBM Plex Mono, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(200,222,248,0.96)'; g.fillText(txt, 128, 34);
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #kui-overlay{position:fixed;inset:0;z-index:201;background:#02030a;opacity:0;transition:opacity .55s ease;font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #kui-overlay.visible{opacity:1;}
  #kui-overlay .kui-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #kui-overlay .kui-hud{position:absolute;left:30px;bottom:30px;z-index:3;color:#e6eefb;text-shadow:0 2px 10px rgba(0,0,0,.9);transition:opacity .5s;}
  #kui-overlay.show-result .kui-hud{opacity:0;}
  #kui-overlay .kui-region{font-size:23px;font-weight:600;letter-spacing:.1em;}
  #kui-overlay .kui-sub{font-size:13px;opacity:.75;margin-top:5px;}
  #kui-overlay .kui-dist{margin-top:16px;}
  #kui-overlay .kui-dist label{display:block;font-size:10px;letter-spacing:.2em;opacity:.6;}
  #kui-overlay .kui-dist b{font-size:26px;font-variant-numeric:tabular-nums;}
  #kui-overlay .kui-dist i{font-size:12px;font-style:normal;opacity:.65;margin-left:8px;}
  #kui-overlay .kui-titlecard{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #kui-overlay .kui-titlecard.fade{opacity:0;}
  #kui-overlay .kui-titlecard h2{font-size:38px;letter-spacing:.2em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #kui-overlay .kui-titlecard p{font-size:13px;letter-spacing:.15em;opacity:.88;margin-top:12px;}
  #kui-overlay .kui-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:740px;margin:0 auto;padding:0 28px;text-align:center;color:#eef3ff;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #kui-overlay.show-result .kui-result{opacity:1;transform:translateY(0);}
  #kui-overlay .kui-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.2em;color:#9fc6e8;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #kui-overlay .kui-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}
  #kui-overlay .kui-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#d6e6ff;cursor:pointer;background:rgba(8,12,22,.6);border:1px solid rgba(130,170,220,.4);backdrop-filter:blur(6px);}
  #kui-overlay .kui-skip:hover{color:#fff;border-color:rgba(160,200,245,.8);}
  @media (max-width:640px){#kui-overlay .kui-titlecard h2{font-size:24px}#kui-overlay .kui-region{font-size:17px}#kui-overlay .kui-dist b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
