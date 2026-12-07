// Page routes: the rewrites in vercel.json whose destination is a static .html file. dev-server.mjs applies the same
// table, so a page that works locally is reached by the same path on Vercel.
import fs from 'node:fs';

const escape = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

// Vercel source syntax used here: literal segments, ":name" (one segment), ":name*" (the rest).
export function pageRules(vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))) {
  return (vercel.rewrites ?? [])
    .filter((r) => /\.html$/.test(r.destination))
    .map((r) => ({
      source: r.source,
      destination: r.destination,
      pattern: new RegExp(`^${r.source.split('/').map((seg) => (/^:\w+\*$/.test(seg) ? '.*' : /^:\w+$/.test(seg) ? '[^/]+' : escape(seg))).join('/')}/?$`),
    }));
}

// -> the .html file a page path is served from, or null
export const pageFor = (rules, pathname) => rules.find((r) => r.pattern.test(pathname))?.destination ?? null;
