"""Run with Python 3.9+ in normal mode. Checks content shape, not semantic truth."""
import json
import re
from collections import Counter
from related_index import DATA, index

if not __debug__:
    raise RuntimeError('Run without -O')
root = DATA / 'related'
base = index()
existing = {v[0].lower() for v in base.values()}
pos = set('名動形副前接代間助数限冠')
stats = Counter()
seen = set()
external = {}
used = set()
reused = set()


def read(name):
    data = json.loads((root / (name + '.json')).read_text(encoding='utf8'))
    assert isinstance(data, list)
    assert not re.search(r'→|TODO|TBD|ダミーデータ|未完成原稿|仮データ|要確認|準備中|確認中|\{\{|\ufffd', str(data)), name
    return data


def prose(s):
    assert isinstance(s, str) and s.strip() == s and re.search('[ぁ-んァ-ヶ一-龠々]', s), s
    assert '_' not in s and '\n' not in s, s


def link(a, b):
    assert a in base and a != b and (b in base or b in external), (a, b)
    if b in base:
        stats['existingReferences'] += 1
        reused.add(b)
    else:
        used.add(b)


for x in read('external'):
    assert set(x) == {'id','word','image'}, x
    key = x['id']
    assert key not in external and key == 'ext:' + x['word'].lower(), x
    assert x['word'].lower() not in existing and re.search('[a-zA-Z]', x['word']), x
    prose(x['image'])
    external[key] = x

rows = read('entries')
assert [e['id'] for e in rows] == list(base), 'Missing, repeated or unordered ID'
for e in rows:
    a = e['id']
    assert set(e) == {'id','headword','forms','derivatives'} and base[a][0] == e['headword'], e
    stats[a.split(':')[0]] += 1
    targets = {}
    for kind in ['forms', 'derivatives']:
        assert isinstance(e[kind],list)
        for f in e[kind]:
            assert f['pos'] in pos and set(f) - {'context','sourceCore'} in ({'pos','gloss'}, {'pos','gloss','to'}), f
            assert isinstance(f['gloss'],list) and len(set(f['gloss'])) == len(f['gloss']) > 0, f
            if 'sourceCore' in f: assert f['sourceCore'] in base[a][2], f
            if 'context' in f: prose(f['context'])
            for gloss in f['gloss']:
                prose(gloss)
            b = f.get('to')
            if b:
                link(a,b)
            else:
                assert kind == 'forms' and 'to' not in f, f
                stats['sameSpelling'] += 1
            assert targets.setdefault(b,kind) == kind, (a,b)
            unit = (a,b,f['pos'])
            assert unit not in seen, unit
            seen.add(unit)
            stats[kind] += 1

for kind,field in [('synonyms','contrast'),('antonyms','scope')]:
    unique = set()
    for pair in read(kind):
        assert set(pair) - {'sense','reversePos','coreIds'} == {'a','b','pos','show',field}, pair
        assert pair['pos'] and set(pair['pos']) <= pos, pair
        if 'reversePos' in pair:
            assert pair['reversePos'] in pos and pair['b'] in pair['show'], pair
        for target, cid in pair.get('coreIds', {}).items():
            assert target in (pair['a'],pair['b']) and cid in base[target][2], pair
        for target, sense in pair.get('sense', {}).items():
            assert target in (pair['a'],pair['b']) and target in base and len(base[target][2]) > 1, pair
            prose(sense)
        a,b = pair['a'],pair['b']
        key = frozenset([a,b])
        assert key not in unique and a in pair['show'], pair
        unique.add(key)
        assert len(set(pair['show'])) == len(pair['show']) and set(pair['show']) <= key, pair
        for src in pair['show']:
            link(src, b if src == a else a)
        prose(pair[field])
        if field == 'contrast':
            assert len(pair[field]) >= 12, pair
        stats[kind+'Shown'] += len(pair['show'])
    stats[kind] = len(unique)
assert used == set(external), set(external)-used
stats.update(external=len(used), existingUnique=len(reused))
for kind in ["forms", "derivatives"]:
    stats[kind+"UniqueByPos"] = len({(f.get("to",e["id"]),f["pos"]) for e in rows for f in e[kind]})
manifest = json.loads((root / "status.json").read_text(encoding="utf8"))
assert manifest["counts"] == dict(stats), stats
print(json.dumps(stats,sort_keys=True))
