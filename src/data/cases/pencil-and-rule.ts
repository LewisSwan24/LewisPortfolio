import type { CaseRecord } from "@/lib/cases/schema";

export const pencilAndRuleCase: CaseRecord = {
  slug: "pencil-and-rule",
  status: "listed",
  featuredOrder: 2,
  roleTracks: ["product", "interaction", "design-eng"],
  workSummary: {
    order: 2,
    tags: ["flag", "ai"],
    year: "2026",
    dur: "Nov 2026 to now",
    durZh: "2026 年 11 月至今",
    problem: {
      en: "Every product I built with AI coding tools came out looking different",
      zh: "用 AI 编码工具做的产品，每一个长得都不一样",
    },
    changed: {
      en: "One design system with 113 components and 41 finished pages, used by this website",
      zh: "一套设计系统，113 个组件和 41 个整页，这个网站就用它搭建",
    },
  },
  reviewMeta: {
    reviewedAt: "2026-12-15",
    nextReviewAt: "2027-03-15",
    auditNote: "Counts and checks verified against the lively-icons repository at 2026-12-14.",
  },
  cover: {
    src: "/projects/pencil-and-rule/01-light-and-dark.png",
    width: 1400,
    height: 783,
    fit: "cover",
    alt: {
      en: "One dashboard split down the middle: the left half in light mode with blue charts, the right half in dark mode with only greys",
      zh: "同一个数据看板从中间分开：左半边是浅色模式，图表是蓝色；右半边是深色模式，只有灰色",
    },
  },
  links: [],
  media: {
    label: "From the system",
    labelZh: "系统里的样子",
    blurb: "Screens taken from the working components and pages.",
    blurbZh: "以下画面都截自真实可用的组件和页面。",
    images: [
      {
        src: "/projects/pencil-and-rule/02-left-out.png",
        width: 1400,
        height: 1357,
        alt: "Four pairs of examples: a shadow beside a line, coloured labels beside words with icons, five blue buttons beside one, and a page in the hand-drawn font beside one that uses it only for the title",
        altZh: "四组对照。阴影换成细线，彩色标签换成图标加文字。五个蓝色按钮只留一个，手写体只留给标题。",
        caption: "What the system leaves out, and what it uses in that place.",
        captionZh: "这套系统不用什么，又拿什么代替。",
      },
      {
        src: "/projects/pencil-and-rule/03-components.png",
        width: 1400,
        height: 1615,
        alt: "A sheet of components: a number card, due dates, a menu, a slider, a switch, a form field, a notice and a week planner",
        altZh: "一页组件：数字卡片、到期时间、菜单、滑杆、开关、输入框、提示和一周日程",
        caption: "Some of the 113 components.",
        captionZh: "113 个组件里的一部分。",
      },
      {
        src: "/projects/pencil-and-rule/04-pages.png",
        width: 1400,
        height: 1751,
        alt: "Eight finished pages: a dashboard, a landing page, four phone screens, a review queue and a print layout",
        altZh: "八个做好的整页：数据看板、落地页、四个手机界面、审核队列和打印页",
        caption: "Finished pages to start from. A new project picks the closest one and takes things out.",
        captionZh: "做好的整页。新项目挑最接近的一张，再把用不到的拿掉。",
      },
    ],
  },
  interactiveDemo: {
    id: "pencil-rule-page",
    placement: "after-summary",
    eyebrow: { en: "Interactive prototype", zh: "可运行原型" },
    title: { en: "Undo my decisions and see what breaks", zh: "把我的决定改回去，看看会怎样" },
    prompt: {
      en: "The page below uses the system's own colours and sizes. Change one setting at a time.",
      zh: "下面这一页用的是系统真实的颜色和尺寸。每次改一项，看画面怎么变。",
    },
    takeaway: {
      en: "A page that makes sense in greys makes sense everywhere else.",
      zh: "在灰色里看得懂的页面，放到哪里都看得懂。",
    },
  },
  designDecisions: [
    {
      id: "line-instead-of-shadow",
      decisionTitle: {
        en: "Separate every layer with a 1px line, and use no shadows",
        zh: "每一层都用 1px 的线分开，不用阴影",
      },
      humanTension: {
        en: "Cards, menus and dialogs need to stand apart from the page, and a shadow fades exactly where that is hardest: on dark backgrounds and on paper.",
        zh: "卡片、菜单和弹窗要和页面分得开，阴影却偏偏在深色背景和纸上最不管用。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Soft shadows under cards and menus", zh: "给卡片和菜单加柔和的阴影" },
          flaw: {
            en: "They fade on a dark background and disappear in high contrast mode and in print.",
            zh: "在深色背景上会变淡，到了高对比模式和打印时就消失了。",
          },
        },
        {
          option: { en: "Only a slightly different grey behind each card", zh: "只靠卡片背后深浅不同的灰" },
          flaw: {
            en: "The page and card greys are 1.09:1 apart in light mode, too close to mark an edge on their own.",
            zh: "浅色模式下，页面和卡片的灰度对比只有 1.09:1，单靠底色看不清边界。",
          },
        },
      ],
      chosenTradeoff: {
        en: "One 1px line for every edge, darker under the pointer, with all spacing on a scale of 4, 8, 12, 16 and 24.",
        zh: "所有边界都用同一条 1px 的线，鼠标移上去会变深；间距全部取自 4、8、12、16、24。",
      },
      residualCostOrRisk: {
        en: "Importance has to come from spacing and words, which takes longer to get right than adding a shadow.",
        zh: "轻重只能靠间距和文字表达，比加一层阴影更费工夫。",
      },
    },
    {
      id: "dark-mode-without-hue",
      decisionTitle: {
        en: "Give dark mode no hue, so nothing can rely on colour",
        zh: "深色模式不用任何颜色，信息就不能只靠颜色",
      },
      humanTension: {
        en: "Green for paid and red for late is quick to design, and unreadable for someone who can't tell the two apart.",
        zh: "绿色代表已付款、红色代表逾期，设计起来很快，红绿分不清的人却看不懂。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Keep the blue accent in dark mode", zh: "深色模式也保留蓝色" },
          flaw: {
            en: "A part could then pass in both themes while still hiding its meaning in the colour.",
            zh: "这样组件在两种模式下都能过关，意思却可能仍然藏在颜色里。",
          },
        },
        {
          option: { en: "Green, yellow and red status labels", zh: "用绿、黄、红标示状态" },
          flaw: {
            en: "They need a legend, and they turn into three similar greys when printed.",
            zh: "要另外解释颜色的意思，打印出来又变成三块差不多的灰。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Status is an icon and a word, a chosen item has a shape, and chart lines carry their names. Only errors and deleting keep a red.",
        zh: "状态用图标加文字，选中的项目有形状，图表的线写上名字。只有报错和删除保留红色。",
      },
      residualCostOrRisk: {
        en: "Charts stop at three series. A fourth joins “Other” or needs a second chart.",
        zh: "图表最多三组数据，第四组要并进「其他」，或者另画一张。",
      },
    },
    {
      id: "words-on-every-touch-tab",
      decisionTitle: {
        en: "Show every tab's word on touch screens, reversing my first rule",
        zh: "触屏上每个标签都显示文字，推翻我自己的第一版",
      },
      humanTension: {
        en: "Icons without words are tidy, but on a touch screen there is no hover tip to explain them, so people have to guess.",
        zh: "只有图标很整洁，可是触屏没有悬停提示，用的人只能猜。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Keep the word on the current tab only, on every device", zh: "所有设备都只在当前标签显示文字" },
          flaw: {
            en: "It relies on hover to explain the other icons, and a finger can't hover.",
            zh: "其余图标要靠悬停来解释，手指却没有悬停。",
          },
        },
        {
          option: { en: "Show every word on every device", zh: "所有设备都显示全部文字" },
          flaw: {
            en: "With a mouse the tip already answers the question, so the extra words only add noise.",
            zh: "用鼠标时提示已经说清楚了，多出来的字只是干扰。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Touch screens show every word and let a full row wrap. With a mouse, only the current tab shows its word.",
        zh: "触屏显示全部文字，一行放不下就换行；用鼠标时只有当前标签显示文字。",
      },
      residualCostOrRisk: {
        en: "Two behaviours to keep working, and a second line of tabs on a narrow phone.",
        zh: "要同时照顾两种表现，窄屏手机上的标签也可能占两行。",
      },
    },
  ],
  card: {
    en: {
      kicker: "Design system · Web and phone",
      title: "Pencil & Rule",
      sub: "The design system behind this site. Lines replace shadows, and words replace colour.",
      role: "Solo · Direction, design decisions and review",
      date: "2026 · Nov to now",
      m1: "113 components, 41 pages",
      m2: "English and Chinese, light and dark",
      m3: "23-rule page checker",
    },
    zh: {
      kicker: "设计系统 · 网页与手机",
      title: "笔与尺",
      sub: "我的设计系统：浅色只有一种蓝，深色一点颜色都没有，细线代替所有阴影。你正在看的网站就用它搭建。",
      role: "独立项目 · 定方向、做取舍、验收",
      date: "2026 · 11 月至今",
      m1: "113 个组件，41 个整页",
      m2: "中英双语，深浅两套",
      m3: "按 23 条规则检查页面",
    },
  },
  narrative: {
    en: {
      hero: {
        title: "Making several products look like the same person made them.",
        sub: "A design system for web pages and phone apps, in English and Chinese.",
      },
      roleVal: "Solo. I set the direction and choose between drawn options; Claude Code draws them, writes the code and runs the checks",
      timeVal: "2026 · November to now",
      teamVal: "Solo project",
      toolsVal: "HTML and CSS · TypeScript and React · Design tokens · Playwright · Claude Code",
      ch: {
        label: "Challenge",
        title: "Every product I built with AI tools looked like someone else's.",
        p: "Each project came with a new button, a new grey and a new tone of voice. Nothing tied them together, and a fix in one never reached the others.",
      },
      re: {
        label: "How it is checked",
        title: "A trial product, a script for every component and a checker for whole pages.",
        m1: { t: "Pinwall", b: "Fourteen linked pages built only from the published files. It exposed ten problems, each fixed and tested." },
        m2: { t: "Every component", b: "Opened in both themes and measured for contrast, touch targets, names and sideways scrolling." },
        m3: { t: "Finished pages", b: "Opened in light and dark, at phone and desktop widths, against 23 rules." },
      },
      sy: {
        label: "Core decisions",
        title: "A line, a word and one blue.",
        p: "A 1px line marks every edge. Meaning sits in words, icons and shapes, because dark mode has no hue. Blue marks the one thing to do.",
      },
      id: {
        label: "Choosing",
        p: "When a part could go several ways, they all get drawn with real words in both themes, and I keep one. The filter had seven versions, the title face eight.",
      },
      pr: {
        label: "Building",
        p: "One source makes each component, its page, its notes and its place in the index. Colours and spacing are tokens.",
      },
      te: {
        label: "Testing",
        p: "More than 70 test files cover long names, empty data, both languages, narrow phones and the keyboard.",
      },
      ou: {
        label: "Outcome",
        p: "This website runs on it, and Resume Autofill's browser extension and phone app share an interface adapted from it.",
        m1: { v: "113", label: "components" },
        m2: { v: "41", label: "finished pages" },
        m3: { v: "95", label: "icons" },
      },
      rf: {
        label: "Reflection",
        p: "The strictest rules turned out to be the useful ones. Each took away an easy answer, and what was left had to be spaced, worded or drawn properly.",
      },
    },
    zh: {
      hero: {
        title: "让我的几个产品，看起来出自同一个人。",
        sub: "一套给网页和手机应用用的设计系统，中英双语。",
      },
      roleVal: "独立项目。方向由我定，方案由我挑；Claude Code 画方案、写代码、跑检查",
      timeVal: "2026 年 11 月至今",
      teamVal: "独立项目",
      toolsVal: "HTML 与 CSS · TypeScript 与 React · 设计变量 · Playwright · Claude Code",
      ch: {
        label: "问题",
        title: "用 AI 工具做的产品，个个像出自别人之手。",
        p: "每个项目都会冒出新的按钮、新的灰色和新的语气。彼此没有联系，一处修好的问题，别处也用不上。",
      },
      re: {
        label: "怎么检查",
        title: "一个示例产品，一套组件脚本，一个整页检查工具。",
        m1: { t: "Pinwall", b: "只用已发布的文件搭出 14 个相连的页面，暴露出十个问题，逐个修好并补了测试。" },
        m2: { t: "每个组件", b: "在深浅两种模式下打开，测对比度、触控大小、名称和横向滚动。" },
        m3: { t: "做好的页面", b: "在深浅色、手机和桌面宽度下打开，逐条过 23 条规则。" },
      },
      sy: {
        label: "核心取舍",
        title: "一条线、一个词、一种蓝。",
        p: "边界全靠 1px 的线。深色模式没有颜色，所以意思都放在文字、图标和形状里。蓝色只留给最要紧的那件事。",
      },
      id: {
        label: "怎么选",
        p: "一个组件有好几种做法时，用真实文案全部画出来，深浅色各一版，我留一个。筛选器画了七版，标题字体试了八款。",
      },
      pr: {
        label: "怎么做",
        p: "每个组件只有一份源文件，页面、说明和目录都由此生成。颜色和间距是变量。",
      },
      te: {
        label: "测试",
        p: "70 多个测试文件，覆盖超长名字、空数据、中英文、窄屏手机和纯键盘操作。",
      },
      ou: {
        label: "结果",
        p: "这个网站用的就是这套系统。Resume Autofill 的浏览器扩展和手机应用，共用一套由此改编的界面。",
        m1: { v: "113", label: "个组件" },
        m2: { v: "41", label: "个整页" },
        m3: { v: "95", label: "个图标" },
      },
      rf: {
        label: "反思",
        p: "最严的几条规矩，后来最有用。每条都拿走一个省事的答案，剩下的就得把间距排好、把话说清楚、把图画明白。",
      },
    },
  },
};
