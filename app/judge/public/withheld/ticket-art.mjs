// The rail pass's engraved ticket: guilloche bands, a perforated stub, the days as its one numeral. SVG text.
export function ticketSvg(days = '') {
  const waves = Array.from({ length: 9 }, (_, n) => {
    const y = 34 + n * 3.2;
    const pts = Array.from({ length: 41 }, (_, i) => `${(20 + i * 4.5).toFixed(1)},${(y + Math.sin(i * 0.55 + n * 0.7) * 2.4).toFixed(2)}`);
    return `<polyline points="${pts.join(' ')}"/>`;
  }).join('');
  const holes = Array.from({ length: 13 }, (_, i) => `<circle cx="168" cy="${14 + i * 7.4}" r="1.3"/>`).join('');
  return `<svg viewBox="0 0 220 120" aria-hidden="true"><g fill="none" stroke="#15171C" stroke-width=".5">
    <rect x="6" y="6" width="208" height="108" rx="8" stroke-width="1"/><rect x="11" y="11" width="198" height="98" rx="5"/>
    <g stroke="#666B74">${waves}</g></g><g fill="#15171C">${holes}</g>
    <text x="192" y="72" text-anchor="middle" font-size="30" font-family="Source Serif 4, Georgia, serif" fill="#15171C">${days}</text>
    <text x="192" y="88" text-anchor="middle" font-size="7" letter-spacing="1.5" fill="#666B74">${days ? 'DAYS' : ''}</text></svg>`;
}
