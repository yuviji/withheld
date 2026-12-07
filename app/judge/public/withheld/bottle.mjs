// The Demo wine shop's bottle: an Ink silhouette with a Paper label whose text is HTML (never under 14 px).
export function drawBottle(el, name, sub) {
  if (!el) return;
  el.innerHTML = `<svg viewBox="0 0 120 400" aria-hidden="true"><path d="M47 0h26v92c0 22 38 42 38 104v188a16 16 0 0 1-16 16H25A16 16 0 0 1 9 384V196c0-62 38-82 38-104z" fill="#15171C"/><rect x="47" y="0" width="26" height="22" fill="#2A2D34"/></svg>`;
  const label = document.createElement('div');
  label.className = 'bottle-label';
  for (const [cls, text] of [['bl-name', name], ['bl-year', sub]]) {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    label.append(s);
  }
  el.append(label);
}
// "Ridge Line Red 2019" -> ["Ridge Line", "Red 2019"]: the label's two lines.
export function labelLines(name) {
  const m = /^(.*?)\s+((?:Red|White|Rosé|Brut|Cuvée|Reserve)?\s*(?:\d{4}|NV))$/.exec(name);
  return m ? [m[1], m[2].trim()] : [name, ''];
}
