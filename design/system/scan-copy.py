# Scans the on-screen copy of every mock (HTML text plus the strings the mock scripts render) for banned words.
import re, glob, html, sys
BAD = r"\b(only|instant\w*|first|no one else|unlinkable|compliant|KYC\w*|nothing else|under 21|too young|AI|bot|model|LLM|at once|take back|taken back|Try it|10 minutes|Ten lines|Agent 1799 shopping)\b"
hits = 0
for p in sorted(glob.glob('mocks/*.html')) + sorted(glob.glob('mocks/*.js')):
    s = open(p).read()
    if p.endswith('.html'):
        s = re.sub(r'<style>.*?</style>|<script[^>]*>.*?</script>', '', s, flags=re.S)
        texts = [html.unescape(re.sub(r'<[^>]+>', ' ', s))]
    else:  # strings in scripts, minus comments
        s = re.sub(r'//[^\n]*', '', s)
        texts = [html.unescape(re.sub(r'<[^>]+>', ' ', m)) for m in re.findall(r"'([^'\n]*)'|`([^`]*)`", s) for m in m if m]
    for t in texts:
        for m in re.finditer(BAD, t, flags=re.I):
            hits += 1
            print(p, '…' + t[max(0, m.start() - 40):m.end() + 30].replace('\n', ' ') + '…')
print('hits:', hits)
