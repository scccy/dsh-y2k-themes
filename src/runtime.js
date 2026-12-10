// Client-side Cordis runtime for dsh-y2k-themes (assembled into lib/client.js by scripts/build.mjs).
/* global React, PKG_ID, THEME_ORDER, THEMES, SKIN_CSS, FALLBACK_ICONS, FALLBACK_AVATARS, toMars */

const K_ENABLED = 'dsh.y2k.enabled';
const K_THEME = 'dsh.y2k.theme';
const K_NICK = 'dsh.y2k.nick';

function lsGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, String(v)); } catch {}
}

function createStore() {
  // Local install: keep the existing appearance until the user opts in.
  let enabled = lsGet(K_ENABLED) === '1';
  const savedT = lsGet(K_THEME);
  let themeId = savedT && THEMES[savedT] ? savedT : 'qq2006-classic';
  let nick = (lsGet(K_NICK) || '').trim() || '涐';

  const listeners = new Set();
  const emit = () => { for (const fn of [...listeners]) { try { fn(); } catch {} } };

  return {
    get: () => ({ enabled, themeId, nick }),
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    setTheme: (id) => {
      if (!THEMES[id]) return;
      themeId = id;
      enabled = true;
      lsSet(K_THEME, id);
      lsSet(K_ENABLED, '1');
      emit();
    },
    setEnabled: (v) => {
      enabled = !!v;
      lsSet(K_ENABLED, enabled ? '1' : '0');
      emit();
    },
    setNick: (v) => {
      const clean = String(v || '').trim().slice(0, 16) || '涐';
      nick = clean;
      lsSet(K_NICK, clean);
      emit();
    },
  };
}

function resolveMode(themeSvc) {
  try {
    if (themeSvc && typeof themeSvc.getTheme === 'function') {
      const snap = themeSvc.getTheme();
      if (snap && snap.active && (snap.active.colorScheme === 'dark' || snap.active.colorScheme === 'light')) {
        return snap.active.colorScheme;
      }
    }
  } catch {}
  if (typeof document !== 'undefined') {
    if (document.documentElement.hasAttribute('data-ds-dark-theme')) return 'dark';
    if (document.documentElement.style.colorScheme === 'dark') return 'dark';
  }
  return 'light';
}

function isLightHex(hex) {
  const s = String(hex || '').trim().replace(/^#/, '');
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  if (full.length !== 6) return true;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) >= 140;
}

function detectAgentBusy() {
  if (document.querySelector('[data-sending="true"], [data-status="running"], [data-composer-card] [class*="sendingSpinner"]')) {
    return true;
  }
  return false;
}

function applyCssVars(theme, mode) {
  const root = document.documentElement;
  const vars = theme[mode] || theme.light;
  root.classList.add('y2k-dsh-skin');
  root.setAttribute('data-y2k-theme', theme.id);
  root.setAttribute('data-y2k-mode', mode);
  root.setAttribute('data-y2k-title-light', isLightHex(vars['title-fg']) ? '1' : '0');
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty('--q-' + k, String(v));
  }
}

function clearCssVars() {
  const root = document.documentElement;
  root.classList.remove('y2k-dsh-skin');
  root.removeAttribute('data-y2k-theme');
  root.removeAttribute('data-y2k-mode');
  root.removeAttribute('data-y2k-title-light');
  const sample = THEMES[THEME_ORDER[0]].light;
  for (const k of Object.keys(sample)) {
    root.style.removeProperty('--q-' + k);
  }
}

function removeInjectedDom() {
  for (const id of ['y2k-dsh-profile', 'y2k-dsh-widget', 'y2k-dsh-infobar', 'y2k-dsh-title', 'y2k-dsh-switcher']) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
  document.querySelectorAll('.y2k-dsh-row-av').forEach((n) => n.remove());
  document.querySelectorAll('[data-y2k-prefix]').forEach((n) => n.removeAttribute('data-y2k-prefix'));
}

function formatNick(theme, mode, nick) {
  const tmpl = mode === 'dark' ? theme.nickDarkTmpl : theme.nickLightTmpl;
  if (tmpl && tmpl.includes('@ME@')) return tmpl.replace('@ME@', nick);
  return nick;
}

function getAssets(assetsState, tid) {
  const icons = Object.assign({}, FALLBACK_ICONS, assetsState.icons || {});
  const fbPool = FALLBACK_AVATARS[tid] || [];
  const hydratedPool = (assetsState.rowAvatars && assetsState.rowAvatars[tid] && assetsState.rowAvatars[tid].length)
    ? assetsState.rowAvatars[tid]
    : fbPool;
  const mainAv = (assetsState.avatars && assetsState.avatars[tid]) || hydratedPool[0] || '';
  return { icons, mainAv, rowPool: hydratedPool };
}

function syncProfileCard(theme, mode, nick, assetsState, busy) {
  const newSessRow = document.querySelector('[class*="_sidebarCol"] [class*="_newSessionRow"]');
  if (!newSessRow || !newSessRow.parentElement) return;
  let card = document.getElementById('y2k-dsh-profile');
  if (!card) {
    card = document.createElement('div');
    card.id = 'y2k-dsh-profile';
    card.innerHTML =
      '<div class="y2k-av-wrap">' +
        '<img class="y2k-av" alt="" />' +
        '<img class="y2k-online" alt="" />' +
      '</div>' +
      '<div class="y2k-meta">' +
        '<div class="y2k-nick-row"><span class="y2k-nick"></span><span class="y2k-status-tag"></span></div>' +
        '<div class="y2k-levels"></div>' +
        '<div class="y2k-sign"></div>' +
      '</div>';
  }
  if (card.parentElement !== newSessRow.parentElement || card.nextElementSibling !== newSessRow) {
    newSessRow.parentElement.insertBefore(card, newSessRow);
  }
  const { icons, mainAv } = getAssets(assetsState, theme.id);
  const av = card.querySelector('.y2k-av');
  if (av && mainAv && av.getAttribute('src') !== mainAv) av.setAttribute('src', mainAv);
  const lamp = card.querySelector('.y2k-online');
  const lampSrc = busy ? icons.busy : icons.online;
  if (lamp && lampSrc && lamp.getAttribute('src') !== lampSrc) lamp.setAttribute('src', lampSrc);

  card.setAttribute('data-busy', busy ? '1' : '0');
  const tag = card.querySelector('.y2k-status-tag');
  const tagTxt = busy ? '忙碌中' : '在线';
  if (tag && tag.textContent !== tagTxt) tag.textContent = tagTxt;

  const nickEl = card.querySelector('.y2k-nick');
  const displayNick = formatNick(theme, mode, nick);
  if (nickEl && nickEl.textContent !== displayNick) nickEl.textContent = displayNick;

  const lv = card.querySelector('.y2k-levels');
  const ver = assetsState.hydrated ? 'h' : 'f';
  if (lv && lv.dataset.ver !== ver) {
    lv.dataset.ver = ver;
    lv.innerHTML = '';
    for (const src of [icons.vip, icons.sun, icons.moon, icons.moon, icons.star]) {
      if (!src) continue;
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      lv.appendChild(img);
    }
  }
  const signEl = card.querySelector('.y2k-sign');
  if (signEl && signEl.textContent !== theme.sign) signEl.textContent = theme.sign;
}

function syncSidebarWidget(theme, assetsState, busy) {
  const foot = document.querySelector('[class*="_sidebarCol"] [class*="_footArea"]');
  const existing = document.getElementById('y2k-dsh-widget');
  if (theme.id !== 'qqfarm' && theme.id !== 'qqpet') {
    if (existing) existing.remove();
    return;
  }
  if (!foot || !foot.parentElement) return;
  let w = existing;
  if (!w) {
    w = document.createElement('div');
    w.id = 'y2k-dsh-widget';
    foot.parentElement.insertBefore(w, foot);
  } else if (w.nextElementSibling !== foot) {
    foot.parentElement.insertBefore(w, foot);
  }
  const { icons } = getAssets(assetsState, theme.id);
  const key = `${theme.id}:${busy ? 'b' : 'i'}:${assetsState.hydrated ? 'h' : 'f'}`;
  if (w.dataset.kind === key) return;
  w.dataset.kind = key;
  if (theme.id === 'qqpet') {
    w.innerHTML =
      (icons.pet ? '<img src="' + icons.pet + '" alt="" />' : '') +
      '<div class="y2k-w-body">' +
        '<div class="y2k-w-title">' + (busy ? 'Q宠企鹅 · 努力打工中…' : 'Q宠企鹅 · 吃饱了 Lv.18') + '</div>' +
        '<div class="y2k-w-sub">' + (busy ? '正在搬运 Token · 干劲满满' : '饱食度 82% · 等你喂提示词') + '</div>' +
        '<div class="y2k-w-bar"><div class="y2k-w-fill" style="width:' + (busy ? '94%' : '82%') + '"></div></div>' +
      '</div>';
  } else {
    w.innerHTML =
      '<div style="font-size:20px;line-height:1;flex-shrink:0">' + (busy ? '🌱' : '🌾') + '</div>' +
      '<div class="y2k-w-body">' +
        '<div class="y2k-w-title">' + (busy ? 'QQ农场 · 作物生长中' : 'QQ农场 · 牧场值 1024') + '</div>' +
        '<div class="y2k-w-sub">' + (busy ? '浇水施肥中… 即将成熟' : '白萝卜已成熟 · 记得半夜收菜') + '</div>' +
        '<div class="y2k-w-bar"><div class="y2k-w-fill" style="width:' + (busy ? '60%' : '88%') + '"></div></div>' +
      '</div>';
  }
}

function syncTreeDecor(theme, assetsState) {
  const tree = document.querySelector('[data-sidebar-scrollport] [role="tree"]');
  if (!tree) return;
  const groups = tree.querySelectorAll('[role="treeitem"][data-row-key^="workspace:"], [role="treeitem"][data-row-key="ungrouped"]');
  groups.forEach((g) => {
    let pfx = theme.groupPrefix || '▾ ';
    if (pfx.trim() === '▾') {
      pfx = g.getAttribute('aria-expanded') === 'false' ? '▸ ' : '▾ ';
    }
    if (g.getAttribute('data-y2k-prefix') !== pfx) {
      g.setAttribute('data-y2k-prefix', pfx);
    }
  });
  const rows = tree.querySelectorAll('[role="treeitem"][data-row-key^="session:"]');
  const { rowPool } = getAssets(assetsState, theme.id);
  const offset = rowPool.length > 1 ? 1 : 0;
  rows.forEach((row, idx) => {
    const src = rowPool[(idx + offset) % rowPool.length];
    if (!src) return;
    let av = row.querySelector(':scope > .y2k-dsh-row-av');
    if (!av) {
      av = document.createElement('img');
      av.className = 'y2k-dsh-row-av';
      av.alt = '';
      row.insertBefore(av, row.firstChild);
    }
    if (av.getAttribute('src') !== src) av.setAttribute('src', src);
  });
}

function syncHeaderAndInfobar(theme, assetsState) {
  const header = document.querySelector('header[class*="_header"]');
  const { icons } = getAssets(assetsState, theme.id);
  if (header) {
    const isBlank = /headerBlank/.test(String(header.className || ''));
    let titleEl = document.getElementById('y2k-dsh-title');
    if (isBlank) {
      if (!titleEl) {
        titleEl = document.createElement('div');
        titleEl.id = 'y2k-dsh-title';
        titleEl.innerHTML = '<img alt="" /><span></span>';
        header.appendChild(titleEl);
      } else if (titleEl.parentElement !== header) {
        header.appendChild(titleEl);
      }
      const img = titleEl.querySelector('img');
      if (img && icons.qq && img.getAttribute('src') !== icons.qq) img.setAttribute('src', icons.qq);
      const span = titleEl.querySelector('span');
      if (span && span.textContent !== theme.title) span.textContent = theme.title;
    } else if (titleEl) {
      titleEl.remove();
    }
  }

  const convRegion = document.querySelector('[data-conversation-region]');
  const convRoot = convRegion ? convRegion.parentElement : null;
  if (convRoot && convRegion) {
    let bar = document.getElementById('y2k-dsh-infobar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'y2k-dsh-infobar';
      bar.innerHTML = '<span class="y2k-ib-dot"></span><span class="y2k-ib-text"></span>';
    }
    if (bar.parentElement !== convRoot || bar.nextElementSibling !== convRegion) {
      convRoot.insertBefore(bar, convRegion);
    }
    const txt = bar.querySelector('.y2k-ib-text');
    if (txt && txt.textContent !== theme.infobar) txt.textContent = theme.infobar;
  }
}

function positionSwitcher(sw) {
  if (!sw) return;
  const vw = window.innerWidth || 1440;
  const header = document.querySelector('header[class*="_header"]');
  const hdrRect = header ? header.getBoundingClientRect() : null;
  const rightEdge = hdrRect && hdrRect.width > 0 ? hdrRect.right : vw;
  let rightPx = Math.round(vw - rightEdge) + 52;
  if (header) {
    const isBlank = /headerBlank/.test(String(header.className || ''));
    if (isBlank) {
      const corner = header.querySelector('[data-conversation-header-corner]');
      if (corner) {
        const r = corner.getBoundingClientRect();
        if (r.width > 0) rightPx = Math.max(Math.round(vw - rightEdge) + 46, Math.round(vw - r.left) + 10);
      }
    } else {
      let leftmostRightControl = rightEdge - 48;
      const candidates = header.querySelectorAll('[data-conversation-header-corner], [class*="_headerActions"], [class*="_headerUtilities"]');
      candidates.forEach((el) => {
        const r = el.getBoundingClientRect();
        const midX = (hdrRect ? hdrRect.left : 0) + (hdrRect ? hdrRect.width * 0.45 : vw * 0.5);
        if (r.width > 0 && r.top < 46 && r.left > midX) {
          if (r.left < leftmostRightControl) leftmostRightControl = r.left;
        }
      });
      rightPx = Math.max(Math.round(vw - rightEdge) + 48, Math.round(vw - leftmostRightControl) + 12);
    }
  }
  sw.style.right = rightPx + 'px';
}

function syncSwitcher(store, themeSvc, theme, mode) {
  let sw = document.getElementById('y2k-dsh-switcher');
  if (!sw) {
    sw = document.createElement('div');
    sw.id = 'y2k-dsh-switcher';
    sw.innerHTML =
      '<button id="y2k-dsh-sw-btn" type="button">' +
        '<span class="y2k-dot"></span>' +
        '<span class="y2k-sw-label"></span>' +
        '<span style="opacity:.7">▾</span>' +
      '</button>' +
      '<div id="y2k-dsh-sw-panel">' +
        '<div class="y2k-sw-head">' +
          '<span>Y2K 怀旧皮肤 (9)</span>' +
          '<div class="y2k-sw-mode">' +
            '<button type="button" data-mode="light">☀ 浅色</button>' +
            '<button type="button" data-mode="dark">☾ 深色</button>' +
          '</div>' +
        '</div>' +
        '<div class="y2k-sw-list"></div>' +
        '<div class="y2k-sw-foot">' +
          '<button type="button" class="y2k-sw-restore">还原官方原版</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(sw);

    const btn = sw.querySelector('#y2k-dsh-sw-btn');
    const panel = sw.querySelector('#y2k-dsh-sw-panel');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.classList.toggle('open');
    });
    sw.querySelectorAll('.y2k-sw-mode button').forEach((mb) => {
      mb.addEventListener('click', (e) => {
        e.stopPropagation();
        const m = mb.getAttribute('data-mode');
        if (themeSvc && typeof themeSvc.setTheme === 'function') {
          try { themeSvc.setTheme(m); } catch {}
        }
      });
    });
    const listEl = sw.querySelector('.y2k-sw-list');
    for (const tid of THEME_ORDER) {
      const item = THEMES[tid];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'y2k-sw-item';
      b.dataset.tid = tid;
      b.innerHTML =
        '<span class="y2k-dot" style="background:' + item.swatch + '"></span>' +
        '<span>' + item.label + '</span>' +
        '<span class="y2k-sw-era">' + item.era + '</span>';
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        store.setTheme(tid);
        panel.classList.remove('open');
      });
      listEl.appendChild(b);
    }
    sw.querySelector('.y2k-sw-restore').addEventListener('click', (e) => {
      e.stopPropagation();
      panel.classList.remove('open');
      store.setEnabled(false);
    });
  }

  const dot = sw.querySelector('#y2k-dsh-sw-btn .y2k-dot');
  if (dot) dot.style.background = theme.swatch;
  const lbl = sw.querySelector('#y2k-dsh-sw-btn .y2k-sw-label');
  if (lbl && lbl.textContent !== theme.label) lbl.textContent = theme.label;
  sw.querySelectorAll('.y2k-sw-mode button').forEach((mb) => {
    mb.classList.toggle('active', mb.getAttribute('data-mode') === mode);
  });
  sw.querySelectorAll('.y2k-sw-item').forEach((it) => {
    it.classList.toggle('active', it.dataset.tid === theme.id);
  });
  positionSwitcher(sw);
}

function SettingsSection({ store }) {
  const [snap, setSnap] = React.useState(() => store.get());
  React.useEffect(() => store.subscribe(() => setSnap(store.get())), [store]);
  const [nickDraft, setNickDraft] = React.useState(snap.nick);
  React.useEffect(() => setNickDraft(snap.nick), [snap.nick]);

  return React.createElement('div', { className: 'y2k-set-wrap' },
    React.createElement('div', { className: 'y2k-set-head' },
      React.createElement('div', null,
        React.createElement('div', { className: 'y2k-set-title' }, 'Y2K 怀旧皮肤（2006–2010 QQ）'),
        React.createElement('div', { className: 'y2k-set-sub' }, '点选卡片即可启用。9 套皮肤跟随上方「外观」的浅色或深色。'),
      ),
      React.createElement('button', {
        type: 'button',
        className: 'y2k-set-card',
        'data-active': String(!snap.enabled),
        onClick: () => store.setEnabled(!snap.enabled),
      }, snap.enabled ? '还原官方原版' : '重新开启皮肤'),
    ),
    React.createElement('div', { className: 'y2k-set-grid' },
      THEME_ORDER.map((tid) => {
        const item = THEMES[tid];
        return React.createElement('button', {
          key: tid,
          type: 'button',
          className: 'y2k-set-card',
          'data-active': String(snap.enabled && snap.themeId === tid),
          'aria-pressed': snap.enabled && snap.themeId === tid,
          onClick: () => store.setTheme(tid),
        },
          React.createElement('span', { className: 'y2k-set-mini' },
            React.createElement('span', { className: 'y2k-set-mini-bar', style: { background: item.swatch } }),
            React.createElement('span', { className: 'y2k-set-mini-body', style: { background: item.light.paper } }),
          ),
          React.createElement('span', null, item.label),
        );
      }),
    ),
    React.createElement('div', { className: 'y2k-set-nick-row' },
      React.createElement('span', null, 'QQ 资料卡昵称：'),
      React.createElement('input', {
        type: 'text',
        className: 'y2k-set-nick-input',
        value: nickDraft,
        maxLength: 16,
        onChange: (e) => { setNickDraft(e.target.value); store.setNick(e.target.value); },
      }),
      React.createElement('button', {
        type: 'button',
        className: 'y2k-set-mars-btn',
        onClick: () => {
          const m = toMars(nickDraft);
          setNickDraft(m);
          store.setNick(m);
        },
      }, '转火星文'),
    ),
  );
}

export function apply(ctx) {
  if (typeof document === 'undefined') return;
  const themeSvc = ctx.get ? (ctx.get('theme') ?? ctx.theme) : ctx.theme;
  const slots = ctx.get ? (ctx.get('slots') ?? ctx.slots) : ctx.slots;
  const store = createStore();
  const assetsState = { hydrated: false, icons: null, avatars: null, rowAvatars: null };

  ctx.effect(() => {
    const tag = document.createElement('style');
    tag.dataset.plugin = PKG_ID;
    tag.dataset.pluginCss = PKG_ID + '/skin.css';
    tag.textContent = SKIN_CSS;
    document.head.appendChild(tag);
    return () => tag.remove();
  });

  let overrideDispose = null;
  let lastTokenTheme = null;
  let rafId = 0;

  const syncDom = () => {
    const st = store.get();
    if (!st.enabled) return;
    const theme = THEMES[st.themeId] || THEMES['qq2006-classic'];
    const mode = resolveMode(themeSvc);
    const busy = detectAgentBusy();
    applyCssVars(theme, mode);
    syncProfileCard(theme, mode, st.nick, assetsState, busy);
    syncSidebarWidget(theme, assetsState, busy);
    syncTreeDecor(theme, assetsState);
    syncHeaderAndInfobar(theme, assetsState);
    syncSwitcher(store, themeSvc, theme, mode);
  };

  const scheduleDom = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      syncDom();
    });
  };

  const syncAll = () => {
    const st = store.get();
    if (!st.enabled) {
      if (overrideDispose) {
        try { overrideDispose(); } catch {}
        overrideDispose = null;
      }
      lastTokenTheme = null;
      clearCssVars();
      removeInjectedDom();
      return;
    }
    const theme = THEMES[st.themeId] || THEMES['qq2006-classic'];
    if (themeSvc && typeof themeSvc.overrideTokens === 'function' && lastTokenTheme !== theme.id) {
      if (overrideDispose) {
        try { overrideDispose(); } catch {}
        overrideDispose = null;
      }
      try {
        overrideDispose = themeSvc.overrideTokens(PKG_ID, theme.dswTokens);
        lastTokenTheme = theme.id;
      } catch {}
    }
    syncDom();
  };

  // Load optional locally-hydrated retro bitmaps from host (HTTP 200 `{ hydrated: false }` if not hydrated).
  try {
    fetch('/dsh-y2k-themes/assets.json', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.hydrated) {
          assetsState.hydrated = true;
          assetsState.icons = data.icons || null;
          assetsState.avatars = data.avatars || null;
          assetsState.rowAvatars = data.rowAvatars || null;
          scheduleDom();
        }
      })
      .catch(() => {});
  } catch {}

  const mo = new MutationObserver(() => {
    if (store.get().enabled) scheduleDom();
  });
  mo.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'aria-selected', 'aria-expanded', 'data-sidebar-collapsed', 'data-rightbar-collapsed', 'data-sending', 'data-status'],
  });

  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => {
      const sw = document.getElementById('y2k-dsh-switcher');
      if (sw) positionSwitcher(sw);
    });
    const center = document.querySelector('[class*="_centerCol"]');
    if (center) ro.observe(center);
  }

  const onResize = () => {
    const sw = document.getElementById('y2k-dsh-switcher');
    if (sw) positionSwitcher(sw);
  };

  const onClickOutsideSwitcher = (event) => {
    const sw = document.getElementById('y2k-dsh-switcher');
    if (sw && !sw.contains(event.target)) sw.querySelector('#y2k-dsh-sw-panel')?.classList.remove('open');
  };

  ctx.effect(() => {
    window.addEventListener('resize', onResize);
    document.addEventListener('click', onClickOutsideSwitcher);
    const stopStore = store.subscribe(syncAll);
    const stopTheme = typeof ctx.on === 'function' ? ctx.on('theme/change', () => scheduleDom()) : null;
    return () => {
      stopStore();
      if (typeof stopTheme === 'function') stopTheme();
      mo.disconnect();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onClickOutsideSwitcher);
      if (rafId) cancelAnimationFrame(rafId);
      if (overrideDispose) {
        try { overrideDispose(); } catch {}
        overrideDispose = null;
      }
      clearCssVars();
      removeInjectedDom();
    };
  });

  syncAll();

  if (slots && typeof slots.inject === 'function') {
    try {
      slots.inject('settings.general.item', () => slots.register(
        { name: 'settings.general.item', id: 'dsh-y2k-themes', order: 12, label: 'Y2K 怀旧皮肤' },
        function Y2kSettingsGeneralRow() {
          return React.createElement(SettingsSection, { store });
        },
      ));
    } catch {}
  }
}
