import type { CaseStory } from "./types";

/**
 * Sources: the lively-icons repository as of 2026-12-14 (README, DESIGN.md,
 * changelog, component READMEs, wiki pages The-idea, Colour, For-everyone and
 * How-it's-made, morning-review.md for Pinwall) and Lewis's own words for the
 * origin of the project.
 */
export const pencilAndRuleStory: CaseStory = {
  en: {
    problem:
      "I build a lot of small products with AI coding tools, and every one came out looking different. Each new screen was another style to keep up.",
    roleLine:
      "Solo. I set the direction and pick between drawn options. Claude Code draws the options, writes the code and runs the checks.",
    result:
      "One design system, in English and Chinese, with 113 components, 41 finished pages and 95 icons. This website is built in it.",
    problemBody: [
      "AI coding tools make it quick to start a product. They also invent a new button, a new grey and a new tone of voice each time. After enough of them there was nothing to say they came from the same person, and a fix in one never reached the others.",
      "So I settled it once: colours, spacing, type, icons, components, and how an error message should sound. A new project takes the parts and starts from the closest finished page.",
      "The name is how it works. The pencil is the hand-drawn title, used once on each page. The rule is the 1px line that does everything else.",
    ],
    decisions: [
      {
        id: "decision-line",
        title: "A line where others put a shadow",
        conflict:
          "Cards, menus and dialogs need to stand apart from the page. A shadow is the usual answer, but it fades on a dark background and disappears on paper.",
        chosen:
          "Every layer is drawn with the same 1px line, and the line darkens under the pointer. There are no shadows and no gradients anywhere in the system.",
        gaveUp:
          "The quick way to make something look important. Without a shadow to reach for, spacing has to do that work, so every gap sits on one scale: 4, 8, 12, 16 and 24.",
        evidence:
          "Component edges measure at least 3:1 against what is behind them, in both themes. The same line holds up in high contrast mode and in print.",
      },
      {
        id: "decision-no-hue",
        title: "Dark mode has no colour at all",
        conflict:
          "It is easy to let colour carry the meaning: green for paid, red for late. Someone who can't tell red from green loses it, and so does a black and white printout.",
        chosen:
          "Light mode has one blue, for the one thing to do. Dark mode takes it away. A late order says “late”, a chosen tab has a shape, and lines on a chart carry their names at the end. The single exception is a red for errors and deleting, which always comes with an icon or a word.",
        gaveUp:
          "A fourth line on a chart. The system stops at three greys, so a fourth series joins “Other” or gets a chart of its own.",
        evidence:
          "Designing for greys made the light theme clearer too. Second and third bars are hatched in both themes, so a chart still reads after photocopying.",
      },
      {
        id: "decision-tab-words",
        title: "I reversed my own rule about tabs",
        conflict:
          "My first version showed a word only on the current tab and icons on the rest. It looked tidy with a mouse, where a tip appears on hover. A touch screen has no hover, so the icons turned into guesses.",
        chosen:
          "On a touch screen every tab now shows its word, and a full row wraps onto a second line. With a mouse the shorter version stays.",
        gaveUp:
          "The neat single row on a phone, and the simplicity of one rule for every device.",
        evidence:
          "Tabs have at most five items with one-word names, so the wrapped row stays short at 375px. The arrow keys move between them as before.",
      },
    ],
    watchFor:
      "Start with shadows and colour-only status, then switch to dark. The cards sink into the page and the three orders look the same. Put the lines and words back and they separate again.",
    built: {
      body: [
        "When a part could go several ways, they all get drawn with real words, in light and dark, and I keep one. The filter had seven versions. The title face came from eight, and the text face from another eight: Shantell Sans for titles, Lexend for everything people read and press.",
        "One source makes each component, its page, its notes and its place in the index. Colours and spacing are tokens, so a change lands everywhere at once.",
        "The rules also fit on one page that an AI can read before it writes anything. That page is how Claude Code builds in this style without being told again.",
      ],
      tested: [
        "A trial product: I had Claude build Pinwall, 14 linked pages from sign-up to settings, using only the published files. It turned up ten problems in the system. Each one was fixed and given a test.",
        "Every component: a script opens it in both themes and measures contrast, touch targets, names for screen readers and sideways scrolling.",
        "Finished pages: a separate checker opens any page in light and dark, at phone and desktop widths, and goes through 23 rules.",
        "The tests themselves: for the trickier parts, the code is broken on purpose to see whether a test notices.",
      ],
      states: [],
    },
    outcome: {
      body: [
        "This website runs on it. Resume Autofill's browser extension and phone app share one interface adapted from it.",
        "The rules that felt strictest turned out to be the useful ones. Each one took away an easy answer, and what was left had to be spaced, worded or drawn properly.",
      ],
      limits: [],
      next: "Test it with someone who relies on a screen reader, then on Safari and on real phones.",
    },
  },
  zh: {
    problem:
      "我用 AI 编码工具做了不少小产品，每一个长得都不一样。每多一个界面，就多一套样式要照顾。",
    roleLine:
      "独立项目。方向由我定，方案画出来由我挑；Claude Code 负责画方案、写代码和跑检查。",
    result:
      "一套中英双语的设计系统，有 113 个组件、41 个做好的整页和 95 个图标。你正在看的这个网站也在用。",
    problemBody: [
      "有了 AI 编码工具，开始一个产品很快。可是每次都会冒出一种新按钮、一种新灰色和一种新语气。做得多了，看不出是同一个人做的；在一个项目里修好的问题，别的项目也用不上。",
      "所以我把这些事一次定好：颜色、间距、字体、图标、组件，连报错该怎么说也写下来。新项目直接取用，从最接近的整页开始改。",
      "名字就是用法。笔，是每页只出现一次的手写标题。尺，是那条 1px 的细线，负责其余的一切。",
    ],
    decisions: [
      {
        id: "decision-line",
        title: "别人加阴影的地方，我画一条线",
        conflict:
          "卡片、菜单和弹窗要和页面分得开。常见做法是加阴影，可是阴影在深色背景上会变淡，打印出来就没了。",
        chosen:
          "每一层都用同一条 1px 的线画出来，鼠标移上去，线会变深。整套系统没有阴影，也没有渐变。",
        gaveUp:
          "放弃了让东西显得重要的捷径。没有阴影可用，就得靠间距，所以全部间距都落在一把尺上：4、8、12、16、24。",
        evidence:
          "组件的边线和背景的对比度在深浅两种模式下都不低于 3:1。高对比模式和打印时，这条线照样看得清。",
      },
      {
        id: "decision-no-hue",
        title: "深色模式里一点颜色都没有",
        conflict:
          "让颜色表达意思很省事：绿色是已付款，红色是逾期。可是红绿分不清的人看不出来，黑白打印也看不出来。",
        chosen:
          "浅色模式只有一种蓝，留给最要紧的那件事。到了深色模式，连这点蓝也拿掉。逾期的订单要写出「逾期」，选中的标签要有形状，图表的线要在末端标出名字。唯一的例外是报错和删除用的红色，旁边一定有图标或文字。",
        gaveUp:
          "放弃了图表里的第四条线。这套系统的图表只用三种灰，第四组数据要么并进「其他」，要么另画一张图。",
        evidence:
          "按灰色来设计以后，浅色模式也更清楚了。第二、第三组柱子在两种模式下都有斜线，复印出来还是看得懂。",
      },
      {
        id: "decision-tab-words",
        title: "标签栏的规矩，我自己推翻了",
        conflict:
          "第一版只有当前标签显示文字，其余只有图标。用鼠标时很整洁，悬停就有提示。触屏没有悬停，图标的意思只能靠猜。",
        chosen:
          "触屏上每个标签都显示文字，一行放不下就换行。用鼠标时仍然保留短的版本。",
        gaveUp: "放弃了手机上整齐的单行，也放弃了所有设备共用一条规则的简单。",
        evidence:
          "标签最多五个，名字只用一个词，所以在 375px 宽的手机上换行以后依然很短。方向键切换的方式没有变。",
      },
    ],
    watchFor:
      "先选阴影和只用颜色，再切到深色：卡片陷进背景，三张订单看起来一模一样。换回线条和文字，又都分得清了。",
    built: {
      body: [
        "一个组件有好几种做法时，就用真实的文案全部画出来，深浅色各一版，我从里面留一个。筛选器画了七版。标题字体和正文字体各试了八款，最后标题用 Shantell Sans，要读要按的地方都用 Lexend。",
        "每个组件只有一份源文件，页面、说明和目录都从这里生成。颜色和间距是变量，改一处，处处跟着变。",
        "全部规则还浓缩成一页，AI 动手之前先读它。Claude Code 靠这一页就能按这个风格做事，不用我每次重讲。",
      ],
      tested: [
        "示例产品：我让 Claude 只用已经发布的文件，搭出 Pinwall，从注册到设置共 14 个相连的页面。过程中暴露出系统的十个问题，每个都修好并补了测试。",
        "每个组件：脚本在深浅两种模式下打开，测对比度、触控大小、读屏软件念出的名字和横向滚动。",
        "做好的页面：另有一个检查工具，在深浅色、手机和桌面宽度下打开页面，逐条过 23 条规则。",
        "测试本身：比较复杂的部分，会故意把代码改坏，看测试发不发现。",
      ],
      states: [],
    },
    outcome: {
      body: [
        "这个网站用的就是这套系统。Resume Autofill 的浏览器扩展和手机应用，共用一套从这里改编的界面。",
        "最严的几条规矩，后来最有用。每条都拿走一个省事的答案，剩下的就得把间距排好、把话说清楚、把图画明白。",
      ],
      limits: [],
      next: "请依赖读屏软件的人实际用一遍，再到 Safari 和真手机上测试。",
    },
  },
};
