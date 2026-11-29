# Lewis Dong 作品集（`v7.0.0`）

[English](README.md) · **简体中文**

这里是 [lewisdong.com](https://lewisdong.com) 的源代码，也就是 Lewis Dong 的交互设计作品集。网站提供中英双语：英文在 `/`，简体中文在 `/zh`。项目基于 Next.js 15，能静态生成的页面都在构建时生成。每次改动都要先通过下文列出的检查，才会上线。

## 网站内容

| 路径 | 内容 |
|---|---|
| `/projects` | 六个案例，从问题界定一直写到可运行的成品。每个案例都记录了设计决策：当时考虑过哪些方案、为什么放弃，以及选定方案留下的代价。 |
| `/blog` | 31 篇文章，每篇都有中英两个版本。 |
| `/lab` | 交互演示：设计令牌、动效、状态机。另有网站自身的实测数据：Core Web Vitals 的 p75，拖慢 LCP、INP 和 CLS 的原因，以及前端报错。 |
| `/ai` | 在案例证据中检索：BM25F 加一个预先计算好的小型语义索引。每条回答都引用已存档的证据原文。 |
| `/hire`、`/resume`、`/interview` | 招聘相关材料：按岗位整理的证据、可打印的简历、面试准备资料和 A4 PDF。 |
| `/patterns`、`/vault`、`/studio/replay` | 从案例中提炼的六个交互模式、已停止的项目和课程作业，以及三个硬件协议的逐步回放。 |

## 技术栈

| 层级 | 技术 |
|---|---|
| 框架 | Next.js 15.5（App Router）、React 19 |
| 语言与校验 | TypeScript 5.7（strict）、Zod 4 |
| 样式 | Tailwind CSS 4 和 CSS 自定义属性（`src/styles/`） |
| 动效与 3D | GSAP 3、Three.js 0.187（只在需要的页面加载） |
| 内容与多语言 | 带类型的案例数据（`src/data/cases/`）、MDX 文章（`content/blog/`）、next-intl |
| 实测数据 | web-vitals 5（attribution 版本），在 Upstash Redis 中保存 30 天 |
| 测试 | Vitest 4、Playwright、axe-core、Lighthouse 12 |

## 本地运行

需要 Node 22 和 pnpm 9。

```bash
git clone https://github.com/LewisSwan24/LewisPortfolio.git
cd LewisPortfolio
pnpm install
pnpm dev            # http://localhost:3000
```

所有环境变量都是可选的。大部分列在 [`.env.example`](.env.example) 里；AI 相关接口还会读取 `OPENAI_API_KEY` 或 `GEMINI_API_KEY`。不配置这些变量，网站照样可以构建和运行，区别在于：

- 实测数据和前端报错存在内存里，不写入 Upstash；限流按单个服务器实例计数；
- 联系表单改为打开一封预先填好的邮件，不发 webhook 通知；
- AI 检索和评审只用本地索引，不调用模型重排。

## 改动如何检查

每次 push 和 pull request 都会运行 [`ci.yml`](.github/workflows/ci.yml)。“拦截”表示不通过时 pull request 失败；“报告”表示只写入运行摘要。

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型、lint、无用代码 | `pnpm typecheck`、`pnpm lint`、`pnpm knip` | 拦截 |
| 与事实记录不符的说法 | `pnpm check:claims`（规则在 `scripts/banned-claims.json`） | 拦截 |
| 单元测试和组件测试，含覆盖率 | `pnpm test:ci --coverage` | 拦截 |
| 内容、媒体和 CSS 检查 | `pnpm automation:check`、`pnpm media:check`、`pnpm css:check`、`pnpm agent:check` | 拦截 |
| 打包体积上限 | `pnpm budget:check`（最大路由 chunk ≤ 22 kB gzip，应用 CSS ≤ 68 kB） | 拦截 |
| 在生产构建上跑端到端测试 | `pnpm exec playwright test --project=chromium` | 拦截 |
| 无障碍：axe 按 WCAG 2.2 AA 检查 sitemap 中的每个页面，浅色和深色各一次 | `pnpm a11y:report` | 出现 serious 或 critical 问题时拦截 |
| Lighthouse：移动端、六个页面、三次运行取中位数（仅 pull request） | `pnpm lighthouse:ci` | 超出已提交基线的容差时拦截 |
| 各路由打包体积与 master 对比（仅 pull request） | `pnpm bundle:compare` | 报告 |
| 有效代码行数 | `pnpm loc:report` | 报告 |

另有一个工作流 [`webkit.yml`](.github/workflows/webkit.yml)，每晚用 WebKit 跑一遍端到端测试。

如果某个 pull request 有意让页面变慢，需要在同一个 pull request 里更新 Lighthouse 基线。具体做法见 wiki 的 [Measurement](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement-zh) 页。

## 最近一次测量

2026 年 11 月 29 日在 master 上测量。其中大部分数字 CI 每次运行都会重新测量；本表在每次发布时更新。

| 指标 | 数值 |
|---|---|
| 静态生成的页面 | 137 |
| 单元测试和组件测试 | 93 个文件，共 737 个；计入代码的行覆盖率 55.7% |
| 端到端测试（Chromium） | 48 个 spec 文件，共 533 个 |
| 无障碍报告 | 204 次检查（102 个 sitemap 地址 × 2 种主题，跳过 feed），serious 或 critical 为 0 |
| 最大的路由 chunk | 19.5 kB gzip（`/lab`），上限 22 kB |
| 项目媒体 | 7.45 MB，上限 12 MB |
| 有效代码行数 | 66,631（v7.0.0 为 57,858）；统计方法见 [`scripts/loc-history/`](scripts/loc-history/README.md) |

## 目录结构

```text
app/[locale]/        页面，每个路由一个文件夹（英文在 /，中文在 /zh）
app/api/             vitals、errors、contact、AI 检索和 MCP 接口
content/blog/        MDX 文章（英文；中文在 zh/ 下）
src/data/cases/      案例数据，构建时用 Zod 校验
src/components/      React 组件，按功能区分组
src/lib/             共用逻辑：检索、遥测、脱敏、设计令牌
src/messages/        界面文案（en.json、zh.json）
scripts/             由 pnpm 和 CI 调用的检查、报告和生成脚本
tests/               Vitest 单元测试和组件测试
e2e/                 Playwright 测试
```

## 延伸阅读

[Wiki](https://github.com/LewisSwan24/LewisPortfolio/wiki/Home-zh) 有更详细的说明，中英文都有：

- [架构与性能](https://github.com/LewisSwan24/LewisPortfolio/wiki/Architecture-and-Performance-zh)
- [案例数据与证据模型](https://github.com/LewisSwan24/LewisPortfolio/wiki/Case-Registry-and-Evidence-Model-zh)
- [设计系统与无障碍](https://github.com/LewisSwan24/LewisPortfolio/wiki/Design-System-and-Accessibility-zh)
- [安全、隐私与测试](https://github.com/LewisSwan24/LewisPortfolio/wiki/Security-Privacy-and-Testing-zh)
- [测量](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement-zh)

## 许可证

MIT
