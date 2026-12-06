// 100% original retro pixel-art SVG fallbacks (zero third-party bitmaps in git).
// When local assets are hydrated via `npm run hydrate`, the host seamlessly upgrades these to local bitmaps.

function svgUri(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
}

export const FALLBACK_ICONS = {
  qq: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="2" width="8" height="10" fill="#182230"/>
    <rect x="5" y="1" width="6" height="2" fill="#182230"/>
    <rect x="5" y="6" width="6" height="6" fill="#ffffff"/>
    <rect x="5" y="4" width="2" height="2" fill="#ffffff"/>
    <rect x="9" y="4" width="2" height="2" fill="#ffffff"/>
    <rect x="6" y="4" width="1" height="1" fill="#111111"/>
    <rect x="9" y="4" width="1" height="1" fill="#111111"/>
    <rect x="6" y="6" width="4" height="1" fill="#f59e0b"/>
    <rect x="4" y="7" width="8" height="2" fill="#dc2626"/>
    <rect x="4" y="12" width="3" height="2" fill="#f59e0b"/>
    <rect x="9" y="12" width="3" height="2" fill="#f59e0b"/>
  </svg>`),
  online: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges">
    <rect x="2" y="2" width="8" height="8" rx="4" fill="#22c55e" stroke="#14532d" stroke-width="1"/>
    <rect x="4" y="4" width="2" height="2" fill="#bbf7d0"/>
  </svg>`),
  busy: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges">
    <rect x="2" y="2" width="8" height="8" rx="4" fill="#ef4444" stroke="#7f1d1d" stroke-width="1"/>
    <rect x="4" y="5" width="4" height="2" fill="#ffffff"/>
  </svg>`),
  sun: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" shape-rendering="crispEdges">
    <rect x="5" y="5" width="4" height="4" fill="#fbbf24"/>
    <rect x="4" y="4" width="6" height="6" fill="#f59e0b" opacity=".5"/>
    <rect x="6" y="1" width="2" height="2" fill="#f59e0b"/>
    <rect x="6" y="11" width="2" height="2" fill="#f59e0b"/>
    <rect x="1" y="6" width="2" height="2" fill="#f59e0b"/>
    <rect x="11" y="6" width="2" height="2" fill="#f59e0b"/>
  </svg>`),
  moon: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" shape-rendering="crispEdges">
    <path d="M9 2a5 5 0 1 0 3 9 4 4 0 0 1-3-9z" fill="#fbbf24" stroke="#b45309" stroke-width="0.8"/>
  </svg>`),
  star: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" shape-rendering="crispEdges">
    <polygon points="7,1 8.8,5 13,5.3 9.7,8.2 10.7,12.5 7,10.2 3.3,12.5 4.3,8.2 1,5.3 5.2,5" fill="#fde047" stroke="#ca8a04" stroke-width="0.8"/>
  </svg>`),
  vip: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12" shape-rendering="crispEdges">
    <rect x="0" y="1" width="24" height="10" rx="2" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>
    <text x="12" y="9" text-anchor="middle" font-family="Tahoma,sans-serif" font-size="7.5" font-weight="700" fill="#fef08a">VIP</text>
  </svg>`),
  pet: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" shape-rendering="crispEdges">
    <rect x="5" y="3" width="10" height="13" rx="3" fill="#1e293b"/>
    <rect x="7" y="8" width="6" height="7" rx="2" fill="#ffffff"/>
    <rect x="6" y="6" width="2" height="2" fill="#ffffff"/>
    <rect x="12" y="6" width="2" height="2" fill="#ffffff"/>
    <rect x="8" y="8" width="4" height="2" fill="#f59e0b"/>
    <rect x="5" y="10" width="10" height="2" fill="#ec4899"/>
    <rect x="6" y="16" width="3" height="2" fill="#f59e0b"/>
    <rect x="11" y="16" width="3" height="2" fill="#f59e0b"/>
  </svg>`),
};

const PALETTE_FACES = [
  ['#dbeafe', '#1e40af', '#fbbf24'],
  ['#fce7f3', '#be185d', '#f472b6'],
  ['#dcfce7', '#15803d', '#86efac'],
  ['#fef3c7', '#b45309', '#fcd34d'],
  ['#ede9fe', '#6d28d9', '#c4b5fd'],
  ['#e0f2fe', '#0369a1', '#38bdf8'],
];

export function makeFallbackAvatar(seedIdx, accent) {
  const [bg, hair, shirt] = PALETTE_FACES[seedIdx % PALETTE_FACES.length];
  const rim = accent || hair;
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">
    <rect width="24" height="24" fill="${bg}"/>
    <rect x="6" y="4" width="12" height="5" fill="${hair}"/>
    <rect x="5" y="7" width="14" height="3" fill="${hair}"/>
    <rect x="7" y="9" width="10" height="8" fill="#fde6c8"/>
    <rect x="9" y="11" width="2" height="2" fill="#1e293b"/>
    <rect x="13" y="11" width="2" height="2" fill="#1e293b"/>
    <rect x="10" y="14" width="4" height="1" fill="#b45309"/>
    <rect x="4" y="18" width="16" height="6" fill="${shirt}"/>
    <rect x="9" y="18" width="6" height="2" fill="${rim}"/>
  </svg>`);
}
