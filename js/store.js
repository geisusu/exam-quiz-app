// store.js — 唯一数据源：所有模块经此读写 localStorage，禁止直写。
// 注意：api.key 只存在本机浏览器 localStorage 里，不上传、不进仓库。
const STORE_KEY = 'exam-quiz-app-v1';
const INTERVALS = [0, 1, 3, 7, 14, 30]; // 复习卡间隔（天）
const store = {
  // answers: {qid:{chosen:[],correct:bool,ts}}
  // cards: {qid:{stage,due}}
  // customQuestions: [题目对象]（页面里自己加的题，只存本地）
  // api: {baseUrl, model, key}（用户自己填的 LLM 设置，只存本地）
  // overrides: {qid:{explain, options:{A:"...",...}}}（AI 给内置题补的讲解，只存本地）
  // uiCategory: 当前选中的分类入口 id（分类之间题库隔离）
  state: { answers: {}, cards: {}, customQuestions: [], api: { baseUrl: '', model: '', key: '' }, overrides: {}, uiCategory: 'cet' },
  load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          this.state = {
            answers: p.answers || {},
            cards: p.cards || {},
            customQuestions: Array.isArray(p.customQuestions) ? p.customQuestions : [],
            api: (p.api && typeof p.api === 'object') ? { baseUrl: p.api.baseUrl || '', model: p.api.model || '', key: p.api.key || '' } : { baseUrl: '', model: '', key: '' },
            overrides: p.overrides || {},
            uiCategory: p.uiCategory || 'cet',
          };
        }
      }
    } catch (e) { this.state = { answers: {}, cards: {}, customQuestions: [], api: { baseUrl: '', model: '', key: '' }, overrides: {}, uiCategory: 'cet' }; } // 损坏则兜底重置，不白屏
  },
  save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(this.state)); } catch (e) {} },
  reset() { this.state = { answers: {}, cards: {}, customQuestions: [], api: { baseUrl: '', model: '', key: '' }, overrides: {}, uiCategory: 'cet' }; this.save(); },
  resetProgress() { this.state.answers = {}; this.state.cards = {}; this.save(); }, // 只清空答题记录与复习卡，保留自己加的题和 API 设置
  setCategory(id) { this.state.uiCategory = id; this.save(); },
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
  wrongIds() { return Object.keys(this.state.answers).filter(q => !this.state.answers[q].correct); },
  addCustomQuestion(q) { this.state.customQuestions.push(q); this.save(); },
  updateCustomQuestion(id, patch) {
    const q = this.state.customQuestions.find(x => x.id === id);
    if (q) Object.assign(q, patch);
    this.save();
  },
  deleteCustomQuestion(id) {
    this.state.customQuestions = this.state.customQuestions.filter(x => x.id !== id);
    delete this.state.answers[id];
    delete this.state.cards[id];
    delete this.state.overrides[id];
    this.save();
  },
  saveApi(api) { this.state.api = { baseUrl: (api.baseUrl || '').trim(), model: (api.model || '').trim(), key: (api.key || '').trim() }; this.save(); },
  clearApi() { this.state.api = { baseUrl: '', model: '', key: '' }; this.save(); },
  setOverride(qid, data) { this.state.overrides[qid] = data; this.save(); },
};
function todayStr() { const d = new Date(); return d.toISOString().slice(0, 10); }
function addDays(dateStr, days) { const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
store.load();
