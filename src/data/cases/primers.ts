import type { CaseRecord } from "@/lib/cases/schema";

export const primersCase: CaseRecord = {
  slug: "primers",
  status: "listed",
  featuredOrder: 4,
  roleTracks: ["product", "interaction", "design-eng"],
  workSummary: {
    order: 4,
    tags: ["flag"],
    year: "2026",
    dur: "Nov – Dec",
    durZh: "11 – 12 月",
    problem: {
      en: "Some everyday knowledge can't be seen, and can't be practised safely",
      zh: "有些日常知识看不见，也没法安全地练",
    },
    changed: {
      en: "21 short 3D lessons where you do it, and see what happens",
      zh: "21 节 3D 小课，自己动手，马上看到结果",
    },
  },
  reviewMeta: {
    reviewedAt: "2026-12-15",
    nextReviewAt: "2027-03-15",
    auditNote: "Lessons, claims and unit tests counted in the project's repository on 2026-12-15.",
  },
  cover: {
    src: "/projects/primers/01-ball.jpg",
    width: 1200,
    height: 675,
    fit: "cover",
    alt: {
      en: "The view from a driver's seat: a ball has rolled onto the road just ahead, and the needle is at 60",
      zh: "坐在驾驶座上往前看：一个球滚到车前的路上，指针停在 60",
    },
  },
  links: [],
  media: {
    label: "From the lessons",
    labelZh: "课里的样子",
    blurb: "All of these are taken from lessons as they run.",
    blurbZh: "以下画面都截自运行中的小课。",
    images: [
      {
        src: "/projects/primers/02-three-runs.jpg",
        width: 1280,
        height: 533,
        alt: "Three runs at 60 km/h drawn on the road from above: 37.7 metres without the phone, 71 metres after a 2-second glance, 114.4 metres after 4.6 seconds",
        altZh: "从上往下看，三趟 60 公里画在路上：没看手机 37.7 米，低头 2 秒 71 米，低头 4.6 秒 114.4 米",
        caption: "Stopping at 60 km/h: no phone, a 2-second glance, and 4.6 seconds.",
        captionZh: "60 公里的三趟：没看手机、低头 2 秒、低头 4.6 秒。",
      },
      {
        src: "/projects/primers/03-phone.jpg",
        width: 1120,
        height: 700,
        alt: "The driver's view while texting: hands, a phone with chat bubbles and the steering wheel, with no road in sight",
        altZh: "低头看手机时的画面：手、聊天中的手机和方向盘，完全看不到路",
        caption: "What you see while you look down. The car keeps moving.",
        captionZh: "低头时看到的画面，车还在往前走。",
      },
      {
        src: "/projects/primers/04-four-lessons.jpg",
        width: 1296,
        height: 816,
        alt: "Four lessons: the ground a truck driver can't see, a rice cooker cut open, a phone screen taken apart in layers, and chest compressions on a station platform",
        altZh: "四节课：大车司机看不见的地面、切开的电饭煲、一层层拆开的手机屏幕、站台上的胸外按压",
        caption: "Four other lessons: a truck's blind spots, a rice cooker, a touchscreen and CPR.",
        captionZh: "另外四节课：大车盲区、电饭煲、触摸屏和心肺复苏。",
      },
    ],
  },
  interactiveDemo: {
    id: "primers-stopping",
    placement: "after-summary",
    eyebrow: { en: "A real lesson", zh: "真的一节课" },
    title: { en: "Brake when the ball rolls out", zh: "球滚出来就踩刹车" },
    prompt: {
      en: "One whole lesson from Primers. Drive at 30, then at 60, then look down at your phone.",
      zh: "这是 Primers 里完整的一节课。先开 30 公里，再开 60 公里，然后低头看一眼手机。",
    },
    takeaway: {
      en: "Twice the speed takes four times the braking distance, and a glance at the phone adds its own stretch of road.",
      zh: "车速快一倍，制动距离变成四倍；低头看手机，又多出一整段路。",
    },
  },
  designDecisions: [
    {
      id: "only-the-unseen",
      decisionTitle: {
        en: "Only teach what people can't see or can't practise",
        zh: "只教看不见、练不了的事",
      },
      humanTension: {
        en: "Cooking was the easy topic to continue, and most people already know how to cook.",
        zh: "做饭最容易接着做下去，可是大多数人本来就会做饭。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Keep adding recipes", zh: "继续加菜谱" },
          flaw: {
            en: "The kitchen was already built, and the steps taught people little they didn't know.",
            zh: "厨房是现成的，但步骤讲得再细，多数人也学不到新东西。",
          },
        },
        {
          option: { en: "Pick the most exciting topics", zh: "挑最好玩的题目" },
          flaw: {
            en: "A lesson on sailing is fun and changes nothing about the next day.",
            zh: "帆船课很好玩，学完以后，第二天的生活没有变化。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Five tests for every topic, from “you can't see it” to “every piece of advice has a source”.",
        zh: "每个题目过五条，从「看不见或练不了」到「每条建议有来源」。",
      },
      residualCostOrRisk: {
        en: "Good topics get dropped, and finding the next one takes longer.",
        zh: "有些好题目只能放下，找下一个也更花时间。",
      },
    },
    {
      id: "simple-never-wrong",
      decisionTitle: {
        en: "Simplify the model, and say where",
        zh: "模型可以简化，简化了哪里要写出来",
      },
      humanTension: {
        en: "A simple model is easy to follow. People will also believe whatever it shows them.",
        zh: "模型越简单越好懂，可是画面演什么，人就会信什么。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Simulate everything accurately", zh: "把一切都模拟准确" },
          flaw: {
            en: "Each lesson would turn into a research project.",
            zh: "每一节课都会变成一个研究项目。",
          },
        },
        {
          option: { en: "Simplify and leave it unsaid", zh: "简化了，但不说" },
          flaw: {
            en: "People would take an example number for a fact.",
            zh: "大家会把示意的数字当成事实。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Example values are named on the page, and a claim without a source stays out.",
        zh: "哪些是示意值写在页面上，没有来源的说法不进课。",
      },
      residualCostOrRisk: {
        en: "Checking sources comes before any building, so each lesson starts slowly.",
        zh: "先核对来源，再动手做，每节课开头都慢。",
      },
    },
    {
      id: "guide-then-alone",
      decisionTitle: {
        en: "Guide people first, then let them get it wrong",
        zh: "先跟着做，再放手让人做错",
      },
      humanTension: {
        en: "Instructions are easy to follow and easy to forget. An emergency without help is just confusing.",
        zh: "照着说明做，很顺，也很快就忘。一上来就放手，又只会慌。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Only guide, step by step", zh: "只有一步步带着做" },
          flaw: {
            en: "People never have to decide anything themselves.",
            zh: "从头到尾都不用自己做决定。",
          },
        },
        {
          option: { en: "Block every wrong choice", zh: "不让人选错" },
          flaw: {
            en: "Then nobody sees why the choice is wrong.",
            zh: "那样就看不到选错为什么不行。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Two ways through each lesson, and a way back from every wrong choice.",
        zh: "每节课两种学法，选错了可以退回去重选。",
      },
      residualCostOrRisk: {
        en: "Wrong choices need their own pictures, words and checks.",
        zh: "每一种错法，都要另外做画面、文字和检查。",
      },
    },
  ],
  card: {
    en: {
      kicker: "3D lessons · Everyday knowledge",
      title: "Primers",
      sub: "Short 3D lessons on things you can't see or safely practise.",
      role: "Solo · Topics, rules and review",
      date: "2026 · November to December",
      m1: "21 lessons in five subjects",
      m2: "230 claims with their sources",
      m3: "Guided first, then on your own",
    },
    zh: {
      kicker: "3D 小课 · 日常知识",
      title: "Primers",
      sub: "把日常里看不见、练不了的事，做成能动手的 3D 小课。刹车距离、大车盲区、电饭煲，都能自己试一遍。",
      role: "独立项目 · 选题、定规矩、验收",
      date: "2026 · 11 – 12 月",
      m1: "21 节小课，五个主题",
      m2: "230 条说法，条条有出处",
      m3: "先跟着做，再自己做",
    },
  },
  narrative: {
    en: {
      hero: {
        title: "Lessons for what you can't see, or can't safely practise.",
        sub: "21 short 3D lessons about traffic, emergencies, appliances, hardware and cooking.",
      },
      roleVal: "Solo. I choose the topics, set the rules and review; Claude Code and Antigravity write the code and run the tests",
      timeVal: "2026 · November to December",
      teamVal: "Solo project",
      toolsVal: "three.js · GSAP · Blender · Node tests · Claude Code · Antigravity",
      ch: {
        label: "Challenge",
        title: "Most people can already cook.",
        p: "The first lesson taught a dish most people can make. The useful topics turned out to be the ones nobody can look inside or safely try.",
      },
      re: {
        label: "How it is checked",
        title: "Sources first, then tests, then a script that only reads the screen.",
        m1: { t: "Sources", b: "20 lessons list where their claims come from: 230 claims in all." },
        m2: { t: "Unit tests", b: "603 tests, all passed on 15 December 2026." },
        m3: { t: "Reading the screen", b: "A script that only does what the text says found four problems in the fire lesson. All four were fixed." },
      },
      sy: {
        label: "Core decisions",
        title: "The right topics, honest models, room for mistakes.",
        p: "Every topic passes five tests. Simplified parts are named on the page. People are guided once, then try alone and can go back.",
      },
      id: {
        label: "Choosing",
        p: "Topics that fail one of the five tests are dropped, with the reason written down.",
      },
      pr: {
        label: "Building",
        p: "All lessons share one engine for the camera, dragging, steps, hints and results. A new lesson brings its scene, its rules and its sources.",
      },
      te: {
        label: "Testing",
        p: "A shared set of browser checks runs on any lesson, and 11 lessons add checks of their own.",
      },
      ou: {
        label: "Outcome",
        p: "21 lessons in five subjects, on a phone or a computer.",
        m1: { v: "21", label: "lessons" },
        m2: { v: "230", label: "claims with sources" },
        m3: { v: "603", label: "unit tests" },
      },
      rf: {
        label: "Reflection",
        p: "Five short tests decided more than any later design work, because they ran before anything was built.",
      },
    },
    zh: {
      hero: {
        title: "看不见、练不了的事，做成能动手的小课。",
        sub: "21 节 3D 小课，讲交通、避险急救、家电、硬件和做饭。",
      },
      roleVal: "独立项目。选题和规矩由我定，成果由我验收；Claude Code 和 Antigravity 写代码、跑测试",
      timeVal: "2026 年 11 – 12 月",
      teamVal: "独立项目",
      toolsVal: "three.js · GSAP · Blender · Node 测试 · Claude Code · Antigravity",
      ch: {
        label: "问题",
        title: "做饭，大多数人本来就会。",
        p: "第一节课教的是一道家常菜。做完才发现，真正值得做的，是看不到里面、也没法安全试一次的事。",
      },
      re: {
        label: "怎么检查",
        title: "先查来源，再跑测试，最后让脚本只照屏幕上的字做。",
        m1: { t: "来源", b: "20 节课列出依据，一共 230 条说法。" },
        m2: { t: "单元测试", b: "603 项，2026 年 12 月 15 日全部通过。" },
        m3: { t: "照着屏幕做", b: "只看文字做事的脚本，在火灾那课找出四处问题，都修好了。" },
      },
      sy: {
        label: "核心取舍",
        title: "选对题目，模型诚实，允许做错。",
        p: "每个题目过五条。简化了哪里写在页面上。先带着做一遍，再自己做，选错可以退回去。",
      },
      id: {
        label: "怎么选",
        p: "五条里有一条过不了，就放下这个题目，并写清楚原因。",
      },
      pr: {
        label: "怎么做",
        p: "镜头、拖动、步骤、提示和结果，所有小课共用一套引擎。新的一课只带自己的场景、规则和来源。",
      },
      te: {
        label: "测试",
        p: "一套通用的浏览器检查，每节课都能跑；另外 11 节课有自己的检查。",
      },
      ou: {
        label: "结果",
        p: "五个主题，21 节小课，手机和电脑都能打开。",
        m1: { v: "21", label: "节小课" },
        m2: { v: "230", label: "条有出处的说法" },
        m3: { v: "603", label: "项单元测试" },
      },
      rf: {
        label: "反思",
        p: "动手之前的那五条，比后面的设计管用得多。",
      },
    },
  },
};
