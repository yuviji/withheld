// Draws every <svg class="hand" data-key data-sig> on the page with sigPath (../../pitches/src/sig-path.js, loaded first).
// data-key: the signer's public key (sets the hand). data-sig: the payment signature (slant and pressure);
// omit it for an identity mark that never changes. Values come from app/judge/recorded-runs.json (see data.js).
function drawHands(root = document) {
  for (const svg of root.querySelectorAll('svg.hand[data-key]')) {
    const box = svg.getBoundingClientRect();
    const w = Math.max(80, Math.round(box.width)), h = Math.max(30, Math.round(box.height));
    const nib = Number(svg.dataset.nib || Math.max(0.55, w / 340));
    const key = RUN[svg.dataset.key] || svg.dataset.key;
    const sig = RUN[svg.dataset.sig] || svg.dataset.sig || key;
    const d = sigPath(key, sig, { x: 2, ruleY: h * 0.86, width: w - 6, height: h * 0.8, nib });
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = `<path d="${d}"/>`;
  }
}
document.fonts.ready.then(() => drawHands());
