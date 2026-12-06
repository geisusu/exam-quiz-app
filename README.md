# 刷题系统 · 军队文职 + CET-4 备考（演示版）

> **Exam Quiz App — a runnable demo of a military-civilian-service + CET-4 exam prep quiz system.**
>
> ⚠️ **演示版声明**：本仓库只放 24 道示例题（`data/questions.json` 中每题 `sample: true`，页面顶部也有横幅提示）。它展示的是系统功能与工程结构，**不是完整题库**，也不含任何真实错题、刷题记录与个人信息。

## 项目定位

为 2027 届临床医学本科毕业生备考军队文职（公共科目 + 临床专业科目）与大学英语四级（CET-4）做的刷题系统。完整版是带服务器数据库的全栈应用；本仓库是它的**静态 PWA 展示版**：打开即用，数据只存在浏览器本地。

## 功能清单（全部真实可跑）

- **分类刷题**：按科目（文职公共 / 文职专业·临床 / CET-4）与知识点筛选；单选、多选均支持
- **逐选项讲解**：提交后每道题显示总解析 + 每个选项“对的为什么对、错的错在哪”
- **错题本**：答错自动入错题本，可随时重看带解析的原题
- **复习卡**：错题自动生成复习卡，间隔 **[0, 1, 3, 7, 14, 30] 天**；自评“记住了 / 模糊 / 没记住”推进或回退级别
- **统计**：已答题数、正确率、错题数、复习卡到期数，按科目分列
- **本地持久化**：答题记录与复习卡存在 `localStorage`（键 `exam-quiz-app-v1`），刷新不丢；一键清空
- **PWA**：`manifest.json` + Service Worker，支持加到手机主屏幕、离线打开

## 架构

```
index.html            单页入口
manifest.json         PWA 清单
sw.js                 版本化缓存（发版改 CACHE_VERSION）
css/style.css         样式
js/store.js           唯一数据源：localStorage 读写、复习卡间隔算法
js/app.js             刷题 / 错题本 / 复习卡 / 统计渲染
data/questions.json   24 道示例题（sample: true）
```

数据流：`questions.json`（只读题库）→ `app.js` 答题 → `store.js` 写 `answers` / `cards` → `localStorage`；统计只做派生聚合，不另存数据。所有模块经 `store` 读写，禁止直写 `localStorage`，JSON 解析失败兜底重置、不白屏。

```
用户答题 → 提交 → 判分 → 逐选项讲解
                    ├─ 答对 → 计入统计
                    └─ 答错 → 错题本 + 复习卡（stage 0，今日到期）
复习卡到期 → 自评 → 记住了升一级 / 模糊不变 / 没记住回 0 级 → 按间隔重算到期日
```

## 多模型答案核定流程（完整版的做法，本演示版不含）

完整版题库无官方答案的题目，由 DeepSeek、百炼 Qwen Plus、火山豆包三家模型独立作答，**三家一致才入库**并标注“模型核定答案（非原卷）”，不一致的进“答案存疑”清单、不入库、不判分。本演示版的 24 道示例题均为作者自拟的简单示例题，不走该流程、不代表真实题库质量。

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

本仓库不宣称任何 stars、用户数、准确率、通过率——没有就是没有。示例题数量：24 道。完整版题库规模（核定题 3,639 + 蓝军 482，另有 622 道存疑题只进清单）仅作背景说明，**题库本身不在本仓库**。

## 隐私

本仓库不含：真实题库、真实错题、刷题记录、聊天记录、健康信息、API Key、账号密码。演示数据全部存在使用者自己的浏览器里，不上传到任何服务器。

## 参与记录

见 [PARTICIPATION.md](PARTICIPATION.md)：DeepSeek（架构方案）与 step-5（二审）独立参与，排名/结构一致，全部采纳。

## License

MIT
