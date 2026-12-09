import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/curriculum.js";
import { questionBank } from "../src/studio.js";
import {
  buildQuiz,
  dayAfter,
  lessonProgress,
  loadHistory,
  recordAnswer,
  resetPractice,
} from "../src/studio.js";

const D0 = "2026-12-10";
const day = (n) => dayAfter(D0, n);
function withStorage(fn) {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  try {
    fn(store);
  } finally {
    delete globalThis.localStorage;
  }
}
const grammarKeys = (quiz) =>
  quiz.filter((q) => q.kind === "Grammar" && !q.lessonId).map((q) => q.key);
const checkQuiz = (quiz) => {
  assert.equal(quiz.length, 6);
  for (const q of quiz) {
    assert.ok(q.explanation && q.options.includes(q.answer), q.question);
    assert.equal(q.options.length, new Set(q.options).size, q.question);
  }
};
function round(lesson, date, answer = () => true) {
  const quiz = buildQuiz(lesson, undefined, date);
  checkQuiz(quiz);
  for (const q of quiz) recordAnswer(lesson.id, q, answer(q), date);
  return quiz;
}

test("retakes never repeat grammar questions from the round before", () => {
  withStorage(() => {
    for (const lesson of lessons) {
      resetPractice(lesson.id);
      let prev = new Set();
      for (let r = 0; r < 20; r++) {
        const quiz = round(lesson, day(Math.floor(r / 3)), () => Math.random() < 0.6);
        const keys = grammarKeys(quiz);
        assert.ok(keys.every((k) => !prev.has(k)), lesson.id);
        prev = new Set(keys);
      }
    }
  });
});

test("a correct answer pushes the review date out 1, 3, 7 then 14 days", () => {
  withStorage(() => {
    const lesson = lessons[0];
    const q = buildQuiz(lesson, undefined, D0)[0];
    const due = () => loadHistory(lesson.id).items[q.key].due;
    recordAnswer(lesson.id, q, true, D0);
    assert.equal(due(), day(1));
    recordAnswer(lesson.id, q, true, day(1));
    assert.equal(due(), day(4));
    recordAnswer(lesson.id, q, true, day(4));
    assert.equal(due(), day(11));
    recordAnswer(lesson.id, q, true, day(11));
    assert.equal(due(), day(25));
  });
});

test("answering early does not advance the date, and a miss resets it", () => {
  withStorage(() => {
    const lesson = lessons[0];
    const q = buildQuiz(lesson, undefined, D0)[0];
    recordAnswer(lesson.id, q, true, D0);
    recordAnswer(lesson.id, q, true, D0);
    const e = loadHistory(lesson.id).items[q.key];
    assert.equal(e.box, 1);
    assert.equal(e.due, day(1));
    recordAnswer(lesson.id, q, false, day(1));
    const m = loadHistory(lesson.id).items[q.key];
    assert.equal(m.box, 0);
    assert.equal(m.due, day(1));
  });
});

test("a missed question rests one round, then returns the same day", () => {
  withStorage(() => {
    const lesson = lessons[1];
    const first = buildQuiz(lesson, undefined, D0);
    const target = grammarKeys(first)[0];
    for (const q of first) recordAnswer(lesson.id, q, q.key !== target, D0);
    const second = round(lesson, D0);
    assert.ok(!grammarKeys(second).includes(target), "rests one round");
    const third = round(lesson, D0);
    assert.ok(grammarKeys(third).includes(target), "back in round 3");
  });
});

test("correct questions are not drilled again until they are due", () => {
  withStorage(() => {
    const lesson = lessons[0];
    const seen = new Set();
    for (let r = 0; r < 3; r++) grammarKeys(round(lesson, D0)).forEach((k) => seen.add(k));
    assert.equal(seen.size, 9, "3 rounds of 3 new grammar questions");
    // Day 0, everything answered right: a 4th round still works (fills up).
    checkQuiz(round(lesson, D0));
    // Day 1: all 8 are due again, so reviews fill the round.
    const quiz = buildQuiz(lesson, undefined, day(1));
    assert.equal(grammarKeys(quiz).length, 3);
  });
});

test("a due question from an earlier lesson is mixed into the round", () => {
  withStorage(() => {
    const [a, b] = lessons; // same track
    assert.equal(a.track, b.track);
    for (let r = 0; r < 3; r++) round(a, D0, () => false);
    const quiz = buildQuiz(b, undefined, day(1));
    checkQuiz(quiz);
    const mixed = quiz.filter((q) => q.lessonId === a.id);
    assert.equal(mixed.length, 1);
    assert.ok(mixed[0].from, "mixed-in question says which lesson it is from");
    // Answering it is saved against the lesson it came from.
    recordAnswer(b.id, mixed[0], true, day(1));
    assert.equal(loadHistory(a.id).items[mixed[0].key].box, 1);
    assert.equal(loadHistory(b.id).items[mixed[0].key], undefined);
  });
});

test("progress counts new, learning and mastered items", () => {
  withStorage(() => {
    const lesson = lessons[0];
    const total = lessonProgress(lesson, D0).total;
    assert.equal(lessonProgress(lesson, D0).fresh, total);
    for (let d = 0; d <= 12; d++) {
      for (let r = 0; r < 4; r++) round(lesson, day(d));
    }
    const p = lessonProgress(lesson, day(12));
    assert.ok(p.mastered > 0, "some items mastered after spaced practice");
    assert.equal(p.mastered + p.learning + p.fresh, p.total);
  });
});

test("history saved by the earlier version still works", () => {
  withStorage((store) => {
    const lesson = lessons[0];
    store.set(
      "cxe-practice-v1",
      JSON.stringify({
        [lesson.id]: {
          round: 4,
          last: [],
          items: {
            "g:The teacher ___ the class every Saturday.": {
              shown: 2, right: 1, wrong: 1, lastCorrect: false, streak: 0,
            },
          },
        },
      }),
    );
    checkQuiz(round(lesson, D0));
    assert.ok(lessonProgress(lesson, D0).total > 0);
  });
});

test("works without browser storage and for custom topics", () => {
  const lesson = lessons[0];
  checkQuiz(buildQuiz(lesson));
  const custom = { id: "custom-x", vocab: lesson.vocab, isCustom: true };
  const quiz = buildQuiz(custom);
  assert.equal(quiz.length, lesson.vocab.length);
  assert.ok(quiz.every((q) => q.kind === "Vocabulary"));
  assert.equal(lessonProgress(custom, D0).total, lesson.vocab.length);
});

test("every lesson has a large bank of valid questions and words", () => {
  const ids = new Set();
  for (const lesson of lessons) {
    const bank = questionBank(lesson);
    assert.ok(bank.length >= 16, lesson.id + " needs 16+ grammar questions");
    assert.ok(lesson.vocab.length >= 10, lesson.id + " needs 10+ words");
    assert.equal(new Set(bank.map((q) => q.question)).size, bank.length, lesson.id);
    for (const q of bank) {
      assert.ok(q.explanation, q.question);
      assert.equal(q.options.filter((o) => o === q.answer).length, 1, q.question);
      assert.equal(q.options.length, new Set(q.options).size, q.question);
    }
    for (const w of lesson.vocab) {
      assert.ok(w.id && w.word && w.en && w.zh && w.example, w.id);
      assert.ok(!ids.has(w.id), "duplicate word id " + w.id);
      ids.add(w.id);
    }
    assert.equal(new Set(lesson.vocab.map((w) => w.word)).size, lesson.vocab.length);
    assert.equal(new Set(lesson.vocab.map((w) => w.en)).size, lesson.vocab.length);
  }
});