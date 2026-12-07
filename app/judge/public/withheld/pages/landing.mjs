// Landing: says whether this deploy can create accounts (GET /api/v1).
import { api } from '../api.mjs';
import { $, fail, say } from '../ui.mjs';

const status = $('#status');
try {
  const s = await api.status();
  const shops = s.shops.map((x) => x.name).join(', ') || 'none';
  say(status, s.ready
    ? `Live on ${s.network}. Shops: ${shops}.`
    : `Read-only: this deploy has no test identities, so it can’t create owners or agents (missing ${s.missing.join(', ')}). Shops: ${shops}.`);
} catch (err) {
  fail(status, err);
}
