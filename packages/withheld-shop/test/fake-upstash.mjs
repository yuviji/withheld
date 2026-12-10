// A stand-in for Upstash's REST API (POST /pipeline), in memory, for tests: SET (NX, EX), GET, MGET, INCRBY, EXPIRE,
// SCAN. Expiries are kept, not enforced. `calls` counts requests, `commands` counts commands.
export function fakeUpstash({ token = 'test-token', failWith } = {}) {
  const data = new Map();
  const ttl = new Map();
  const stats = { calls: 0, commands: 0, ttl };
  const run = ([name, ...args]) => {
    switch (String(name).toUpperCase()) {
      case 'SET': {
        const [key, value, ...opts] = args;
        const upper = opts.map((o) => String(o).toUpperCase());
        if (upper.includes('NX') && data.has(key)) return null;
        data.set(key, String(value));
        const ex = upper.indexOf('EX');
        if (ex >= 0) ttl.set(key, Number(opts[ex + 1]));
        return 'OK';
      }
      case 'GET': return data.get(args[0]) ?? null;
      case 'MGET': return args.map((k) => data.get(k) ?? null);
      case 'INCRBY': {
        const n = Number(data.get(args[0]) ?? 0) + Number(args[1]);
        data.set(args[0], String(n));
        return n;
      }
      case 'EXPIRE': ttl.set(args[0], Number(args[1])); return data.has(args[0]) ? 1 : 0;
      case 'DEL': {
        let n = 0;
        for (const key of args) if (data.delete(key)) n += 1;
        return n;
      }
      case 'SCAN': {
        const pattern = String(args[2]).replace(/\*$/, '');
        return ['0', [...data.keys()].filter((k) => k.startsWith(pattern))];
      }
      default: throw new Error(`fake upstash: no ${name}`);
    }
  };
  const fetchImpl = async (url, init) => {
    stats.calls += 1;
    if (init.headers.authorization !== `Bearer ${token}`) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    if (failWith) return new Response(JSON.stringify({ error: failWith }), { status: 400 });
    if (!url.endsWith('/pipeline')) throw new Error(`fake upstash: ${url}`);
    const cmds = JSON.parse(init.body);
    stats.commands += cmds.length;
    return new Response(JSON.stringify(cmds.map((c) => {
      try {
        return { result: run(c) };
      } catch (err) {
        return { error: err.message };
      }
    })), { status: 200 });
  };
  return { fetchImpl, data, stats, url: 'https://fake-upstash.test', token };
}
