/**
 * Pencil & Rule, added 2026-12-15 from the lively-icons repository (README,
 * DESIGN.md, changelog, wiki) and Lewis's own account of why it started.
 */
import type {
  CaseDepth,
  CaseInterviewPack,
  CaseInterviewPrompt,
  CaseInterviewScan,
  CaseSummary,
  ProofLocale,
} from "./types";

const SLUG = "pencil-and-rule" as const;
type Slug = typeof SLUG;

export const pencilAndRuleSummary: Record<ProofLocale, Record<Slug, CaseSummary>> = {
  en: {
    [SLUG]: {
      challenge:
        "Every product I built with AI coding tools came out with its own buttons, greys and tone of voice, and a fix in one never reached the others.",
      role: "Solo: direction, design decisions and review. Claude Code draws the options, writes the code and runs the checks",
      methods: ["design tokens", "drawn comparisons", "contrast and touch target checks", "a trial product", "bilingual writing rules"],
      evidence: [
        "113 components, 41 finished pages and 95 icons, each in light and dark",
        "Pinwall, a 14-page trial product that exposed ten problems, all fixed and tested",
        "a page checker with 23 rules, run in both themes at phone and desktop widths",
      ],
      outcome:
        "One system behind this website, with Resume Autofill's extension and phone app sharing an interface adapted from it.",
      next: "Test it with someone who relies on a screen reader, then on Safari and on real phones.",
    },
  },
  zh: {
    [SLUG]: {
      challenge: "用 AI 编码工具做的每个产品，按钮、灰色和语气都各有一套，一处修好的问题，别处也用不上。",
      role: "独立项目：定方向、做取舍、验收。Claude Code 画方案、写代码、跑检查",
      methods: ["设计变量", "多方案对照", "对比度与触控大小检查", "示例产品", "双语文案规范"],
      evidence: [
        "113 个组件、41 个整页和 95 个图标，深浅色各一套",
        "示例产品 Pinwall 共 14 页，暴露出十个问题，全部修好并补了测试",
        "按 23 条规则检查页面的工具，覆盖深浅色、手机和桌面宽度",
      ],
      outcome: "这个网站用的就是这套系统；Resume Autofill 的扩展和手机应用，共用一套由此改编的界面。",
      next: "请依赖读屏软件的人实际用一遍，再到 Safari 和真手机上测试。",
    },
  },
};

export const pencilAndRuleDepth: Record<ProofLocale, Record<Slug, CaseDepth>> = {
  en: {
    [SLUG]: {
      decisions: [
        {
          label: "A line for every edge",
          choice: "Separate cards, menus and dialogs with one 1px line and use no shadows.",
          evidence: "Edges measure at least 3:1 in both themes, and the line stays visible in high contrast mode and in print.",
          tradeoff: "Spacing and words have to carry importance, which takes longer than adding a shadow.",
          impact: "The same card reads the same way in light, in dark and on paper.",
        },
        {
          label: "No hue in dark mode",
          choice: "Take the blue away in dark mode so nothing can rely on colour.",
          evidence: "Status is an icon and a word, a chosen tab has a shape, and chart lines carry their names.",
          tradeoff: "Charts stop at three series.",
          impact: "The light theme became clearer too, because meaning moved into words.",
        },
        {
          label: "Words on touch tabs",
          choice: "Show every tab's word on touch screens, after first showing only the current one.",
          evidence: "A touch screen has no hover tip to explain an icon.",
          tradeoff: "A full row wraps onto a second line on a narrow phone.",
          impact: "Nobody has to press a tab to find out what it is.",
        },
      ],
      evidence: [
        {
          method: "Trial product",
          sample: "Pinwall, 14 linked pages built only from the published files",
          question: "Can a whole product be built without reaching outside the system?",
          finding: "Yes, after ten problems it exposed were fixed.",
          implication: "Each fix came with a test, so it stays fixed.",
        },
        {
          method: "Component checks",
          sample: "Every component, in light and dark",
          question: "Do contrast, touch targets, names and scrolling hold up?",
          finding: "Body text is held to 7:1, other text to 4.5:1 and edges to 3:1.",
          implication: "A new component has to pass before it joins the system.",
        },
        {
          method: "Page checker",
          sample: "23 rules, two themes, phone and desktop widths",
          question: "Does a page built with the system still follow it?",
          finding: "It catches plain colours, unnamed controls, sideways scrolling and leftover filler.",
          implication: "It runs on any page, including ones an AI has just written.",
        },
      ],
      iterations: [
        {
          version: "November 2026",
          change: "The first components, two themes and the first finished pages.",
          reason: "Several products needed one look.",
          improvement: "New screens start from a finished page.",
        },
        {
          version: "December 2026",
          change: "Pages for AI chat and long jobs, a one-page rule sheet and the page checker.",
          reason: "Most pages are now written by an AI, so the rules have to be readable by one.",
          improvement: "Claude Code builds in the style from one page of rules.",
        },
      ],
      limits: [
        {
          constraint: "Checked with scripts and by eye in Chrome, with the trial product also run in Firefox.",
          whyItMatters: "Safari and a real screen reader can behave differently.",
          nextValidation: "Test with someone who relies on a screen reader, then on Safari and on real phones.",
        },
        {
          constraint: "A chart holds three series at most.",
          whyItMatters: "Data with more groups has to be folded into “Other” or split across two charts.",
          nextValidation: "Try it on a real report with five or more groups and see which split reads better.",
        },
      ],
      takeaway:
        "Taking away the easy answers, shadows and colour, made every screen depend on spacing and words, and that made the screens clearer.",
    },
  },
  zh: {
    [SLUG]: {
      decisions: [
        {
          label: "边界都用细线",
          choice: "卡片、菜单和弹窗都用同一条 1px 的线分开，不加阴影。",
          evidence: "边线对比度在两种模式下都不低于 3:1，高对比模式和打印时也看得清。",
          tradeoff: "轻重要靠间距和文字表达，比加阴影更费工夫。",
          impact: "同一张卡片在浅色、深色和纸上，读起来都一样。",
        },
        {
          label: "深色模式没有颜色",
          choice: "深色模式连蓝色也拿掉，信息就不能只靠颜色。",
          evidence: "状态用图标加文字，选中的标签有形状，图表的线写上名字。",
          tradeoff: "图表最多三组数据。",
          impact: "意思都写成了文字，浅色模式也跟着变清楚。",
        },
        {
          label: "触屏标签显示文字",
          choice: "原本只有当前标签显示文字，后来改成触屏上全部显示。",
          evidence: "触屏没有悬停提示，没办法解释图标。",
          tradeoff: "窄屏手机上，一行放不下会换到第二行。",
          impact: "不用按下去，就知道每个标签是什么。",
        },
      ],
      evidence: [
        {
          method: "示例产品",
          sample: "Pinwall，14 个相连的页面，只用已发布的文件",
          question: "不借助系统以外的东西，能不能搭出完整产品？",
          finding: "可以，前提是先修好过程中暴露的十个问题。",
          implication: "每个修复都补了测试，不会再坏回去。",
        },
        {
          method: "组件检查",
          sample: "全部组件，深浅两种模式",
          question: "对比度、触控大小、名称和滚动是否都达标？",
          finding: "正文对比度要求 7:1，其他文字 4.5:1，边线 3:1。",
          implication: "新组件先通过检查，才能加入系统。",
        },
        {
          method: "整页检查工具",
          sample: "23 条规则，两种模式，手机和桌面宽度",
          question: "用这套系统做出来的页面，有没有守规矩？",
          finding: "能找出写死的颜色、没有名称的控件、横向滚动和残留的占位文字。",
          implication: "任何页面都能检查，包括 AI 刚写好的。",
        },
      ],
      iterations: [
        {
          version: "2026 年 11 月",
          change: "第一批组件、深浅两套配色和第一批整页。",
          reason: "几个产品需要统一的样子。",
          improvement: "新界面从做好的整页开始改。",
        },
        {
          version: "2026 年 12 月",
          change: "加入 AI 对话和长任务的页面、一页纸规则和整页检查工具。",
          reason: "现在多数页面由 AI 来写，规则也得让 AI 读得懂。",
          improvement: "Claude Code 读一页规则就能按这个风格做事。",
        },
      ],
      limits: [
        {
          constraint: "目前在 Chrome 里用脚本和肉眼检查，示例产品另外跑过 Firefox。",
          whyItMatters: "Safari 和真实的读屏软件，表现可能不同。",
          nextValidation: "请依赖读屏软件的人实际用一遍，再到 Safari 和真手机上测试。",
        },
        {
          constraint: "一张图表最多放三组数据。",
          whyItMatters: "组别更多的数据，要并进「其他」或者拆成两张图。",
          nextValidation: "找一份有五组以上数据的真实报表，试试哪种拆法更好读。",
        },
      ],
      takeaway: "拿走阴影和颜色这两个省事的答案以后，每个界面都得靠间距和文字，反而更清楚了。",
    },
  },
};

export const pencilAndRuleScan: Record<ProofLocale, Record<Slug, CaseInterviewScan>> = {
  en: {
    [SLUG]: {
      proves: "I can set rules that hold across products, and change one of my own when it stops working.",
      inspect: ["Why dark mode has no hue.", "Why I reversed the rule about tabs.", "What building Pinwall exposed."],
      questions: ["How do you keep an AI inside the system?", "Which rule cost you the most?"],
      bestFit: ["Product teams that need one look across several products.", "Design engineering and design system roles."],
    },
  },
  zh: {
    [SLUG]: {
      proves: "我能定出跨产品都管用的规则，也会在规则不管用时自己推翻。",
      inspect: ["深色模式为什么没有颜色。", "标签栏的规矩为什么改了。", "搭 Pinwall 时暴露了什么。"],
      questions: ["怎么让 AI 守住这套系统？", "哪条规则的代价最大？"],
      bestFit: ["几个产品需要统一样子的产品团队。", "设计工程与设计系统岗位。"],
    },
  },
};

export const pencilAndRulePrompts: Record<Slug, CaseInterviewPrompt[]> = {
  [SLUG]: [
    {
      question: "Why does dark mode have no colour?",
      reason: "Tests whether an accessibility rule shaped the design from the start.",
      anchorId: "decision-timeline",
    },
    {
      question: "What did building a trial product expose?",
      reason: "Probes how the system is tested beyond single components.",
      anchorId: "iteration-gallery",
    },
    {
      question: "How does an AI stay inside the system?",
      reason: "Looks at how the rules work when most pages are written by a tool.",
      anchorId: "iteration-gallery",
    },
  ],
};

export const pencilAndRulePack: Record<ProofLocale, Record<Slug, CaseInterviewPack>> = {
  en: {
    [SLUG]: {
      answers: [
        {
          id: "pencil-no-hue",
          question: "Why take all colour out of dark mode?",
          answer:
            "It stops me from hiding meaning in colour. If a late order is only red, someone who can't tell red from green misses it. With no hue in dark mode, every part has to say it with a word, an icon or a shape, and the light theme gets the same words.",
          evidenceHref: "/projects/pencil-and-rule#decision-timeline",
          boundary: "One red stays, for errors and deleting, and it always comes with an icon or a word.",
        },
        {
          id: "pencil-ai-rules",
          question: "How do you keep an AI inside the system?",
          answer:
            "Every rule fits on one page that it reads first. It starts from the closest finished page and copies real markup. Then a checker opens the result in both themes and two widths and lists what breaks any of 23 rules.",
          evidenceHref: "/projects/pencil-and-rule#iteration-gallery",
          boundary: "The checker can't judge whether a page looks right, so I look at each one.",
        },
        {
          id: "pencil-tabs",
          question: "Which of your own rules did you reverse?",
          answer:
            "Tabs. I first showed a word only on the current one. That works with a mouse, where hovering explains the icons. On a touch screen people had to guess, so every tab now shows its word there and the row can wrap.",
          evidenceHref: "/projects/pencil-and-rule#decision-timeline",
          boundary: "The shorter version stays for people using a mouse.",
        },
      ],
      managerFollowUp: {
        id: "pencil-manager-follow-up",
        question: "Why build your own instead of using an existing system?",
        answer:
          "I wanted products that look like mine and rules an AI can follow without me repeating them. An existing system would give me components. The look, the wording and the Chinese type would still be mine to settle, and those were the parts that kept changing.",
        evidenceHref: "/projects/pencil-and-rule#snapshot",
        boundary: "It is built for my own products.",
      },
    },
  },
  zh: {
    [SLUG]: {
      answers: [
        {
          id: "pencil-no-hue",
          question: "为什么深色模式里一点颜色都没有？",
          answer:
            "这样我就没办法把意思藏在颜色里。逾期的订单如果只是变红，红绿分不清的人就会漏看。深色模式没有颜色，每个组件都得用文字、图标或形状说清楚，浅色模式也就用上了同样的文字。",
          evidenceHref: "/projects/pencil-and-rule#decision-timeline",
          boundary: "只保留一种红色，用在报错和删除，旁边一定有图标或文字。",
        },
        {
          id: "pencil-ai-rules",
          question: "怎么让 AI 守住这套系统？",
          answer:
            "全部规则写成一页，AI 动手前先读。做页面时从最接近的整页开始，直接取用真实的代码。做完以后，检查工具在深浅色和两种宽度下打开页面，按 23 条规则列出要改的地方。",
          evidenceHref: "/projects/pencil-and-rule#iteration-gallery",
          boundary: "好不好看，工具判断不了，所以每一页我都会亲眼看。",
        },
        {
          id: "pencil-tabs",
          question: "你推翻过自己的哪条规则？",
          answer:
            "标签栏。第一版只有当前标签显示文字，用鼠标时没问题，悬停就能看到提示。触屏上只能猜，所以改成每个标签都显示文字，放不下就换行。",
          evidenceHref: "/projects/pencil-and-rule#decision-timeline",
          boundary: "用鼠标的人仍然看到较短的版本。",
        },
      ],
      managerFollowUp: {
        id: "pencil-manager-follow-up",
        question: "为什么要自己做，不直接用现成的设计系统？",
        answer:
          "我想让产品看起来是我做的，也想有一套 AI 能直接照做的规则，不用每次重讲。现成的系统能给我组件，样子、文案和中文排版还是得自己定，而每次变来变去的正是这些。",
        evidenceHref: "/projects/pencil-and-rule#snapshot",
        boundary: "这套系统是为我自己的产品做的。",
      },
    },
  },
};
