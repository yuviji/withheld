// Landing: the recorded receipt. It is Agent 1926's
// purchase at the product's Wine shop (sponsor 2yHPLU4B…), so the shop signs here in the same hand as on every
// other page. Facts from the shop's chain read-back (/shops/wine/receipts/<tx>); both signatures from the transaction
// itself (gRPC getBlockItems: sender and sponsor signature 0/0); the bottle from the pay response.
import { drawHands, receiptView } from '../receipt-view.mjs';
import { $ } from '../ui.mjs';

const recorded = {
  shopName: 'Wine shop', agentName: 'Agent 1926', amountCcd: '18', at: '2026-12-07T08:46:59.033Z',
  lines: [{ name: 'Ridge Line Red 2019', qty: 1 }],
  line: '21 or older. Nothing else shared.', fee: '7.30', badge: 'JyP9WR6TY4CNQCwStYRCt',
  tx: '6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d',
  agentKey: 'bf72f24e1181e6e02b3db7c097b5e41b77c7550e748a9613e342335940cb72dd',
  agentSig: '6d84193df669fbe98267917f842381da617d2a9cc219e1342cf56b901c7fbd462233be3fd8b7ea9f229f7eba4788215b6368ff2546a153f59030a72e17727505',
  shopKey: 'f7e9c3166088becf79227bafa331f0b3b630616a08f13e3723e26e149815aa3c',
  shopSig: 'abc17c1e54946bdf75e5b4a71748b2362d3f6b8c60b01d97c52a7ca21212c9eaf4ccdc77e40f2f6a2e5e46d8fdb9537f5aa7178f501fd98d52775590e2ed7506',
};

// Every visit watches both hands: the agent's, then the 400 ms beat, then the shop's. The beat
// lives in cosign. Reduced motion shows the receipt drawn and leaves the headline alone.
// A back/forward restore (pageshow persisted) plays it again; that restore does not run this script.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const word = () => document.querySelector('#hero .redact');
const inView = (el) => {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (r.height <= 0 || vh <= 0) return false;
  const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
  return visible / r.height >= 0.6;
};

let cancel = () => {};
const show = () => {
  cancel();
  word()?.classList.remove('on');
  if (reduced()) {
    $('#recorded-receipt').replaceChildren(receiptView(recorded));
    return;
  }
  const receipt = receiptView({
    ...recorded, pending: true, tx: undefined, fee: undefined, badge: null, agentWrites: true, detached: true,
  });
  $('#recorded-receipt').replaceChildren(receipt);
  let started = false;
  let obs = null;
  let timer = 0;
  let dead = false;
  const stop = () => { dead = true; obs?.disconnect(); clearTimeout(timer); };
  cancel = stop;
  const start = () => {
    if (dead || started) return;
    started = true;
    obs?.disconnect();
    clearTimeout(timer);
    document.fonts.ready.then(() => {
      if (dead) return;
      requestAnimationFrame(() => {
        if (dead) return;
        drawHands(receipt);
        receipt.cosign(recorded).then(() => { if (!dead && !reduced()) word()?.classList.add('on'); });
      });
    });
  };
  const signs = receipt.querySelector('.receipt-signs');
  if (signs && typeof IntersectionObserver === 'function' && !inView(signs)) {
    obs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) start();
    }, { threshold: 0.6 });
    obs.observe(signs);
    timer = setTimeout(start, 6000);
  } else start();
};
show();
addEventListener('pageshow', (e) => { if (e.persisted) show(); });
