// Browser client for the Withheld API (app/judge/ARCHITECTURE.md): every /api/v1 route and the shop routes.
// Chain-writing calls stream NDJSON; this reads the stream, hands each event to onEvent and resolves with the final
// `done` result. Every failure is an ApiError whose message is the server's own line.
//
//   import { api, session } from '/withheld/api.mjs';
//   const { owner } = await api.demoOwner('adult', { onEvent });   // keeps the session token in sessionStorage
//   const result = await api.run(agentId, { instruction: 'buy a red under 20 CCD' }, { onEvent, signal });
//
// No dependencies; the same module runs under node --test with a fake fetch and storage (createClient).

export class ApiError extends Error {
  constructor(status, line, { body = null, events = [] } = {}) {
    super(line);
    this.name = 'ApiError';
    this.status = status; // 0 when the server was never reached or the stream broke
    this.line = line;
    this.body = body;
    this.events = events;
  }
}

export const isWalletTx = (tx) => tx?.type === 'update' || tx?.type === 'transfer';
export const isAbort = (err) => err?.name === 'AbortError';

// Explorer links for a transaction: CCDExplorer first, CCDScan second (same URLs as the shop's txLinks).
export const explorerLinks = (hash) => ({
  hash,
  ccdexplorer: `https://ccdexplorer.io/testnet/transaction/${hash}`,
  ccdscan: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`,
});
// The API gives a transaction as a bare hash (creation steps) or as { hash, ccdexplorer, ccdscan } (runs, receipts).
export const txOf = (tx) => (typeof tx === 'string' ? explorerLinks(tx) : tx?.hash ? { ...explorerLinks(tx.hash), ...tx } : null);

const FALLBACK = {
  0: 'Couldn’t reach the server. Check your connection and try again.',
  401: 'Start an owner session first.',
  404: 'Not found.',
  429: 'Too many requests. Try again in a few minutes.',
  500: 'Something broke on the server.',
  502: 'The server didn’t answer in time.',
  503: 'The server can’t do that right now.',
  504: 'The server took too long to answer. A transaction may still have gone through: check the activity feed.',
};

// The line a person reads for a failed answer: the server's own words, else a plain fallback for the status.
export function lineOf(status, body) {
  const said = body && typeof body === 'object' ? body.message ?? body.line : null;
  if (typeof said === 'string' && said.trim()) return said;
  return FALLBACK[status] ?? `The server answered ${status}.`;
}

// Reads an NDJSON body. Calls onEvent(event) per line, in order. -> { events, done }; done is the last `done` result.
export async function readNdjson(stream, onEvent = () => {}) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const events = [];
  let done = null;
  let buffer = '';
  const take = (raw) => {
    const text = raw.trim();
    if (!text) return;
    let event;
    try {
      event = JSON.parse(text);
    } catch {
      throw new ApiError(0, 'The server sent a line that isn’t JSON. Reload and check the activity feed.', { events });
    }
    events.push(event);
    if (event.event === 'done') done = event.result ?? null;
    onEvent(event);
  };
  try {
    for (;;) {
      const { value, done: end } = await reader.read();
      if (end) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        take(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
      }
    }
    take(buffer + decoder.decode());
  } finally {
    reader.releaseLock?.();
  }
  return { events, done };
}

const SESSION_KEY = 'withheld.session';
const AGENT_KEY = 'withheld.agent';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

export function createSession(storage = globalThis.sessionStorage ?? memoryStorage()) {
  const read = (key) => {
    try {
      return JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  };
  return {
    get: () => read(SESSION_KEY), // { token, owner } | null
    token: () => read(SESSION_KEY)?.token ?? null,
    owner: () => read(SESSION_KEY)?.owner ?? null,
    set: ({ token, owner }) => storage.setItem(SESSION_KEY, JSON.stringify({ token, owner })),
    clear: () => {
      storage.removeItem(SESSION_KEY);
      storage.removeItem(AGENT_KEY);
    },
    agent: () => read(AGENT_KEY),
    setAgent: (id) => (id == null ? storage.removeItem(AGENT_KEY) : storage.setItem(AGENT_KEY, JSON.stringify(Number(id)))),
  };
}

export function createClient({ fetch: fetchFn = (...a) => globalThis.fetch(...a), session = createSession(), base = '' } = {}) {
  // One call. Options: body (JSON, makes it a POST), auth (send the session token), accept (non-2xx statuses that are
  // answers, not errors, e.g. the shop's 402), raw (resolve with { status, headers, body }), onEvent and signal.
  async function call(path, { body, auth = false, accept = [], raw = false, headers = {}, onEvent, signal } = {}) {
    const token = auth ? session.token() : null;
    if (auth && !token) throw new ApiError(401, FALLBACK[401]);
    let res;
    try {
      res = await fetchFn(`${base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          accept: 'application/json, application/x-ndjson',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
        signal,
      });
    } catch (err) {
      if (isAbort(err)) throw err;
      throw new ApiError(0, FALLBACK[0]);
    }
    if (res.status === 401 && auth) session.clear();
    const type = res.headers.get('content-type') ?? '';
    if (res.ok && type.includes('ndjson') && res.body) {
      let out;
      try {
        out = await readNdjson(res.body, onEvent);
      } catch (err) {
        if (isAbort(err) || err instanceof ApiError) throw err;
        throw new ApiError(0, 'The connection dropped before the server finished. A transaction may still have gone through: check the activity feed.');
      }
      if (!out.done) throw new ApiError(0, 'The server stopped before it finished. A transaction may still have gone through: check the activity feed.', { events: out.events });
      if (out.done.ok === false) throw new ApiError(res.status, lineOf(res.status, out.done), { body: out.done, events: out.events });
      return out.done;
    }
    let parsed = null;
    const text = await res.text().catch(() => '');
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null; // an HTML error page from the host, a timeout
    }
    if (!res.ok && !accept.includes(res.status)) throw new ApiError(res.status, lineOf(res.status, parsed), { body: parsed });
    if (raw) return { status: res.status, headers: res.headers, body: parsed };
    return parsed;
  }

  const ownerWrite = (id, action, body, opts = {}) => call(`/api/v1/agents/${Number(id)}/${action}`, { ...opts, body, auth: true });
  const signedIn = (out) => {
    if (out?.token) session.set(out);
    return out;
  };

  return {
    session,
    call,

    status: (opts) => call('/api/v1', opts),

    // Owners. Both resolve with { token, owner } and keep it in this tab's sessionStorage.
    demoOwner: async (persona, opts = {}) => signedIn(await call('/api/v1/owners/demo', { ...opts, body: { persona } })),
    walletChallenge: (account, opts) => call('/api/v1/owners/wallet/challenge', { ...opts, body: { account } }),
    walletSession: async ({ account, challenge, presentation }, opts = {}) => signedIn(await call('/api/v1/owners/wallet/session', { ...opts, body: { account, challenge, presentation } })),
    me: (opts) => call('/api/v1/owners/me', { ...opts, auth: true }),

    // Agents. A demo owner's writes stream steps and resolve with the result; a wallet owner's resolve with
    // { tx: WalletTx } (or { reservation, tx } for createAgent) for the wallet to sign (isWalletTx).
    createAgent: ({ perPaymentCcd, perDayCcd, fundCcd }, opts = {}) => call('/api/v1/agents', { ...opts, auth: true, body: { perPaymentCcd, perDayCcd, ...(fundCcd ? { fundCcd } : {}) } }),
    attachAgent: ({ reservation, txHash }, opts = {}) => call('/api/v1/agents/attach', { ...opts, auth: true, body: { reservation, txHash } }),
    agent: (id, opts) => call(`/api/v1/agents/${Number(id)}`, opts),
    activity: (id, opts) => call(`/api/v1/agents/${Number(id)}/activity`, opts),
    requests: (id, opts = {}) => call(`/api/v1/agents/${Number(id)}/requests`, { ...opts, auth: true }),
    setLimit: (id, { perPaymentCcd, perDayCcd }, opts) => ownerWrite(id, 'limit', { perPaymentCcd, perDayCcd }, opts),
    setConsent: (id, { shop, lend }, opts) => ownerWrite(id, 'consent', { shop, lend }, opts),
    revoke: (id, opts) => ownerWrite(id, 'revoke', {}, opts),
    fund: (id, { amountCcd }, opts) => ownerWrite(id, 'fund', { amountCcd }, opts),

    // The agent at work. Resolves with the run's result: { outcome: accepted | refused | waiting | error, line, ... }.
    run: (id, { instruction, shop = 'wine', ignoreLimit = false, resume } = {}, opts = {}) => call(`/api/v1/agents/${Number(id)}/run`, {
      ...opts, auth: true, body: { shop, ...(resume ? { resume } : { instruction }), ...(ignoreLimit ? { ignoreLimit: true } : {}) },
    }),

    // The owner's answer to a shop's proof request. A refused proof (403 with status "refused") is an answer, not an
    // error: it resolves with { status: 'refused', line, checks } so the agent's run can resume and report it.
    approve: async (rid, { presentation } = {}, opts = {}) => {
      const out = await call(`/api/v1/requests/${encodeURIComponent(rid)}/approve`, { ...opts, auth: true, body: presentation ? { presentation } : {}, accept: [403], raw: true });
      if (out.status === 403 && out.body?.status !== 'refused') throw new ApiError(403, lineOf(403, out.body), { body: out.body });
      return out.body;
    },
    decline: (rid, opts = {}) => call(`/api/v1/requests/${encodeURIComponent(rid)}/decline`, { ...opts, auth: true, body: {} }),

    cardUrl: (id) => `${base}/cards/${Number(id)}.json`,

    // Shops (packages/withheld-shop routes).
    shop: (key, opts) => call(`/shops/${encodeURIComponent(key)}`, opts),
    catalog: async (key, opts) => (await call(`/shops/${encodeURIComponent(key)}/catalog`, opts)).items,
    // -> { amountCcd, lines, order, proof: { needed, asks, request? }, expiresAt, paymentRequired } (the 402's body;
    // paymentRequired is the decoded x402 PAYMENT-REQUIRED header, or null)
    checkout: async (key, { agentId, items }, opts = {}) => {
      const out = await call(`/shops/${encodeURIComponent(key)}/checkout`, { ...opts, body: { agentId: String(agentId), items }, accept: [402], raw: true });
      if (out.status !== 402) throw new ApiError(out.status, `The shop answered ${out.status} instead of asking for a payment.`, { body: out.body });
      return { ...out.body, paymentRequired: decodePaymentRequired(out.headers.get('payment-required')) };
    },
    receipt: (key, id, opts) => call(`/shops/${encodeURIComponent(key)}/receipts/${encodeURIComponent(id)}`, opts),
  };
}

// The x402 PAYMENT-REQUIRED header is base64 JSON. -> object | null
export function decodePaymentRequired(header) {
  if (!header) return null;
  try {
    const bin = atob(header);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export const session = createSession();
export const api = createClient({ session });
