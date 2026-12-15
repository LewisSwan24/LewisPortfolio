/**
 * Going Straight, added 2026-12-15 from the game's repository, wiki and
 * commit log (sources are listed in src/data/cases/story/going-straight.ts).
 */
import type {
  CaseDepth,
  CaseInterviewPack,
  CaseInterviewPrompt,
  CaseInterviewScan,
  CaseSummary,
  ProofLocale,
} from "./types";

const SLUG = "going-straight" as const;
type Slug = typeof SLUG;

export const goingStraightSummary: Record<ProofLocale, Record<Slug, CaseSummary>> = {
  en: {
    [SLUG]: {
      challenge: "A long story left players with one thing to do: press the same key for the next line.",
      role: "Solo: direction, design decisions and review. Claude Code writes the code and runs the tests",
      methods: ["pacing dialogue", "one-key small games", "automated playthroughs", "bilingual text checks"],
      evidence: [
        "part 40 went from 590 lines in a row to at most 17 between two actions",
        "a bot finishes all 70 parts, once in Chinese and once in English",
        "996 checks in 79 sets, all passed in the last full run on 14 December 2026",
      ],
      outcome: "A pixel game in 70 parts that can be played to the ending in either language.",
      next: "Watch people who have never seen it play the first ten parts, and note where they stop reading.",
    },
  },
  zh: {
    [SLUG]: {
      challenge: "故事很长，玩家能做的只有一件事：按同一个键等下一句。",
      role: "独立项目：定方向、做取舍、验收。Claude Code 写代码、跑测试",
      methods: ["对白节奏", "单键小玩法", "自动通关测试", "双语文字检查"],
      evidence: [
        "第 40 段从连读 590 句，改成最多 17 句就动一次手",
        "机器人把 70 段打到结局，中文一遍，英文一遍",
        "79 套测试共 996 项，2026 年 12 月 14 日完整跑过，全部通过",
      ],
      outcome: "一个 70 段的像素游戏，中文和英文都能玩到结局。",
      next: "找没看过这个故事的人来玩前十段，记下他们在哪里停止阅读。",
    },
  },
};

export const goingStraightDepth: Record<ProofLocale, Record<Slug, CaseDepth>> = {
  en: {
    [SLUG]: {
      decisions: [
        {
          label: "Every line stays",
          choice: "Break long talks up with walking, finding someone, asking and small actions.",
          evidence: "In part 40, 590 lines in a row became at most 17 between two actions.",
          tradeoff: "Each scene needs its own places, people and test route.",
          impact: "The whole story is still there, and the player always has a reason to hold the controls.",
        },
        {
          label: "One key",
          choice: "Build most small games on J and change the moment, the length and the rhythm.",
          evidence: "The guide covers the small games of 50 parts, each in a single line.",
          tradeoff: "All the variety has to come from timing.",
          impact: "A new game can start without a lesson.",
        },
        {
          label: "Cheap losses",
          choice: "Restart the same fight at once and never teach a key twice.",
          evidence: "The scene after a fight is saved on its own, and progress is kept down to the line.",
          tradeoff: "There is less to lose, so there is less tension.",
          impact: "Trying again takes seconds.",
        },
      ],
      evidence: [
        {
          method: "Full playthrough",
          sample: "A bot, all 70 parts, in Chinese and in English",
          question: "Can the story be finished without an error or a dead end?",
          finding: "Yes, in both languages, in the last full run.",
          implication: "A change to one scene can't quietly block the ending.",
        },
        {
          method: "Screen text check",
          sample: "Every frame the bot draws in English",
          question: "Is any Chinese left on screen after switching language?",
          finding: "No Chinese character may appear, or the run fails.",
          implication: "The English version covers the whole game, signs and hints included.",
        },
        {
          method: "Speed check",
          sample: "Screens at 30, 60 and 165 Hz, one second each",
          question: "Does the game run at the same speed everywhere?",
          finding: "Each gives exactly 60 steps and keeps every key press.",
          implication: "The timing of a small game is the same on every screen.",
        },
      ],
      iterations: [
        {
          version: "7 December 2026",
          change: "The first 16 parts in one day, with saving and a switch between Chinese and English.",
          reason: "To see whether the story works as a game.",
          improvement: "Parts could be added one after another on the same base.",
        },
        {
          version: "12 to 13 December 2026",
          change: "Long dialogue broken up in part 40 first, then in parts 5 and 10 to 70.",
          reason: "Part 40 had 590 lines with nothing to do but press next.",
          improvement: "Reading and doing now take turns.",
        },
      ],
      limits: [
        {
          constraint: "The bot reacts instantly.",
          whyItMatters: "It shows that a part can be finished, and a person has to judge how it feels.",
          nextValidation: "Watch people who have never seen it play the first ten parts.",
        },
        {
          constraint: "It is played with a keyboard and mouse.",
          whyItMatters: "Timing games built on one key could suit a phone as well.",
          nextValidation: "Try one small game with a single large touch button.",
        },
      ],
      takeaway: "When people have a lot to read, give them something to do every few lines.",
    },
  },
  zh: {
    [SLUG]: {
      decisions: [
        {
          label: "台词全留",
          choice: "长对白用走动、找人、追问和小动作拆开。",
          evidence: "第 40 段连读的 590 句，改成最多 17 句就动一次手。",
          tradeoff: "每一场戏都要另外安排位置、人物和测试路线。",
          impact: "故事完整保留，玩家手里也一直有事做。",
        },
        {
          label: "一个键",
          choice: "大多数小玩法只用 J 键，变的是时机、长短和节奏。",
          evidence: "玩法说明列了 50 段的小玩法，每一样用一句话讲清楚。",
          tradeoff: "花样只能靠时机变出来。",
          impact: "换新玩法时，不用先上一课。",
        },
        {
          label: "输得起",
          choice: "输了马上重打同一架，学过的键不再教。",
          evidence: "打完以后的戏单独存档，进度精确到读到哪一句。",
          tradeoff: "输不掉什么，紧张感也少一些。",
          impact: "再试一次只要几秒。",
        },
      ],
      evidence: [
        {
          method: "完整通关",
          sample: "机器人，全部 70 段，中文和英文各一遍",
          question: "整个故事能不能走到结局，中途不报错、不卡死？",
          finding: "最近一次完整测试，两种语言都能。",
          implication: "改动一场戏，不会不知不觉堵住结局。",
        },
        {
          method: "画面文字检查",
          sample: "机器人用英文通关时画出来的每一帧",
          question: "切到英文以后，画面上还有没有中文？",
          finding: "只要出现一个汉字，测试就不通过。",
          implication: "英文版覆盖整个游戏，招牌和提示也在内。",
        },
        {
          method: "速度检查",
          sample: "30、60 和 165 Hz 的屏幕，各跑一秒",
          question: "在不同的屏幕上，游戏速度一样吗？",
          finding: "每一种都正好 60 步，按键一次不丢。",
          implication: "同一个小玩法，在哪块屏幕上时机都一样。",
        },
      ],
      iterations: [
        {
          version: "2026 年 12 月 7 日",
          change: "第一天做出前 16 段，带存档和中英切换。",
          reason: "先看这个故事做成游戏行不行。",
          improvement: "后面的段落可以在同一套基础上接着做。",
        },
        {
          version: "2026 年 12 月 12 日到 13 日",
          change: "先拆开第 40 段的长对白，再拆第 5 段和第 10 到 70 段。",
          reason: "第 40 段有 590 句连在一起，玩家只能按下一句。",
          improvement: "读和做，开始轮流来。",
        },
      ],
      limits: [
        {
          constraint: "机器人的反应是瞬间的。",
          whyItMatters: "它能证明打得通，手感得由人来判断。",
          nextValidation: "找没看过这个故事的人来玩前十段。",
        },
        {
          constraint: "目前用键盘和鼠标玩。",
          whyItMatters: "只靠一个键的玩法，也适合放到手机上。",
          nextValidation: "挑一个小玩法，换成一个大的触控按钮试试。",
        },
      ],
      takeaway: "要读的东西很多时，隔几句就给人一件事做。",
    },
  },
};

export const goingStraightScan: Record<ProofLocale, Record<Slug, CaseInterviewScan>> = {
  en: {
    [SLUG]: {
      proves: "I can find the moment where people have nothing to do, and fix it without cutting the content.",
      inspect: ["How 590 lines became 17.", "Why most small games share one key.", "What the bot checks before a merge."],
      questions: ["What did keeping every line cost?", "How do you test a 70-part story?"],
      bestFit: ["Games and interactive storytelling.", "Product teams with long flows or a lot to read."],
    },
  },
  zh: {
    [SLUG]: {
      proves: "我能找出用户没事可做的那一刻，不删内容也把它修好。",
      inspect: ["590 句怎么变成 17 句。", "小玩法为什么大多共用一个键。", "合并之前机器人检查什么。"],
      questions: ["台词一句不删，代价是什么？", "70 段的故事怎么测？"],
      bestFit: ["游戏和互动叙事。", "流程长、文字多的产品团队。"],
    },
  },
};

export const goingStraightPrompts: Record<Slug, CaseInterviewPrompt[]> = {
  [SLUG]: [
    {
      question: "How did 590 lines of reading become 17?",
      reason: "Tests how pacing was fixed without cutting content.",
      anchorId: "decision-timeline",
    },
    {
      question: "Why do most small games share one key?",
      reason: "Looks at how variety and learning cost were balanced.",
      anchorId: "decision-timeline",
    },
    {
      question: "How do you test a story with 70 parts?",
      reason: "Probes how the whole game is checked after each change.",
      anchorId: "iteration-gallery",
    },
  ],
};

export const goingStraightPack: Record<ProofLocale, Record<Slug, CaseInterviewPack>> = {
  en: {
    [SLUG]: {
      answers: [
        {
          id: "straight-dialogue",
          question: "How did you fix the pace without cutting lines?",
          answer:
            "I looked at what the player's hands were doing. In part 40 they only pressed next, 590 times. We put walking, finding people, asking and small actions between the lines, and let captions run while you walk. The longest stretch is now 17 lines, and 57 lines are optional.",
          evidenceHref: "/projects/going-straight#decision-timeline",
          boundary: "Part 40 was the trial. The other parts followed once it worked.",
        },
        {
          id: "straight-one-key",
          question: "Isn't one key too simple for so many small games?",
          answer:
            "One key can be pressed early, late, long, short or in rhythm. A parachute opens at a height, a boat's motor is held and let go, an interruption has to land the second someone speaks. People start playing at once because there is nothing new to learn.",
          evidenceHref: "/projects/going-straight#decision-timeline",
          boundary: "Walking and steering still use the direction keys.",
        },
        {
          id: "straight-testing",
          question: "How do you know the whole story still works after a change?",
          answer:
            "Before anything is merged and pushed, a bot plays all 70 parts to the ending in Chinese, then again in English, where any Chinese character on screen fails the run. Beside that there are 996 smaller checks in 79 sets.",
          evidenceHref: "/projects/going-straight#iteration-gallery",
          boundary: "The bot shows that it can be finished. How it feels is for people to judge.",
        },
      ],
      managerFollowUp: {
        id: "straight-manager-follow-up",
        question: "What does a game say about your product work?",
        answer:
          "Long forms, onboarding and help pages have the same problem: people read and wait. The game let me try one answer at full size, which is to keep the content and give people a small action every few lines.",
        evidenceHref: "/projects/going-straight#snapshot",
        boundary: "The story is adapted from a web novel, and the art is by LimeZu.",
      },
    },
  },
  zh: {
    [SLUG]: {
      answers: [
        {
          id: "straight-dialogue",
          question: "台词不删，节奏是怎么修好的？",
          answer:
            "我先看玩家的手在做什么。第 40 段里，他们只是按了 590 次下一句。于是在句子之间加进走动、找人、追问和小动作，走路时字幕继续说话。现在连读最多 17 句，另外有 57 句可以不问。",
          evidenceHref: "/projects/going-straight#decision-timeline",
          boundary: "先拿第 40 段试，走得通，其他段落才照着做。",
        },
        {
          id: "straight-one-key",
          question: "那么多小玩法只用一个键，会不会太简单？",
          answer:
            "同一个键可以按早、按晚、按长、按短，也可以跟着节奏按。跳伞看高度，快艇要按住再松手，抢话得在对方张嘴那一下。没有新按键要学，所以一上来就能玩。",
          evidenceHref: "/projects/going-straight#decision-timeline",
          boundary: "走路和转向还是用方向键。",
        },
        {
          id: "straight-testing",
          question: "改了一处，怎么知道整个故事还能走通？",
          answer:
            "合并推送之前，机器人用中文把 70 段打到结局，再用英文打一遍，英文画面上出现一个汉字就算不通过。另外还有 79 套、996 项小测试。",
          evidenceHref: "/projects/going-straight#iteration-gallery",
          boundary: "机器人能证明打得通，手感由人来判断。",
        },
      ],
      managerFollowUp: {
        id: "straight-manager-follow-up",
        question: "做游戏，跟做产品有什么关系？",
        answer:
          "长表单、新手引导和帮助文档都有同样的毛病：用户一直在读，一直在等。这个游戏让我把一种解法完整做了一遍，内容全部留下，隔几句就给人一个小动作。",
        evidenceHref: "/projects/going-straight#snapshot",
        boundary: "故事改编自一部网络小说，美术素材来自 LimeZu。",
      },
    },
  },
};
