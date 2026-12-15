import type { CaseRecord } from "@/lib/cases/schema";

export const goingStraightCase: CaseRecord = {
  slug: "going-straight",
  status: "listed",
  featuredOrder: 3,
  roleTracks: ["product", "interaction", "design-eng"],
  workSummary: {
    order: 3,
    tags: ["flag"],
    year: "2026",
    dur: "Dec",
    durZh: "12 月",
    problem: {
      en: "A long story left players with nothing to do but press next",
      zh: "故事太长，玩家只能一直按下一句",
    },
    changed: {
      en: "70 parts where a long talk always comes with something to do",
      zh: "70 段剧情，长对白里总有事可做",
    },
  },
  reviewMeta: {
    reviewedAt: "2026-12-15",
    nextReviewAt: "2027-03-15",
    auditNote: "Counts and checks verified against the game's repository and wiki at 2026-12-14.",
  },
  cover: {
    src: "/projects/going-straight/01-sky.jpg",
    width: 900,
    height: 506,
    fit: "cover",
    alt: {
      en: "Pixel art: two people in free fall above the clouds, with parachutes opening around them",
      zh: "像素画面：两个人在云层上方往下落，周围的降落伞已经打开",
    },
  },
  links: [],
  media: {
    label: "From the game",
    labelZh: "游戏里的样子",
    blurb: "Screens taken from the running game. Art by LimeZu.",
    blurbZh: "以下画面都截自运行中的游戏。美术素材来自 LimeZu。",
    images: [
      {
        src: "/projects/going-straight/02-dialogue.jpg",
        width: 960,
        height: 544,
        alt: "The square outside a train station. The hero says in a dialogue box: So be it. Now that I'm back, let me leave the dark behind and walk in the light again!",
        altZh: "火车站外的广场，主角在对话框里说：也罢！既然回来了，那就让我远离黑暗，重归光明吧！",
        caption: "The opening. The hero has just stepped off the train.",
        captionZh: "开场，主角刚下火车。",
      },
      {
        src: "/projects/going-straight/03-small-games.jpg",
        width: 1296,
        height: 616,
        alt: "Four small games: following footprints through a dark vault, steering a boat between logs, guarding a player on a basketball court, and a fight beside a round dinner table",
        altZh: "四个小玩法：在暗室里跟着脚印走，开快艇躲开浮木，在篮球场上防守，在圆桌旁打斗",
        caption: "Four of the small games: footprints, a boat, basketball and a fight.",
        captionZh: "四个小玩法：认脚印、开快艇、打篮球、打斗。",
      },
      {
        src: "/projects/going-straight/04-day-and-night.jpg",
        width: 960,
        height: 490,
        alt: "One house split down the middle: the living room in daylight on the left, the kitchen at night on the right, lit only by its lamps",
        altZh: "同一栋房子从中间分开：左边是白天的客厅，右边是晚上的厨房，只有灯旁边是亮的",
        caption: "One house by day and by night.",
        captionZh: "同一栋房子的白天和晚上。",
      },
    ],
    video: {
      src: "/projects/going-straight/05-play.mp4",
      poster: "/projects/going-straight/05-play-poster.jpg",
      caption: "Recorded in the game, 25 seconds, no sound.",
      captionZh: "在游戏里录制，25 秒，没有声音。",
    },
  },
  designDecisions: [
    {
      id: "keep-every-line",
      decisionTitle: {
        en: "Keep every line of dialogue, and break it up with things to do",
        zh: "台词一句不删，用动作把长对白拆开",
      },
      humanTension: {
        en: "People want the whole story, and they also want to play. 590 lines in a row gave them only the first.",
        zh: "玩家想看完整的故事，也想动手玩。590 句连着读，只照顾到前一半。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Cut the dialogue down", zh: "删减台词" },
          flaw: {
            en: "The pace improves at once, and the characters go with the lines.",
            zh: "节奏马上变好，人物也跟着台词一起没了。",
          },
        },
        {
          option: { en: "Let people hold a key to fast-forward", zh: "让玩家按住一个键快进" },
          flaw: {
            en: "The game has that key. On a first play it only means skipping the story.",
            zh: "游戏里有这个键。可是第一次玩就快进，等于跳过故事。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Walk, find someone, ask or act between lines, with captions that keep talking while you move.",
        zh: "句子之间安排走动、找人、追问和动手，走路时字幕继续说话。",
      },
      residualCostOrRisk: {
        en: "Every scene needs its own places, people and test route.",
        zh: "每一场戏都要另外安排位置、人物和测试路线。",
      },
    },
    {
      id: "one-key",
      decisionTitle: {
        en: "Build most small games on one key and vary the timing",
        zh: "大多数小玩法只用一个键，靠时机变花样",
      },
      humanTension: {
        en: "A new game in most parts is fun, and a new set of controls in every part is homework.",
        zh: "常常有新玩法很有意思，每段都有新按键就成了功课。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Give each small game its own controls", zh: "每个小玩法配自己的按键" },
          flaw: {
            en: "Each part would open with a lesson, for a game that lasts a minute or two.",
            zh: "每段都要先教一遍，玩法本身却很短。",
          },
        },
        {
          option: { en: "Leave the small games out", zh: "不做小玩法" },
          flaw: {
            en: "The story has a parachute jump and a boat chase. Reading about them would waste both.",
            zh: "故事里有跳伞，也有快艇追逐，只用文字交代就浪费了。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Most of them use J. The moment, the length and the rhythm change.",
        zh: "大多用 J 键，变的是时机、长短和节奏。",
      },
      residualCostOrRisk: {
        en: "The timing has to feel different each time, or the games blur together.",
        zh: "时机每次都得不一样，不然玩起来会像同一个游戏。",
      },
    },
    {
      id: "losing-is-cheap",
      decisionTitle: {
        en: "Make losing cost a little, and never repeat a lesson",
        zh: "输的代价要小，教过的不再教",
      },
      humanTension: {
        en: "A fight should be hard enough to lose, and losing it should not cost ten minutes of story.",
        zh: "打斗要难到有可能输，输了却不该赔上一大段剧情。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Go back to the start of the part", zh: "退回这一段的开头" },
          flaw: {
            en: "People would hear the same talk again before they get another try.",
            zh: "再试一次之前，得把同样的话再听一遍。",
          },
        },
        {
          option: { en: "Make fights impossible to lose", zh: "让打斗不会输" },
          flaw: {
            en: "Then the dodge key has no reason to exist.",
            zh: "那样闪避键就没有存在的理由了。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Start the same fight again at once, with an old wound that gets slightly worse.",
        zh: "马上重打同一架，旧伤加重一点。",
      },
      residualCostOrRisk: {
        en: "Less tension, because little can be lost.",
        zh: "输不掉什么，紧张感也就少一些。",
      },
    },
  ],
  card: {
    en: {
      kicker: "Pixel game · Story and action",
      title: "Going Straight",
      sub: "A top assassin quits and comes back as a teacher. Story game, 70 parts.",
      role: "Solo · Direction, design decisions and review",
      date: "2026 · December",
      m1: "70 parts, Chinese and English",
      m2: "Small games built on one key",
      m3: "996 automated checks",
    },
    zh: {
      kicker: "像素游戏 · 剧情与动作",
      title: "金盆洗手",
      sub: "顶尖杀手不干了，回来当老师。70 段剧情，长对白拆成走动、追问和动手，中文和英文都能玩到结局。",
      role: "独立项目 · 定方向、做取舍、验收",
      date: "2026 · 12 月",
      m1: "70 段剧情，中英双语",
      m2: "小玩法大多只用一个键",
      m3: "996 项自动测试",
    },
  },
  narrative: {
    en: {
      hero: {
        title: "Giving players something to do while a long story talks.",
        sub: "A top-down pixel game in 70 parts, in Chinese and English.",
      },
      roleVal: "Solo. I set the direction, make the design decisions and review; Claude Code writes the code and runs the tests",
      timeVal: "2026 · December",
      teamVal: "Solo project",
      toolsVal: "JavaScript · Canvas · Web Audio · Automated playthroughs in Chrome · Claude Code",
      ch: {
        label: "Challenge",
        title: "590 lines in a row, and one key to press.",
        p: "The story comes from a novel, where people can talk for pages. In a game the player is holding the controls, and reading alone leaves them idle.",
      },
      re: {
        label: "How it is checked",
        title: "A bot that finishes the game, and 996 smaller checks.",
        m1: { t: "The whole story", b: "A bot plays all 70 parts to the ending, once in Chinese and once in English." },
        m2: { t: "Every set", b: "996 checks in 79 sets, run in real Chrome, all passed on 14 December 2026." },
        m3: { t: "Speed", b: "One second at 30, 60 and 165 Hz gives exactly 60 steps each." },
      },
      sy: {
        label: "Core decisions",
        title: "Every line kept, one key, cheap losses.",
        p: "Dialogue is broken up with walking, asking and small actions. Small games share one key and differ in timing. Losing sends you back to the same fight.",
      },
      id: {
        label: "Choosing",
        p: "Part 40 was the trial for breaking up dialogue. Once it held together, the other parts followed the same pattern.",
      },
      pr: {
        label: "Building",
        p: "One 15 MB file opens in a browser. It draws on a 960 × 544 canvas at a fixed 60 steps a second.",
      },
      te: {
        label: "Testing",
        p: "Every set runs in real Chrome, and the two full playthroughs run before anything is merged and pushed.",
      },
      ou: {
        label: "Outcome",
        p: "All 70 parts can be played to the ending in either language.",
        m1: { v: "70", label: "parts" },
        m2: { v: "590 → 17", label: "lines in a row, part 40" },
        m3: { v: "996", label: "automated checks" },
      },
      rf: {
        label: "Reflection",
        p: "When people have a lot to read, give them something to do every few lines. The rule works outside games too.",
      },
    },
    zh: {
      hero: {
        title: "故事说个不停的时候，让玩家手里有事做。",
        sub: "一个俯视角的像素游戏，70 段剧情，中英双语。",
      },
      roleVal: "独立项目。方向和取舍由我定，成果由我验收；Claude Code 写代码、跑测试",
      timeVal: "2026 年 12 月",
      teamVal: "独立项目",
      toolsVal: "JavaScript · Canvas · Web Audio · 在 Chrome 里自动通关 · Claude Code",
      ch: {
        label: "问题",
        title: "连着 590 句，只有一个键可按。",
        p: "故事来自小说，小说里的人可以连着聊好几页。放进游戏里，玩家只能读，手一直闲着。",
      },
      re: {
        label: "怎么检查",
        title: "一个能通关的机器人，加上 996 项小测试。",
        m1: { t: "整个故事", b: "机器人把 70 段打到结局，中文一遍，英文一遍。" },
        m2: { t: "各项测试", b: "79 套共 996 项，在真的 Chrome 里跑，2026 年 12 月 14 日全部通过。" },
        m3: { t: "速度", b: "30、60 和 165 Hz 各跑一秒，都正好是 60 步。" },
      },
      sy: {
        label: "核心取舍",
        title: "台词全留，一个键，输得起。",
        p: "长对白用走动、追问和小动作拆开。小玩法共用一个键，差别在时机。输了只重打这一架。",
      },
      id: {
        label: "怎么选",
        p: "拆对白先拿第 40 段试，走得通以后，其他段落照着做。",
      },
      pr: {
        label: "怎么做",
        p: "一个 15 MB 的文件，用浏览器打开就能玩。画面是 960 × 544 的画布，固定每秒 60 步。",
      },
      te: {
        label: "测试",
        p: "所有测试都在真的 Chrome 里跑，合并推送之前，机器人还要把中英文各通关一遍。",
      },
      ou: {
        label: "结果",
        p: "70 段都能玩到结局，中文和英文都可以。",
        m1: { v: "70", label: "段剧情" },
        m2: { v: "590 → 17", label: "句连读，第 40 段" },
        m3: { v: "996", label: "项自动测试" },
      },
      rf: {
        label: "反思",
        p: "要读的东西很多时，隔几句就给人一件事做。这条规矩在游戏以外也用得上。",
      },
    },
  },
};
