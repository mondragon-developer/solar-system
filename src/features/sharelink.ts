/**
 * Shareable links — keep the URL hash in sync with the focused body, and restore
 * it on load. So `…/#saturn` opens straight on Saturn, and copying the address
 * bar shares exactly what you are looking at. A small "Copy link" button and the
 * `L` shortcut copy the current URL.
 *
 * Self-contained: reads window.HELIOS_APP for the registry + select()/state.
 */
// @ts-nocheck

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

let suppress = false;

export function initShareLink(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state || !app.registry) {
    setTimeout(initShareLink, 400);
    return;
  }

  const idFromHash = () => decodeURIComponent((location.hash || '').replace(/^#\/?/, '').split('&')[0].replace('body=', '')).trim().toLowerCase();

  // Restore from the URL on load.
  const initial = idFromHash();
  if (initial && app.registry.has(initial)) {
    suppress = true;
    try {
      app.select(app.registry.get(initial));
    } catch {
      /* ignore */
    }
    setTimeout(() => (suppress = false), 1200);
  }

  // Reflect the selection into the URL (without spamming history).
  app.state.on('selected', (body: any) => {
    if (suppress) return;
    const id = body && body.def && body.def.id;
    const next = id ? `#${id}` : ' ';
    if (location.hash !== next) {
      try {
        history.replaceState(null, '', id ? next : location.pathname + location.search);
      } catch {
        /* ignore */
      }
    }
  });

  // React to manual hash edits / back-forward.
  window.addEventListener('hashchange', () => {
    const id = idFromHash();
    if (id && app.registry.has(id)) {
      const sel = app.state.get('selected');
      if (!sel || !sel.def || sel.def.id !== id) {
        suppress = true;
        try {
          app.select(app.registry.get(id));
        } catch {
          /* ignore */
        }
        setTimeout(() => (suppress = false), 800);
      }
    }
  });

  // Small "copy link" affordance + the L shortcut.
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'share-btn';
  btn.type = 'button';
  btn.title = isES() ? 'Copiar enlace a esta vista (L)' : 'Copy link to this view (L)';
  btn.innerHTML = '<span>↗</span>';
  const flash = (ok: boolean) => {
    btn.classList.add(ok ? 'ok' : 'err');
    setTimeout(() => btn.classList.remove('ok', 'err'), 1100);
  };
  const copy = async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      flash(true);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        flash(true);
      } catch {
        flash(false);
      }
      ta.remove();
    }
  };
  btn.addEventListener('click', copy);
  document.body.appendChild(btn);

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.key === 'l' || e.key === 'L') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && (document.activeElement as HTMLElement).tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      copy();
    }
  });
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #share-btn{position:fixed;top:112px;left:214px;z-index:58;width:36px;height:36px;border-radius:50%;
    display:flex;align-items:center;justify-content:center;font-size:15px;color:#cfe0ff;cursor:pointer;
    background:linear-gradient(180deg,rgba(18,26,44,.82),rgba(10,14,24,.86));border:1px solid rgba(130,170,240,.4);
    transition:color .2s,border-color .2s,transform .15s;box-shadow:0 4px 16px rgba(0,0,0,.4);backdrop-filter:blur(6px);}
  #share-btn:hover{color:#fff;border-color:rgba(165,195,245,.85);transform:translateY(-1px);}
  #share-btn.ok{color:#8effb0;border-color:rgba(120,255,170,.8);}
  #share-btn.ok::after{content:'${isES() ? 'Enlace copiado' : 'Link copied'}';position:absolute;top:44px;left:50%;
    transform:translateX(-50%);white-space:nowrap;font:600 11px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em;
    color:#8effb0;background:rgba(8,14,10,.9);padding:6px 10px;border-radius:6px;border:1px solid rgba(120,255,170,.4);}
  #share-btn.err{color:#ff9a9a;border-color:rgba(255,140,140,.8);}
  @media (max-width:640px){#share-btn{top:92px;left:auto;right:16px;}}
  `;
  document.head.appendChild(s);
}
