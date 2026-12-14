// Validates the quiz content in otrise-data.js against the rules the game relies on.
// Run: node scripts/validate-quiz-data.mjs [path/to/otrise-data.js]
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const EXPECTED_LEVELS = 6;
const QUESTIONS_PER_LEVEL = 8; // index.html hard-codes 8 questions per level
const OPTIONS_PER_QUESTION = 4; // index.html shuffles exactly [0,1,2,3]

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = resolve(process.argv[2] || resolve(root, 'otrise-data.js'));

// otrise-data.js assigns to window.*; run it in a sandbox with a fake window.
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
const { OTRISE_LEVELS: levels, OTRISE_PASS: pass } = sandbox.window;

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const isText = (v) => typeof v === 'string' && v.trim().length > 0;

if (!Array.isArray(levels)) {
  err('OTRISE_LEVELS', 'missing or not an array');
} else {
  if (levels.length !== EXPECTED_LEVELS) err('OTRISE_LEVELS', `expected ${EXPECTED_LEVELS} levels, found ${levels.length}`);

  const seenQuestions = new Map();
  levels.forEach((lv, li) => {
    const L = `Level ${li + 1}${lv && isText(lv.title) ? ` ("${lv.title}")` : ''}`;
    if (!lv || typeof lv !== 'object') return err(L, 'not an object');
    for (const k of ['title', 'role', 'badge', 'desc']) if (!isText(lv[k])) err(L, `missing or empty "${k}"`);
    if (!Number.isInteger(lv.diff) || lv.diff < 1) err(L, `"diff" must be a positive integer, got ${JSON.stringify(lv.diff)}`);
    if (!Array.isArray(lv.questions)) return err(L, '"questions" missing or not an array');
    if (lv.questions.length !== QUESTIONS_PER_LEVEL) err(L, `expected ${QUESTIONS_PER_LEVEL} questions, found ${lv.questions.length}`);

    lv.questions.forEach((q, qi) => {
      const Q = `${L} Q${qi + 1}`;
      if (!q || typeof q !== 'object') return err(Q, 'not an object');
      if (!isText(q.q)) err(Q, 'missing or empty question text "q"');
      if (q.a !== 0) err(Q, `correct answer must be first with a:0, got a:${JSON.stringify(q.a)}`);
      if (!isText(q.why)) err(Q, 'missing or empty explanation "why"');
      if (!Array.isArray(q.opts) || q.opts.length !== OPTIONS_PER_QUESTION) {
        err(Q, `expected ${OPTIONS_PER_QUESTION} options, found ${Array.isArray(q.opts) ? q.opts.length : 'none'}`);
      } else {
        q.opts.forEach((o, oi) => { if (!isText(o)) err(Q, `option ${oi + 1} is empty or not a string`); });
        const norm = q.opts.map((o) => String(o).trim().toLowerCase());
        if (new Set(norm).size !== norm.length) err(Q, 'has duplicate options');
      }
      if (isText(q.q)) {
        const key = q.q.trim().toLowerCase();
        if (seenQuestions.has(key)) err(Q, `duplicates question text of ${seenQuestions.get(key)}`);
        else seenQuestions.set(key, Q);
      }
    });
  });
}

if (!Number.isInteger(pass) || pass < 1 || pass > QUESTIONS_PER_LEVEL) {
  err('OTRISE_PASS', `must be an integer between 1 and ${QUESTIONS_PER_LEVEL}, got ${JSON.stringify(pass)}`);
}

if (errors.length) {
  console.error(`Quiz data validation failed (${errors.length} problem${errors.length > 1 ? 's' : ''}) in ${file}:`);
  for (const e of errors) {
    console.error(`  - ${e}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error file=otrise-data.js::${e}`);
  }
  process.exit(1);
}
const total = levels.reduce((n, lv) => n + lv.questions.length, 0);
console.log(`Quiz data OK: ${levels.length} levels, ${total} questions, pass mark ${pass}/${QUESTIONS_PER_LEVEL}.`);
