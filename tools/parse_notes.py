import re, json, sys
lines = open(sys.argv[1]).read().split('\n')
keep = []
for l in lines:
    s = l.strip()
    if not s or s in ('ENDNOTES', 'Endnotes', "We don't live a thousand years") or re.fullmatch(r'\d{3}', s):
        continue
    keep.append(s)
notes, cur = {}, None
for s in keep:
    m = re.match(r'^(\d+)\. (.*)', s)
    if m and (cur is None or int(m.group(1)) == cur[0] + 1):
        cur = [int(m.group(1)), [m.group(2)]]; notes[cur[0]] = cur[1]
    else:
        cur[1].append(s)
out, bad = {}, []
for n, parts in notes.items():
    joined = '\x00'.join(parts)
    m = re.match(r'^"?(.*)"\s?\x00?—\s?\x00?(.*)$', joined, re.S) or re.match(r'^"?(.*)"\s?—\s?(.*)$', joined, re.S)
    if not m:
        out[n] = {'t': joined.replace('\x00', ' ').strip('"'), 'u': None}; bad.append(n); continue
    title = m.group(1).replace('\x00', ' ').strip().strip('"').strip()
    url = m.group(2).replace('\x00', '').strip().replace(' ', '%20')
    if not url.startswith('http'): url = 'https://' + url
    out[n] = {'t': title, 'u': url}
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(out), 'parsed; max', max(out), 'bad', len(bad))
for b in bad[:20]: print(b)
