// One clock for the slip and the page: Zurich time, labelled CET (CEST in summer), 24-hour.
// slip.mjs and the browser both import this file, so the same instant always reads the same way.
export function zurichClock(iso, { seconds = false } = {}) {
  const when = new Date(iso ?? NaN);
  if (Number.isNaN(when.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', ...(seconds && { second: '2-digit' }),
    hourCycle: 'h23', timeZoneName: 'shortOffset',
  }).formatToParts(when).map((p) => [p.type, p.value]));
  const zone = { 'GMT+1': 'CET', 'GMT+2': 'CEST' }[parts.timeZoneName];
  if (!zone) return null;
  return `${parts.hour}:${parts.minute}${seconds ? `:${parts.second}` : ''} ${zone}`;
}
