import type { CaseStory } from "./types";

/**
 * Sources: the game's repository and wiki as of 2026-12-14 (How it's made,
 * Fights and small games, How to play, Music, Tests) and its commit log:
 * 59b9630 (part 40, 590 lines), 6828c93, 116c558 (fixed 60 steps), 9336a03 (last full test run).
 */
export const goingStraightStory: CaseStory = {
  en: {
    problem:
      "The story is long, and a long story in a game often means pressing one key to reach the next line, again and again.",
    roleLine:
      "Solo. I set the direction, make the design decisions and review the result. Claude Code writes the code and runs the tests.",
    result:
      "A pixel game in 70 parts, playable to the ending in Chinese and English. The longest stretch of reading in part 40 went from 590 lines to 17.",
    problemBody: [
      "The best assassin in the business quits, comes home and becomes a university teacher. His old life keeps turning up at the school gate. The story is adapted from a web novel, and I made it into a top-down pixel game in 70 parts.",
      "A novel can let its characters talk for pages. A game can't, because the player is holding the controls. In an earlier version, part 40 ran for 590 lines in which the only thing to do was press next.",
      "So for every scene I asked one question: while these people are talking, what are the player's hands doing?",
    ],
    decisions: [
      {
        id: "decision-dialogue",
        title: "Keep every line, and let people walk through it",
        conflict:
          "Cutting the dialogue would fix the pace and lose the characters. Leaving it alone meant minutes of reading without touching anything.",
        chosen:
          "Long talks are broken up with walking, finding someone, asking a question or a small action. People keep talking in captions while you walk, so moving never stops the story.",
        gaveUp:
          "The quick way to build a scene. Each one now needs places to stand, people to find and a route the test bot can follow.",
        evidence:
          "Part 40 was the trial. Its 590 lines in a row became at most 17 between two actions, and 57 of them turned into questions you can skip. Parts 5 and 10 to 70 then got the same treatment.",
      },
      {
        id: "decision-one-key",
        title: "One key for most of the small games",
        conflict:
          "Most of the later parts have a small game of their own. If each came with its own controls, every part would start with a lesson.",
        chosen:
          "That key is J. What changes is the moment, the length and the rhythm: open a parachute at the green line, hold to push a boat's motor and let go before it overheats, or cut in the second someone opens their mouth.",
        gaveUp:
          "Controls made to fit each scene. Timing has to do that work, so the timing has to be different every time.",
        evidence:
          "The guide lists the small games of 50 parts. Each one is explained in a single line.",
      },
      {
        id: "decision-losing",
        title: "Losing sends you back to the fight, and nowhere else",
        conflict:
          "A fight has to be possible to lose. Sitting through the same talk and the same lesson again only punishes people for trying.",
        chosen:
          "You start the fight again at once, and an old wound gets a little worse. Keys you have learned are not explained twice. The scene after a fight is saved on its own, so coming back later doesn't mean winning it again.",
        gaveUp: "The tension of having a lot to lose.",
        evidence:
          "The game saves by itself, down to the line you were on. Tests leave in the middle of a scene and check that coming back lands in the same place.",
      },
    ],
    watchFor:
      "Twenty-five seconds from five parts: the opening, footprints to follow, a parachute jump, a boat chase and a fight. Walking and steering use WASD, and J does the rest of the small games here.",
    built: {
      body: [
        "The whole game is one file of about 15 MB that opens in a browser, with nothing to install. The pictures, the fonts, the music and both languages are inside it, and F2 switches language in the middle of a scene.",
        "It moves at a fixed 60 steps a second. Before that change, a 165 Hz screen ran the game more than twice as fast.",
        "Each place has one set of light for day and another for night, and the weather follows the story. The 24 tunes are synthesised while you play, with Chinese instruments leading a Western band.",
        "The art is by LimeZu and the pixel font is Cubic 11.",
      ],
      tested: [
        "The whole story: a bot plays all 70 parts to the ending, once in Chinese and once in English. In the English run, not one Chinese character may appear on screen.",
        "Everything else: 996 checks in 79 sets, run in real Chrome. All of them passed in the last full run, on 14 December 2026.",
        "Speed: screens at 30, 60 and 165 Hz are each fed one second, and each has to give exactly 60 steps without losing a key press.",
        "Pictures: the packing script stops if any picture that was in the game would go missing.",
      ],
      states: [],
    },
    outcome: {
      body: [
        "All 70 parts can be played to the ending, in either language.",
        "The dialogue work gave me a rule I can use outside games: when people have a lot to read, give them something to do every few lines.",
      ],
      limits: [],
      next: "Watch people who have never seen it play the first ten parts, and note where they stop reading.",
    },
  },
  zh: {
    problem: "故事很长。放进游戏里，玩家往往只能一直按同一个键，等下一句。",
    roleLine: "独立项目。方向和取舍由我定，成果由我验收；Claude Code 负责写代码和跑测试。",
    result:
      "一个 70 段的像素游戏，中文和英文都能从头玩到结局。第 40 段原本要连着读 590 句，现在最多 17 句就动一次手。",
    problemBody: [
      "顶尖杀手不干了，回国当起大学老师，过去的人和事却一再找上校门。故事改编自一部网络小说，我把它做成俯视角的像素游戏，一共 70 段。",
      "小说里的人可以连着聊好几页，游戏不行，玩家的手还等着做事。早先的版本里，第 40 段有 590 句连在一起，玩家除了按下一句，什么都做不了。",
      "所以每一场戏我都先问一个问题：这些人说话的时候，玩家的手在做什么？",
    ],
    decisions: [
      {
        id: "decision-dialogue",
        title: "台词一句不删，让玩家边走边听",
        conflict:
          "删台词，节奏马上就好了，人物也跟着薄了。原样留着，玩家要读上好几分钟，手一直闲着。",
        chosen:
          "长对白拆开，中间穿插走动、找人、追问和一些小动作。走路的时候，旁边的人继续用字幕说话，故事不会因为走动而停下来。",
        gaveUp:
          "放弃了做一场戏最快的办法。现在每一场都要安排站的位置、要找的人，还要有测试机器人能走通的路线。",
        evidence:
          "先拿第 40 段试。原本连着读的 590 句，改成最多 17 句就动一次手，其中 57 句变成可以不问的闲话。之后第 5 段和第 10 到 70 段都照这个办法拆开。",
      },
      {
        id: "decision-one-key",
        title: "大多数小玩法，只用一个键",
        conflict: "后面的段落，大多有一样自己的小玩法。要是每一样都配一套按键，每一段开头都得先上课。",
        chosen:
          "这个键是 J，变的是时机、长短和节奏。跳伞时，高度落到绿线就按。开快艇时按住加速，马达快烧红了就松手。跟人抢话时，对方一张嘴就按。",
        gaveUp: "放弃了为每一场戏量身定做的按键。花样全靠时机，所以每一次的时机都得不一样。",
        evidence: "玩法说明里列了 50 段的小玩法，每一样都用一句话讲清楚。",
      },
      {
        id: "decision-losing",
        title: "输了只重打这一架",
        conflict: "打斗总得有可能输。可是输了以后再听一遍同样的对话、再学一遍同样的按键，等于在惩罚愿意尝试的人。",
        chosen:
          "输了马上重打，旧伤会加重一点。学过的键不再教第二遍。打完以后的戏单独存档，下次回来不用再赢一次。",
        gaveUp: "放弃了「一输就损失惨重」的紧张感。",
        evidence: "进度自动保存，精确到读到哪一句。测试会在一场戏中间退出，再检查回来时是不是还在原处。",
      },
    ],
    watchFor:
      "25 秒，来自五个段落：开场、跟着脚印走、跳伞、开快艇和打斗。走路和转向用 WASD，这几个小玩法的其他动作都按 J。",
    built: {
      body: [
        "整个游戏就是一个文件，大约 15 MB，用浏览器打开就能玩，不用安装。图、字体、音乐和中英文都在里面，演到一半也能按 F2 换语言。",
        "游戏固定每秒走 60 步。改之前，在 165 Hz 的屏幕上，速度会变成原来的两倍多。",
        "同一个地方，白天和晚上是两套光，天气跟着剧情变。24 首曲子由浏览器当场合成，中国乐器领奏，配西式乐队。",
        "美术素材来自 LimeZu，像素字体是俐方体 11 号。",
      ],
      tested: [
        "整个故事：机器人把 70 段从头打到结局，中文一遍，英文一遍。跑英文那遍时，画面上一个汉字都不许出现。",
        "其余部分：79 套测试共 996 项，都在真的 Chrome 里跑。最近一次完整测试是 2026 年 12 月 14 日，全部通过。",
        "速度：模拟 30、60 和 165 Hz 的屏幕各跑一秒，每一种都必须正好 60 步，按键也不能丢。",
        "图片：打包脚本发现原有的图会丢，就停下来。",
      ],
      states: [],
    },
    outcome: {
      body: [
        "70 段都能玩到结局，中文和英文都可以。",
        "拆对白这件事，留给我一条在游戏以外也用得上的规矩：要读的东西很多时，隔几句就给人一件事做。",
      ],
      limits: [],
      next: "找没看过这个故事的人来玩前十段，记下他们在哪里停止阅读。",
    },
  },
};
