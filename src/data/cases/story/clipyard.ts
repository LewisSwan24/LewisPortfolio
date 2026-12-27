import type { CaseStory } from "./types";

/**
 * Sources: the team's decision records (ADR-016, 017, 021, 024, 025 and 031),
 * its interview themes, and the findings of the October 2026 usability tests.
 */
export const clipyardStory: CaseStory = {
  en: {
    problem:
      "In a small video team, clips sit in a cloud drive, tasks in another tool and feedback in a chat. To find out which cut is the latest, or whether it can still be used, people ask each other.",
    roleLine:
      "One of six on a capstone team. I owned the life of a clip: upload, new versions, crops and archive, plus sign-in and workspace members. I set the requirements and rules, reviewed and tested; the code was written with Claude Code.",
    result:
      "A web app and a Discord bot that share one library, running locally from start to finish. The course was graded High Distinction (7 out of 7).",
    problemBody: [
      "Clipyard is a shared workspace for video teams of two to eight people. Before building it, the team interviewed people who make videos for a living, and I wrote up findings and a de-identified transcript.",
      "To find one clip, they went through folders, guessed at file names, scrolled back through old messages and, when that failed, asked a colleague. The same clip also came in several copies: the original, a vertical crop, a horizontal one, and an export for each platform.",
      "So I gave my part of the product one job. Anyone who opens the library should see which cut is the latest, and whether it can be used, without asking anybody.",
    ],
    decisions: [
      {
        id: "decision-archive",
        title: "I planned for archive only, and the tests asked for Delete",
        conflict:
          "A clip carries its versions, crops, comments and tasks. Delete it for good, and all of that is gone too.",
        chosen:
          "I gave the app one way out, called Archive. An archived clip leaves the library and its files go to Google Drive's trash, where they can be restored for 30 days.",
        gaveUp:
          "A Delete button. In the usability tests, held before Archive was in, three of five participants tried to delete a clip and couldn't. They guessed that it had to be done in Google Drive. A teammate built Delete the same day Archive went in. It asks whether to remove the clip from the app only, or from Google Drive as well, and nothing is picked in advance.",
        evidence:
          "Both are in the product now, side by side. Worrying about mistakes was right. Leaving Delete out decided for people that they didn't need it. Now I offer the action first, and then work out how to undo it.",
      },
      {
        id: "decision-crops",
        title: "A crop keeps the number of its cut",
        conflict:
          "The third cut of a video gets a vertical and a square crop. If those became versions four and five, nobody could tell which one was the latest cut.",
        chosen:
          "A crop hangs under the cut it came from and shares its number, so “v3, 9:16” is the vertical crop of the third cut. Only a new edit counts as a new version. The card in the library keeps showing the newest cut, however recently a crop was added.",
        gaveUp:
          "Room for two takes on one crop. Each cut holds one crop of each shape per file format, so a second vertical MP4 of the same cut is refused.",
        evidence:
          "The rule sits in the database as one unique key, so two people uploading at the same moment can't end up with two copies of “v3, 9:16”.",
      },
      {
        id: "decision-status",
        title: "The system works out whether a clip is usable",
        conflict:
          "A “usable” label set by hand is only right on the day someone sets it. After that, everybody has to remember to change it.",
        chosen:
          "The status is never stored. It is worked out each time a clip is read. An archived clip or a missing file is unusable, and the reason is written next to it. An old cut is obsolete. A clip with an open comment is in review. Everything else is usable.",
        gaveUp:
          "Counting missing descriptions and tags. That rule would have marked most of the library unusable on its first day.",
        evidence:
          "The library can filter by status, and one shared test checks that the filter and the label always agree.",
      },
    ],
    watchFor:
      "Stay on “My first rule” and try to delete a clip. Three of the five participants looked for that button.",
    built: {
      body: [
        "A video can reach Google Drive in two ways. On the everyday route, the app passes the file on. On the direct route, the browser sends it straight to Drive, and the app only checks the size and the checksum. I ran the direct route against a test account on 1 October 2026.",
        "Uploads in progress are kept apart from the library. A file that failed, was cancelled or never finished doesn't show up as a clip.",
        "The team merged 82 pull requests, and 17 of them were mine. The colours, the overall visual style and the Delete feature came from teammates.",
      ],
      tested: [
        "Usability: the team ran six sessions on the finished product in October 2026, and I moderated some of them.",
        "End to end: I added seven browser tests that sign in, use the library and check the result. All seven passed on 20 October 2026.",
        "Handover: I wrote the start scripts, the setup notes and 16 decision records, so that someone new can run the product and see why it works the way it does.",
      ],
      states: [],
    },
    outcome: {
      body: [
        "Clipyard met 13 of the 15 success criteria in the brief, and the other two in part. It runs on one computer with a single script.",
        "The part I keep thinking about is the smallest one: a missing button. I had written down good reasons for leaving it out, and three people went looking for it anyway.",
      ],
      limits: [],
      next: "Test earlier. The usability tests came in mid-October, close to the end of the project. “I can't delete this” would have shown up on a paper prototype.",
    },
  },
  zh: {
    problem:
      "小型视频团队的素材在网盘里，任务在另一个工具里，意见散在聊天记录里。哪一版剪辑是最新的、还能不能用，得挨个问人。",
    roleLine:
      "六人团队的毕业设计。一条剪辑从上传、出新版、裁画幅到归档由我负责，还有登录和工作区成员。需求和规则由我定，审查和实测也由我来做，代码借助 Claude Code 完成。",
    result: "一个网页应用和一个 Discord 机器人，共用同一个素材库，在本机能完整运行。课程成绩 HD（7 分制满分）。",
    problemBody: [
      "Clipyard 是给两到八个人的视频团队用的共享工作区。动手之前，团队访谈了平时就在做视频的人，我整理了访谈发现和去掉个人信息的逐字稿。",
      "受访的人找一条素材，要翻文件夹、猜文件名、往上翻聊天记录，再不行就去问同事。同一条素材又有好几份：原版、裁成竖屏和横屏的、给不同平台导出的。",
      "所以我把自己负责的部分定成一件事：任何人打开素材库，不用问别人就知道哪一版是最新的、现在能不能用。",
    ],
    decisions: [
      {
        id: "decision-archive",
        title: "我定了只能归档，测试的人却要删除",
        conflict: "一条素材后面挂着版本、裁切、批注和任务，永久删除以后这些全都找不回来。",
        chosen:
          "我只给了一个办法：「归档」。归档后素材从素材库里收起来，文件进 Google Drive 回收站，30 天内可以恢复。",
        gaveUp:
          "放弃了「删除」按钮。可用性测试时归档还没有做进产品，5 位参与者有 3 位想删素材却找不到入口，以为只能去 Drive 里删。归档做进产品的当天，组员也做好了删除，让人先选只从应用里删，还是连 Drive 里的文件一起删，默认两个都不选。",
        evidence:
          "现在产品里两个都有，归档和删除放在一起。担心误删是对的，但完全不给删除的入口，等于替用户决定了他们不需要这件事。以后我会先给入口，再想做错了怎么救回来。",
      },
      {
        id: "decision-crops",
        title: "裁切版沿用原版的编号",
        conflict: "第三版剪辑裁出竖屏和方形以后，如果接着编成第四版、第五版，就没人知道哪一个才是最新的剪辑。",
        chosen:
          "裁切版挂在原版下面，用同一个编号，「v3, 9:16」就是第三版的竖屏版。只有重新剪过才算新的一版，所以素材卡片上始终是最新的剪辑，刚传了裁切也不会跳号。",
        gaveUp: "同一版里，每种画幅的同一种格式只能放一个。再传一个竖屏的 MP4，系统会拒绝。",
        evidence: "这条规则写成了数据库里的一个唯一键，两个人同时上传，也不会出现两份「v3, 9:16」。",
      },
      {
        id: "decision-status",
        title: "能不能用，由系统算出来",
        conflict: "手动标的「可用」只在标的那天准确，往后每个人都得记着去改。",
        chosen:
          "状态从不保存，每次打开时现算。已经归档或文件丢失，显示不可用并写明原因；不是最新的剪辑，显示已过时；还有没处理的批注，显示审阅中；其余都是可用。",
        gaveUp: "缺描述、缺标签的素材不算不可用。真按这个标准算，第一天大半个素材库都会变成不可用。",
        evidence: "素材库可以按状态筛选，筛选结果和标签由同一组测试核对，两边始终一致。",
      },
    ],
    watchFor: "停在「我起初的规则」，试着删掉一条素材。5 位参与者里有 3 位找过这个按钮。",
    built: {
      body: [
        "视频进 Google Drive 有两条路。平时由应用转交；另一条由浏览器直接传给 Drive，应用只核对大小和校验值，2026 年 10 月 1 日在测试账号上跑通过。",
        "上传中的文件和素材库分开存放。没传完、中途取消或失败的文件，不会变成素材。",
        "全队合并了 82 个 PR，其中 17 个是我的。界面配色、整体样式和删除功能出自组员。",
      ],
      tested: [
        "可用性测试：2026 年 10 月，团队对成品做了 6 场，其中几场由我主持。",
        "端到端测试：我加了 7 个浏览器测试，从登录、使用素材库到核对结果，10 月 20 日全部通过。",
        "交接：我写了启动脚本、配置说明和 16 份决策记录，新来的人能把产品跑起来，也能查到当初为什么这样做。",
      ],
      states: [],
    },
    outcome: {
      body: [
        "课程要求的 15 项标准，Clipyard 达成 13 项，另外两项部分达成。用一个脚本就能在一台电脑上完整运行。",
        "让我一直记着的是最小的一处：一个没有做的按钮。我写下了不做的理由，理由也都成立，可还是有三个人在找它。",
      ],
      limits: [],
      next: "把测试提前。可用性测试排到了 10 月中旬，离项目结束已经不远。「删不掉」这种问题，用一张纸画的原型就能发现。",
    },
  },
};
