#!/bin/bash
# usage: design/build-from-run.sh [run.json]
# Checks the run file, saves it as design/pitches/src/run.json, and renders the hero, the twin and both crops from it.
set -euo pipefail
design=$(cd "$(dirname "$0")" && pwd)
pitches=$design/pitches
data=$pitches/src/run.json
run=$(realpath "${1:-$data}")

python3 - "$run" <<'PY'
import json, re, sys

run = json.load(open(sys.argv[1], encoding='utf-8'))
hash_or_key, signature = r'[0-9a-f]{64}', r'[0-9a-f]{128}'
shapes = {
    'status': r'DRAFT-PLACEHOLDER|REAL-RUN',
    'agentName': r"[\w .'-]{1,16}",        # longer names run off the receipt
    'badgeShort': r'JyP9X\w{16}',
    'currency': r'\w{3,4}',
    'amount': r'\d{1,3}\.\d\d',            # the receipt has room for three digits before the point
    'revokedAtLocal': r'([01]\d|2[0-3]):[0-5]\d CET',
    'acceptHash': hash_or_key,
    'acceptedPaymentSigHex': signature,
    'refusedPaymentSigHex': signature,
    'brokerSigHex': signature,
    'agentKeyHex': hash_or_key,
    'brokerKeyHex': hash_or_key,
}
problems = [f'{name}: {run.get(name)!r} does not match {shape}'
            for name, shape in shapes.items() if not re.fullmatch(shape, str(run.get(name)))]
if run.get('status') == 'REAL-RUN':
    problems += [f'{name}: still a placeholder' for name in shapes
                 if name.endswith(('Hex', 'Hash')) and re.fullmatch(r'(.+?)\1+', str(run.get(name)))]
    if run.get('badgeShort') == 'JyP9XfKzdaEXy9pwJCxzN':
        problems.append('badgeShort: this is agent #1736, the placeholder. It never made a payment')
    if run.get('refusedTransactionHash') not in (None, '', 'null'):
        problems.append('refusedTransactionHash: the refused payment was not submitted; this must be null. Do not invent a hash')
    if run.get('badgeShort') == 'JyP9XeEWhYjc92bBNKjMS':
        problems.append('badgeShort: this is agent #1735, not the hero-run agent')

if problems:
    sys.exit('Nothing rendered.\n' + '\n'.join(problems))
print(f"{run['status']}: {run['agentName']}, {run['currency']} {run['amount']}, {run['badgeShort']}")
PY

[ "$run" = "$data" ] || cp "$run" "$data"

"$design/render.sh" "$pitches/src/deposit-slip-hero.html" "$pitches/deposit-slip-hero.png" 1600 1000
"$design/render.sh" "$pitches/src/deposit-received.html" "$pitches/screens/01-deposit-received.png" 1600 1000
"$design/render.sh" "$pitches/src/deposit-slip-hero.html#1600x900" "$pitches/deposit-slip-hero-16x9.png" 1600 900
"$design/render.sh" "$pitches/src/deposit-slip-hero.html#1200x630" "$pitches/deposit-slip-hero-1200x630.png" 1200 630
