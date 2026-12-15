/**
 * Primers, added 2026-12-15 from the project's repository and working notes
 * (sources are listed in src/data/cases/story/primers.ts).
 */
import type {
  CaseDepth,
  CaseInterviewPack,
  CaseInterviewPrompt,
  CaseInterviewScan,
  CaseSummary,
  ProofLocale,
} from "./types";

const SLUG = "primers" as const;
type Slug = typeof SLUG;

export const primersSummary: Record<ProofLocale, Record<Slug, CaseSummary>> = {
  en: {
    [SLUG]: {
      challenge: "Some everyday knowledge can't be seen, and can't be practised safely in real life.",
      role: "Solo: topics, rules and review. Claude Code and Antigravity write the code and run the tests",
      methods: ["topic tests", "checking sources", "guided and solo practice", "scripted playtests"],
      evidence: [
        "20 of the 21 lessons list their sources, 230 claims in all",
        "603 unit tests, all passed on 15 December 2026",
        "a script that only reads the screen found four problems in the fire lesson, all fixed",
      ],
      outcome: "21 short 3D lessons about traffic, emergencies, appliances, hardware and cooking.",
      next: "Sit three people down with a lesson, explain nothing, and write down where they get stuck.",
    },
  },
  zh: {
    [SLUG]: {
      challenge: "有些日常知识在现实里看不见，也没法安全地练。",
      role: "独立项目：选题、定规矩、验收。Claude Code 和 Antigravity 写代码、跑测试",
      methods: ["选题五条", "核对来源", "先跟着做再自己做", "脚本试玩"],
      evidence: [
        "21 节课里有 20 节列出依据，一共 230 条说法",
        "603 项单元测试，2026 年 12 月 15 日全部通过",
        "只看屏幕文字的脚本，在高层火灾那课找出四处问题，都修好了",
      ],
      outcome: "21 节 3D 小课，讲交通、避险急救、家电、硬件和做饭。",
      next: "找三个人来上一课，什么都不解释，记下他们卡在哪里。",
    },
  },
};

export const primersDepth: Record<ProofLocale, Record<Slug, CaseDepth>> = {
  en: {
    [SLUG]: {
      decisions: [
        {
          label: "Choose topics by a test",
          choice: "Keep only what people can't see or can't practise, and what changes a daily habit.",
          evidence: "Cooking stopped at two lessons. The other 19 cover four new subjects.",
          tradeoff: "Good topics, such as sailing, were dropped.",
          impact: "Each lesson has a reason to be 3D and a reason to be learned.",
        },
        {
          label: "Simple, never wrong",
          choice: "Name the example values on the page and leave out any claim without a source.",
          evidence: "230 claims across 20 lessons come with their sources.",
          tradeoff: "Checking comes before building, so each lesson starts slowly.",
          impact: "People can tell what is a fact and what is an illustration.",
        },
        {
          label: "Guide, then let go",
          choice: "Offer a guided run and a run alone, and let people go back after a wrong choice.",
          evidence: "Taking the lift in the earthquake lesson sends you back to choose again.",
          tradeoff: "Each wrong choice needs its own picture, words and way back.",
          impact: "People see why a choice is wrong, and then make the right one.",
        },
      ],
      evidence: [
        {
          method: "Fact check",
          sample: "230 claims in 20 lessons",
          question: "Does every claim on the page have a source?",
          finding: "Yes. Each lesson lists them at the end, with the date of the check.",
          implication: "A reader can follow any claim back to where it came from.",
        },
        {
          method: "Scripted playtest",
          sample: "The stopping lesson, on a phone-sized screen",
          question: "Is the text on screen enough to finish?",
          finding: "A script that only follows the text finished four runs in 49 seconds.",
          implication: "The instructions hold together without extra help.",
        },
        {
          method: "Scripted playtest",
          sample: "The high-rise fire lesson, on a phone and on a desktop",
          question: "Can someone get stuck, or do the opposite of what they meant?",
          finding: "Four problems. One tap meant for the door handle opened the hot door.",
          implication: "All four were fixed before the lesson went into the list.",
        },
      ],
      iterations: [
        {
          version: "30 November 2026",
          change: "The topic moved from cooking to things people can't see or can't practise.",
          reason: "After the first lesson it was clear that most people can already cook.",
          improvement: "Five tests now decide what becomes a lesson.",
        },
        {
          version: "4 to 14 December 2026",
          change: "The list grew to 21 lessons on one shared engine.",
          reason: "Camera, steps, hints and results are the same work in every lesson.",
          improvement: "A new lesson only brings its scene, its rules and its sources.",
        },
      ],
      limits: [
        {
          constraint: "A script follows the text and nothing else.",
          whyItMatters: "It finds dead ends. Whether a word is clear is for a person to say.",
          nextValidation: "Sit three people down with a lesson and explain nothing.",
        },
        {
          constraint: "The lessons are written in Chinese.",
          whyItMatters: "The stopping lesson shows that the same scene works in English.",
          nextValidation: "Translate the other traffic lessons next.",
        },
      ],
      takeaway: "Decide what is worth teaching before deciding how to teach it.",
    },
  },
  zh: {
    [SLUG]: {
      decisions: [
        {
          label: "用五条选题目",
          choice: "只留看不见或练不了、学完能改变日常习惯的题目。",
          evidence: "做饭停在两课，另外 19 课讲四个新主题。",
          tradeoff: "帆船这样的好题目也放下了。",
          impact: "每一课都说得出为什么要用 3D，为什么值得学。",
        },
        {
          label: "可以简单，不能说错",
          choice: "示意的数字写在页面上，没有来源的说法不进课。",
          evidence: "20 课里的 230 条说法都附来源。",
          tradeoff: "先核对再动手，每课开头都慢。",
          impact: "读的人分得清哪些是事实，哪些是示意。",
        },
        {
          label: "先带着做，再放手",
          choice: "可以跟着做，也可以自己做，选错了能退回去。",
          evidence: "地震那课选了电梯，会退回来重选。",
          tradeoff: "每一种错法，都要有自己的画面、文字和回头路。",
          impact: "先看到为什么不行，再选出对的做法。",
        },
      ],
      evidence: [
        {
          method: "核对事实",
          sample: "20 课，230 条说法",
          question: "页面上的说法是不是都有来源？",
          finding: "都有。每课最后列出来，并写明核对日期。",
          implication: "任何一条，都能顺着找回出处。",
        },
        {
          method: "脚本试玩",
          sample: "刹车那一课，手机大小的屏幕",
          question: "只看屏幕上的字，能不能做完？",
          finding: "只照文字做事的脚本，用 49 秒开完四趟。",
          implication: "不用旁人解释，说明也够用。",
        },
        {
          method: "脚本试玩",
          sample: "高层火灾那一课，手机和电脑各一遍",
          question: "会不会卡住，或者做出跟本意相反的事？",
          finding: "找出四处。其中一处，想摸门把手，却打开了发烫的门。",
          implication: "四处都修好以后，这一课才放进目录。",
        },
      ],
      iterations: [
        {
          version: "2026 年 11 月 30 日",
          change: "题目从做饭换成看不见、练不了的事。",
          reason: "第一课做完发现，做饭大多数人本来就会。",
          improvement: "从此由五条规矩决定什么值得做成一课。",
        },
        {
          version: "2026 年 12 月 4 日到 14 日",
          change: "在同一套引擎上，小课增加到 21 节。",
          reason: "镜头、步骤、提示和结果，每一课都一样。",
          improvement: "做新的一课，只要准备场景、规则和来源。",
        },
      ],
      limits: [
        {
          constraint: "脚本只会照着文字做。",
          whyItMatters: "死胡同找得出来，一个词好不好懂，要由人来说。",
          nextValidation: "找三个人来上一课，什么都不解释。",
        },
        {
          constraint: "小课目前用中文写。",
          whyItMatters: "刹车那一课说明，同一个场景换成英文也能用。",
          nextValidation: "接着翻译其他几节交通课。",
        },
      ],
      takeaway: "先想清楚什么值得教，再想怎么教。",
    },
  },
};

export const primersScan: Record<ProofLocale, Record<Slug, CaseInterviewScan>> = {
  en: {
    [SLUG]: {
      proves: "I can turn a vague idea into a test for what to build, and drop my own work when it fails.",
      inspect: ["Why cooking stopped at two lessons.", "How a simple model says what it leaves out.", "What happens after a wrong choice."],
      questions: ["What did you turn down, and why?", "How do you know a claim is right?"],
      bestFit: ["Education and training products.", "Teams that have to explain something complex or risky."],
    },
  },
  zh: {
    [SLUG]: {
      proves: "我能把模糊的想法变成一套选题标准，自己做过的东西过不了关，也会放下。",
      inspect: ["做饭为什么停在两课。", "简单的模型怎么交代省略了什么。", "选错以后会发生什么。"],
      questions: ["你拒绝过哪些题目，为什么？", "怎么知道一条说法是对的？"],
      bestFit: ["教育和培训产品。", "需要把复杂或有风险的事讲清楚的团队。"],
    },
  },
};

export const primersPrompts: Record<Slug, CaseInterviewPrompt[]> = {
  [SLUG]: [
    {
      question: "Why did you stop making cooking lessons?",
      reason: "Tests whether the topic choice was a decision or a habit.",
      anchorId: "decision-timeline",
    },
    {
      question: "How simple can a model be before it teaches something false?",
      reason: "Looks at how accuracy and effort were balanced.",
      anchorId: "decision-timeline",
    },
    {
      question: "What did the scripted playtests find?",
      reason: "Probes how the lessons are checked beyond unit tests.",
      anchorId: "iteration-gallery",
    },
  ],
};

export const primersPack: Record<ProofLocale, Record<Slug, CaseInterviewPack>> = {
  en: {
    [SLUG]: {
      answers: [
        {
          id: "primers-topics",
          question: "Why did you drop the topic you started with?",
          answer:
            "I finished a cooking lesson and saw that most people already knew the content. So I wrote five tests: can't be seen or practised, needs 3D, never wrong, changes a habit, has a source. Cooking stopped at two lessons, and the next 19 went to traffic, emergencies, appliances and hardware.",
          evidenceHref: "/projects/primers#decision-timeline",
          boundary: "The kitchen scene stayed useful. The shared engine grew out of it.",
        },
        {
          id: "primers-accuracy",
          question: "How do you keep a simple 3D model from teaching something wrong?",
          answer:
            "Facts are checked before anything is drawn, and a claim without a source stays out. The page then says which numbers are examples. In the stopping lesson that covers the braking force, the dry road and the length of the glance.",
          evidenceHref: "/projects/primers#decision-timeline",
          boundary: "The stopping lesson uses UK and US sources, and says so.",
        },
        {
          id: "primers-playtest",
          question: "What can a script learn by playing a lesson?",
          answer:
            "Whether the words on screen are enough. It does only what the text says, so it walks into every dead end a careful reader would. In the fire lesson it tapped the door handle to feel the heat, and the hot door opened. We fixed that and three other problems.",
          evidenceHref: "/projects/primers#iteration-gallery",
          boundary: "Whether the words are clear is for people to judge, which is the next step.",
        },
      ],
      managerFollowUp: {
        id: "primers-manager-follow-up",
        question: "What would you bring from this to a product team?",
        answer:
          "Short tests that run before the work starts. Five lines told me which lessons to build and which to drop, while an idea was still one sentence. A product team can do the same with a feature list.",
        evidenceHref: "/projects/primers#snapshot",
        boundary: "Claude Code and Antigravity wrote the code. The topics, the rules and the final check are mine.",
      },
    },
  },
  zh: {
    [SLUG]: {
      answers: [
        {
          id: "primers-topics",
          question: "为什么放下一开始的题目？",
          answer:
            "做完一节做饭的课，我发现大多数人本来就会。于是写了五条：看不见或练不了，非用 3D 不可，不能说错，能改变习惯，有来源。做饭停在两课，后面 19 课讲交通、避险急救、家电和硬件。",
          evidenceHref: "/projects/primers#decision-timeline",
          boundary: "厨房那套场景没有白做，共用的引擎就是从那里长出来的。",
        },
        {
          id: "primers-accuracy",
          question: "模型这么简单，怎么保证不教错？",
          answer:
            "先核对事实，再开始画，没有来源的说法不进课。哪些数字是示意，页面上会写明。刹车那课就写了：刹车多狠、路面是干的、低头多久，都是示意。",
          evidenceHref: "/projects/primers#decision-timeline",
          boundary: "刹车那一课用的是英国和美国的材料，页面上也写明了。",
        },
        {
          id: "primers-playtest",
          question: "让脚本来上课，能发现什么？",
          answer:
            "能看出屏幕上的字够不够用。脚本只照文字做事，认真的读者会走进的死胡同，脚本也会走进去。火灾那课，脚本想摸门把手试温度，结果把发烫的门打开了。这一处和另外三处，都修好了。",
          evidenceHref: "/projects/primers#iteration-gallery",
          boundary: "文字好不好懂，要由人来判断，这就是下一步。",
        },
      ],
      managerFollowUp: {
        id: "primers-manager-follow-up",
        question: "这个项目的经验，能怎么用到产品团队？",
        answer:
          "在动手之前先过几条短标准。想法还只有一句话的时候，五条规矩就告诉我哪些值得做、哪些该放下。功能清单也可以这样过一遍。",
        evidenceHref: "/projects/primers#snapshot",
        boundary: "代码由 Claude Code 和 Antigravity 写，选题、规矩和最后的验收是我的。",
      },
    },
  },
};
