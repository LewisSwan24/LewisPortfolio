/**
 * Clipyard, added 2026-12-27 (sources are listed in
 * src/data/cases/story/clipyard.ts).
 */
import type {
  CaseDepth,
  CaseInterviewPack,
  CaseInterviewPrompt,
  CaseInterviewScan,
  CaseSummary,
  ProofLocale,
} from "./types";

const SLUG = "clipyard" as const;
type Slug = typeof SLUG;

export const clipyardSummary: Record<ProofLocale, Record<Slug, CaseSummary>> = {
  en: {
    [SLUG]: {
      challenge: "In a small video team, people ask each other which cut is the latest and whether it can be used.",
      role: "One of six: uploads, versions, crops, archive, sign-in and workspace members. Code written with Claude Code",
      methods: ["interview write-up", "decision records", "moderated usability tests", "end-to-end tests"],
      evidence: [
        "six usability sessions run by the team in October 2026, some of them moderated by me",
        "three of five participants tried to delete a clip, which my archive-only rule had left out",
        "17 of the team's 82 merged pull requests are mine",
      ],
      outcome: "A web app and Discord bot on one shared library. 13 of 15 success criteria met, two in part.",
      next: "Test earlier, starting with a paper prototype of the library.",
    },
  },
  zh: {
    [SLUG]: {
      challenge: "小型视频团队里，哪一版剪辑最新、能不能用，得挨个问人。",
      role: "六人团队成员：负责上传、版本、裁切、归档，还有登录和工作区成员。代码借助 Claude Code 完成",
      methods: ["整理访谈发现", "写决策记录", "主持可用性测试", "端到端测试"],
      evidence: [
        "团队 2026 年 10 月做了 6 场可用性测试，其中几场由我主持",
        "5 位参与者有 3 位想删素材，我定的「只能归档」没有顾到",
        "全队合并的 82 个 PR 里有 17 个是我的",
      ],
      outcome: "网页应用和 Discord 机器人共用一个素材库。15 项标准达成 13 项，两项部分达成。",
      next: "把测试提前，先用纸面原型测素材库。",
    },
  },
};

export const clipyardDepth: Record<ProofLocale, Record<Slug, CaseDepth>> = {
  en: {
    [SLUG]: {
      decisions: [
        {
          label: "Archive, then Delete as well",
          choice: "Plan Archive as the only way out, and accept Delete after the tests.",
          evidence: "Three of five participants tried to delete a clip and couldn't.",
          tradeoff: "Deleting from Google Drive as well can't be undone.",
          impact: "People can do what they came for, and Archive still covers second thoughts.",
        },
        {
          label: "Crops share the number",
          choice: "“v3, 9:16” is the vertical crop of the third cut. Only a new edit counts as a version.",
          evidence: "One unique key in the database holds the rule.",
          tradeoff: "One crop of each shape and format per cut.",
          impact: "The card always shows the newest cut.",
        },
        {
          label: "A status nobody sets",
          choice: "Work out usable, unusable, obsolete or in review each time a clip is read.",
          evidence: "A shared test keeps the filter and the label in agreement.",
          tradeoff: "Nobody can overrule it by hand.",
          impact: "The label stays right without anyone looking after it.",
        },
      ],
      evidence: [
        {
          method: "Interviews",
          sample: "People who make video at work, August 2026",
          question: "How do they find the right clip today?",
          finding: "By searching folders, guessing file names, reading old messages and asking a colleague.",
          implication: "The library has to answer “which one” as well as “where”.",
        },
        {
          method: "Usability tests",
          sample: "Five participants on the finished product",
          question: "Can people manage their clips without help?",
          finding: "Three of them tried to delete a clip and thought it was only possible in Google Drive.",
          implication: "A teammate added Delete, with a choice of where to delete from.",
        },
        {
          method: "End-to-end tests",
          sample: "Seven browser tests",
          question: "Do sign-in and the library still work after a change?",
          finding: "All seven passed on 20 October 2026.",
          implication: "The team could hand the product over with checks that anyone can run.",
        },
      ],
      iterations: [
        {
          version: "8 to 9 October 2026",
          change: "A clip holds every version and crop on one page.",
          reason: "Interviewees kept several copies of the same clip apart from each other.",
          improvement: "The latest cut is on the card, and the older ones are one click away.",
        },
        {
          version: "17 to 18 October 2026",
          change: "Archive and restore went in, and a teammate's Delete the same night.",
          reason: "Three of five participants wanted to delete a clip.",
          improvement: "People choose between putting a clip away and removing it.",
        },
      ],
      limits: [
        {
          constraint: "The usability tests came in the last weeks of the project.",
          whyItMatters: "There was time to add Delete, and less time to test it again.",
          nextValidation: "Try the library on paper before building it.",
        },
        {
          constraint: "The analytics cover YouTube only.",
          whyItMatters: "Creators publish on several platforms.",
          nextValidation: "Ask a team which second platform they would look at first.",
        },
      ],
      takeaway: "Offer the action first, then work out how to undo it.",
    },
  },
  zh: {
    [SLUG]: {
      decisions: [
        {
          label: "先有归档，再加上删除",
          choice: "起初只留归档，测试以后接受了删除。",
          evidence: "5 位参与者有 3 位想删素材，却找不到入口。",
          tradeoff: "连 Google Drive 一起删，就无法撤回了。",
          impact: "想删的人能删，拿不准的人还可以先归档。",
        },
        {
          label: "裁切沿用编号",
          choice: "「v3, 9:16」就是第三版的竖屏版，重新剪过才算新的一版。",
          evidence: "数据库里用一个唯一键守住这条规则。",
          tradeoff: "同一版里，每种画幅和格式只能有一个。",
          impact: "素材卡片上始终是最新的剪辑。",
        },
        {
          label: "没有人需要去标的状态",
          choice: "可用、不可用、已过时、审阅中，每次打开时现算。",
          evidence: "筛选和标签由同一组测试核对，结果一致。",
          tradeoff: "没有人能手动改掉。",
          impact: "不用人照看，标签也一直准确。",
        },
      ],
      evidence: [
        {
          method: "访谈",
          sample: "平时做视频的人，2026 年 8 月",
          question: "现在怎么找到对的那条素材？",
          finding: "翻文件夹、猜文件名、看旧消息，再去问同事。",
          implication: "素材库既要答得出在哪里，也要答得出是哪一个。",
        },
        {
          method: "可用性测试",
          sample: "5 位参与者，用做好的产品",
          question: "没有人帮忙，能不能管好自己的素材？",
          finding: "其中 3 位想删素材，以为只能去 Google Drive 里删。",
          implication: "组员加上了删除，并让人选从哪里删。",
        },
        {
          method: "端到端测试",
          sample: "7 个浏览器测试",
          question: "改动以后，登录和素材库还正常吗？",
          finding: "2026 年 10 月 20 日全部通过。",
          implication: "交接时，谁都可以自己再跑一遍检查。",
        },
      ],
      iterations: [
        {
          version: "2026 年 10 月 8 日到 9 日",
          change: "一条素材的所有版本和裁切放在同一页。",
          reason: "受访的人手里，同一条素材有好几份，散在各处。",
          improvement: "卡片上是最新一版，旧版点进去就能看到。",
        },
        {
          version: "2026 年 10 月 17 日到 18 日",
          change: "加上归档和恢复，组员当天夜里又加上了删除。",
          reason: "5 位参与者有 3 位想删素材。",
          improvement: "是先收起来还是真的删掉，由用的人自己选。",
        },
      ],
      limits: [
        {
          constraint: "可用性测试排在项目的最后几周。",
          whyItMatters: "来得及加上删除，再测一轮的时间就少了。",
          nextValidation: "先在纸上试素材库，再动手做。",
        },
        {
          constraint: "数据分析只接了 YouTube。",
          whyItMatters: "创作者通常在好几个平台发布。",
          nextValidation: "问一个团队，第二个最想看的平台是哪个。",
        },
      ],
      takeaway: "先给入口，再想做错了怎么救回来。",
    },
  },
};

export const clipyardScan: Record<ProofLocale, Record<Slug, CaseInterviewScan>> = {
  en: {
    [SLUG]: {
      proves: "I can own one flow in a team product, write down my reasons, and change my mind when the tests disagree.",
      inspect: ["Why Archive was meant to be the only way out.", "How a crop gets its number.", "Where the status of a clip comes from."],
      questions: ["What did the usability tests change?", "How did you split the work in a team of six?"],
      bestFit: ["Product teams working on tools for content or files.", "Teams that write their decisions down."],
    },
  },
  zh: {
    [SLUG]: {
      proves: "我能在团队产品里负责一条完整流程，把理由写下来，测试说不对的时候也会改主意。",
      inspect: ["为什么起初只打算做归档。", "裁切版的编号怎么来。", "素材的状态从哪里来。"],
      questions: ["可用性测试改变了什么？", "六个人的团队怎么分工？"],
      bestFit: ["做内容或文件工具的产品团队。", "习惯把决定写下来的团队。"],
    },
  },
};

export const clipyardPrompts: Record<Slug, CaseInterviewPrompt[]> = {
  [SLUG]: [
    {
      question: "Why did you leave out Delete at first?",
      reason: "Tests how a protective rule was weighed against what people need.",
      anchorId: "decision-timeline",
    },
    {
      question: "How do you number a crop of an older cut?",
      reason: "Looks at how one rule holds up in awkward cases.",
      anchorId: "decision-timeline",
    },
    {
      question: "What changed after the usability tests?",
      reason: "Checks that testing led to a change in the product.",
      anchorId: "iteration-gallery",
    },
  ],
};

export const clipyardPack: Record<ProofLocale, Record<Slug, CaseInterviewPack>> = {
  en: {
    [SLUG]: {
      answers: [
        {
          id: "clipyard-delete",
          question: "Tell me about a decision that turned out wrong.",
          answer:
            "I made Archive the only way to remove a clip, because deleting for good loses its versions, comments and tasks. In the usability tests, three of five participants tried to delete a clip and thought they had to go to Google Drive. A teammate added Delete, with a choice of where to delete from. Now I offer the action first and work out the undo second.",
          evidenceHref: "/projects/clipyard#decision-timeline",
          boundary: "The Delete feature is a teammate's work. Archive and restore are mine.",
        },
        {
          id: "clipyard-crops",
          question: "How did you keep versions and crops apart?",
          answer:
            "A crop shares the number of the cut it came from, so “v3, 9:16” reads as the vertical crop of the third cut. Only a new edit counts as a version. The card keeps showing the newest cut, even right after a crop is added.",
          evidenceHref: "/projects/clipyard#decision-timeline",
          boundary: "Each cut holds one crop of each shape and format.",
        },
        {
          id: "clipyard-team",
          question: "What was yours in a team of six?",
          answer:
            "The life of a clip: upload, new versions, crops, archive and restore, plus sign-in and workspace members. That is 17 of the 82 merged pull requests. I also moderated some of the usability sessions and wrote 16 of the decision records.",
          evidenceHref: "/projects/clipyard#snapshot",
          boundary: "Teammates made the visual style, the Delete feature and the other parts of the product.",
        },
      ],
      managerFollowUp: {
        id: "clipyard-manager-follow-up",
        question: "How do you work when a teammate changes your design?",
        answer:
          "I look at what the change is based on. Here it was three people who couldn't finish a task, so the new record says that Delete replaces part of my earlier decision, and why. Archive stayed, because it answers a different need.",
        evidenceHref: "/projects/clipyard#iteration-gallery",
        boundary: "I wrote the record. The feature and the pull request are the teammate's.",
      },
    },
  },
  zh: {
    [SLUG]: {
      answers: [
        {
          id: "clipyard-delete",
          question: "说一个你后来发现做错的决定。",
          answer:
            "我把归档定成唯一的办法，因为永久删除会丢掉版本、批注和任务。可用性测试里，5 位参与者有 3 位想删素材，以为只能去 Google Drive 里删。组员加上了删除，让人选从哪里删。现在我会先给入口，再想怎么撤回。",
          evidenceHref: "/projects/clipyard#decision-timeline",
          boundary: "删除功能是组员做的，归档和恢复是我做的。",
        },
        {
          id: "clipyard-crops",
          question: "版本和裁切怎么分清楚？",
          answer:
            "裁切沿用原版的编号，「v3, 9:16」就是第三版的竖屏版，重新剪过才算新的一版。刚传了裁切，素材卡片上显示的仍然是最新的剪辑。",
          evidenceHref: "/projects/clipyard#decision-timeline",
          boundary: "同一版里，每种画幅和格式只能有一个。",
        },
        {
          id: "clipyard-team",
          question: "六个人的团队，哪些是你做的？",
          answer:
            "一条剪辑从上传、出新版、裁画幅到归档和恢复，还有登录和工作区成员，一共 17 个 PR，全队是 82 个。我还主持了几场可用性测试，写了 16 份决策记录。",
          evidenceHref: "/projects/clipyard#snapshot",
          boundary: "界面样式、删除功能和产品的其他部分出自组员。",
        },
      ],
      managerFollowUp: {
        id: "clipyard-manager-follow-up",
        question: "组员改了你的设计，你怎么处理？",
        answer:
          "先看改动的依据。这一次的依据是三个人没能做完一件事，所以新的决策记录里写明，删除取代了我之前决定的一部分，以及为什么。归档留了下来，因为它满足的是另一种需要。",
        evidenceHref: "/projects/clipyard#iteration-gallery",
        boundary: "决策记录是我写的，功能和 PR 是组员的。",
      },
    },
  },
};
