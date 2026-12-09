import QRCode from 'qrcode';

export function qrSvg(text) {
  const qr = QRCode.create(String(text), { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  let rects = '';
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (qr.modules.get(x, y)) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
