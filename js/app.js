// app.js — 刷题 / 错题本 / 复习卡 / 统计（纯前端，数据见 data/questions.json）
let QUESTIONS = [];
const $ = s => document.querySelector(s);

async function init() {
  QUESTIONS = await fetch('data/questions.json').then(r => r.json());
  fillFilters(); bindTabs(); renderQuiz(); renderCounts();
}
function fillFilters() {
  const subjects = [...new Set(QUESTIONS.map(q => q.subject))];
  $('#subjectFilter').innerHTML = '<option value="">全部</option>' + subjects.map(s => `<option>${s}</option>`).join('');
  updateTopics();
  $('#subjectFilter').onchange = () => { updateTopics(); renderQuiz(); };
  $('#topicFilter').onchange = renderQuiz;
  $('#resetBtn').onclick = () => { if (confirm('清空本机全部答题记录与复习卡？')) { store.reset(); renderAll(); } };
}
function updateTopics() {
  const s = $('#subjectFilter').value;
  const topics = [...new Set(QUESTIONS.filter(q => !s || q.subject === s).map(q => q.topic))];
  $('#topicFilter').innerHTML = '<option value="">全部</option>' + topics.map(t => `<option>${t}</option>`).join('');
}
function filtered() {
  const s = $('#subjectFilter').value, t = $('#topicFilter').value;
  return QUESTIONS.filter(q => (!s || q.subject === s) && (!t || q.topic === t));
}
function optionHtml(q, rec) {
  return q.options.map(o => {
    let cls = '';
    if (rec) {
      if (q.answer.includes(o.key)) cls = 'correct';
      else if (rec.chosen.includes(o.key)) cls = 'wrong-pick';
    }
    return `<label class="${cls}"><input type="${q.type === 'multi' ? 'checkbox' : 'radio'}" name="q-${q.id}" value="${o.key}" ${rec ? 'disabled' : ''} ${rec && rec.chosen.includes(o.key) ? 'checked' : ''}> ${o.key}. ${o.text}</label>`;
  }).join('');
}
function explainHtml(q) {
  return `<div class="explain"><b>解析：</b>${q.explain}<ul>${q.options.map(o => `<li>${o.key}. ${o.explanation}</li>`).join('')}</ul></div>`;
}
function cardHtml(q, showAnswer) {
  const rec = store.state.answers[q.id];
  return `<div class="card" data-qid="${q.id}">
    <div class="meta">${q.subject} · ${q.topic} · ${q.type === 'multi' ? '多选' : '单选'} · 示例题</div>
    <p><b>${q.stem}</b></p>
    <div class="opts">${optionHtml(q, rec)}</div>
    ${rec ? `<p>${rec.correct ? '✅ 答对了' : '❌ 答错了，已进入错题本与复习卡'}</p>${explainHtml(q)}`
          : `<button class="primary" onclick="submitAnswer('${q.id}')">提交答案</button>`}
  </div>`;
}
function submitAnswer(qid) {
  const q = QUESTIONS.find(x => x.id === qid);
  const chosen = [...document.querySelectorAll(`input[name="q-${qid}"]:checked`)].map(i => i.value);
  if (!chosen.length) { alert('请先选择答案'); return; }
  const correct = chosen.length === q.answer.length && chosen.every(c => q.answer.includes(c));
  store.answer(qid, chosen, correct);
  renderAll();
}
function renderQuiz() {
  const list = filtered();
  $('#quizList').innerHTML = list.length ? list.map(q => cardHtml(q)).join('') : '<p class="empty">没有符合筛选的题目</p>';
}
function renderWrong() {
  const ids = store.wrongIds();
  $('#wrongList').innerHTML = ids.length ? ids.map(id => cardHtml(QUESTIONS.find(q => q.id === id))).join('') : '<p class="empty">暂无错题——错题会自动出现在这里</p>';
}
function renderReview() {
  const due = store.dueCards();
  if (!due.length) { $('#reviewList').innerHTML = '<p class="empty">今天没有到期的复习卡</p>'; return; }
  $('#reviewList').innerHTML = due.map(id => {
    const q = QUESTIONS.find(x => x.id === id), c = store.state.cards[id];
    return `<div class="card"><div class="meta">复习卡 · 第 ${c.stage} 级 · 间隔 ${INTERVALS[c.stage]} 天 · 到期 ${c.due}</div>
      <p><b>${q.stem}</b></p><div class="opts">${optionHtml(q, { chosen: q.answer })}</div>${explainHtml(q)}
      <div class="grade"><button onclick="grade('${id}','known')">记住了</button><button onclick="grade('${id}','vague')">模糊</button><button onclick="grade('${id}','forgot')">没记住</button></div></div>`;
  }).join('');
}
function grade(qid, r) { store.gradeCard(qid, r); renderAll(); }
function renderStats() {
  const a = Object.values(store.state.answers), total = a.length, right = a.filter(x => x.correct).length;
  const bySubject = {};
  QUESTIONS.forEach(q => { const r = store.state.answers[q.id]; if (!r) return; (bySubject[q.subject] ??= { t: 0, r: 0 }).t++; if (r.correct) bySubject[q.subject].r++; });
  $('#statsBox').innerHTML = `<table><tr><th>指标</th><th>数值</th></tr>
    <tr><td>已答题数 / 示例题总数</td><td>${total} / ${QUESTIONS.length}</td></tr>
    <tr><td>正确率</td><td>${total ? Math.round(right / total * 100) + '%' : '—'}</td></tr>
    <tr><td>错题数</td><td>${store.wrongIds().length}</td></tr>
    <tr><td>复习卡总数 / 今日到期</td><td>${Object.keys(store.state.cards).length} / ${store.dueCards().length}</td></tr></table>
    <h3>按科目</h3><table><tr><th>科目</th><th>已答</th><th>正确率</th></tr>${Object.entries(bySubject).map(([s, v]) => `<tr><td>${s}</td><td>${v.t}</td><td>${Math.round(v.r / v.t * 100)}%</td></tr>`).join('') || '<tr><td colspan="3">暂无数据</td></tr>'}</table>`;
}
function renderCounts() { $('#wrongCount').textContent = store.wrongIds().length ? `(${store.wrongIds().length})` : ''; $('#reviewCount').textContent = store.dueCards().length ? `(${store.dueCards().length})` : ''; }
function renderAll() { renderQuiz(); renderWrong(); renderReview(); renderStats(); renderCounts(); }
function bindTabs() {
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.remove('active')); b.classList.add('active');
    ['quiz', 'wrong', 'review', 'stats'].forEach(t => document.getElementById('tab-' + t).hidden = t !== b.dataset.tab);
    renderAll();
  });
}
init();
