// A bottle for the Demo wine shop, drawn in Ink with a Paper label. Label text is HTML laid over the SVG so it never
// drops under 14 px. <div class="bottle" data-name="Garnacha" data-year="2023" style="--h: 460px">
for (const el of document.querySelectorAll('.bottle')) {
  el.innerHTML = `<svg viewBox="0 0 120 400" aria-hidden="true"><path d="M47 0h26v92c0 22 38 42 38 104v188a16 16 0 0 1-16 16H25A16 16 0 0 1 9 384V196c0-62 38-82 38-104z" fill="#15171C"/><rect x="47" y="0" width="26" height="22" fill="#2A2D34"/></svg>
    <div class="bottle-label"><span class="bl-name">${el.dataset.name}</span><span class="bl-year">${el.dataset.year}</span></div>`;
}
