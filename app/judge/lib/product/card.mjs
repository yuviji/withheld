// The Agent Card of a Withheld agent, served by this deploy at /cards/<agentId>.json, its SHA-256 pinned on chain.
// The bytes are a pure function of public facts (agent id, badge, owner, wallet at creation, the public URL), so any
// instance of the deploy serves the same bytes without a store. Fields: the same shape as #1799's card, which the
// hosted badge check passed (app/agent-card/published/agent-card-1799.json).
import { createHash } from 'node:crypto';

const CHAIN = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';
export const DEFAULT_PUBLIC_URL = 'https://withheld-omega.vercel.app';
export const publicUrl = (env = process.env) => (env.WITHHELD_PUBLIC_URL ?? DEFAULT_PUBLIC_URL).replace(/\/$/, '');
export const cardUrl = (agentId, base = publicUrl()) => `${base}/cards/${agentId}.json`;

// Card descriptions by version. New cards use the newest. Version 1 stays only so the cards pinned with it on Dec 6,
// 2026 (Agents 1860 to 1873) still hash to their pin.
const DESCRIPTIONS = {
  2: 'Withheld test agent on Concordium testnet. It pays shops over x402, and a shop co-signs once the agent’s owner has proved the one fact the shop needs.',
  1: 'Withheld test agent on Concordium testnet. It pays shops over x402; a shop co-signs only after its owner proves the one fact the shop needs.',
};
export const CARD_VERSIONS = [2, 1];

export function cardBytes({ agentId, badge, owner, wallet, base = publicUrl(), version = CARD_VERSIONS[0] }) {
  const card = {
    type: 'https://eips.ethereum.org/EIPS/eip-8004#registration-v1',
    name: `Agent ${agentId}`,
    description: DESCRIPTIONS[version],
    url: cardUrl(agentId, base),
    version: '1.0.0',
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['application/json'],
    authentication: { schemes: [] },
    skills: [],
    capabilities: {
      streaming: false,
      pushNotifications: false,
      extensions: [{
        uri: 'https://docs.concordium.com/a2a-extensions/concordium-badge/v1',
        description: 'Verified by Concordium badge — on-chain agent identity in a CIS-8004 registry',
        required: false,
        params: {
          tokenAddress: `${CHAIN}/cis-2:${badge}`,
          owner: { account: `${CHAIN}:${owner}` },
          agentWallet: `${CHAIN}:${wallet}`,
          contracts: { cis8004: `${CHAIN}:12802.0`, cis8: `${CHAIN}:12801.0` },
          verify: 'Resolve tokenAddress via CIS-8004 agent_of; confirm owner + status=Active + card SHA-256 == metadata_hash.',
          verification: {
            service: 'Concordium Agent Registry',
            verifyUrl: `https://agent-registry-mcp.concordium.com/v1/badge-check/${badge}`,
            mcp: 'https://agent-registry-mcp.concordium.com/mcp',
            docs: 'https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html',
          },
        },
      }],
    },
    registrations: [{ agentId: Number(agentId), agentRegistry: `${CHAIN}:12802.0` }],
    supportedInterfaces: [],
    services: [],
    x402Support: true,
    active: true,
  };
  const bytes = Buffer.from(JSON.stringify(card, null, 2), 'utf8');
  return { bytes, sha256: createHash('sha256').update(bytes).digest('hex'), url: card.url };
}
