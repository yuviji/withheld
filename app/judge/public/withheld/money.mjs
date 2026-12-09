// One formatter for a price, a balance and a fee's figure. The symbol is the one the token was registered under.
// CCD wholes stay integers. A token with decimals shows at least two fraction digits, up to its own decimals,
// trailing zeros trimmed past two, and the extra digits are cut, never rounded.

function parts(amount, decimals) {
  const text = String(amount ?? '').trim().replace(/,/g, '');
  const matched = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!matched) return null;
  let frac = matched[3] ?? '';
  if (frac.length > decimals) frac = frac.slice(0, decimals);
  return { sign: matched[1], whole: matched[2], frac: frac.padEnd(decimals, '0') };
}

function grouped(whole) {
  const sign = whole.startsWith('-') ? '-' : '';
  const digits = whole.replace('-', '');
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function money({ amount, micro, symbol = 'CCD', decimals = 6, group = false, minFraction = null } = {}) {
  const sym = String(symbol || 'CCD');
  const scale = Number.isInteger(decimals) && decimals >= 0 ? decimals : 6;
  let split = null;
  if (micro != null) {
    const value = BigInt(micro);
    const base = 10n ** BigInt(scale);
    const neg = value < 0n;
    const abs = neg ? -value : value;
    split = { sign: neg ? '-' : '', whole: (abs / base).toString(), frac: (abs % base).toString().padStart(scale, '0') };
  } else split = parts(amount, scale);
  if (!split) return amount == null || amount === '' ? '' : `${amount} ${sym}`;
  const token = sym !== 'CCD';
  const min = minFraction == null ? (token && scale > 0 ? 2 : 0) : minFraction;
  let shown = split.frac.replace(/0+$/, '');
  if (shown.length < min) shown = split.frac.slice(0, min);
  if (!token && shown.length === 1) shown = `${shown}0`;
  const whole = group ? grouped(`${split.sign}${split.whole}`) : `${split.sign}${split.whole}`;
  const num = shown ? `${whole}.${shown}` : whole;
  return `${num} ${sym}`;
}
