// Sessions are per range. History is shared by all ranges of one direction.
const passed = row => row?.streak >= 2;
const attempts = row => row?.seen ?? (row ? Math.max(1, row.streak) : 0);

export function counts(ids, history) {
  let newCount = 0, unsure = 0;
  for (const id of ids) {
    const row = history.items[id];
    if (!row) newCount++;
    else if (!passed(row)) unsure++;
  }
  return {newCount, unsure, passed: ids.length - newCount - unsure};
}

function shuffle(deck, avoid) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  // The next card is taken from the end. Avoid consecutive repeats across laps.
  if (deck.length > 1 && deck.at(-1) === avoid) {
    const j = Math.floor(Math.random() * (deck.length - 1));
    [deck[j], deck[deck.length - 1]] = [deck.at(-1), deck[j]];
  }
}

function beginLap(round, history) {
  const {ids, number} = round;
  const deck = [];
  let avoid = -1;
  for (let i = 0; i < ids.length; i++) {
    const row = history.items[ids[i]];
    if (row?.last === history.turn) avoid = i;
    if (number <= 2 ? attempts(row) < number : !passed(row)) deck.push(i);
  }
  round.complete = deck.length === 0 && ids.length > 0;
  if (round.complete) {
    for (let i = 0; i < ids.length; i++) deck.push(i);
  }
  shuffle(deck, avoid);
  round.deck = deck;
  round.total = number <= 2 ? ids.length : deck.length;
  round.done = round.total - deck.length;
  round.started = history.turn;
}

export function createRound(ids, history) {
  // New ranges can overlap previously studied ones. Finish incomplete first
  // and second exposures before drawing any further review questions.
  let number = Infinity;
  for (const id of ids) {
    const row = history.items[id];
    if (!passed(row)) number = Math.min(number, attempts(row) + 1);
  }
  if (number === Infinity) number = ids.length ? 3 : 1;
  const round = {ids: [...ids], number, bonus: false, untilReview: 9};
  beginLap(round, history);
  return round;
}

export function nextId(round) {
  return round.ids[round.deck.at(-1)] ?? null;
}

// One extra review per nine scheduled answers. A question already seen in
// this lap (including a new pass) cannot also appear as a bonus.
function addReview(round, history) {
  round.untilReview = 9;
  let oldest = Math.min(round.started + 1, history.turn), index = -1;
  for (let i = 0; i < round.ids.length; i++) {
    const row = history.items[round.ids[i]];
    if (passed(row) && row.last < oldest) {
      oldest = row.last;
      index = i;
    }
  }
  if (index >= 0) {
    round.deck.push(index);
    round.bonus = true;
  }
}

export function gradeRound(round, history, ok) {
  const id = nextId(round);
  if (id === null) return;
  const row = history.items[id];
  history.items[id] = {
    seen: attempts(row) + 1,
    streak: ok ? Math.max(0, row?.streak || 0) + 1 : 0,
    last: ++history.turn
  };
  round.deck.pop();
  if (round.bonus) {
    // A missed bonus joins the next lap, preserving this lap's denominator.
    round.bonus = false;
    return;
  }
  round.done++;
  if (round.number >= 3 && !round.complete) round.untilReview--;
  if (!round.deck.length || (round.complete && !ok)) {
    round.number++;
    beginLap(round, history);
  }
  if (!round.complete && round.untilReview === 0) addReview(round, history);
}
