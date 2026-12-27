/**
 * Voyager 1 — the Pale Blue Dot (1990).
 *
 * A button appears when Voyager 1 is focused. The overlay recreates the most
 * famous photograph ever taken: from 6 billion km, Voyager turned back and
 * caught Earth as a single pale-blue pixel suspended in a band of scattered
 * sunlight. A reticle closes on the dot; then Carl Sagan's words appear.
 *
 * Rendered with a lightweight 2D canvas (the image is, after all, a photo), so
 * it needs no 3D scene.
 */
// @ts-nocheck

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const T = {
  watch: () => (isES() ? 'VER EL PUNTO AZUL PÁLIDO' : 'WATCH THE PALE BLUE DOT'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  title: () => 'VOYAGER 1',
  subtitle: () => (isES() ? 'Un punto azul pálido · 14 de febrero de 1990' : 'A Pale Blue Dot · 14 February 1990'),
  range: () => (isES() ? 'DISTANCIA A LA TIERRA' : 'DISTANCE TO EARTH'),
  find: () => (isES() ? 'LOCALIZANDO LA TIERRA…' : 'LOCATING EARTH…'),
  dot: () => (isES() ? 'La Tierra' : 'Earth'),
  quoteTitle: () => (isES() ? 'UN PUNTO AZUL PÁLIDO' : 'A PALE BLUE DOT'),
  quote: () =>
    isES()
      ? '«Mira ese punto. Eso es aquí. Eso es casa. Eso somos nosotros. Cada ser humano que existió vivió su vida ahí, en una mota de polvo suspendida en un rayo de sol.»'
      : '"Look again at that dot. That\'s here. That\'s home. That\'s us. Everyone you love, everyone you know, everyone who ever was, lived out their lives on a mote of dust suspended in a sunbeam."',
  cite: () => '— Carl Sagan',
};

let running = false;

export function initVoyager(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initVoyager, 400);
    return;
  }
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'voyager-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="vgb-ico">•</span><span class="vgb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isVoyager = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && (sel.def.id === 'voyager1' || sel.def.id === 'voyager2'));
  };
  const refresh = () => {
    btn.querySelector('.vgb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isVoyager() && !running);
  };
  app.state.on('selected', refresh);
  app.state.on('level', refresh);
  refresh();
}

export function openSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('voyager-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'voyager-overlay';
  root.innerHTML = `
    <canvas class="vg-canvas"></canvas>
    <div class="vg-hud"><div class="vg-phase"></div>
      <div class="vg-gauge"><label>${T.range()}</label><b class="vg-range">6,000,000,000 km</b></div></div>
    <div class="vg-reticle"><div class="vg-ring"></div><span class="vg-lbl">${T.dot()}</span></div>
    <div class="vg-quote"><h3>${T.quoteTitle()}</h3><p class="vg-q">${T.quote()}</p><p class="vg-cite">${T.cite()}</p></div>
    <div class="vg-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="vg-skip" type="button">${T.close()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.vg-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const phaseEl = root.querySelector('.vg-phase') as HTMLElement;
  const rangeEl = root.querySelector('.vg-range') as HTMLElement;
  const reticle = root.querySelector('.vg-reticle') as HTMLElement;
  const skipBtn = root.querySelector('.vg-skip') as HTMLButtonElement;

  let W = 0;
  let H = 0;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  // the Earth dot sits in the right-hand sunbeam
  const dotXr = 0.72;
  const dotYr = 0.42;
  // faint stars
  const stars: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < 160; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.2 });

  const resize = () => {
    W = root.clientWidth || window.innerWidth;
    H = root.clientHeight || window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.vg-titlecard')!.classList.add('fade'), 2600);

  const DURATION = 7.5;
  const start = performance.now();
  let raf = 0;
  let done = false;

  const draw = (p: number) => {
    // slow push-in toward the dot
    const zoom = 1 + p * p * 1.4;
    const cx = W * dotXr;
    const cy = H * dotYr;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    // zoom transform centred on the dot
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);

    // faint stars
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin((s.x + s.y) * 20 + performance.now() * 0.001);
      ctx.fillStyle = '#9fb0c8';
      ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    // three diagonal scattered-light bands (the camera's internal reflections)
    const bands = [
      { x: 0.26, col: 'rgba(150,120,90,0.30)' },
      { x: 0.52, col: 'rgba(120,135,120,0.26)' },
      { x: 0.72, col: 'rgba(170,140,95,0.34)' },
    ];
    for (const bnd of bands) {
      const g = ctx.createLinearGradient(bnd.x * W - 120, 0, bnd.x * W + 120, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, bnd.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(bnd.x * W, H / 2);
      ctx.rotate(0.32);
      ctx.fillRect(-180, -H, 360, H * 2);
      ctx.restore();
    }

    // the Pale Blue Dot
    ctx.save();
    ctx.shadowColor = 'rgba(140,180,235,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = 'rgb(150,185,230)';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.4, 0, 6.28);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    draw(p);

    // the range barely changes (we are 6 billion km away) — flicker the last digits
    const km = 6000000000 + Math.round(Math.sin(t) * 400000);
    rangeEl.textContent = `${km.toLocaleString('en-US')} km`;
    phaseEl.textContent = T.find();

    // reticle closes on the dot, then fades to reveal the quote
    const rp = Math.min(1, p / 0.7);
    const size = 300 - rp * 232;
    reticle.style.left = `${W * dotXr}px`;
    reticle.style.top = `${H * dotYr}px`;
    (reticle.querySelector('.vg-ring') as HTMLElement).style.width = `${size}px`;
    (reticle.querySelector('.vg-ring') as HTMLElement).style.height = `${size}px`;
    reticle.classList.toggle('on', p > 0.12 && p < 0.9);

    if (p >= 1 && !done) {
      done = true;
      root.classList.add('show-quote');
      reticle.classList.remove('on');
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      root.remove();
      running = false;
      const sel = (window as any).HELIOS_APP?.state?.get('selected');
      if (sel?.def && (sel.def.id === 'voyager1' || sel.def.id === 'voyager2'))
        document.getElementById('voyager-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #voyager-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfd4f0;
    background:linear-gradient(180deg,rgba(12,18,32,.92),rgba(6,9,18,.94));
    border:1px solid rgba(130,165,225,.4);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #voyager-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #voyager-btn:hover{color:#fff;border-color:rgba(165,195,245,.8);}
  #voyager-btn .vgb-ico{font-size:16px;color:#8ab4e8;}

  #voyager-overlay{position:fixed;inset:0;z-index:200;background:#000;opacity:0;transition:opacity .6s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #voyager-overlay.visible{opacity:1;}
  #voyager-overlay .vg-canvas{position:absolute;inset:0;display:block;}
  #voyager-overlay .vg-hud{position:absolute;left:30px;bottom:30px;color:#cfdcf2;transition:opacity .6s;}
  #voyager-overlay.show-quote .vg-hud{opacity:0;}
  #voyager-overlay .vg-phase{font-size:12px;letter-spacing:.28em;opacity:.7;margin-bottom:10px;}
  #voyager-overlay .vg-gauge label{display:block;font-size:10px;letter-spacing:.2em;opacity:.55;margin-bottom:4px;}
  #voyager-overlay .vg-gauge b{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;}

  #voyager-overlay .vg-reticle{position:absolute;transform:translate(-50%,-50%);opacity:0;transition:opacity .4s;pointer-events:none;}
  #voyager-overlay .vg-reticle.on{opacity:.9;}
  #voyager-overlay .vg-ring{border:1px solid rgba(140,180,235,.8);border-radius:50%;transform:translate(-50%,-50%);
    box-shadow:0 0 18px rgba(140,180,235,.3) inset;}
  #voyager-overlay .vg-lbl{position:absolute;left:46px;top:-8px;font-size:12px;letter-spacing:.18em;color:#bfd8ff;white-space:nowrap;}

  #voyager-overlay .vg-titlecard{position:absolute;left:0;right:0;top:38%;text-align:center;color:#fff;transition:opacity 1.1s ease;}
  #voyager-overlay .vg-titlecard.fade{opacity:0;}
  #voyager-overlay .vg-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.9);}
  #voyager-overlay .vg-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #voyager-overlay .vg-quote{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);z-index:3;
    max-width:760px;margin:0 auto;padding:0 32px;text-align:center;color:#e6eefc;opacity:0;transition:opacity 1.6s ease;pointer-events:none;}
  #voyager-overlay.show-quote .vg-quote{opacity:1;}
  #voyager-overlay .vg-quote h3{margin:0 0 20px;font-size:14px;letter-spacing:.34em;color:#9fc0ff;}
  #voyager-overlay .vg-quote .vg-q{margin:0 0 18px;font-size:19px;line-height:1.75;font-style:italic;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #voyager-overlay .vg-quote .vg-cite{margin:0;font-size:13px;letter-spacing:.14em;opacity:.7;}

  #voyager-overlay .vg-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfd4f0;cursor:pointer;
    background:rgba(6,9,18,.7);border:1px solid rgba(130,165,225,.35);backdrop-filter:blur(6px);}
  #voyager-overlay .vg-skip:hover{color:#fff;border-color:rgba(165,195,245,.75);}
  @media (max-width:640px){#voyager-overlay .vg-titlecard h2{font-size:30px}#voyager-overlay .vg-quote .vg-q{font-size:16px}}
  `;
  document.head.appendChild(s);
}
