// Docs: the live answer of GET /api/v1 under the route list.
import { api } from '../api.mjs';
import { $, fail, say } from '../ui.mjs';

const status = $('#status');
try {
  say(status, JSON.stringify(await api.status(), null, 2));
} catch (err) {
  fail(status, err);
}
