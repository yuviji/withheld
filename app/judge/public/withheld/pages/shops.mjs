// The shop directory: every shop this deploy runs (GET /api/v1 status.shops), each with the one fact it asks for,
// and the way in for a merchant.
import { api } from '../api.mjs';
import { addShopCard, shopCard } from '../shop-cards.mjs';
import { $, fail } from '../ui.mjs';

try {
  const s = await api.status();
  $('#shops').replaceChildren(...(s.shops ?? []).map((shop) => shopCard(shop)), addShopCard());
} catch (x) {
  $('#shops').replaceChildren(addShopCard());
  fail($('#error'), x);
}
