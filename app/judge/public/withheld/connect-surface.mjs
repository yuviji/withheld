// Which connect controls exist on a phone and on a laptop. The other flow's nodes are removed,
// not hidden, so its copy is not in the document. The QR is created only after the laptop choice.

export const PHONE_COPY = {
  heading: 'Connect your Concordium ID.',
  sub: 'It opens in the Concordium ID app. Shops get one fact.',
  button: 'Open Concordium ID',
};

export const DESKTOP_COPY = {
  heading: 'Connect your wallet.',
  sub: 'Your Concordium ID stays in it. Shops get one fact.',
  choice: 'Use the phone app',
  back: 'Use the browser wallet',
  qrHeading: 'Scan to connect.',
  qrSub: 'Open Concordium ID on your phone and scan.',
};

export const LAPTOP_WRITE = 'Do this on a laptop with Concordium Wallet.';

export const PHONE_FORBIDDEN = /extension|Chrome|\bscan\b|\bQR\b|browser wallet|Concordium Wallet/i;

const parked = new WeakMap();

const byId = (panel, id) => panel.querySelector(`#${id}`);

function drop(panel, ids) {
  for (const id of ids) byId(panel, id)?.remove();
}

function beforeNote(panel, node) {
  const note = byId(panel, 'id-app-status');
  if (note) panel.insertBefore(node, note);
  else panel.append(node);
}

export function proofChrome(mode) {
  if (mode === 'phone') return { label: 'Prove it in Concordium ID', choice: null, note: '' };
  return {
    label: 'Prove it with your wallet',
    choice: DESKTOP_COPY.choice,
    note: 'Your Concordium wallet makes the proof.',
  };
}

export function paintPhoneConnect(panel) {
  if (!panel) return;
  const heading = byId(panel, 'ob-connect-h');
  const sub = panel.querySelector('.ob-sub');
  if (heading) heading.textContent = PHONE_COPY.heading;
  if (sub) sub.textContent = PHONE_COPY.sub;
  drop(panel, ['wallet-connect', 'wallet-status', 'ob-install', 'id-app-choice', 'id-app-qr', 'id-app-link', 'id-app-back']);
  if (byId(panel, 'id-app-open')) return;
  const open = panel.ownerDocument.createElement('button');
  open.id = 'id-app-open';
  open.type = 'button';
  open.className = 'btn btn-primary btn-block';
  open.textContent = PHONE_COPY.button;
  open.disabled = true;
  open.setAttribute('aria-describedby', 'id-app-status');
  beforeNote(panel, open);
}

export function showPhoneApp(panel, { onBack } = {}) {
  if (!panel || parked.has(panel)) return;
  const keep = ['wallet-connect', 'wallet-status', 'ob-install', 'id-app-choice'].map((id) => byId(panel, id)).filter(Boolean);
  for (const node of keep) node.remove();
  parked.set(panel, keep);
  const heading = byId(panel, 'ob-connect-h');
  const sub = panel.querySelector('.ob-sub');
  if (heading) heading.textContent = DESKTOP_COPY.qrHeading;
  if (sub) sub.textContent = DESKTOP_COPY.qrSub;
  if (!byId(panel, 'id-app-qr')) {
    const qr = panel.ownerDocument.createElement('div');
    qr.id = 'id-app-qr';
    qr.className = 'id-app-qr';
    qr.hidden = true;
    beforeNote(panel, qr);
  }
  if (!byId(panel, 'id-app-back')) {
    const back = panel.ownerDocument.createElement('button');
    back.id = 'id-app-back';
    back.type = 'button';
    back.className = 'text-btn';
    back.textContent = DESKTOP_COPY.back;
    back.addEventListener('click', () => onBack?.());
    beforeNote(panel, back);
  }
}

export function showBrowserWallet(panel) {
  if (!panel) return;
  drop(panel, ['id-app-qr', 'id-app-link', 'id-app-back']);
  const keep = parked.get(panel) ?? [];
  parked.delete(panel);
  for (const node of keep) beforeNote(panel, node);
  const heading = byId(panel, 'ob-connect-h');
  const sub = panel.querySelector('.ob-sub');
  if (heading) heading.textContent = DESKTOP_COPY.heading;
  if (sub) sub.textContent = DESKTOP_COPY.sub;
}
