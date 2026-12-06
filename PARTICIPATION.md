# 参与记录（Participation Record）

项目：exam-quiz-app（AI 题库 · 通用刷题模板）

## 2026-12-06 改版（通用模板 + AI 设置）

- 删掉全部定向内容，改成通用模板：内置只剩 3 道示例题，主题由使用者自己定；加了页面表单加题（只存本地，可删、可导出 JSON）与 README 里的 `data/questions.json` 加题说明。
- 加了 AI 设置：用户自己填 LLM API 地址 + Key（OpenAI 兼容格式，Key 只存本地浏览器，不上传、不进仓库，无默认 Key），AI 按主题生成题目、给已有题目生成 / 补全讲解；API 不通或 Key 为空时明确报错。
- 页面文案主打“AI 题库”，复习卡明确写成“艾宾浩斯记忆曲线”（间隔 [0, 1, 3, 7, 14, 30] 天的间隔重复）。

## 2026-12-06 改版（分类平台 + API 入口显眼化）

- 定位改成只出平台、不带题：预设分类入口 CET-4/6 · 四六级、医学生考试、考公考编、雅思、其他 · 我的题库（`data/categories.json`，可扩展），每个分类都是空壳，内置题库清空为 `[]`，一个真实题目都不放；分类之间题库隔离（刷题、错题本、复习卡、统计只看当前分类）。
- API 入口做显眼：没配 Key 时顶部横幅常驻引导配 API，导航栏“⚙️ API 设置 · AI”高亮；设置里加了“测试连接”按钮（先调 `/models`，不支持时改用最小对话测试）；没配 API 时 AI 按钮明确提示去设置并跳转，手动加题不受影响。README 写清 API 配置方法与支持的兼容接口。
日期：2026-12-06

## 参与方

| 角色 | 模型 | 任务 |
|---|---|---|
| 军师 / 架构 | DeepSeek（deepseek-chat） | 独立出架构方案 |
| 二审 | step-5 | 独立出架构方案并二审 |
| 总控 / 合成 / 实现 | 哈妮斯（Muse） | 合成方案、写代码、建仓库、验证 |

## DeepSeek（军师）核心意见 — 全部采纳

- 文件结构：`index.html / manifest.json / sw.js / css/style.css / js/{app,store,questions,quiz,review,stats}.js / data/questions.json`
- 题目 JSON 字段：`id, subject, topic, stem, options[{key,text,explain}], answer, explain, type, isSample`
- 状态流转：store 为唯一数据源 `{answers, wrong, cards:{stage,due}, stats}`；答错入错题本并建复习卡；自评按 [0,1,3,7,14,30] 推进或回退
- 部署：GitHub Pages，相对路径，SW 缓存版本号随发版更新
- 三个坑：SW 缓存旧版、localStorage 键冲突/损坏、示例题被误判为真题

## step-5（二审）核心意见 — 全部采纳

- 文件结构与 DeepSeek 一致（单页 + 样式 + 逻辑 + manifest + SW + 样例题 JSON），字段名略有不同，合成时采用 DeepSeek 的字段命名（`explain` 统一为逐选项讲解字段，另加总解析 `explain`）
- 状态流转一致：答题 → 逐选项讲解 → 错题入复习队列（dueAt、intervalIndex）；答对升间隔，答错归零
- 部署：GitHub Pages（根目录或 /docs），HTTPS，相对路径
- 三个坑：项目页前缀易 404、SW 需版本化缓存并清理旧缓存、localStorage 需版本迁移与 JSON 校验

## 分歧与驳回

- **无实质分歧**：两家模型在文件结构、数据格式、状态流转、部署方式、风险提醒上一致；合成时未驳回任何一家的实质意见，只做了两处合并：
  1. 字段命名统一为 DeepSeek 版（`options[].explain` 为逐选项讲解，另设总解析 `explain`）
  2. 文件拆分采用 DeepSeek 的模块划分，但实现时 `quiz/review/stats` 合并进 `app.js`（演示版规模小，单文件更易维护；store 保持独立）

## step-5 首次调用说明

step-5 第一次调用因推理 token 占满 2000 上限、可见回复被截断（仅输出标题），属调用参数问题而非方案分歧；以 8000 上限重调后得到完整方案，纳入本记录。

## 未用

本次未调用 MiniMax / Qwen / 豆包等执行层模型（任务是选型 + 演示实现，军师 + 二审已满足工作群门槛）。

## 仓库命名

`exam-quiz-app`（而非拼音 `shuatix`）：英文名在简历与 GitHub 搜索中可读性更高，雇主/HR 无需懂拼音即可理解项目用途。
