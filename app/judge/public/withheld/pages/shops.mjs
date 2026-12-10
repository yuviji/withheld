// The shop market: every shop this deploy runs (GET /api/v1 status.shops), sorted by the one fact it asks, and the
// way in for a merchant.
import { api } from '../api.mjs';
import { addShopCard, market } from '../shop-cards.mjs';
import { $, fail } from '../ui.mjs';

const root = $('#shops');
try {
  const s = await api.status();
  root.replaceChildren(market(s.shops ?? []));
} catch (x) {
  const own = document.createElement('ul');
  own.className = 'shop-cards own';
  own.append(addShopCard());
  root.replaceChildren(own);
  fail($('#error'), x);
} finally {
  root?.setAttribute('aria-busy', 'false');
}
