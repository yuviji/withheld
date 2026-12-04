// Local paid resource: 0.01 CCD to the owner account, only while the agent in AGENT_TOKEN_ID is Active in the registry.
import http from 'node:http';
import { HTTPFacilitatorClient, x402ResourceServer } from '@x402/core/server';
import { x402HTTPResourceServer } from '@x402/core/http';
import { ExactConcordiumScheme } from '@x402/concordium/exact/server';
import { readSecret } from './lib.mjs';
import { callRegistry } from './registry-call.mjs';
import { FACILITATOR_PORT, NETWORK } from './x402-https.mjs';

const tokenId = process.env.AGENT_TOKEN_ID;
const port = Number(process.env.PORT ?? 4403);
if (!/^\d+$/.test(tokenId ?? '')) throw new Error('set AGENT_TOKEN_ID to a testnet agent token id');

const facilitator = new HTTPFacilitatorClient({ url: `http://127.0.0.1:${FACILITATOR_PORT}`, timeoutMs: 90_000 });
const resourceServer = new x402ResourceServer(facilitator).register(NETWORK, new ExactConcordiumScheme());
const server = new x402HTTPResourceServer(resourceServer, {
  'GET /fact': {
    accepts: {
      scheme: 'exact',
      network: NETWORK,
      payTo: readSecret('owner.json').address,
      price: { amount: '10000', asset: 'CCD' },
    },
    description: 'One paid fact',
    mimeType: 'application/json',
  },
});

// Runs before any payment handling, on unpaid and paid requests alike. Refuses if the registry cannot be reached.
server.onProtectedRequest(async () => {
  let reason;
  try {
    const { active, status, exists } = await callRegistry('is_active', { token_id: tokenId });
    console.log(`registry: agent ${tokenId} ${JSON.stringify({ active, status, exists })}`);
    if (active === true) return undefined;
    reason = exists ? `agent ${tokenId} is ${status}` : `agent ${tokenId} is not registered`;
  } catch (err) {
    console.log(`registry check failed: ${err.message}`);
    reason = `agent ${tokenId} could not be checked`;
  }
  return { abort: true, reason };
});
await server.initialize();

const send = (res, { status, headers, body }) => {
  console.log(`-> ${status} ${JSON.stringify(body)}`);
  res.writeHead(status, { 'content-type': 'application/json', ...headers }).end(JSON.stringify(body));
};

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const context = {
      method: req.method,
      path: url.pathname,
      adapter: {
        getHeader: (name) => req.headers[name.toLowerCase()],
        getMethod: () => req.method,
        getPath: () => url.pathname,
        getUrl: () => url.href,
        getAcceptHeader: () => req.headers.accept ?? '',
        getUserAgent: () => req.headers['user-agent'] ?? '',
      },
    };
    const result = await server.processHTTPRequest(context);
    if (result.type === 'payment-error') return send(res, result.response);
    if (result.type !== 'payment-verified') return send(res, { status: 404, body: { error: 'not found' } });

    const settled = await server.processSettlement(
      result.paymentPayload, result.paymentRequirements, result.declaredExtensions, { request: context },
    );
    if (!settled.success) return send(res, settled.response);
    return send(res, { status: 200, headers: settled.headers, body: { fact: 'Eels can cross wet grass to reach another pond.' } });
  } catch (err) {
    return send(res, { status: 500, body: { error: err.message } });
  }
}).listen(port, '127.0.0.1', () => console.log(`resource server ready on ${port} for agent ${tokenId}`));
