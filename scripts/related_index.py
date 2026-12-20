"""Read canonical headwords and cores. --candidates shows prompts for editorial review only."""
import json
import sys
from pathlib import Path
from collections import defaultdict

DATA = Path(__file__).resolve().parents[1] / 'data'


def words(section):
    result = {}
    for path in sorted((DATA / section).glob('*/*.json')):
        for word in json.loads(path.read_text(encoding='utf8'))['words']:
            assert word['id'] not in result
            result[word['id']] = word
    return result


def index():
    core, examples = words('core'), words('examples')
    result = {}
    for book, file, size in [('main', 'wordlist', 2300), ('basic', 'basic_wordlist', 716)]:
        lines = (DATA / (file + '.txt')).read_text(encoding='utf8').splitlines()
        assert len(lines) == size
        for n, head in enumerate(lines, 1):
            if book == 'basic':
                number, head = head.split('\t')
                assert number == str(n)
            key = f'{book}:{n}'
            assert head == core[key]['headword'] == examples[key]['headword']
            pos = list(dict.fromkeys(s['pos'] for s in examples[key]['senses']))
            result[key] = (head, pos, {c['id']: c['image'] for c in core[key]['cores']})
    assert result.keys() == core.keys() == examples.keys()
    return result


def candidates(entries):
    # Only match attested REAP entries, never infer a relationship from spelling.
    groups = defaultdict(set)
    for key, (head, _, _) in entries.items():
        word = head.lower()
        groups[word].add(key)
        for suffix in 'ly ness ment tion ation er or able ible ity ive al ous ful less ist ism ed ing y ic'.split():
            if word.endswith(suffix):
                stem = word[:-len(suffix)]
                if len(stem) >= 3:
                    groups[stem].add(key)
                    groups[stem+'e'].add(key)
                    if stem.endswith('i'):
                        groups[stem[:-1]+'y'].add(key)
    for key, (head, pos, _) in entries.items():
        matches = sorted(groups[head.lower()] - {key})
        if matches or len(set(pos) - {'vt', 'vi'}) + bool({'vt', 'vi'} & set(pos)) > 1:
            print(key, head, ','.join(pos), ','.join(entries[k][0] for k in matches), sep='\t')


if __name__ == '__main__':
    rows = index()
    if '--candidates' in sys.argv:
        candidates(rows)
    else:
        for key, (head, pos, cores) in rows.items():
            print(key, head, ','.join(pos), '|'.join(cores.values()), sep='\t')
