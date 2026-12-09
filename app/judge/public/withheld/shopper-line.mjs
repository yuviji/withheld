// Activity and planner lines, as the account and the shop page say them. The stored and on-chain
// lines stay as the shops and the registry wrote them. Receipts keep their own slip text.
const exact = new Map([
  ['Registered in the Agent Registry.', 'Account opened.'],
  ['Its own wallet was bound in the registry.', 'Spending wallet ready.'],
  ['Agent Card pinned (its SHA-256 on chain).', 'Saved on-chain.'],
  ['Owner revoked this agent.', 'Spending stopped.'],
  ['This agent has no spending limit, so it won’t pay.', 'There’s no spending limit, so nothing was paid.'],
  ["This agent has no spending limit, so it won't pay.", "There's no spending limit, so nothing was paid."],
]);

export function shopperLine(line) {
  const raw = String(line ?? '');
  if (exact.has(raw)) return exact.get(raw);
  let s = raw;
  s = s.replace(/^Owner set the limit: /, 'Limit set: ');
  s = s.replace(/Owner lends ‘([^’]+)’ to the (.+?) again\./g, 'Sharing ‘$1’ with the $2 again.');
  s = s.replace(/Owner stopped lending ‘([^’]+)’ to the (.+?)\./g, 'Stopped sharing ‘$1’ with the $2.');
  s = s.replace(/owner stopped lending ‘([^’]+)’ to this shop/gi, 'you stopped sharing ‘$1’ with this shop');
  s = s.replace(/owner revoked this agent/gi, 'spending was stopped');
  s = s.replace(/Over Agent \d+[’']s limit/g, 'Over your limit');
  s = s.replace(/Agent \d+ has no spending limit\./g, "There's no spending limit.");
  s = s.replace(/this agent has no spending limit/gi, "there's no spending limit");
  s = s.replace(/\bI can buy /g, 'You can buy ');
  s = s.replace(/over my limit of /g, 'over your limit of ');
  s = s.replace(/I[’']ve paid /g, "you've paid ");
  s = s.replace(/I didn[’']t try to pay\./g, 'Nothing was paid.');
  s = s.replace(/^I can[’']t tell what to buy from that\./, "That doesn't say what to buy.");
  s = s.replace(/^Tell me what to buy\./, 'Say what to buy.');
  s = s.replace(/The owner said no\./g, 'You said no.');
  s = s.replace(/The owner proved /g, 'You proved ');
  s = s.replace(/^Waiting for the owner: /, 'Waiting for you: ');
  s = s.replace(/no proof from the owner/g, 'no proof from you');
  s = s.replace(/Agent \d+[’']s/g, 'your');
  s = s.replace(/\bAgent \d+\b/g, 'your account');
  s = s.replace(/\bAgent Card\b/g, 'record');
  s = s.replace(/\bAgent Registry\b/g, 'account');
  s = s.replace(/\b[Ll]ending\b/g, (m) => (m[0] === 'L' ? 'Sharing' : 'sharing'));
  s = s.replace(/ from its owner\b/g, ' from you');
  return s;
}
