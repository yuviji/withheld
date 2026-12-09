// Concordium ID app over WalletConnect, testnet only. The browser extension stays in wallet-owner.mjs.
// Chain, method and parameter shape follow Concordium's wallet connectors tutorial:
// https://docs.concordium.com/en/mainnet/tutorials/using-ID-in-dApps/wallet-connectors-tutorial.html

export const CHAIN_ID = 'ccd:testnet';
export const METHOD = 'request_verifiable_presentation';
export const SESSION_KEY = 'withheld.idApp';

export const ID_APP_LINES = {
  off: "The Concordium ID app isn't available from this site.",
  connect: "The Concordium ID app didn't connect. Try again.",
  signIn: "The Concordium ID app didn't approve the sign-in. Try again.",
  prove: "The Concordium ID app didn't make the proof. Try again.",
  again: 'Connect the Concordium ID app again.',
  scan: 'Scan with the Concordium ID app.',
  approve: 'Approve it in the Concordium ID app.',
  comeBack: 'Open the Concordium ID app and approve, then come back.',
  open: 'Open Concordium ID',
};

export function projectIdOf(value) {
  if (typeof value !== 'string') return null;
  const id = value.trim();
  return id || null;
}

export function requiredNamespaces() {
  return {
    ccd: {
      methods: [METHOD],
      chains: [CHAIN_ID],
      events: ['accounts_changed'],
    },
  };
}

// JSONBigInt.stringify writes a bigint as a raw JSON number. JSON.stringify would throw.
const BIGINT = '\u0000n:';
export function jsonStringify(value) {
  const text = JSON.stringify(value, (_key, v) => (typeof v === 'bigint' ? `${BIGINT}${v.toString()}` : v));
  return text.replace(/"\\u0000n:(-?\d+)"/g, '$1');
}

export function presentationRequest(challenge, credentialStatements) {
  return {
    method: METHOD,
    params: { paramsJson: jsonStringify({ challenge, credentialStatements }) },
  };
}

// "ccd:testnet:<address>" -> the address. The tutorial splits on ":" and takes the third part.
export function accountOf(namespaces) {
  const full = namespaces?.ccd?.accounts?.[0];
  if (typeof full !== 'string') return null;
  const [, , account] = full.split(':');
  return account || null;
}

export function presentationOf(result) {
  const json = result?.verifiablePresentationJson;
  return typeof json === 'string' && json ? json : null;
}

// Percent-encode: a wc: URI contains ? and & that would otherwise split this query.
export function idAppLink(wcUri) {
  return `concordiumidapp://wallet-connect?encodedUri=${encodeURIComponent(wcUri)}`;
}

// Phone or desktop from the device, never from the window width. `connect` is only the
// `?connect=phone|desktop` override used in tests. A narrow desktop window stays desktop.
export function connectPlatform({
  connect = null,
  userAgent = '',
  userAgentDataMobile = false,
  platform = '',
  maxTouchPoints = 0,
  coarse = false,
  hoverNone = false,
  extension = false,
} = {}) {
  if (connect === 'phone' || connect === 'desktop') return connect;
  if (extension) return 'desktop';
  if (userAgentDataMobile === true) return 'phone';
  if (/iPhone|iPod|Android.+Mobile/i.test(userAgent)) return 'phone';
  if (/iPad|Android(?!.*Mobile)/i.test(userAgent)) return 'phone';
  if (maxTouchPoints > 1 && (platform === 'MacIntel' || /Macintosh/i.test(userAgent))) return 'phone';
  if (coarse && hoverNone) return 'phone';
  return 'desktop';
}

export function isPhone(hints) {
  return connectPlatform(hints) === 'phone';
}

export function platformNow() {
  let connect = null;
  try {
    connect = new URLSearchParams(globalThis.location?.search ?? '').get('connect');
  } catch { /* no location */ }
  const nav = globalThis.navigator;
  const mq = (q) => {
    try {
      return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia(q).matches;
    } catch {
      return false;
    }
  };
  return connectPlatform({
    connect,
    userAgent: nav?.userAgent ?? '',
    userAgentDataMobile: nav?.userAgentData?.mobile,
    platform: nav?.platform ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    coarse: mq('(pointer: coarse)'),
    hoverNone: mq('(hover: none)'),
    extension: Boolean(globalThis.concordium),
  });
}

export function phoneNow() {
  return platformNow() === 'phone';
}

export class IdAppError extends Error {
  constructor(line, cause) {
    super(line, cause === undefined ? undefined : { cause });
    this.name = 'IdAppError';
    this.line = line;
  }
}

function topicOf(client, preferred) {
  const list = client?.session?.getAll?.() ?? [];
  if (!Array.isArray(list) || !list.length) return null;
  if (preferred && list.some((s) => s.topic === preferred)) return preferred;
  return list[0]?.topic ?? null;
}

// One ID-app session. `storage` is read on each call. Only { topic } is written.
export function createIdApp({ storage, loadClient, phone = () => false, assign = () => {}, projectId = async () => null }) {
  let active = null;
  let handoff = null;

  const store = () => {
    try { return storage?.() ?? null; } catch { return null; }
  };
  const readTopic = () => {
    try {
      const raw = store()?.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return typeof parsed?.topic === 'string' && parsed.topic ? parsed.topic : null;
    } catch {
      return null;
    }
  };
  const writeTopic = (topic) => {
    try { store()?.setItem(SESSION_KEY, JSON.stringify({ topic })); } catch { /* private mode */ }
  };
  const clearTopic = () => {
    try { store()?.removeItem(SESSION_KEY); } catch { /* private mode */ }
  };

  const openPhone = (topic) => {
    const uri = `wc:${topic}@2`;
    const link = idAppLink(uri);
    if (handoff) handoff({ uri, link, phone: true });
    assign(link);
  };

  async function ensure() {
    if (active?.client && active.topic) return active;
    const topic = readTopic();
    if (!topic) return null;
    const id = projectIdOf(await projectId());
    if (!id) throw new IdAppError(ID_APP_LINES.off);
    const client = await loadClient(id);
    const found = topicOf(client, topic);
    if (!found) {
      clearTopic();
      throw new IdAppError(ID_APP_LINES.again);
    }
    active = { client, topic: found, phone: Boolean(phone()) };
    return active;
  }

  return {
    using: () => Boolean(active?.topic || readTopic()),
    setHandoff(fn) { handoff = fn; },
    async connect({ projectId: id, client, phone: onPhone, handoff: tell } = {}) {
      try {
        if (!projectIdOf(id)) throw new IdAppError(ID_APP_LINES.off);
        const usePhone = typeof onPhone === 'boolean' ? onPhone : Boolean(phone());
        const sign = client ?? await loadClient(projectIdOf(id));
        const opened = await sign.connect({ requiredNamespaces: requiredNamespaces() });
        const uri = opened?.uri;
        if (uri) {
          const link = idAppLink(uri);
          if (tell) await tell({ uri, link, phone: usePhone });
          if (usePhone) assign(link);
        }
        const session = await opened.approval();
        const account = accountOf(session?.namespaces);
        if (!account || !session?.topic) throw new IdAppError(ID_APP_LINES.connect);
        active = { client: sign, topic: session.topic, phone: usePhone };
        writeTopic(session.topic);
        return account;
      } catch (err) {
        if (err?.name === 'IdAppError') throw err;
        throw new IdAppError(ID_APP_LINES.connect, err);
      }
    },
    async presentation(line, challenge, credentialStatements) {
      const session = await ensure();
      if (!session) throw new IdAppError(ID_APP_LINES.again);
      if (session.phone) openPhone(session.topic);
      let result;
      try {
        result = await session.client.request({
          topic: session.topic,
          chainId: CHAIN_ID,
          request: presentationRequest(challenge, credentialStatements),
        });
      } catch (err) {
        if (err?.name === 'IdAppError') throw err;
        throw new IdAppError(line, err);
      }
      const json = presentationOf(result);
      if (!json) throw new IdAppError(line);
      return json;
    },
    async disconnect() {
      const topic = active?.topic ?? readTopic();
      let client = active?.client ?? null;
      try {
        if (!client && topic) {
          const id = projectIdOf(await projectId().catch(() => null));
          if (id) client = await loadClient(id);
        }
        const found = client && topic ? (topicOf(client, topic) ?? topic) : null;
        if (client?.disconnect && found) {
          await client.disconnect({ topic: found, reason: { code: 1, message: 'user disconnecting' } });
        }
      } catch {
        /* the tab forgets the session either way */
      } finally {
        active = null;
        clearTopic();
      }
    },
  };
}
