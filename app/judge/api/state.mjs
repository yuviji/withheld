// Vercel function: GET /api/state (CONTRACT.md).
import { stateHandler } from '../lib/handlers.mjs';
import { ctx } from '../lib/instance.mjs';

export default (req, res) => stateHandler(req, res, ctx());
