"""Rank possible edits without writing any source files. Run from a lesson checkout."""
import sys
import glob, json, re, collections

def read(p):
    return json.load(open(p))

def load(t):
    return {w['id']: w for f in glob.glob('data/' + t + '/*/*.json') for w in read(f)['words']}
W = load('examples')
C = load('core')
U = {u['id']: u for b in ['main', 'basic'] for u in read('data/usage/' + b + '.json')}
P = {(l['wordId'], l['key']) for f in glob.glob('data/usage-links/*-*.json') for r in read(f) for l in r['links']}

def key(x):
    return 'extra/' + x['usage'] if 'usage' in x else 'mw/' + '/'.join((str(x.get(k, 1)) for k in ['entry', 'pos', 'sense', 'definitionIndex']))
T = []
used = set()
for g in read('data/usage-links/gaps.json'):
    u = U[g['usageId']]
    for pat in g['missing']:
        w = max([u] + u.get('also', []), key=lambda a: bool(re.search('\\b' + re.escape(a['headword']) + 's?\\b', pat, re.I)))
        id = w['wordId']
        c = C[id]
        examples = {e['key']: e for e in c['examples']}
        cand = []
        hits = []
        for x in W[id]['senses'] + W[id]['extra']:
            if not x.get('en') or x.get('exampleStatus'):
                continue
            k = key(x)
            e = examples[k]
            s = x['en']
            gl = e['gloss'] or ''
            words = re.findall('[a-z]+', re.sub('\\b(do|doing|done|be|a|an|the|is|one|that|should)\\b', '', pat))
            match = sum((bool(re.search('\\b' + a.rstrip('e') + '(?:e|s|es|ed|ing)?\\b', s, re.I)) for a in words))
            item = [k, s, gl, e['core']]
            if match == len(words) and len(words) > 1 and ('doing' not in pat or 'ing ' in s):
                hits.append(item)
            if (id, k) in P or 'usage' in x or x.get('usageNote') or e.get('note') or (not gl):
                continue
            pos = x['pos'].lower()
            if not pos.startswith(dict(v=('v', 'trans', 'intrans'), n='n', adj='adj', adv='adv').get(w['pos'], '')):
                continue
            score = len(set(gl) & set(u['meaning']) - set('するのにがとをいなてたで〜')) * 3 + match
            cand.append((score, item))
        T.append(dict(id=id, uid=u['id'], pat=pat, word=w['headword'], meaning=u['meaning'], cores=[z['image'] for z in c['cores']], candidates=[a for _, a in sorted(cand, key=lambda v: -v[0])], hits=hits))

# Reserve scarce choices first. Other options require a final collision check.
for t in sorted(T, key=lambda t: len(t['candidates'])):
    t['opts'] = [a for a in t['candidates'] if (t['id'], a[0]) not in used][:3]
    if t['opts']:
        used.add((t['id'], t['opts'][0][0]))
    t['mode'] = 'A' if t['hits'] else 'B' if t['opts'] else 'C'
print(collections.Counter((t['mode'] for t in T)), len(used), file=sys.stderr)
for t in T:
    print(json.dumps({k: v for k, v in t.items() if k != 'candidates'}, ensure_ascii=False))
