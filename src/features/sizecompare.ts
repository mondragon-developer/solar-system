/**
 * Size comparator — an educational overlay that draws the focused body beside
 * Earth (or, when Earth is focused, beside Jupiter) at true relative scale, so
 * the sizes can be grasped at a glance. Toggled by a button or the `C` shortcut.
 *
 * Self-contained: reads window.HELIOS_APP for the registry + state.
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
  btn: () => (isES() ? 'COMPARAR TAMAÑO' : 'COMPARE SIZE'),
  title: () => (isES() ? 'COMPARACIÓN DE TAMAÑO' : 'SIZE COMPARISON'),
  diam: () => (isES() ? 'diámetro' : 'diameter'),
  times: (n: string) => (isES() ? `${n}× la Tierra` : `${n}× Earth`),
  timesOf: (n: string, name: string) => (isES() ? `${n}× ${name}` : `${n}× ${name}`),
};

let open = false;

function body(id: string): any {
  const app = (window as any).HELIOS_APP;
  return app?.registry?.get(id) || null;
}
function kmOf(b: any): number {
  return (b && b.def && b.def.km) || 0;
}

export function initSizeCompare(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state || !app.registry) {
    setTimeout(initSizeCompare, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'cmp-btn';
  btn.type = 'button';
  btn.innerHTML = `<span>⟷</span><span class="cmp-tx">${T.btn()}</span>`;
  btn.addEventListener('click', () => toggle());
  document.body.appendChild(btn);
  setInterval(() => {
    const tx = btn.querySelector('.cmp-tx');
    if (tx && tx.textContent !== T.btn()) tx.textContent = T.btn();
  }, 1500);

  const panel = document.createElement('div');
  panel.id = 'cmp-panel';
  panel.innerHTML = `<button class="cmp-x" type="button" aria-label="close">✕</button>
    <div class="cmp-title"></div><canvas class="cmp-canvas"></canvas><div class="cmp-legend"></div>`;
  document.body.appendChild(panel);
  panel.querySelector('.cmp-x')!.addEventListener('click', () => toggle(false));

  const draw = () => {
    const sel = app.state.get('selected');
    const focus = sel && sel.def ? sel : body('earth');
    if (!focus) return;
    // reference: Earth, unless Earth is focused -> Jupiter
    const refId = focus.def.id === 'earth' ? 'jupiter' : 'earth';
    const ref = body(refId);
    if (!ref) return;

    const a = focus;
    const b = ref;
    const kmA = kmOf(a);
    const kmB = kmOf(b);
    if (!kmA || !kmB) return;

    (panel.querySelector('.cmp-title') as HTMLElement).textContent = T.title();
    const canvas = panel.querySelector('.cmp-canvas') as HTMLCanvasElement;
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    const W = 420;
    const H = 230;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    const g = canvas.getContext('2d')!;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, W, H);

    const maxKm = Math.max(kmA, kmB);
    const maxR = 92; // px for the larger body
    const rA = (kmA / maxKm) * maxR;
    const rB = (kmB / maxKm) * maxR;
    const cy = 112;
    const xA = 128;
    const xB = 300;

    const paint = (x: number, r: number, bdy: any, label: string, dim: string) => {
      g.save();
      g.beginPath();
      g.arc(x, cy, Math.max(2, r), 0, 6.28);
      const col = '#' + ((bdy.def.color || 0x8899aa).toString(16).padStart(6, '0'));
      const grad = g.createRadialGradient(x - r * 0.3, cy - r * 0.3, r * 0.1, x, cy, r);
      grad.addColorStop(0, lighten(col, 0.3));
      grad.addColorStop(1, darken(col, 0.35));
      g.fillStyle = grad;
      g.fill();
      g.restore();
      g.fillStyle = '#f0e9d8';
      g.font = "600 13px 'IBM Plex Mono',monospace";
      g.textAlign = 'center';
      g.fillText((bdy.def.name || label).toUpperCase(), x, cy + maxR + 24);
      g.fillStyle = 'rgba(240,233,216,.6)';
      g.font = "11px 'IBM Plex Mono',monospace";
      g.fillText(dim, x, cy + maxR + 40);
    };
    paint(xB, rB, b, b.def.name, `${(kmB * 2).toLocaleString('en-US')} km`);
    paint(xA, rA, a, a.def.name, `${(kmA * 2).toLocaleString('en-US')} km`);

    // ratio legend
    const ratio = kmA / kmB;
    const rStr = ratio >= 1 ? ratio.toFixed(ratio >= 10 ? 0 : 1) : (1 / ratio).toFixed(ratio > 0.1 ? 1 : 0);
    const legend = panel.querySelector('.cmp-legend') as HTMLElement;
    if (refId === 'earth') {
      legend.textContent =
        ratio >= 1
          ? `${a.def.name}: ${T.times(rStr)}`
          : isES()
            ? `La Tierra: ${rStr}× ${a.def.name}`
            : `Earth: ${rStr}× ${a.def.name}`;
    } else {
      legend.textContent = ratio >= 1 ? T.timesOf(rStr, b.def.name) : `${b.def.name}: ${rStr}× ${a.def.name}`;
    }
  };

  const toggle = (force?: boolean) => {
    open = force === undefined ? !open : force;
    panel.classList.toggle('open', open);
    btn.classList.toggle('active', open);
    if (open) draw();
  };

  app.state.on('selected', () => {
    if (open) draw();
  });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.key === 'c' || e.key === 'C') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && (document.activeElement as HTMLElement).tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      toggle();
    }
  });
}

function lighten(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * amt);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * amt);
  const b = Math.min(255, (n & 255) + 255 * amt);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function darken(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 255) * (1 - amt));
  const g = Math.max(0, ((n >> 8) & 255) * (1 - amt));
  const b = Math.max(0, (n & 255) * (1 - amt));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #cmp-btn{position:fixed;top:158px;left:30px;z-index:58;display:flex;align-items:center;gap:8px;
    padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;
    color:#cfe0ff;background:linear-gradient(180deg,rgba(18,26,44,.82),rgba(10,14,24,.86));
    border:1px solid rgba(130,170,240,.4);cursor:pointer;transition:color .2s,border-color .2s,transform .15s;
    box-shadow:0 4px 16px rgba(0,0,0,.4);backdrop-filter:blur(6px);}
  #cmp-btn:hover{color:#fff;border-color:rgba(165,195,245,.85);transform:translateY(-1px);}
  #cmp-btn.active{color:#fff;border-color:rgba(165,195,245,.9);background:linear-gradient(180deg,rgba(30,44,74,.9),rgba(16,22,38,.92));}
  #cmp-btn span:first-child{font-size:14px;}

  #cmp-panel{position:fixed;left:30px;top:206px;z-index:59;width:460px;max-width:92vw;padding:16px 20px 18px;
    border-radius:14px;opacity:0;transform:translateY(-8px);pointer-events:none;transition:opacity .35s,transform .35s;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f2e6cd;
    background:linear-gradient(180deg,rgba(14,18,30,.92),rgba(8,11,20,.95));
    border:1px solid rgba(130,170,240,.3);box-shadow:0 12px 40px rgba(0,0,0,.55);backdrop-filter:blur(10px);}
  #cmp-panel.open{opacity:1;transform:translateY(0);pointer-events:auto;}
  #cmp-panel .cmp-x{position:absolute;top:10px;right:12px;width:24px;height:24px;border-radius:50%;background:transparent;
    border:1px solid rgba(150,180,235,.3);color:#cfe0ff;cursor:pointer;font-size:11px;}
  #cmp-panel .cmp-x:hover{color:#fff;border-color:rgba(180,205,245,.7);}
  #cmp-panel .cmp-title{font-size:11px;letter-spacing:.28em;color:#9fc0ff;margin-bottom:8px;}
  #cmp-panel .cmp-canvas{display:block;margin:0 auto;}
  #cmp-panel .cmp-legend{text-align:center;font-size:13px;letter-spacing:.04em;margin-top:6px;color:#ffd79a;}
  @media (max-width:640px){#cmp-btn{top:134px;left:14px;}#cmp-panel{left:14px;right:14px;width:auto;top:176px;}}
  `;
  document.head.appendChild(s);
}
