import type { CaseRecord } from "@/lib/cases/schema";

export const clipyardCase: CaseRecord = {
  slug: "clipyard",
  status: "listed",
  featuredOrder: 2,
  roleTracks: ["product", "interaction", "design-eng"],
  workSummary: {
    order: 2,
    tags: ["flag"],
    year: "2026",
    dur: "Aug – Oct",
    durZh: "8 – 10 月",
    problem: {
      en: "Video teams have to ask each other which cut is the latest",
      zh: "视频团队要挨个问人，才知道哪一版剪辑是最新的",
    },
    changed: {
      en: "A shared library that shows the latest cut and whether it can be used",
      zh: "一个共享素材库，直接写明最新一版和能不能用",
    },
  },
  reviewMeta: {
    reviewedAt: "2026-12-27",
    nextReviewAt: "2027-03-27",
    auditNote: "Decisions, tests and pull requests checked in the team's repository on 2026-12-27.",
  },
  cover: {
    src: "/projects/clipyard/05-cover.png",
    width: 1280,
    height: 720,
    fit: "cover",
    alt: {
      en: "A wall of clips drawn for this page: pasta being cropped to 9:16 as version 3, a cat at sunset, a host, a market stall, a box for archived clips and an opening title",
      zh: "为这一页画的一墙素材：第三版意面正在裁成 9:16，还有日落时的猫、主持人、早市摊位、装归档素材的纸箱和片头",
    },
  },
  links: [],
  media: {
    label: "From the product",
    labelZh: "产品里的样子",
    blurb: "Taken from my own test run on 16 October 2026, with test accounts and test clips. The colours and visual style are a teammate's.",
    blurbZh: "截自我 2026 年 10 月 16 日的实测，账号和素材都是测试数据。界面配色和样式出自组员。",
    images: [
      {
        src: "/projects/clipyard/03-asset.jpg",
        width: 1081,
        height: 688,
        alt: "A clip's page: two versions, marked usable, with buttons for a new version, a variation and archive, and the current version ready to play",
        altZh: "一条素材的页面：两个版本，标着可用，有上传新版、添加裁切和归档的按钮，当前版本可以直接播放",
        caption: "One clip, with every version and crop on the same page.",
        captionZh: "一条素材一个页面，所有版本和裁切都在里面。",
      },
      {
        src: "/projects/clipyard/02-library.jpg",
        width: 1081,
        height: 608,
        alt: "The library's filters: file type, status, Google Drive status, kinds of crop, date shot and tags",
        altZh: "素材库的筛选：文件类型、状态、Google Drive 状态、裁切种类、拍摄日期和标签",
        caption: "Filters in the library. The number beside each one says how many clips match.",
        captionZh: "素材库的筛选，旁边的数字是符合的素材数量。",
      },
      {
        src: "/projects/clipyard/01-archived.jpg",
        width: 1081,
        height: 608,
        alt: "An archived clip in Clipyard: marked “Unusable: Archived”, with a note about Google Drive's trash and a Restore button",
        altZh: "Clipyard 里一条已经归档的素材：标着「不可用：已归档」，下面写明文件在 Google Drive 回收站，并有恢复按钮",
        caption: "An archived clip. It can be restored for 30 days.",
        captionZh: "归档的素材，30 天内可以恢复。",
      },
    ],
  },
  interactiveDemo: {
    id: "clipyard-library",
    placement: "after-summary",
    eyebrow: { en: "A small library to try", zh: "可以动手的小素材库" },
    title: { en: "Try to delete a clip", zh: "试着删掉一条素材" },
    prompt: {
      en: "Point at a clip and it plays. Add a crop, box one up and bring it back. Then switch to “After the tests”.",
      zh: "六条素材都是画出来的，指着哪条哪条就动。加一个裁切，把一条装箱归档再拿出来，然后切到「测试后」。",
    },
    takeaway: {
      en: "A rule can protect people from a mistake and still stand in the way of something they need to do.",
      zh: "一条规则能防住误操作，也可能同时挡住别人要做的事。",
    },
  },
  designDecisions: [
    {
      id: "archive-only",
      decisionTitle: {
        en: "Archive only, until the tests asked for Delete",
        zh: "起初只能归档，测试的人却要删除",
      },
      humanTension: {
        en: "Deleting for good loses the versions, comments and tasks. People still want to get rid of clips.",
        zh: "永久删除会丢掉版本、批注和任务，可是大家确实有想删掉的素材。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Delete for good, with one click", zh: "一键永久删除" },
          flaw: {
            en: "Nothing attached to the clip could be brought back.",
            zh: "挂在素材上的东西全都找不回来。",
          },
        },
        {
          option: { en: "Archive and nothing else", zh: "只有归档" },
          flaw: {
            en: "This was my rule. In the tests, three of five participants tried to delete a clip.",
            zh: "这是我定的规则。测试里，5 位参与者有 3 位想把素材删掉。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Keep Archive, and add the Delete a teammate built, which asks where to delete from before it does anything.",
        zh: "保留归档，再加上组员做的删除：先问从哪里删，选好了才动手。",
      },
      residualCostOrRisk: {
        en: "Deleting from Google Drive as well can't be undone.",
        zh: "连 Google Drive 一起删，就无法撤回了。",
      },
    },
    {
      id: "crop-keeps-number",
      decisionTitle: {
        en: "A crop keeps the number of its cut",
        zh: "裁切版沿用原版的编号",
      },
      humanTension: {
        en: "One cut turns into several files, and people need to see at a glance which cut is the newest.",
        zh: "一版剪辑会变成好几个文件，而大家要一眼看出哪一版最新。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Number every file in order", zh: "所有文件按顺序编号" },
          flaw: {
            en: "A crop of version three would look newer than version three.",
            zh: "第三版的竖屏裁切，看起来会比第三版还新。",
          },
        },
        {
          option: { en: "Store crops as separate clips", zh: "把裁切存成另一条素材" },
          flaw: {
            en: "Nobody could tell which cut a crop belongs to.",
            zh: "看不出裁切来自哪一版。",
          },
        },
      ],
      chosenTradeoff: {
        en: "A crop shares its cut's number, and only a new edit counts as a version.",
        zh: "裁切和原版同号，只有重新剪过才算新的一版。",
      },
      residualCostOrRisk: {
        en: "Each cut holds one crop of each shape per file format.",
        zh: "同一版里，每种画幅的同一种格式只能有一个。",
      },
    },
    {
      id: "status-worked-out",
      decisionTitle: {
        en: "Work out the status instead of storing it",
        zh: "状态靠计算，不靠人标",
      },
      humanTension: {
        en: "People trust a label that says “usable”, and nobody remembers to update it.",
        zh: "大家会相信「可用」两个字，却没有人记得去更新。",
      },
      rejectedAlternatives: [
        {
          option: { en: "Let people set the status", zh: "让人手动标状态" },
          flaw: {
            en: "It is right on the day it is set and drifts from then on.",
            zh: "标的那天准确，往后越来越不准。",
          },
        },
        {
          option: { en: "Require a description and tags first", zh: "要求先填描述和标签" },
          flaw: {
            en: "Most of the library would have been unusable on its first day.",
            zh: "第一天，大半个素材库都会变成不可用。",
          },
        },
      ],
      chosenTradeoff: {
        en: "Four statuses, worked out from the file, the versions and the comments, with the reason written out.",
        zh: "四种状态，由文件、版本和批注算出来，不可用会写明原因。",
      },
      residualCostOrRisk: {
        en: "Nobody can overrule the status by hand.",
        zh: "没有人能手动改掉算出来的状态。",
      },
    },
  ],
  card: {
    en: {
      kicker: "Team product · Video library",
      title: "Clipyard",
      sub: "A shared workspace for small video teams. The library shows which cut is the latest and whether it can be used.",
      role: "Team of six · Clip library, uploads and sign-in",
      date: "2026 · August to October",
      m1: "Six usability sessions",
      m2: "17 of the team's 82 pull requests",
      m3: "Graded High Distinction",
    },
    zh: {
      kicker: "团队产品 · 视频素材库",
      title: "Clipyard",
      sub: "给小型视频团队用的共享工作区。打开素材库，就知道哪一版剪辑最新、能不能用。",
      role: "六人团队 · 负责素材、上传和登录",
      date: "2026 · 8 – 10 月",
      m1: "6 场可用性测试",
      m2: "团队 82 个 PR 里有 17 个是我的",
      m3: "课程成绩 HD",
    },
  },
  narrative: {
    en: {
      hero: {
        title: "Know which cut is the latest without asking anyone.",
        sub: "A shared workspace for video teams of two to eight people, with a web app and a Discord bot.",
      },
      roleVal: "Uploads, versions, crops, archive, sign-in and workspace members. I set the rules, reviewed and tested; the code was written with Claude Code",
      timeVal: "2026 · August to October",
      teamVal: "Six people, DECO7381 capstone",
      toolsVal: "Next.js · NestJS · PostgreSQL · Google Drive API · Discord · Playwright",
      ch: {
        label: "Challenge",
        title: "The answer was always in somebody's head.",
        p: "The people we interviewed searched folders, guessed at file names and scrolled through old messages to find one clip. Then they asked a colleague.",
      },
      re: {
        label: "Research",
        title: "Interviews before building, usability tests after.",
        m1: { t: "Interviews", b: "The team spoke with people who make video at work. I wrote up findings and a transcript." },
        m2: { t: "Usability tests", b: "Six sessions in October 2026. I moderated some of them." },
        m3: { t: "What changed", b: "Three of five participants tried to delete a clip. A teammate added Delete." },
      },
      sy: {
        label: "Core decisions",
        title: "One number per cut, a status nobody has to update, a way back.",
        p: "Crops keep the number of their cut. The status is worked out on reading. Archived clips can be restored for 30 days.",
      },
      id: {
        label: "Rules",
        p: "Each rule went into a short decision record, with what we turned down and what it would cost.",
      },
      pr: {
        label: "Building",
        p: "Video files stay in the team's own Google Drive. The app keeps only their details, and a file counts as a clip once it is complete.",
      },
      te: {
        label: "Testing",
        p: "Seven browser tests cover signing in and using the library. All seven passed on 20 October 2026.",
      },
      ou: {
        label: "Outcome",
        p: "13 of the 15 success criteria were met, and the other two in part.",
        m1: { v: "6", label: "usability sessions" },
        m2: { v: "17 / 82", label: "pull requests, mine and the team's" },
        m3: { v: "7 / 7", label: "course grade" },
      },
      rf: {
        label: "Reflection",
        p: "I had good reasons for leaving out Delete, and three people went looking for it anyway.",
      },
    },
    zh: {
      hero: {
        title: "不用问人，就知道哪一版最新。",
        sub: "给两到八个人的视频团队用的共享工作区，有网页应用，也有 Discord 机器人。",
      },
      roleVal: "负责上传、版本、裁切、归档，还有登录和工作区成员。规则由我定，审查和实测由我来做，代码借助 Claude Code 完成",
      timeVal: "2026 年 8 – 10 月",
      teamVal: "六人团队，DECO7381 毕业设计",
      toolsVal: "Next.js · NestJS · PostgreSQL · Google Drive API · Discord · Playwright",
      ch: {
        label: "问题",
        title: "答案总在某个人的脑子里。",
        p: "受访的人找一条素材，要翻文件夹、猜文件名、往上翻聊天记录，最后还是去问同事。",
      },
      re: {
        label: "研究",
        title: "动手前先访谈，做完了再测。",
        m1: { t: "访谈", b: "团队访谈了平时做视频的人，我整理了访谈发现和逐字稿。" },
        m2: { t: "可用性测试", b: "2026 年 10 月做了 6 场，其中几场由我主持。" },
        m3: { t: "改了什么", b: "5 位参与者有 3 位想删素材，组员加上了删除。" },
      },
      sy: {
        label: "核心取舍",
        title: "一版一个编号，状态自己算，做错了能找回。",
        p: "裁切沿用原版的编号。状态在打开时现算。归档的素材 30 天内可以恢复。",
      },
      id: {
        label: "定规则",
        p: "每条规则写成一份简短的决策记录，写明没选什么，要付出什么代价。",
      },
      pr: {
        label: "怎么做",
        p: "视频文件留在团队自己的 Google Drive，应用只保存文件信息。传完整了，才算一条素材。",
      },
      te: {
        label: "测试",
        p: "7 个浏览器测试覆盖登录和使用素材库，2026 年 10 月 20 日全部通过。",
      },
      ou: {
        label: "结果",
        p: "课程要求的 15 项标准达成 13 项，另外两项部分达成。",
        m1: { v: "6", label: "场可用性测试" },
        m2: { v: "17 / 82", label: "个 PR，我的和全队的" },
        m3: { v: "7 / 7", label: "课程成绩" },
      },
      rf: {
        label: "反思",
        p: "不做删除，我有很好的理由，可还是有三个人在找它。",
      },
    },
  },
};
