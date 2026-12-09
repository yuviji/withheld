// Browser client for the Withheld API (app/judge/ARCHITECTURE.md): every /api/v1 route and the shop routes.
// Chain-writing calls stream NDJSON; this reads the stream, hands each event to onEvent and resolves with the final
// `done` result. Every failure is an ApiError whose message is the server's own line (errors are { line, code? }).
//
//   import { api, session } from '/withheld/api.mjs';
//   const { owner } = await api.demoOwner('adult', { onEvent });   // keeps the session token in sessionStorage
//   const result = await api.run(agentId, { instruction: 'buy a red under 20 CCD' }, { onEvent, signal });
//
// No dependencies; the same module runs under node --test with a fake fetch and storage (createClient).

export class ApiError extends Error {
  constructor(status, line, { code = null, body = null, events = [] } = {}) {
    super(line);
    this.name = 'ApiError';
    this.status = status; // 0 when the server was never reached or the stream broke
    this.line = line;
    this.code = code; // the server's short id: 'busy', 'budget', 'store', ...
    this.body = body;
    this.events = events;
  }
}

export const MAX_INSTRUCTION = 280;
export const isWalletTx = (tx) => tx?.type === 'update' || tx?.type === 'transfer';
export const isAbort = (err) => err?.name === 'AbortError';

// Explorer links for a transaction the page only has the hash of (one the wallet just sent): CCDExplorer first,
// CCDScan second, the same URLs as the API's { hash, ccdexplorer, ccdscan }.
export const explorerLinks = (hash) => ({
  hash,
  ccdexplorer: `https://ccdexplorer.io/testnet/transaction/${hash}`,
  ccdscan: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`,
});
export const txOf = (tx) => (typeof tx === 'string' ? explorerLinks(tx) : tx?.hash ? tx : null);

const FALLBACK = {
  0: 'Couldn’t reach the server. Check your connection and try again.',
  401: 'Start an owner session first.',
  404: 'Not found.',
  429: 'Too many requests. Try again in a few minutes.',
  500: 'Something broke on the server.',
  502: 'The server didn’t answer in time.',
  503: 'The server can’t do that right now.',
  504: 'The server took too long to answer. A transaction may still have gone through: check the activity.',
};

// The line a person reads for a failed answer: the server's own words, else a plain fallback for the status.
export function lineOf(status, body) {
  const said = body && typeof body === 'object' ? body.line ?? body.message : null;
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
      throw new ApiError(0, 'The server sent a line that isn’t JSON. Reload and check the activity.', { events });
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
const CARRY_KEY = 'withheld.carry'; // per agent: the shop grant tokens and the open proof request the page carries
const FINISH_KEY = 'withheld.finish'; // a wallet owner's registered agent whose bind or pin the wallet didn't sign yet

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// What this tab keeps: the session, the chosen agent, and the tokens the API hands the page to carry (ARCHITECTURE.md:
// requests, answers and grants are sealed tokens; nothing about them is stored on the server).
export function createSession(storage = globalThis.sessionStorage ?? memoryStorage()) {
  const read = (key) => {
    try {
      return JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  };
  const carry = (id) => read(CARRY_KEY)?.[Number(id)] ?? {};
  const setCarry = (id, patch) => {
    const all = read(CARRY_KEY) ?? {};
    all[Number(id)] = { ...carry(id), ...patch };
    storage.setItem(CARRY_KEY, JSON.stringify(all));
  };
  return {
    get: () => read(SESSION_KEY), // { token, owner } | null
    token: () => read(SESSION_KEY)?.token ?? null,
    owner: () => read(SESSION_KEY)?.owner ?? null,
    set: ({ token, owner }) => storage.setItem(SESSION_KEY, JSON.stringify({ token, owner })),
    clear: () => {
      for (const k of [SESSION_KEY, AGENT_KEY, CARRY_KEY, FINISH_KEY]) storage.removeItem(k);
    },
    // { reservation, txHash, agentId, done: [receiveName] } for the agent the owner can finish, or null.
    unfinished: () => read(FINISH_KEY),
    setUnfinished: (u) => (u ? storage.setItem(FINISH_KEY, JSON.stringify(u)) : storage.removeItem(FINISH_KEY)),
    agent: () => read(AGENT_KEY),
    setAgent: (id) => (id == null ? storage.removeItem(AGENT_KEY) : storage.setItem(AGENT_KEY, JSON.stringify(Number(id)))),
    // The shop's grant token for this agent (from an approved proof), sent with every run from then on.
    grant: (id, shop = 'wine') => carry(id).grants?.[shop] ?? null,
    setGrant: (id, shop, token) => setCarry(id, { grants: { ...carry(id).grants, [shop]: token } }),
    // The proof request a run stopped at ({ request, answer? }), so the owner app or a reload can answer and resume it.
    pending: (id) => carry(id).pending ?? null,
    setPending: (id, pending) => setCarry(id, { pending }),
  };
}

export function createClient({ fetch: fetchFn = (...a) => globalThis.fetch(...a), session = createSession(), base = '' } = {}) {
  // One call. Options: body (JSON, makes it a POST), auth (true: send the session token, required; 'optional': send it
  // when there is one), accept (non-2xx statuses that are answers, e.g. the shop's 402), raw (resolve with
  // { status, headers, body }), onEvent and signal.
  async function call(path, { body, auth = false, accept = [], raw = false, onEvent, signal } = {}) {
    const token = auth ? session.token() : null;
    if (auth === true && !token) throw new ApiError(401, FALLBACK[401]);
    let res;
    try {
      res = await fetchFn(`${base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          accept: 'application/json, application/x-ndjson',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
        signal,
      });
    } catch (err) {
      if (isAbort(err)) throw err;
      throw new ApiError(0, FALLBACK[0]);
    }
    if (res.status === 401 && auth === true) session.clear();
    const type = res.headers.get('content-type') ?? '';
    if (res.ok && type.includes('ndjson') && res.body) {
      let out;
      try {
        out = await readNdjson(res.body, onEvent);
      } catch (err) {
        if (isAbort(err) || err instanceof ApiError) throw err;
        throw new ApiError(0, 'The connection dropped before the server finished. A transaction may still have gone through: check the activity.');
      }
      if (!out.done) throw new ApiError(0, 'The server stopped before it finished. A transaction may still have gone through: check the activity.', { events: out.events });
      if (out.done.ok === false) throw new ApiError(res.status, lineOf(res.status, out.done), { code: out.done.code ?? null, body: out.done, events: out.events });
      return out.done;
    }
    let parsed = null;
    const text = await res.text().catch(() => '');
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null; // an HTML error page from the host, a timeout
    }
    if (!res.ok && !accept.includes(res.status)) throw new ApiError(res.status, lineOf(res.status, parsed), { code: parsed?.code ?? null, body: parsed });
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

    // Owners. Both sign-ins resolve with { token, owner } and keep it in this tab's sessionStorage.
    demoOwner: async (persona, opts = {}) => signedIn(await call('/api/v1/owners/new', { ...opts, body: { persona } })),
    walletChallenge: (account, opts) => call('/api/v1/owners/wallet/challenge', { ...opts, body: { account } }), // { challenge, token, credentialStatements }
    walletSession: async ({ account, token, presentation }, opts = {}) => signedIn(await call('/api/v1/owners/wallet/session', { ...opts, body: { account, token, presentation } })),
    // Ends the session on the server too; the tab forgets it whatever the server says.
    logout: async (opts = {}) => {
      try {
        if (session.token()) await call('/api/v1/owners/logout', { ...opts, auth: true, body: {} });
      } finally {
        session.clear();
      }
    },
    me: (opts) => call('/api/v1/owners/me', { ...opts, auth: true }),

    // Agents. A server-side owner's writes stream steps and resolve with the result ({ agent, txs } or { tx }); a wallet
    // owner's resolve with { walletTx } (createAgent: { reservation, wallet, walletTx }) for the wallet to sign.
    createAgent: ({ perPaymentCcd, perDayCcd, fundCcd }, opts = {}) => call('/api/v1/agents', { ...opts, auth: true, body: { perPaymentCcd, perDayCcd, ...(fundCcd ? { fundCcd } : {}) } }),
    // Streams (register final, wallet deployed, treasury funding) -> { agentId, wallet, card, deployTx, fundTx, walletTxs }
    attachAgent: ({ reservation, txHash }, opts = {}) => call('/api/v1/agents/attach', { ...opts, auth: true, body: { reservation, txHash } }),
    // A transaction the wallet sent: streams until final -> { tx, outcome, rejected }
    confirmTx: (txHash, opts = {}) => call('/api/v1/tx/confirm', { ...opts, auth: true, body: { txHash } }),
    agent: (id, opts) => call(`/api/v1/agents/${Number(id)}`, opts),
    // { agent, items, private }; the owner's own stored items come with the session. `since`: only items after it.
    activity: (id, { since, ...opts } = {}) => call(`/api/v1/agents/${Number(id)}/activity${since ? `?since=${encodeURIComponent(since)}` : ''}`, { ...opts, auth: 'optional' }),
    receipts: async (id, opts = {}) => (await call(`/api/v1/agents/${Number(id)}/receipts`, { ...opts, auth: true })).receipts,
    setLimit: (id, { perPaymentCcd, perDayCcd }, opts) => ownerWrite(id, 'limit', { perPaymentCcd, perDayCcd }, opts),
    setConsent: (id, { shop, lend }, opts) => ownerWrite(id, 'consent', { shop, lend }, opts),
    revoke: (id, opts) => ownerWrite(id, 'revoke', {}, opts),
    fund: (id, { amountCcd }, opts) => ownerWrite(id, 'fund', { amountCcd }, opts),

    // The agent at work. Resolves with the run's result: { outcome: accepted | refused | waiting | error, line, ... }.
    // A resumed run sends the request token and the owner's answer token; every run sends the grant it holds.
    run: (id, { instruction, shop = 'wine', ignoreLimit = false, grant, resume, answer, pay } = {}, opts = {}) => call(`/api/v1/agents/${Number(id)}/run`, {
      ...opts,
      auth: true,
      body: {
        shop, ...(resume ? { resume, ...(answer ? { answer } : {}) } : { instruction }), ...(ignoreLimit ? { ignoreLimit: true } : {}), ...(grant ? { grant } : {}), ...(pay ? { pay } : {}),
      },
    }),

    // The owner's answer to a shop's proof request (the request token from the run). Resolves with
    // { status: 'approved' | 'refused', line, checks, grant, answer } (a refused proof is a 200 answer) or, for
    // decline, { status: 'declined', line, answer }.
    approve: ({ request, presentation }, opts = {}) => call('/api/v1/requests/approve', { ...opts, auth: true, body: { request, ...(presentation ? { presentation } : {}) } }),
    decline: ({ request }, opts = {}) => call('/api/v1/requests/decline', { ...opts, auth: true, body: { request } }),

    cardUrl: (id) => `${base}/cards/${Number(id)}.json`,

    // Shops (packages/withheld-shop routes).
    shop: (key, opts) => call(`/shops/${encodeURIComponent(key)}`, opts),
    catalog: async (key, opts) => (await call(`/shops/${encodeURIComponent(key)}/catalog`, opts)).items,
    // -> { amountCcd, lines, order, proof: { needed, asks, request? }, expiresAt, paymentRequired } (the 402's body;
    // paymentRequired is the decoded x402 PAYMENT-REQUIRED header, or null)
    checkout: async (key, { agentId, items, grant }, opts = {}) => {
      const out = await call(`/shops/${encodeURIComponent(key)}/checkout`, { ...opts, body: { agentId: String(agentId), items, ...(grant ? { grant } : {}) }, accept: [402], raw: true });
      if (out.status !== 402) throw new ApiError(out.status, `The shop answered ${out.status} instead of asking for a payment.`, { body: out.body });
      return { ...out.body, paymentRequired: decodePaymentRequired(out.headers.get('payment-required')) };
    },
    // A receipt read back from the chain by its transaction hash (no signatures: signaturesRecovered is false).
    receipt: (key, txHash, opts) => call(`/shops/${encodeURIComponent(key)}/receipts/${encodeURIComponent(txHash)}`, opts),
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

// The page's own address for a receipt (the API's receiptUrl is /shops/<shop>/receipts/<tx>).
export const receiptPage = (shop, txHash) => `/shop/${encodeURIComponent(shop)}/receipt/${encodeURIComponent(txHash)}`;

export const session = createSession();
export const api = createClient({ session });
