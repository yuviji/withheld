// Concordium — Trusted Agents: agent identity + ZK-verified credentials. Refs: Apple Wallet pass / Stripe Identity verification card, Phantom/Rainbow wallet trust surfaces, Concordium brand (#2667FF on #0D121C, from concordium.com CSS).
await goPage('1:3');
const sec = await figma.getNodeByIdAsync('2:6');
for (const n of sec.children.slice()) if (n.name.startsWith('Trusted Agents') || n.name.startsWith('_components · Trusted Agents')) n.remove();
const C = { ink: '#0D121C', ink2: '#1B2735', tx2: '#475467', tx3: '#6E7C90', line: '#E4E9F2', bg: '#F6F8FC', blue: '#2667FF', blueD: '#1143A7', blueL: '#E2EDFF', ok: '#12B76A', okBg: '#E7F8EF', red: '#E5484D', redBg: '#FDECEC', amber: '#B54708', amberBg: '#FEF3E2' };
const I = 'Inter', GM = 'Geist Mono';
holder('_components · Trusted Agents', 80, 1180);

const proofRow = $fig.component({ name: 'TrustedAgents/ProofRow', layoutMode: 'HORIZONTAL', counterAxisAlignItems: 'CENTER', itemSpacing: 14, ...pad(14, 16), width: 600, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'HUG', fills: P('#FFFFFF'), cornerRadius: 14, ...stroke(C.line) }, [
  V({ width: 32, height: 32, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', cornerRadius: 999, fills: P(C.okBg), primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }, [ic('check', C.ok, 16, 3)]),
  V({ itemSpacing: 2, layoutSizingHorizontal: 'FILL' }, [
    T('Age 18 or over', 15, C.ink, I, 'Semi Bold', { name: 'Claim' }).textProp('Claim'),
    T('Zero-knowledge proof · birthdate never shared', 13, C.tx3, I, 'Regular', { name: 'Detail' }).textProp('Detail'),
  ]),
  T('ZK', 11, C.blue, GM, 'Medium', { name: 'Tag', letterSpacing: LS(6) }).textProp('Tag'),
]);
const evt = $fig.component({ name: 'TrustedAgents/VerifyEvent', layoutMode: 'HORIZONTAL', counterAxisAlignItems: 'MIN', itemSpacing: 12, ...pad(14, 0), width: 560, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'HUG', fills: [] }, [
  V({ width: 36, height: 36, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', cornerRadius: 10, fills: P(C.bg), ...stroke(C.line), primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }, [T('W', 14, C.ink, I, 'Bold', { name: 'Mono' }).textProp('Mono')]),
  V({ itemSpacing: 3, layoutSizingHorizontal: 'FILL' }, [
    T('api.weatherly.dev', 14, C.ink, I, 'Semi Bold', { name: 'Service' }).textProp('Service'),
    T('Asked: is a verified person accountable for this agent?', 13, C.tx2, I, 'Regular', { name: 'Ask', layoutSizingHorizontal: 'FILL', textAutoResize: 'HEIGHT' }).textProp('Ask'),
  ]),
  V({ itemSpacing: 3, counterAxisAlignItems: 'MAX' }, [
    T('Proof sent', 13, C.ok, I, 'Semi Bold', { name: 'Result' }).textProp('Result'),
    T('0.8 s · 14:02', 12, C.tx3, GM, 'Regular', { name: 'Meta' }).textProp('Meta'),
  ]),
]);
ICON_HOLDER.append(proofRow, evt);

// ---- top bar
const logo = $fig.svg('<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="14" cy="14" r="14" fill="#0D121C"/><path d="M19.2 9.6A7 7 0 1 0 19.2 18.4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="14" cy="14" r="2.4" fill="#2667FF"/></svg>', { name: 'logo/concordium (illustrative)' });
const tab = (t, on) => V({ ...pad(8, 14), cornerRadius: 999, fills: on ? P(C.ink) : [] }, [T(t, 14, on ? '#FFFFFF' : C.tx2, I, 'Medium')]);
const top = H({ name: 'Top bar', ...FW, ...pad(18, 40), itemSpacing: 14 }, [
  logo, T('Concordium', 17, C.ink, I, 'Semi Bold', { letterSpacing: LS(-1) }), T('/', 17, C.tx3, I, 'Light'), T('Trusted Agents', 17, C.ink, I, 'Regular'),
  pill('Testnet', C.amber, C.amberBg, { size: 12, dot: '#F79009' }), grow(),
  H({ itemSpacing: 4, ...pad(4), cornerRadius: 999, fills: P('#FFFFFF'), ...stroke(C.line) }, [tab('Agents', true), tab('Proofs'), tab('Settlements'), tab('Registry')]),
  grow(),
  H({ itemSpacing: 10, ...pad(6, 12, 6, 6), cornerRadius: 999, fills: P('#FFFFFF'), ...stroke(C.line) }, [V({ width: 28, height: 28, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', cornerRadius: 999, fills: P(C.blueL), primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }, [ic('wallet', C.blue, 15)]), T('3ZbX…k9Tq', 14, C.ink, GM, 'Medium'), ic('chevron-down', C.tx3, 14)]),
]);

// ---- passport card
const kv = (k, v, mono = false) => V({ itemSpacing: 4 }, [T(k, 11, '#FFFFFF', I, 'Medium', { opacity: 0.55, letterSpacing: LS(8) }), T(v, 15, '#FFFFFF', mono ? GM : I, 'Medium')]);
const passport = V({ name: 'Agent passport', ...FW, ...pad(34, 34), itemSpacing: 26, cornerRadius: 28, clipsContent: true, effects: [shadow(24, 60, 0.28, 0, '#1143A7')] }, [
  H({ ...FW, itemSpacing: 10 }, [T('AGENT PASSPORT', 12, '#FFFFFF', GM, 'Medium', { letterSpacing: LS(14), opacity: 0.7 }), grow(), pill('Verified on-chain', '#FFFFFF', '#FFFFFF', { bgop: 0.14, size: 12, icon: ic('badge-check', '#7CF3B5', 14) })]),
  H({ ...FW, itemSpacing: 16 }, [
    V({ width: 64, height: 64, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', cornerRadius: 18, fills: P('#FFFFFF', 0.14), ...stroke('#FFFFFF', 1, 0.25), primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }, [ic('bot', '#FFFFFF', 32, 1.75)]),
    V({ itemSpacing: 4, ...FW }, [T('Ledgerline Procurement Agent', 28, '#FFFFFF', I, 'Semi Bold', { letterSpacing: LS(-2) }), T('Buys software seats and pays vendor invoices for Acme Robotics', 14, '#FFFFFF', I, 'Regular', { opacity: 0.7 })]),
  ]),
  H({ ...FW, itemSpacing: 12, ...pad(14, 16), cornerRadius: 16, fills: P('#FFFFFF', 0.1), ...stroke('#FFFFFF', 1, 0.16) }, [ic('user-check', '#7CF3B5', 22), V({ ...FW, itemSpacing: 2 }, [T('A verified person is accountable for this agent', 15, '#FFFFFF', I, 'Semi Bold'), T('Identity checked by a Concordium identity provider. Their name stays private.', 13, '#FFFFFF', I, 'Regular', { opacity: 0.7, ...FW, textAutoResize: 'HEIGHT' })])]),
  H({ ...FW, itemSpacing: 32 }, [kv('AGENT ID', 'ccd:agent:7Hq2…4kPz', true), kv('REGISTERED', 'Nov 28, 2026'), kv('OWNER', 'acct 3ZbX…k9Tq', true)]),
]);
$fig.gradient(passport, 'LINEAR', [{ pos: 0, color: figma.util.rgba('#2667FF') }, { pos: 0.55, color: figma.util.rgba('#1143A7') }, { pos: 1, color: figma.util.rgba('#0D121C') }]);

const left = V({ name: 'Left', width: 640, layoutSizingHorizontal: 'FIXED', ...FH, itemSpacing: 16 }, [
  passport,
  H({ ...FW, ...pad(8, 4, 0, 4) }, [T('What this agent can prove', 16, C.ink, I, 'Semi Bold'), grow(), T('4 credentials · issued by your Concordium ID', 13, C.tx3, I)]),
  $fig.instance(proofRow, { ...FW, props: { Claim: 'Age 18 or over', Detail: 'Zero-knowledge proof · birthdate never shared', Tag: 'ZK' } }),
  $fig.instance(proofRow, { ...FW, props: { Claim: 'Resident of the EU / EEA', Detail: 'Proves the region, not the address', Tag: 'ZK' } }),
  $fig.instance(proofRow, { ...FW, props: { Claim: 'Not on a sanctions list', Detail: 'Checked against the issuer’s list at proof time', Tag: 'ZK' } }),
  $fig.instance(proofRow, { ...FW, props: { Claim: 'Acts for a registered company', Detail: 'Acme Robotics GmbH · company credential', Tag: 'VC' } }),
  H({ name: 'Never shared', ...FW, ...pad(12, 16), itemSpacing: 12, cornerRadius: 14, fills: P(C.bg), ...stroke(C.line) }, [ic('eye-off', C.tx3, 18), T('Never shared with services: name, date of birth, ID number, address', 13, C.tx2, I, 'Regular', { ...FW, textAutoResize: 'HEIGHT' })]),
]);

// ---- right
const card = (o, k) => V({ fills: P('#FFFFFF'), cornerRadius: 24, ...stroke(C.line), ...pad(22, 24), itemSpacing: 6, effects: [shadow(4, 20, 0.05)], ...o }, k);
const feed = card({ name: 'Live verification', ...FW }, [
  H({ ...FW, itemSpacing: 8, ...pad(0, 0, 8, 0) }, [dot(C.ok, 8), T('Live · services checking this agent', 16, C.ink, I, 'Semi Bold'), grow(), T('today 38 · refused 2', 13, C.tx3, I)]),
  $fig.instance(evt, { ...FW, props: { Mono: 'W', Service: 'api.weatherly.dev', Ask: 'Asked: is a verified person accountable for this agent?', Result: 'Proof sent', Meta: '0.8 s · 14:02' } }),
  $fig.rectangle({ name: 'divider', width: 10, height: 1, ...FW, fills: P(C.line) }),
  $fig.instance(evt, { ...FW, props: { Mono: 'S', Service: 'Shippo agent · agent-to-agent', Ask: 'Asked: 18+ and not sanctioned, before accepting payment', Result: 'Proof sent', Meta: '1.1 s · 13:58' } }),
  $fig.rectangle({ name: 'divider', width: 10, height: 1, ...FW, fills: P(C.line) }),
  $fig.instance(evt, { ...FW, props: { Mono: 'C', Service: 'carbonmarket.io', Ask: 'Asked: full legal name of the owner', Result: 'Refused', Meta: 'outside policy · 13:41' } }),
]);
const used = 420, cap = 2000;
const lock = card({ name: 'Spending lock', ...FW, itemSpacing: 14 }, [
  H({ ...FW, itemSpacing: 8 }, [ic('lock', C.ink, 18), T('Protocol-level spending lock', 16, C.ink, I, 'Semi Bold'), grow(), T('resets 00:00 UTC', 13, C.tx3, I)]),
  H({ ...FW, itemSpacing: 8, counterAxisAlignItems: 'BASELINE' }, [T('420', 40, C.ink, I, 'Semi Bold', { letterSpacing: LS(-3) }), T('of 2,000 CCD today', 16, C.tx2, I)]),
  H({ ...FW, height: 8, layoutSizingVertical: 'FIXED', cornerRadius: 999, fills: P(C.blueL) }, [$fig.rectangle({ width: Math.round(560 * used / cap), height: 8, cornerRadius: 999, fills: P(C.blue) })]),
  H({ ...FW, itemSpacing: 10, ...pad(12, 14), cornerRadius: 14, fills: P(C.bg) }, [ic('arrow-up-right', C.ink, 16), V({ ...FW, itemSpacing: 2 }, [T('Paid 120 CCD to Shippo agent', 14, C.ink, I, 'Medium'), T('Settled on Concordium · tx 9f3a…c21e', 12, C.tx3, GM)]), H({ itemSpacing: 4 }, [T('CCDExplorer', 13, C.blue, I, 'Medium'), ic('external-link', C.blue, 13)])]),
]);
const tog = (label, mode, on) => H({ ...FW, itemSpacing: 12, ...pad(9, 0) }, [T(label, 14, C.ink, I, 'Medium'), grow(), T(mode, 13, on ? C.tx3 : C.red, I, 'Regular'), H({ width: 40, height: 24, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', cornerRadius: 999, fills: P(on ? C.blue : '#D0D5DD'), ...pad(3), primaryAxisAlignItems: on ? 'MAX' : 'MIN' }, [$fig.ellipse({ width: 18, height: 18, fills: P('#FFFFFF'), effects: [shadow(1, 3, 0.2)] })])]);
const policy = card({ name: 'Disclosure policy', ...FW, itemSpacing: 2 }, [
  H({ ...FW, itemSpacing: 8, ...pad(0, 0, 6, 0) }, [ic('sliders-horizontal', C.ink, 18), T('What the agent may prove without asking you', 16, C.ink, I, 'Semi Bold')]),
  tog('A verified person is accountable', 'automatic', true),
  tog('Age, region, sanctions status', 'automatic', true),
  tog('Company credential', 'automatic', true),
  tog('Your legal name', 'never', false),
]);
const actions = H({ ...FW, itemSpacing: 10 }, [
  H({ ...pad(13, 18), cornerRadius: 999, fills: P(C.ink), itemSpacing: 8, ...FW, primaryAxisAlignItems: 'CENTER' }, [ic('share-2', '#FFFFFF', 16), T('Share proof link', 15, '#FFFFFF', I, 'Semi Bold')]),
  H({ ...pad(13, 18), cornerRadius: 999, fills: P('#FFFFFF'), ...stroke(C.line), itemSpacing: 8 }, [ic('pause', C.ink, 16), T('Pause', 15, C.ink, I, 'Semi Bold')]),
  H({ ...pad(13, 18), cornerRadius: 999, fills: P(C.redBg), itemSpacing: 8 }, [ic('ban', C.red, 16), T('Revoke agent', 15, C.red, I, 'Semi Bold')]),
]);
const right = V({ name: 'Right', ...FW, ...FH, itemSpacing: 16 }, [feed, policy, lock, vgrow(), actions]);

const body = H({ name: 'Body', ...FW, ...FH, ...pad(8, 40, 40, 40), itemSpacing: 24, counterAxisAlignItems: 'MIN' }, [left, right]);
const screen = V({ name: 'Trusted Agents — agent passport (hero)', width: 1600, height: 1000, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', fills: P(C.bg), clipsContent: true, cornerRadius: 28 }, [top, body]);
const title = T('Trusted Agents · Concordium — agent passport + live ZK verification (1600×1000)', 28, '#111111', 'Geist', 'SemiBold');
$fig.get('2:6').append(title, screen, ICON_HOLDER);
await $fig.done();
title.node.name = 'Trusted Agents · title'; ICON_HOLDER.node.name = '_components · Trusted Agents';
title.node.x = 80; title.node.y = 48; screen.node.x = 80; screen.node.y = 120; ICON_HOLDER.node.x = 80; ICON_HOLDER.node.y = 1180;
for (const t of screen.node.findAllWithCriteria({ types: ['TEXT'] })) if (t.name === 'Result' && t.characters === 'Refused') t.fills = [figma.util.solidPaint(C.red)];
return { screen: screen.node.id, holder: ICON_HOLDER.node.id };
