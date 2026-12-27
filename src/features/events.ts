/**
 * Cosmic events timeline — a curated list of real upcoming sky events, each with
 * a "take me there" that jumps the time machine to the date and focuses the body
 * involved. Turns the simulation into a "what can I see, and when?" guide and
 * ties together the time machine, the bodies and the mission animations (e.g.
 * jumping to Apophis's 2029 date surfaces its flyby animation).
 *
 * Self-contained: reads window.HELIOS_APP for state + registry + select().
 */
// @ts-nocheck
import { openEclipse } from './eclipse';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

const EPOCH = Date.UTC(2026, 6, 6); // simDays === 0

interface Ev {
  date: string; // YYYY-MM-DD
  icon: string;
  body?: string; // registry id to focus
  eclipse?: 'solar' | 'lunar'; // if set, "GO" opens the eclipse simulation
  en: [string, string];
  es: [string, string];
}

// Real events, mostly post-epoch (2026-07-06). Dates are the accepted calendar
// dates of each event.
const EVENTS: Ev[] = [
  {
    date: '2026-08-12', icon: '🌑', body: 'sol', eclipse: 'solar',
    en: ['Total solar eclipse', 'The Moon’s shadow sweeps across Iceland and northern Spain — the first totality in Europe since 1999.'],
    es: ['Eclipse solar total', 'La sombra de la Luna cruza Islandia y el norte de España — la primera totalidad en Europa desde 1999.'],
  },
  {
    date: '2026-12-14', icon: '☄️', body: 'earth',
    en: ['Geminids meteor shower', 'Up to 120 meteors an hour — debris from asteroid 3200 Phaethon burning in Earth’s sky.'],
    es: ['Lluvia de meteoros Gemínidas', 'Hasta 120 meteoros por hora — escombros del asteroide 3200 Faetón ardiendo en el cielo.'],
  },
  {
    date: '2027-02-19', icon: '🔴', body: 'mars',
    en: ['Mars at opposition', 'Mars lies opposite the Sun — at its closest, brightest and best for the whole night.'],
    es: ['Marte en oposición', 'Marte queda opuesto al Sol — en su punto más cercano, brillante y visible toda la noche.'],
  },
  {
    date: '2027-08-02', icon: '🌑', body: 'sol', eclipse: 'solar',
    en: ['The “Great” solar eclipse', 'Totality lasts 6m 23s over Egypt and Saudi Arabia — the longest on land until 2114.'],
    es: ['El “Gran” eclipse solar', 'La totalidad dura 6 min 23 s sobre Egipto y Arabia — la más larga en tierra hasta 2114.'],
  },
  {
    date: '2028-12-31', icon: '🌕', body: 'moon', eclipse: 'lunar',
    en: ['Total lunar eclipse', 'The full Moon slides fully into Earth’s shadow and turns blood-red to end the year.'],
    es: ['Eclipse lunar total', 'La Luna llena entra del todo en la sombra de la Tierra y se tiñe de rojo para cerrar el año.'],
  },
  {
    date: '2029-04-13', icon: '⚠️', body: 'apophis',
    en: ['Apophis flies past Earth', 'A 375 m asteroid passes inside the ring of geostationary satellites — visible to the naked eye.'],
    es: ['Apophis pasa junto a la Tierra', 'Un asteroide de 375 m pasa por dentro del anillo de satélites geoestacionarios — visible a simple vista.'],
  },
  {
    date: '2032-12-15', icon: '🪐', body: 'saturn',
    en: ['Saturn’s rings edge-on', 'From Earth the rings nearly vanish as we cross their plane — a view that comes twice in ~29 years.'],
    es: ['Anillos de Saturno de canto', 'Desde la Tierra los anillos casi desaparecen al cruzar su plano — una vista que ocurre dos veces cada ~29 años.'],
  },
  {
    date: '2061-07-28', icon: '☄️', body: 'halley',
    en: ['Halley’s Comet returns', 'The most famous comet swings back toward the Sun — the one comet many people see twice in a lifetime.'],
    es: ['Vuelve el cometa Halley', 'El cometa más famoso regresa hacia el Sol — el único que muchos ven dos veces en la vida.'],
  },
];

let open = false;

export function initEvents(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state || !app.registry) {
    setTimeout(initEvents, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'ev-btn';
  btn.type = 'button';
  btn.innerHTML = `<span>🗓</span><span class="ev-tx">${isES() ? 'EVENTOS' : 'EVENTS'}</span>`;
  btn.addEventListener('click', () => toggle());
  document.body.appendChild(btn);
  setInterval(() => {
    const tx = btn.querySelector('.ev-tx');
    if (tx) tx.textContent = isES() ? 'EVENTOS' : 'EVENTS';
  }, 1500);

  const panel = document.createElement('div');
  panel.id = 'ev-panel';
  document.body.appendChild(panel);

  const fmtDate = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString(isES() ? 'es-ES' : 'en-US', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    });
  };

  const jump = (ev: Ev) => {
    const [y, m, day] = ev.date.split('-').map(Number);
    const ms = Date.UTC(y, m - 1, day, 12);
    app.state.s.simDays = (ms - EPOCH) / 864e5;
    // Pause the clock so it holds on the event's date (time otherwise runs at
    // ~1 day/second). The user resumes with the speed controls.
    try {
      app.state.set('speed', 0);
    } catch {
      /* ignore */
    }
    try {
      app.galaxy?.clear?.();
    } catch {
      /* ignore */
    }
    if (ev.body && app.registry.has(ev.body)) {
      try {
        app.select(app.registry.get(ev.body));
      } catch {
        /* ignore */
      }
    }
    toggle(false);
    if (ev.eclipse) {
      const [title, subtitle] = isES() ? ev.es : ev.en;
      setTimeout(() => openEclipse(ev.eclipse, { title: title.toUpperCase(), subtitle }), 350);
    }
  };

  const render = () => {
    const es = isES();
    panel.innerHTML =
      `<div class="ev-head"><span>${es ? 'EVENTOS CÓSMICOS' : 'COSMIC EVENTS'}</span>` +
      `<button class="ev-x" type="button" aria-label="close">✕</button></div>` +
      `<div class="ev-list"></div>` +
      `<div class="ev-foot">${es ? 'Pulsa un evento para saltar a su fecha' : 'Tap an event to jump to its date'}</div>`;
    const list = panel.querySelector('.ev-list') as HTMLElement;
    for (const ev of EVENTS) {
      const [title, desc] = es ? ev.es : ev.en;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ev-row';
      row.innerHTML =
        `<span class="ev-ico">${ev.icon}</span>` +
        `<span class="ev-body"><span class="ev-date">${fmtDate(ev.date)}</span>` +
        `<span class="ev-title"></span><span class="ev-desc"></span></span>` +
        `<span class="ev-go">${es ? 'IR →' : 'GO →'}</span>`;
      (row.querySelector('.ev-title') as HTMLElement).textContent = title;
      (row.querySelector('.ev-desc') as HTMLElement).textContent = desc;
      row.addEventListener('click', () => jump(ev));
      list.appendChild(row);
    }
    panel.querySelector('.ev-x')!.addEventListener('click', () => toggle(false));
  };

  const toggle = (force?: boolean) => {
    open = force === undefined ? !open : force;
    if (open) render();
    panel.classList.toggle('open', open);
    btn.classList.toggle('active', open);
  };

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.key === 'e' || e.key === 'E') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && (document.activeElement as HTMLElement).tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      toggle();
    }
  });
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #ev-btn{position:fixed;top:204px;left:30px;z-index:58;display:flex;align-items:center;gap:8px;
    padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;
    color:#ffe0b0;background:linear-gradient(180deg,rgba(40,30,12,.82),rgba(22,16,6,.86));
    border:1px solid rgba(255,190,110,.4);cursor:pointer;transition:color .2s,border-color .2s,transform .15s;
    box-shadow:0 4px 16px rgba(0,0,0,.4);backdrop-filter:blur(6px);}
  #ev-btn:hover{color:#fff;border-color:rgba(255,210,150,.85);transform:translateY(-1px);}
  #ev-btn.active{color:#fff;border-color:rgba(255,210,150,.9);background:linear-gradient(180deg,rgba(60,44,18,.9),rgba(32,22,10,.92));}
  #ev-btn span:first-child{font-size:13px;}

  #ev-panel{position:fixed;left:30px;top:252px;z-index:59;width:480px;max-width:92vw;max-height:min(620px,70vh);
    display:flex;flex-direction:column;border-radius:14px;opacity:0;transform:translateY(-8px);pointer-events:none;
    transition:opacity .35s,transform .35s;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f2e6cd;
    background:linear-gradient(180deg,rgba(16,13,8,.94),rgba(10,8,5,.96));
    border:1px solid rgba(255,195,120,.3);box-shadow:0 14px 44px rgba(0,0,0,.6);backdrop-filter:blur(12px);overflow:hidden;}
  #ev-panel.open{opacity:1;transform:translateY(0);pointer-events:auto;}
  #ev-panel .ev-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px 10px;
    font-size:11px;letter-spacing:.28em;color:#ffcf8c;border-bottom:1px solid rgba(255,195,120,.14);}
  #ev-panel .ev-x{width:24px;height:24px;border-radius:50%;background:transparent;border:1px solid rgba(255,195,120,.3);
    color:#f0d4a0;cursor:pointer;font-size:11px;}
  #ev-panel .ev-x:hover{color:#fff;border-color:rgba(255,215,160,.7);}
  #ev-panel .ev-list{overflow-y:auto;padding:6px;}
  #ev-panel .ev-row{display:flex;align-items:flex-start;gap:12px;width:100%;text-align:left;padding:12px 12px;
    background:transparent;border:0;border-radius:10px;cursor:pointer;color:inherit;transition:background .15s;}
  #ev-panel .ev-row:hover{background:rgba(255,190,110,.09);}
  #ev-panel .ev-ico{font-size:20px;line-height:1.1;flex:0 0 24px;}
  #ev-panel .ev-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0;}
  #ev-panel .ev-date{font-size:10px;letter-spacing:.14em;color:#ffb060;}
  #ev-panel .ev-title{font-size:14px;font-weight:600;color:#fdeccf;}
  #ev-panel .ev-desc{font-size:11.5px;line-height:1.5;color:rgba(242,230,205,.72);}
  #ev-panel .ev-go{align-self:center;flex:0 0 auto;font-size:11px;letter-spacing:.12em;color:#ffd79a;
    border:1px solid rgba(255,190,110,.35);border-radius:999px;padding:5px 10px;transition:background .15s,color .15s;}
  #ev-panel .ev-row:hover .ev-go{background:rgba(255,190,110,.2);color:#fff;}
  #ev-panel .ev-foot{padding:9px 16px;font-size:10px;letter-spacing:.1em;color:rgba(242,230,205,.45);
    border-top:1px solid rgba(255,195,120,.12);text-align:center;}
  @media (max-width:640px){#ev-btn{top:176px;left:14px;}#ev-panel{left:14px;right:14px;width:auto;top:222px;}}
  `;
  document.head.appendChild(s);
}
