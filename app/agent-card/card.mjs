// What our Agent Card must say, shared by build-card.mjs and pin-card.mjs.
// Set AGENT_TOKEN_ID, AGENT_BADGE and, if it has its own name, AGENT_NAME for an agent other than #1735.
// Field rules: https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/agent-card.html
// and https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { callRegistry } from '../spike/registry-call.mjs';

export const TOKEN_ID = Number(process.env.AGENT_TOKEN_ID ?? 1735);
export const BADGE = process.env.AGENT_BADGE ?? 'JyP9XeEWhYjc92bBNKjMS';
export const OWNER = '462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ';
export const CIS8004 = { index: 12802, subindex: 0 };
const CHAIN = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';

export const REGISTRATION_TYPE = 'https://eips.ethereum.org/EIPS/eip-8004#registration-v1';
export const NAME = process.env.AGENT_NAME ?? 'Second Signature test agent';
export const DESCRIPTION = 'Test agent on Concordium testnet that pays for services over x402.';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const PINNED_SEGMENT = /\/raw\/[0-9a-f]{40}\//;
export const unpinned = (url) => url.replace(PINNED_SEGMENT, '/raw/');

export function assertHostedUrl(url) {
  if (!/^https:\/\/[\x21-\x7e]+$/.test(url)) throw new Error(`not a plain https URL: ${url}`);
  if (/[<>]/.test(url)) throw new Error(`URL still contains a placeholder: ${url}`);
  const { hostname, username, password, search, hash } = new URL(url);
  if (username || password || search || hash) throw new Error('URL must have no credentials, query or fragment');
  if (/^(localhost|[\d.]+|\[.*\])$/.test(hostname)) throw new Error(`not a public host: ${hostname}`);
}

export function assertCardUrl(url) {
  if (PINNED_SEGMENT.test(url)) {
    throw new Error('a pinned raw URL depends on the card bytes, so the card cannot contain it; pass the URL without the 40-character hash');
  }
}

// Live chain state, as the hosted registry reads it. Refuses to continue if it is not the agent we expect.
export async function readAgent() {
  const badge = await callRegistry('get_badge_json', { token_address: BADGE });
  const { agent_wallet: wallet } = await callRegistry('get_agent_wallet', { token_id: TOKEN_ID });
  if (badge.network !== 'testnet' || badge.token_id !== TOKEN_ID || badge.owner_account !== OWNER || badge.status !== 'Active') {
    throw new Error(`unexpected agent: ${JSON.stringify({ ...badge, extension: undefined })}`);
  }
  if (!wallet || wallet !== badge.agent_wallet) throw new Error(`agent wallet unclear: ${wallet} / ${badge.agent_wallet}`);
  return { wallet, extension: badge.extension, registration: badge.registrations_entry };
}

// Returns a list of problems; empty means the card is fit to publish.
export function cardProblems(card, url, agent) {
  const params = card.capabilities?.extensions?.[0]?.params ?? {};
  const strings = (v) => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string');
  const checks = {
    'top-level keys are exactly the expected ones': isDeepStrictEqual(Object.keys(card).sort(), [
      'active', 'authentication', 'capabilities', 'defaultInputModes', 'defaultOutputModes', 'description', 'name',
      'registrations', 'services', 'skills', 'supportedInterfaces', 'type', 'url', 'version', 'x402Support',
    ]),
    'type is the ERC-8004 registration URI': card.type === REGISTRATION_TYPE,
    'name is ours and at most 128 characters': card.name === NAME && NAME.length <= 128,
    'description is ours, one line, at most 2048 characters':
      card.description === DESCRIPTION && DESCRIPTION.length <= 2048 && !DESCRIPTION.includes('\n'),
    'url is where the card is hosted': card.url === url,
    'version is a semantic version': /^\d+\.\d+\.\d+$/.test(card.version),
    'input and output modes are string lists': strings(card.defaultInputModes) && strings(card.defaultOutputModes),
    'authentication declares no schemes': isDeepStrictEqual(card.authentication, { schemes: [] }),
    'no endpoints or skills are claimed': [card.services, card.supportedInterfaces, card.skills].every((v) => isDeepStrictEqual(v, [])),
    'x402Support and active are true': card.x402Support === true && card.active === true,
    'capabilities hold two false flags and one extension':
      isDeepStrictEqual(Object.keys(card.capabilities ?? {}).sort(), ['extensions', 'pushNotifications', 'streaming'])
      && card.capabilities.streaming === false && card.capabilities.pushNotifications === false
      && card.capabilities.extensions.length === 1,
    'registrations name our token': isDeepStrictEqual(card.registrations, [
      { agentId: TOKEN_ID, agentRegistry: `${CHAIN}:${CIS8004.index}.${CIS8004.subindex}` },
    ]) && isDeepStrictEqual(card.registrations, [agent.registration]),
    'badge extension URI is v1':
      card.capabilities?.extensions?.[0]?.uri === 'https://docs.concordium.com/a2a-extensions/concordium-badge/v1',
    'badge tokenAddress is ours (CAIP-19)': params.tokenAddress === `${CHAIN}/cis-2:${BADGE}`,
    'badge owner is ours (CAIP-10)': params.owner?.account === `${CHAIN}:${OWNER}`,
    'badge wallet is the current on-chain wallet': params.agentWallet === `${CHAIN}:${agent.wallet}`,
    'badge contracts are the testnet registries': isDeepStrictEqual(params.contracts, {
      cis8004: `${CHAIN}:12802.0`, cis8: `${CHAIN}:12801.0`,
    }),
    'badge verifyUrl is for our badge':
      params.verification?.verifyUrl === `https://agent-registry-mcp.concordium.com/v1/badge-check/${BADGE}`,
    'badge verify text, service, mcp and docs are present':
      [params.verify, params.verification?.service, params.verification?.mcp, params.verification?.docs].every((v) => typeof v === 'string' && v),
    'badge equals what get_badge_json returns now': isDeepStrictEqual(card.capabilities?.extensions, [agent.extension]),
  };
  return Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
}
