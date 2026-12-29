import assert from 'node:assert/strict';
import {createRound, nextId, gradeRound, counts} from '../app/rounds.js';

import meanings from '../app/word-glosses.js';
import {readFileSync} from 'node:fs';
const names = readFileSync(new URL('../data/wordlist.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
assert.equal(meanings.length,2300);
assert.equal(names.length,meanings.length);
for (const [i,group] of meanings.entries()) {
  assert(group.length && new Set(group).size===group.length,names[i]);
  for (const text of group) {
    assert(text.trim()===text && /[ぁ-んァ-ン一-龯]/.test(text) && !text.includes('／'),names[i]);
    assert(!text.toLowerCase().match(/[a-z]+/g)?.includes(names[i].toLowerCase()),names[i]);
  }
}
assert.equal(meanings.flat().length,3977);
assert.equal(meanings[names.indexOf('agree')].length,3);
assert.equal(meanings[names.indexOf('decade')][0],'10年間');
assert.equal(names[2273],'immense');
assert.match(meanings[2273][0],/膨大/);

const fresh = () => ({turn: 0, items: {}});
const ids = meanings.flatMap((group,i)=>group.map((_,j)=>'main:'+(i+1)+':'+j));
const history = fresh();
let round = createRound(ids, history);
assert.deepEqual(counts(ids, history), {newCount: ids.length, unsure: 0, passed: 0});
for (const lap of [1, 2]) {
  const remaining = new Set(ids);
  for (let i = 0; i < ids.length; i++) {
    assert.equal(round.number, lap);
    assert.equal(round.total, ids.length);
    assert.equal(round.done, i);
    assert.equal(round.bonus, false);
    const id = nextId(round);
    assert.ok(remaining.delete(id));
    if (i === 101) {
      round = JSON.parse(JSON.stringify(round));
      assert.equal(nextId(round), id);
    }
    gradeRound(round, history, id !== ids[0] && (lap === 2 || id !== ids[1]));
  }
  assert.equal(counts(ids, history).passed, lap === 1 ? 0 : ids.length - 2);
}
assert.equal(round.number, 3);
assert.equal(round.total, 2);
gradeRound(round, history, true);
gradeRound(round, history, true);
assert.equal(round.number, 4);
assert.equal(nextId(round), ids[0]);
assert.equal(round.total, 1);
gradeRound(round, history, true);
assert.ok(round.complete);
assert.equal(counts(ids, history).passed, ids.length);
assert.notEqual(nextId(round), ids[0]);
gradeRound(round, history, false);
assert.ok(!round.complete);
assert.equal(counts(ids, history).unsure, 1);

// Range change: first show unseen, then everyone with just one attempt.
const h = fresh();
const small = ['a', 'b', 'c'];
let r = createRound(['a'], h);
gradeRound(r, h, true);
gradeRound(r, h, true);
assert.ok(r.complete);
gradeRound(createRound(['b'], h), h, false);
r = createRound(small, h);
assert.equal(r.done, 2);
assert.equal(nextId(r), 'c');
gradeRound(r, h, true);
assert.equal(r.number, 2);
assert.equal(r.done, 1);
assert.deepEqual(new Set(r.deck.map(i => r.ids[i])), new Set(['b', 'c']));
gradeRound(r, h, true);
gradeRound(r, h, true);
assert.equal(nextId(r), 'b');
assert.deepEqual(counts(small, h), {newCount: 0, unsure: 1, passed: 2});
assert.equal(counts(small, fresh()).newCount, 3);

// Bonuses respect age, do not count against the lap and can be demoted.
const range = ids.slice(0, 25);
const aged = fresh();
for (const id of range) {
  aged.items[id] = {seen: 2, last: ++aged.turn, streak: aged.turn <= 5 ? 2 : 0};
}
const active = createRound(range, aged);
const normal = new Set();
for (let i = 0; i < 20; i++) {
  if (i === 9 || i === 18) {
    assert.ok(active.bonus);
    assert.equal(nextId(active), range[i / 9 - 1]);
    gradeRound(active, aged, i === 18);
  }
  assert.equal(active.done, i);
  assert.equal(active.total, 20);
  assert.ok(!active.bonus);
  normal.add(nextId(active));
  gradeRound(active, aged, false);
}
assert.deepEqual(normal, new Set(range.slice(5)));
assert.equal(active.number, 4);
assert.equal(active.total, 21);
assert.equal(aged.items[range[0]].streak, 0);
assert.equal(nextId(createRound([], fresh())), null);
console.log('Word quiz rounds OK');
