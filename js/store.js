// store.js — 唯一数据源：所有模块经此读写 localStorage，禁止直写。
const STORE_KEY = 'exam-quiz-app-v1';
const INTERVALS = [0, 1, 3, 7, 14, 30]; // 复习卡间隔（天）
const store = {
  state: { answers: {}, cards: {} }, // answers: {qid:{chosen:[],correct:bool,ts}}, cards: {qid:{stage,due}}
  load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) { const p = JSON.parse(raw); if (p && typeof p === 'object') this.state = { answers: p.answers || {}, cards: p.cards || {} }; }
    } catch (e) { this.state = { answers: {}, cards: {} }; } // 损坏则兜底重置，不白屏
  },
  save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(this.state)); } catch (e) {} },
  reset() { this.state = { answers: {}, cards: {} }; this.save(); },
  answer(qid, chosen, correct) {
    this.state.answers[qid] = { chosen, correct, ts: Date.now() };
    if (!correct && !this.state.cards[qid]) this.state.cards[qid] = { stage: 0, due: todayStr() };
    this.save();
  },
  gradeCard(qid, result) { // result: 'known' | 'vague' | 'forgot'
    const c = this.state.cards[qid]; if (!c) return;
    if (result === 'known') c.stage = Math.min(c.stage + 1, INTERVALS.length - 1);
    else if (result === 'forgot') c.stage = 0;
    // vague: stage 不变
    c.due = addDays(todayStr(), INTERVALS[c.stage] === 0 ? 1 : INTERVALS[c.stage]);
    this.save();
  },
  dueCards() { const t = todayStr(); return Object.keys(this.state.cards).filter(q => this.state.cards[q].due <= t); },
  wrongIds() { return Object.keys(this.state.answers).filter(q => !this.state.answers[q].correct); }
};
function todayStr() { const d = new Date(); return d.toISOString().slice(0, 10); }
function addDays(dateStr, days) { const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
store.load();
