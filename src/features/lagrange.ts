/**
 * Lagrange points — the parking spots of gravity.
 *
 * A trigger appears when the James Webb telescope (which sits at Sun–Earth L2)
 * is focused; opening it shows a co-rotating top-down diagram of the Sun–Earth
 * system with all five Lagrange points marked, the L4/L5 equilateral triangles
 * drawn, and a note of what rides at each (SOHO at L1, JWST at L2, Trojans at
 * L4/L5). Distances to L1/L2 are exaggerated for legibility and labelled as such.
 *
 * Pure overlay — reads only window.HELIOS_APP. Bilingual.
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
let autoOffered = false;

const T = {
  watch: () => (isES() ? 'PUNTOS DE LAGRANGE' : 'LAGRANGE POINTS'),
};

export function initLagrange(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initLagrange, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'lag-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="lagb-ico">🛰</span><span class="lagb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isJWST = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'jwst');
  };
  const refresh = () => {
    btn.querySelector('.lagb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isJWST() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isJWST() && !running && !autoOffered) {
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
  document.getElementById('lag-btn')?.classList.remove('show');
  const es = isES();

  const root = document.createElement('div');
  root.id = 'lag-overlay';
  root.innerHTML = `
    <canvas class="lag-canvas"></canvas>
    <div class="lag-legend">
      <div class="lag-li"><b>L1</b><span>${es ? 'SOHO · DSCOVR — vigilan el Sol' : 'SOHO · DSCOVR — watch the Sun'}</span></div>
      <div class="lag-li"><b>L2</b><span>${es ? 'JWST · Gaia · Euclid — miran al espacio profundo' : 'JWST · Gaia · Euclid — stare into deep space'}</span></div>
      <div class="lag-li"><b>L3</b><span>${es ? 'oculto tras el Sol' : 'hidden behind the Sun'}</span></div>
      <div class="lag-li"><b>L4 · L5</b><span>${es ? 'asteroides troyanos — estables, atrapan polvo' : 'Trojan asteroids — stable, they trap dust'}</span></div>
    </div>
    <div class="lag-result"><h3>${es ? 'APARCADEROS GRAVITACIONALES' : 'GRAVITATIONAL PARKING SPOTS'}</h3>
      <p>${es
        ? 'En estos cinco puntos la gravedad del Sol y de la Tierra se combinan para que un objeto gire al mismo ritmo que la Tierra, quedándose “quieto” respecto a ella. Por eso aparcamos ahí los telescopios: gastan muy poco combustible para mantenerse. El JWST orbita L2, a 1.5 millones de km de aquí, siempre en la sombra de la Tierra para mantenerse frío.'
        : 'At these five points the Sun’s and Earth’s gravity combine so an object circles at the same rate as Earth, staying “still” relative to it. That’s why we park telescopes there — they burn almost no fuel to hold station. JWST orbits L2, 1.5 million km out, always in Earth’s shadow to stay cold.'}</p></div>
    <div class="lag-titlecard"><h2>${es ? 'PUNTOS DE LAGRANGE' : 'LAGRANGE POINTS'}</h2><p>${es ? 'Sistema Sol–Tierra' : 'The Sun–Earth system'}</p></div>
    <button class="lag-skip" type="button">${es ? 'Cerrar' : 'Close'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.lag-canvas') as HTMLCanvasElement;
  const skipBtn = root.querySelector('.lag-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04050c);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(0, 46, 20);
  camera.lookAt(0, 0, 0);

  // stars
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) { sp[i * 3] = (Math.random() - 0.5) * 300; sp[i * 3 + 1] = (Math.random() - 0.5) * 60 - 30; sp[i * 3 + 2] = (Math.random() - 0.5) * 300; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7 })));

  // co-rotating system group (slow spin to show orbital motion)
  const sys = new THREE.Group();
  scene.add(sys);

  const D = 18; // exaggerated Sun–Earth distance

  // Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 28), new THREE.MeshBasicMaterial({ color: 0xffdf8a }));
  sys.add(sun);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 28), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, uniforms: {},
    vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vN;void main(){float e=pow(1.-abs(vN.z),2.0);gl_FragColor=vec4(1.0,0.82,0.45,e*0.85);}',
  }));
  glow.scale.setScalar(1.8); sys.add(glow);

  // Earth orbit ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(D - 0.06, D + 0.06, 128), new THREE.MeshBasicMaterial({ color: 0x33456a, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
  ring.rotation.x = -Math.PI / 2; sys.add(ring);

  // Earth at +X
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1.1, 36, 24), new THREE.MeshStandardMaterial({ color: 0x3f7fd0, emissive: 0x18314f, emissiveIntensity: 0.6, roughness: 0.8 }));
  earth.position.set(D, 0, 0); sys.add(earth);
  sys.add(new THREE.PointLight(0xffffff, 1.2, 0, 0));
  const eLight = new THREE.DirectionalLight(0xffffff, 1.4); eLight.position.set(-1, 0.4, 0.3); sys.add(eLight);

  // Lagrange point positions (exaggerated L1/L2 offsets)
  const off = 3.2;
  const pts = {
    L1: new THREE.Vector3(D - off, 0, 0),
    L2: new THREE.Vector3(D + off, 0, 0),
    L3: new THREE.Vector3(-D, 0, 0),
    L4: new THREE.Vector3(D * 0.5, 0, -D * 0.866),
    L5: new THREE.Vector3(D * 0.5, 0, D * 0.866),
  };

  // dashed geometry triangles for L4/L5 (Sun–Earth–L4 and Sun–Earth–L5)
  const mkTri = (pt: THREE.Vector3) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(D, 0, 0), pt, new THREE.Vector3(0, 0, 0)]);
    const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: 0x4a6690, dashSize: 0.6, gapSize: 0.5, transparent: true, opacity: 0.45 }));
    line.computeLineDistances(); sys.add(line);
  };
  mkTri(pts.L4); mkTri(pts.L5);

  // point markers (glowing dot + text label) and store for pulsing
  const markers: any[] = [];
  const addPoint = (label: string, pos: THREE.Vector3, color: number, big = false) => {
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    dot.position.copy(pos); dot.scale.setScalar(big ? 3.4 : 2.6); sys.add(dot);
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(label), transparent: true, depthWrite: false }));
    lbl.position.copy(pos).add(new THREE.Vector3(0, 0, 2.4)); lbl.scale.set(4.4, 1.3, 1); sys.add(lbl);
    markers.push(dot);
  };
  addPoint('L1', pts.L1, 0x8fd0ff);
  addPoint('L2', pts.L2, 0xffc070, true);
  addPoint('L3', pts.L3, 0x9fb0d0);
  addPoint('L4', pts.L4, 0x9fe0a0);
  addPoint('L5', pts.L5, 0x9fe0a0);

  // JWST marker at L2
  const jwst = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd700 }));
  jwst.position.copy(pts.L2); sys.add(jwst);
  const jlbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex('JWST', 30, 'rgba(255,215,120,0.95)'), transparent: true, depthWrite: false }));
  jlbl.position.copy(pts.L2).add(new THREE.Vector3(0, 0, -2.2)); jlbl.scale.set(4.2, 1.2, 1); sys.add(jlbl);

  // Sun & Earth text labels
  const addTag = (txt: string, pos: THREE.Vector3, dz: number) => {
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(txt, 30, 'rgba(230,238,255,0.9)'), transparent: true, depthWrite: false }));
    lbl.position.copy(pos).add(new THREE.Vector3(0, 0, dz)); lbl.scale.set(5.2, 1.4, 1); sys.add(lbl);
  };
  addTag(es ? 'SOL' : 'SUN', new THREE.Vector3(0, 0, 0), -4);
  addTag(es ? 'TIERRA' : 'EARTH', new THREE.Vector3(D, 0, 0), 2.6);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.lag-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-legend'), 3000);
  setTimeout(() => root.classList.add('show-result'), 10000);

  const start = performance.now();
  let raf = 0;
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    sys.rotation.y = t * 0.12; // co-rotation
    const pulse = 0.8 + 0.3 * Math.sin(t * 2.2);
    markers.forEach((m, i) => m.scale.setScalar((i === 1 ? 3.4 : 2.6) * pulse));
    renderer.render(scene, camera);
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
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'jwst')
        document.getElementById('lag-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

function dotTex(color: number): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const hex = '#' + (color & 0xffffff).toString(16).padStart(6, '0');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.3, hex); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 32, 0, 6.28); g.fill();
  return new THREE.CanvasTexture(c);
}

function textTex(txt: string, size = 44, color = 'rgba(200,215,245,0.96)'): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72;
  const g = c.getContext('2d')!;
  g.font = `600 ${size}px IBM Plex Mono, monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(txt, 128, 38);
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #lag-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#cfe0ff;
    background:linear-gradient(180deg,rgba(20,28,48,.92),rgba(10,14,26,.94));
    border:1px solid rgba(130,170,240,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #lag-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #lag-btn:hover{color:#fff;border-color:rgba(160,195,255,.85);}
  #lag-btn .lagb-ico{font-size:15px;}
  #lag-btn.pulse{animation:lagpulse 1.1s ease-in-out infinite;}
  @keyframes lagpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(130,170,240,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(130,170,240,0)}}

  #lag-overlay{position:fixed;inset:0;z-index:200;background:#04050c;opacity:0;transition:opacity .55s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #lag-overlay.visible{opacity:1;}
  #lag-overlay .lag-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}

  #lag-overlay .lag-legend{position:absolute;left:30px;bottom:30px;z-index:3;display:flex;flex-direction:column;gap:9px;
    opacity:0;transition:opacity .6s;color:#dfe8fa;text-shadow:0 2px 8px rgba(0,0,0,.9);}
  #lag-overlay.show-legend .lag-legend{opacity:1;}
  #lag-overlay.show-result .lag-legend{opacity:0;}
  #lag-overlay .lag-li{display:flex;align-items:baseline;gap:12px;font-size:12.5px;}
  #lag-overlay .lag-li b{color:#9fc4ff;min-width:52px;letter-spacing:.1em;}
  #lag-overlay .lag-li span{opacity:.82;}

  #lag-overlay .lag-titlecard{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #lag-overlay .lag-titlecard.fade{opacity:0;}
  #lag-overlay .lag-titlecard h2{font-size:38px;letter-spacing:.18em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #lag-overlay .lag-titlecard p{font-size:13px;letter-spacing:.16em;opacity:.88;margin-top:12px;}

  #lag-overlay .lag-result{position:absolute;left:0;right:0;bottom:7vh;z-index:4;max-width:740px;margin:0 auto;padding:0 28px;
    text-align:center;color:#eef3ff;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #lag-overlay.show-result .lag-result{opacity:1;transform:translateY(0);}
  #lag-overlay .lag-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.2em;color:#9fc4ff;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #lag-overlay .lag-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}

  #lag-overlay .lag-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#d6e3ff;cursor:pointer;
    background:rgba(10,14,24,.6);border:1px solid rgba(130,165,235,.4);backdrop-filter:blur(6px);}
  #lag-overlay .lag-skip:hover{color:#fff;border-color:rgba(160,195,255,.8);}
  @media (max-width:640px){#lag-overlay .lag-titlecard h2{font-size:24px}#lag-overlay .lag-li{font-size:11px}}
  `;
  document.head.appendChild(s);
}
