// Vercel function: POST /api/run, streamed NDJSON (CONTRACT.md). One run per call, start to finish.
import { runHandler } from '../lib/handlers.mjs';
import { ctx } from '../lib/instance.mjs';

export default (req, res) => runHandler(req, res, ctx());
