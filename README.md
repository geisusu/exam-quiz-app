# AI 题库 · 通用刷题模板

> **AI Quiz Bank — a generic quiz template you fill with your own questions.**
>
> ⚠️ **这是什么**：一个“自己往里面加题”的题库模板，不是成品题库。内置只有 3 道示例题（`data/questions.json`，每题 `sample: true`），主题由使用者自己定。数据只存在使用者自己的浏览器里，不上传。

## 主打功能

- **AI 生成题目**：在“AI 设置”里填入自己的 LLM API（OpenAI 兼容格式），输入主题 / 知识点，AI 按主题自动生成题目——每题 4 个选项、正确答案、逐项讲解。
- **AI 生成讲解**：给已有题目生成 / 补全讲解——总解析 + 每个选项“对的为什么对、错的错在哪”。刷题页每道题下都有“用 AI 补讲解”入口。
- **艾宾浩斯记忆曲线复习卡**：按遗忘曲线做间隔重复，间隔 **[0, 1, 3, 7, 14, 30] 天**。错题自动生成复习卡，自评“记住了”进入下一间隔，“模糊”明天再来，“没记住”回到第 0 级。
- **错题本**：答错自动入错题本，可随时重看带解析的原题。
- **逐选项讲解**：提交后每道题显示总解析 + 每个选项的讲解。
- **按知识点筛选**：按分类与知识点筛选题目；单选、多选均支持。
- **本地持久化**：答题记录、错题本、复习卡、自己加的题都存在 `localStorage`（键 `exam-quiz-app-v1`），刷新不丢；一键清空。
- **离线 PWA**：`manifest.json` + Service Worker，支持加到手机主屏幕、离线打开。

## 架构

```
index.html            单页入口
manifest.json         PWA 清单
sw.js                 版本化缓存（发版改 CACHE_VERSION）
css/style.css         样式
js/store.js           唯一数据源：localStorage 读写、复习卡间隔算法、自己加的题、API 设置
js/app.js             刷题 / 错题本 / 复习卡 / 统计 / 自己加题 / AI 调用
data/questions.json   3 道示例题（sample: true），主题由使用者自己定
```

数据流：`questions.json`（内置示例，只读）+ 自己加的题（localStorage）→ `app.js` 答题 → `store.js` 写 `answers` / `cards` → `localStorage`；统计只做派生聚合，不另存数据。所有模块经 `store` 读写，禁止直写 `localStorage`，JSON 解析失败兜底重置、不白屏。

```
用户答题 → 提交 → 判分 → 逐选项讲解
                    ├─ 答对 → 计入统计
                    └─ 答错 → 错题本 + 复习卡（stage 0，今日到期）
复习卡到期 → 自评 → 记住了升一级 / 模糊不变 / 没记住回 0 级 → 按间隔重算到期日
自己加题 → 页面表单 / 改 questions.json / AI 按主题生成 → 进本地题库
```

## 自己加题（两条路）

### 路一：页面里加（只存本地，马上能刷）

打开“添加题目”页签，填题干、4 个选项、正确答案、讲解、分类，点“加进本地题库”即可。加进去的题可以刷、可以删、会进错题本和复习卡。点“导出我的题目（JSON）”可以把自己加的题导出来，再合并进 `data/questions.json` 长期保存。

### 路二：改 `data/questions.json`（长期保存，改完刷新即生效）

在数组里加一个对象，字段如下：

```json
{
  "id": "my-01",
  "subject": "我的题库",
  "topic": "第一章",
  "type": "single",
  "stem": "题干写在这里（ ）。",
  "options": [
    { "key": "A", "text": "选项 A", "explanation": "A 为什么对 / 错" },
    { "key": "B", "text": "选项 B", "explanation": "B 为什么对 / 错" },
    { "key": "C", "text": "选项 C", "explanation": "C 为什么对 / 错" },
    { "key": "D", "text": "选项 D", "explanation": "D 为什么对 / 错" }
  ],
  "answer": ["B"],
  "explain": "总解析写在这里。",
  "sample": false
}
```

字段说明：

| 字段 | 说明 |
|---|---|
| `id` | 题目唯一编号，不能重复 |
| `subject` | 分类（筛选栏里的“分类”） |
| `topic` | 知识点（筛选栏里的“知识点”） |
| `type` | `single` 单选；`multi` 多选（多选要全对才算对，选错一个即错） |
| `stem` | 题干 |
| `options` | 4 个选项，每项 `key`（A–D）、`text`（选项文字）、`explanation`（该选项的讲解） |
| `answer` | 正确答案的字母数组，如 `["B"]`；多选如 `["A", "C"]` |
| `explain` | 总解析 |
| `sample` | 是否示例题：内置示例写 `true`，自己加的写 `false` |

### 路三：让 AI 按主题生成（见下节）

## AI 设置（用你自己的 API）

在“AI 设置”页签填三项：**API 地址**（OpenAI 兼容格式，例如 `https://api.openai.com/v1`）、**模型**（例如 `gpt-4o-mini`）、**API Key**，点保存。

- Key **只存在本机浏览器**（localStorage），不上传、不进仓库；保存后页面不再显示 Key。
- 本模板**不内置任何默认 Key**，不填 Key 就用不了 AI 功能——这是有意的。
- API 不通、Key 为空、模型名不对时，页面会明确报错（写清原因），不会静默失败。
- AI 做的两件事：① 按你给的主题 / 知识点自动生成题目（含 4 选项、正确答案、逐项讲解），生成的题加进本地题库；② 给已有题目生成 / 补全讲解。

## 使用方法

```bash
# 方式一：直接打开
# 双击 index.html 即可（fetch 读 questions.json 在部分浏览器 file:// 下受限，推荐方式二）

# 方式二：本地服务
python3 -m http.server 8000
# 打开 http://localhost:8000

# 方式三：GitHub Pages
# Settings → Pages → Deploy from a branch → main / (root)，访问分配的地址即可
```

## 不写没有的数字

本仓库不宣称任何 stars、用户数、准确率、通过率——没有就是没有。内置示例题：3 道。

## 隐私

本仓库不含：真实题库、真实错题、刷题记录、聊天记录、健康信息、API Key、账号密码。演示数据与 API Key 全部存在使用者自己的浏览器里，不上传到任何服务器。

## 参与记录

见 [PARTICIPATION.md](PARTICIPATION.md)：DeepSeek（架构方案）与 step-5（二审）独立参与，排名/结构一致，全部采纳；2026-12-06 改为通用模板并加入 AI 设置。

## License

MIT
