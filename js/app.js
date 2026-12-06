// app.js — 刷题 / 错题本 / 复习卡 / 统计 / 自己加题 / AI 生成与补讲解（纯前端）
// 题库来源：data/questions.json（内置示例）+ store.state.customQuestions（自己加的题，只存本地）
let QUESTIONS = [];
let BUILTIN = [];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function init() {
  try {
    BUILTIN = await fetch('data/questions.json').then(r => { if (!r.ok) throw new Error('题库文件加载失败：HTTP ' + r.status); return r.json(); });
  } catch (e) {
    BUILTIN = [];
    alert('内置示例题加载失败：' + e.message + '。页面仍可用，自己加的题不受影响。');
  }
  mergeQuestions();
  fillFilters(); bindTabs(); bindAddForm(); bindAi(); renderAll();
}
function mergeQuestions() {
  QUESTIONS = [...BUILTIN, ...store.state.customQuestions];
}
function effective(q) {
  // AI 补的讲解（只存本地）优先于内置讲解
  const o = store.state.overrides[q.id];
  if (!o) return q;
  return { ...q, explain: o.explain || q.explain, options: q.options.map(op => ({ ...op, explanation: (o.options && o.options[op.key]) || op.explanation })) };
}
function fillFilters() {
  const subjects = [...new Set(QUESTIONS.map(q => q.subject))];
  $('#subjectFilter').innerHTML = '<option value="">全部</option>' + subjects.map(s => `<option>${esc(s)}</option>`).join('');
  updateTopics();
  $('#subjectFilter').onchange = () => { updateTopics(); renderQuiz(); };
  $('#topicFilter').onchange = renderQuiz;
  $('#resetBtn').onclick = () => { if (confirm('清空本机全部答题记录与复习卡？（自己加的题和 API 设置保留）')) { store.resetProgress(); renderAll(); } };
  $('#clearAllBtn').onclick = () => { if (confirm('清空本机全部数据，包括自己加的题和 API 设置？')) { store.reset(); mergeQuestions(); fillFilters(); renderAll(); } };
}
function updateTopics() {
  const s = $('#subjectFilter').value;
  const topics = [...new Set(QUESTIONS.filter(q => !s || q.subject === s).map(q => q.topic))];
  $('#topicFilter').innerHTML = '<option value="">全部</option>' + topics.map(t => `<option>${esc(t)}</option>`).join('');
}
function filtered() {
  const s = $('#subjectFilter').value, t = $('#topicFilter').value;
  return QUESTIONS.filter(q => (!s || q.subject === s) && (!t || q.topic === t));
}
function optionHtml(q, rec) {
  const eq = effective(q);
  return eq.options.map(o => {
    let cls = '';
    if (rec) {
      if (eq.answer.includes(o.key)) cls = 'correct';
      else if (rec.chosen.includes(o.key)) cls = 'wrong-pick';
    }
    return `<label class="${cls}"><input type="${eq.type === 'multi' ? 'checkbox' : 'radio'}" name="q-${esc(eq.id)}" value="${o.key}" ${rec ? 'disabled' : ''} ${rec && rec.chosen.includes(o.key) ? 'checked' : ''}> ${o.key}. ${esc(o.text)}</label>`;
  }).join('');
}
function explainHtml(q) {
  const eq = effective(q);
  return `<div class="explain"><b>解析：</b>${esc(eq.explain)}<ul>${eq.options.map(o => `<li>${o.key}. ${esc(o.explanation)}</li>`).join('')}</ul></div>`;
}
function cardHtml(q) {
  const eq = effective(q);
  const rec = store.state.answers[q.id];
  const tag = q.custom ? (q.source === 'ai' ? '自己加的题 · AI 生成' : '自己加的题') : '示例题';
  return `<div class="card" data-qid="${esc(q.id)}">
    <div class="meta">${esc(eq.subject)} · ${esc(eq.topic)} · ${eq.type === 'multi' ? '多选' : '单选'} · ${tag}</div>
    <p><b>${esc(eq.stem)}</b></p>
    <div class="opts">${optionHtml(q, rec)}</div>
    ${rec ? `<p>${rec.correct ? '✅ 答对了' : '❌ 答错了，已进入错题本与复习卡'}</p>${explainHtml(q)}`
          : `<button class="primary" onclick="submitAnswer('${esc(q.id)}')">提交答案</button>`}
    <div class="card-actions">
      <button onclick="aiExplain('${esc(q.id)}')">用 AI 补讲解</button>
      ${q.custom ? `<button onclick="deleteCustom('${esc(q.id)}')">删除此题</button>` : ''}
    </div>
  </div>`;
}
function submitAnswer(qid) {
  const q = QUESTIONS.find(x => x.id === qid);
  if (!q) return;
  const chosen = [...document.querySelectorAll(`input[name="q-${CSS.escape(qid)}"]:checked`)].map(i => i.value);
  if (!chosen.length) { alert('请先选择答案'); return; }
  const correct = chosen.length === q.answer.length && chosen.every(c => q.answer.includes(c));
  store.answer(qid, chosen, correct);
  renderAll();
}
function deleteCustom(qid) {
  if (!confirm('删除这道自己加的题？它的答题记录和复习卡也会一起删掉。')) return;
  store.deleteCustomQuestion(qid);
  mergeQuestions(); fillFilters(); renderAll();
}
function renderQuiz() {
  const list = filtered();
  $('#quizList').innerHTML = list.length ? list.map(q => cardHtml(q)).join('') : '<p class="empty">这里还没有题目——去“添加题目”自己加一道，或者在“AI 设置”里让 AI 按主题生成。</p>';
}
function renderWrong() {
  const ids = store.wrongIds().filter(id => QUESTIONS.some(q => q.id === id));
  $('#wrongList').innerHTML = ids.length ? ids.map(id => cardHtml(QUESTIONS.find(q => q.id === id))).join('') : '<p class="empty">暂无错题——错题会自动出现在这里</p>';
}
function renderReview() {
  const due = store.dueCards().filter(id => QUESTIONS.some(q => q.id === id));
  if (!due.length) { $('#reviewList').innerHTML = '<p class="empty">今天没有到期的复习卡</p>'; return; }
  $('#reviewList').innerHTML = due.map(id => {
    const q = QUESTIONS.find(x => x.id === id), c = store.state.cards[id];
    return `<div class="card"><div class="meta">复习卡 · 第 ${c.stage} 级 · 间隔 ${INTERVALS[c.stage]} 天 · 到期 ${c.due}</div>
      <p><b>${esc(effective(q).stem)}</b></p><div class="opts">${optionHtml(q, { chosen: effective(q).answer })}</div>${explainHtml(q)}
      <div class="grade"><button onclick="grade('${esc(id)}','known')">记住了</button><button onclick="grade('${esc(id)}','vague')">模糊</button><button onclick="grade('${esc(id)}','forgot')">没记住</button></div></div>`;
  }).join('');
}
function grade(qid, r) { store.gradeCard(qid, r); renderAll(); }
function renderStats() {
  const a = Object.values(store.state.answers), total = a.length, right = a.filter(x => x.correct).length;
  const bySubject = {};
  QUESTIONS.forEach(q => { const r = store.state.answers[q.id]; if (!r) return; (bySubject[q.subject] ??= { t: 0, r: 0 }).t++; if (r.correct) bySubject[q.subject].r++; });
  $('#statsBox').innerHTML = `<table><tr><th>指标</th><th>数值</th></tr>
    <tr><td>已答题数 / 题目总数</td><td>${total} / ${QUESTIONS.length}</td></tr>
    <tr><td>正确率</td><td>${total ? Math.round(right / total * 100) + '%' : '—'}</td></tr>
    <tr><td>错题数</td><td>${store.wrongIds().length}</td></tr>
    <tr><td>自己加的题</td><td>${store.state.customQuestions.length}</td></tr>
    <tr><td>复习卡总数 / 今日到期</td><td>${Object.keys(store.state.cards).length} / ${store.dueCards().length}</td></tr></table>
    <h3>按分类</h3><table><tr><th>分类</th><th>已答</th><th>正确率</th></tr>${Object.entries(bySubject).map(([s, v]) => `<tr><td>${esc(s)}</td><td>${v.t}</td><td>${Math.round(v.r / v.t * 100)}%</td></tr>`).join('') || '<tr><td colspan="3">暂无数据</td></tr>'}</table>`;
}
function renderCounts() { $('#wrongCount').textContent = store.wrongIds().length ? `(${store.wrongIds().length})` : ''; $('#reviewCount').textContent = store.dueCards().length ? `(${store.dueCards().length})` : ''; }
function renderAll() { renderQuiz(); renderWrong(); renderReview(); renderStats(); renderCounts(); }
function bindTabs() {
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.remove('active')); b.classList.add('active');
    ['quiz', 'wrong', 'review', 'stats', 'add', 'ai'].forEach(t => document.getElementById('tab-' + t).hidden = t !== b.dataset.tab);
    if (b.dataset.tab === 'ai') refreshAiUi();
    renderAll();
  });
}

// ---- 自己加题（页面表单，只存本地） ----
function bindAddForm() {
  $('#addForm').onsubmit = (e) => {
    e.preventDefault();
    const stem = $('#addStem').value.trim();
    const subject = $('#addSubject').value.trim() || '我的题库';
    const topic = $('#addTopic').value.trim() || '未分类';
    const explain = $('#addExplain').value.trim();
    const keys = ['A', 'B', 'C', 'D'];
    const texts = keys.map(k => $('#addOpt' + k).value.trim());
    const answer = $('#addAnswer').value;
    if (!stem || texts.some(t => !t) || !explain) { $('#addStatus').textContent = '请把题干、4 个选项和讲解都填完整。'; return; }
    const q = {
      id: 'custom-' + Date.now().toString(36),
      subject, topic, type: 'single', stem,
      options: keys.map((k, i) => ({ key: k, text: texts[i], explanation: k === answer ? '正确。' + explain : '不正确。' + explain })),
      answer: [answer], explain, sample: false, custom: true, source: 'manual',
    };
    store.addCustomQuestion(q);
    mergeQuestions(); fillFilters(); renderAll();
    $('#addStatus').textContent = '已加进本地题库，可以在“刷题”里刷到它。';
    $('#addForm').reset();
  };
  $('#exportBtn').onclick = () => {
    const data = store.state.customQuestions;
    if (!data.length) { $('#addStatus').textContent = '本地还没有自己加的题，无法导出。'; return; }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'my-questions.json'; a.click();
    URL.revokeObjectURL(a.href);
    $('#addStatus').textContent = '已导出 ' + data.length + ' 道自己加的题（my-questions.json），可以把它合并进 data/questions.json 长期保存。';
  };
}

// ---- AI 设置与调用（OpenAI 兼容格式，Key 只存本地） ----
function apiConfig() { return store.state.api || { baseUrl: '', model: '', key: '' }; }
function refreshAiUi() {
  const api = apiConfig();
  $('#aiBaseUrl').value = api.baseUrl || '';
  $('#aiModel').value = api.model || 'gpt-4o-mini';
  $('#aiKey').value = '';
  $('#aiStatus').textContent = api.key ? '已保存：Key 只存在本机浏览器，不上传、不进仓库。' : '未设置 Key：先在上面填 API 地址、模型和 Key，再点保存。';
  const sel = $('#aiExplainQid');
  sel.innerHTML = QUESTIONS.map(q => `<option value="${esc(q.id)}">${esc(q.subject)} · ${esc(q.stem.slice(0, 30))}</option>`).join('');
}
function bindAi() {
  $('#aiSaveBtn').onclick = () => {
    const baseUrl = $('#aiBaseUrl').value.trim();
    const model = $('#aiModel').value.trim();
    const key = $('#aiKey').value.trim();
    if (!baseUrl || !model || !key) { $('#aiStatus').textContent = '保存失败：API 地址、模型、Key 三项都要填。'; return; }
    store.saveApi({ baseUrl, model, key });
    $('#aiKey').value = '';
    $('#aiStatus').textContent = '已保存到本机浏览器。Key 不会显示、不会上传、不会进仓库。';
  };
  $('#aiClearBtn').onclick = () => {
    if (!confirm('清除本机保存的 API 设置？')) return;
    store.clearApi(); refreshAiUi();
  };
  $('#aiGenBtn').onclick = () => generateQuestions();
  $('#aiExplainBtn').onclick = () => { const qid = $('#aiExplainQid').value; if (qid) aiExplain(qid); };
}
async function callLLM(messages) {
  const api = apiConfig();
  if (!api.key) throw new Error('没有保存 Key：请先在“AI 设置”里填 API 地址、模型和 Key 并保存。');
  if (!api.baseUrl) throw new Error('没有填 API 地址：请先在“AI 设置”里填 API 地址并保存。');
  if (!api.model) throw new Error('没有填模型名：请先在“AI 设置”里填模型名并保存。');
  const url = api.baseUrl.replace(/\/+$/, '') + '/chat/completions';
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + api.key },
      body: JSON.stringify({ model: api.model, messages, temperature: 0.7 }),
    });
  } catch (e) {
    throw new Error('请求失败，连不上 API 地址（' + api.baseUrl + '）：' + e.message + '。请检查地址是否正确、网络是否通。');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error('API 返回错误 HTTP ' + res.status + '：' + text.slice(0, 300) + '。请检查 Key、模型名和地址是否正确。');
  }
  const data = await res.json().catch(() => { throw new Error('API 返回的不是合法 JSON，请检查 API 地址是否填的是 OpenAI 兼容地址。'); });
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error('API 没有返回内容，请检查模型名和地址。');
  return content;
}
function parseJsonOnly(text) {
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{') >= 0 && (cleaned.indexOf('{') < cleaned.indexOf('[') || cleaned.indexOf('[') < 0) ? cleaned.indexOf('{') : cleaned.indexOf('[');
  const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  if (start < 0 || end < 0) throw new Error('AI 返回的不是 JSON，请重试。');
  return JSON.parse(cleaned.slice(start, end + 1));
}
function normaliseGenerated(raw, subject, topic) {
  const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.questions) ? raw.questions : null);
  if (!list || !list.length) throw new Error('AI 没有返回题目，请换个主题重试。');
  return list.map((item, i) => {
    if (!item || !item.stem || !Array.isArray(item.options) || item.options.length !== 4) throw new Error('AI 返回的题目格式不对（需要题干 + 4 个选项），请重试。');
    const keys = ['A', 'B', 'C', 'D'];
    const options = item.options.map((o, j) => ({ key: keys[j], text: String(o.text ?? o), explanation: String(o.explanation || '') }));
    const ans = Array.isArray(item.answer) ? item.answer[0] : item.answer;
    if (!keys.includes(ans)) throw new Error('AI 返回的答案不在 A–D 里，请重试。');
    options.forEach(o => { if (!o.explanation) o.explanation = o.key === ans ? '正确。' : '不正确。'; });
    return {
      id: 'custom-ai-' + Date.now().toString(36) + '-' + i,
      subject, topic, type: 'single', stem: String(item.stem),
      options, answer: [ans], explain: String(item.explain || ''), sample: false, custom: true, source: 'ai',
    };
  });
}
async function generateQuestions() {
  const topic = $('#aiTopic').value.trim();
  const subject = $('#aiSubject').value.trim() || '我的题库';
  const count = Math.max(1, Math.min(5, parseInt($('#aiCount').value, 10) || 3));
  const status = $('#aiGenStatus');
  if (!topic) { status.textContent = '请先填主题/知识点。'; return; }
  status.textContent = '正在生成，请稍等……';
  $('#aiGenBtn').disabled = true;
  try {
    const text = await callLLM([
      { role: 'system', content: '你是一个出题助手。只输出 JSON，不要输出任何其他文字。输出一个 JSON 数组，每个元素包含：stem（题干）、options（数组，4 项，每项 {text, explanation}，explanation 说明该选项对的为什么对、错的错在哪）、answer（正确答案的字母，如 "B"）、explain（总解析）。题目为单选题，答案唯一。' },
      { role: 'user', content: '主题/知识点：' + topic + '。分类：' + subject + '。生成 ' + count + ' 道单选题，每题 4 个选项。' },
    ]);
    const made = normaliseGenerated(parseJsonOnly(text), subject, topic);
    made.forEach(q => store.addCustomQuestion(q));
    mergeQuestions(); fillFilters(); renderAll();
    status.textContent = '已生成 ' + made.length + ' 道题，加进本地题库了，去“刷题”里可以刷到。';
  } catch (e) {
    status.textContent = '生成失败：' + e.message;
  } finally {
    $('#aiGenBtn').disabled = false;
  }
}
async function aiExplain(qid) {
  const q = QUESTIONS.find(x => x.id === qid);
  if (!q) return;
  const eq = effective(q);
  try {
    const text = await callLLM([
      { role: 'system', content: '你是一个讲题助手。只输出 JSON，不要输出任何其他文字。输出格式：{"explain": "总解析", "options": [{"key": "A", "explanation": "该选项的讲解"}, {"key": "B", "explanation": "..."}, {"key": "C", "explanation": "..."}, {"key": "D", "explanation": "..."}]}。每个选项都要讲清对的为什么对、错的错在哪。' },
      { role: 'user', content: '题目：' + eq.stem + '\n选项：' + eq.options.map(o => o.key + '. ' + o.text).join('\n') + '\n正确答案：' + eq.answer.join('、') },
    ]);
    const data = parseJsonOnly(text);
    if (!data || !data.explain || !Array.isArray(data.options)) throw new Error('AI 返回的讲解格式不对，请重试。');
    const optMap = {};
    data.options.forEach(o => { if (o && o.key) optMap[o.key] = String(o.explanation || ''); });
    if (q.custom) {
      store.updateCustomQuestion(qid, { explain: String(data.explain), options: eq.options.map(o => ({ ...o, explanation: optMap[o.key] || o.explanation })) });
    } else {
      store.setOverride(qid, { explain: String(data.explain), options: optMap });
    }
    mergeQuestions(); renderAll();
    alert('讲解已生成并保存到本机。');
  } catch (e) {
    alert('生成讲解失败：' + e.message);
  }
}
init();
