import type { CaseStory } from "./types";

/**
 * Sources: the Primers repository at 4c927b6 and its working notes
 * (DIRECTIONS.md and PLAN.md of 2026-11-30, the stopping and high-rise-fire
 * playtest notes of 2026-12-04 and 2026-12-06), counted again on 2026-12-15.
 */
export const primersStory: CaseStory = {
  en: {
    problem:
      "Some everyday knowledge is hard to teach with words. You can't see inside a rice cooker while it works, and nobody should practise an emergency stop on a real street.",
    roleLine:
      "Solo. I choose the topics, set the rules every lesson has to follow and review the result. Claude Code and Antigravity write the code and run the tests.",
    result:
      "21 short 3D lessons in five subjects. Twenty of them list where their claims come from, 230 claims in all.",
    problemBody: [
      "Primers is a set of short lessons that run in a browser. Each one is a small 3D scene you can turn around, take apart or drive through, and it teaches one thing.",
      "The first lesson was scrambled eggs with tomato. Making it showed me a problem with the topic: most people can already cook, so a 3D kitchen that walks them through the steps helps very little.",
      "The things that stay hard to learn are different. The area a truck driver can't see is invisible from the pavement. And nobody gets to glance at a phone for 4.6 seconds at 60 km/h, just to find out where the car ends up.",
    ],
    decisions: [
      {
        id: "decision-topics",
        title: "Only teach what people can't see or can't practise",
        conflict:
          "More recipes would have been quick, because the kitchen was already built. They would also have taught people what they mostly knew.",
        chosen:
          "Every topic now has to pass five tests. People can't see it or can't practise it in real life. 3D shows something a flat drawing can't. The model is never wrong. It changes a daily habit or corrects a common mistake. Every piece of advice has a reliable source.",
        gaveUp:
          "Topics I liked. Sailing overlapped with work someone had already done well, and most students would meet a rip current less than once a year.",
        evidence:
          "Cooking stopped at two lessons. The other 19 cover traffic, emergencies, home appliances and hardware.",
      },
      {
        id: "decision-honest",
        title: "Simplify the model, and say where",
        conflict:
          "An exact simulation of a truck, a fire or a heart is a research project. A rough one can teach something false, and people believe what they see.",
        chosen:
          "The models stay simple, and the page says which numbers are only examples. A claim that has no source doesn't go into the lesson.",
        gaveUp:
          "A quick start. Checking the facts is the second of twelve steps, before the script, the models and the code.",
        evidence:
          "Twenty lessons end with their sources, 230 claims in all. The stopping lesson says its braking force is an example value and its road is always dry.",
      },
      {
        id: "decision-undo",
        title: "Guide people first, then let them get it wrong",
        conflict:
          "Steps are easy to follow and easy to forget. Dropping people into an emergency without help only confuses them.",
        chosen:
          "You can follow along one step at a time, or do the lesson on your own and get feedback at the end. In the emergency lessons, a wrong choice shows its result at once, and you can go back and choose again.",
        gaveUp:
          "One straight path through each lesson. Every wrong choice needs its own picture, its own words and a way back.",
        evidence:
          "In the earthquake lesson, taking the lift or walking out without shoes sends you back to choose again.",
      },
    ],
    watchFor:
      "Drive at 30, then at 60, and compare the braking stretch. Then pick the phone and see how far the car goes before you look up.",
    built: {
      body: [
        "All the lessons share one engine. It handles the camera, dragging, the steps, the hints and the results, so a new lesson only brings its scene, its rules and its sources.",
        "The scenes run on three.js and GSAP, with models made in Blender. Anything you can drag also has a button, for people who can't drag.",
        "The lesson on this page is the real one. I had it packed for this site and translated into English, and its 3D models went from 6.3 MB to 0.5 MB on the way.",
      ],
      tested: [
        "The rules behind the scenes: 603 unit tests, all passed on 15 December 2026.",
        "Walking through: one shared set of browser checks runs on any lesson, both guided and alone. Eleven lessons add checks of their own.",
        "Reading only the screen: a script plays a lesson and does nothing except what the text says. In the stopping lesson it finished four runs in 49 seconds.",
        "The fire lesson: the same kind of script found four problems that had to be fixed. In one of them, touching the door handle to feel its heat opened the hot door. All four were fixed before the lesson went into the list.",
      ],
      states: [],
    },
    outcome: {
      body: [
        "There are now 21 lessons: nine on emergencies, four on traffic, three on appliances, three on hardware and two on cooking.",
        "The five tests are the part I would take to another project. They settle whether an idea is worth building while it is still one sentence long.",
      ],
      limits: [],
      next: "Sit three people down with a lesson, explain nothing, and write down where they get stuck.",
    },
  },
  zh: {
    problem: "有些日常知识，光靠说很难教会。电饭煲工作时看不到里面，急刹车也不该拿真的马路来练。",
    roleLine:
      "独立项目。选题和每节课要守的规矩由我定，成果由我验收；Claude Code 和 Antigravity 负责写代码和跑测试。",
    result: "五个主题，21 节 3D 小课。其中 20 节在课末列出依据，一共 230 条说法。",
    problemBody: [
      "Primers 是一组用浏览器打开的小课。每一课都是一个小小的 3D 场景，可以转着看、拆开看，也可以坐进去开，一课只讲一件事。",
      "第一课是番茄炒蛋。做完我才发现题目有问题：做饭大多数人本来就会，用 3D 厨房把步骤再讲一遍，帮助很有限。",
      "真正难学的是另一类事。大车司机看不见的那一片，站在人行道上也看不出来。更不会有人为了知道车会冲到哪里，在时速 60 公里时低头看 4.6 秒手机。",
    ],
    decisions: [
      {
        id: "decision-topics",
        title: "只教看不见、练不了的事",
        conflict: "继续做菜谱很快，厨房是现成的。可是教出来的，多半是大家已经会的事。",
        chosen:
          "现在每个题目都要过五条。现实里看不见，或者练不了。3D 能给出平面图给不了的东西。模型不能说错话。学完能改掉一个日常习惯，或者纠正一个常见误解。每条建议都有可靠来源。",
        gaveUp:
          "放弃了一些我喜欢的题目。帆船跟别人已经做得很好的作品重叠，离岸流对多数学生来说一年也碰不上一次。",
        evidence: "做饭停在两课，另外 19 课讲交通、避险急救、家电和硬件。",
      },
      {
        id: "decision-honest",
        title: "模型可以简化，简化了哪里要写出来",
        conflict:
          "把大车、火灾或者心脏模拟到分毫不差，本身就是研究课题。做得太粗，又可能教错，而人总是相信自己看到的画面。",
        chosen: "模型保持简单，哪些数字只是示意，直接写在页面上。没有来源的说法，不进课。",
        gaveUp: "放弃了快速开工。做一课要走十二步，核对事实排在第二步，写脚本、搭模型和写代码都在后面。",
        evidence:
          "20 课在最后列出依据，一共 230 条说法。刹车那课就写明：刹车多狠是示意值，路面一直是干的。",
      },
      {
        id: "decision-undo",
        title: "先跟着做，再放手让人做错",
        conflict: "照着步骤做很顺，也很快就忘。一上来就把人丢进险情，又只会让人发慌。",
        chosen:
          "可以一步一步跟着做，也可以自己做一遍，做完再看点评。避险的课里，选错了马上看到后果，还能退回去重新选。",
        gaveUp: "放弃了一条直路走到底的省事做法。每一种错法，都要有自己的画面、文字和回头路。",
        evidence: "地震那一课里，选了电梯，或者没穿鞋就往外走，都会退回来重选。",
      },
    ],
    watchFor:
      "先开 30 公里，再开 60 公里，比一比制动那一段。然后选低头看手机，看看抬头之前车已经走了多远。",
    built: {
      body: [
        "所有小课共用一套引擎，镜头、拖动、步骤、提示和结果都由引擎负责。做新的一课，只要准备场景、规则和来源。",
        "场景用 three.js 和 GSAP 运行，模型在 Blender 里做。能拖的东西都另外配了按钮，不方便拖动的人也能学完。",
        "这一页上放的就是真正的那节课。为了放进这个网站，重新打包并译成英文，3D 模型也从 6.3 MB 压到 0.5 MB。",
      ],
      tested: [
        "场景背后的规则：603 项单元测试，2026 年 12 月 15 日全部通过。",
        "从头走到尾：一套通用的浏览器检查，跟着做和自己做都会走一遍，每节课都能用。另外 11 课还有自己的检查。",
        "只看屏幕上的字：让脚本来上课，文字说什么就做什么。刹车那一课，脚本用 49 秒开完四趟。",
        "高层火灾那一课：同样的脚本找出四处必须修的问题。其中一处，本来要摸门把手试温度，一碰却把发烫的门打开了。四处都修好以后，这一课才放进目录。",
      ],
      states: [],
    },
    outcome: {
      body: [
        "现在一共 21 课：避险急救九课，交通四课，家电三课，硬件三课，做饭两课。",
        "那五条规矩，我会带到别的项目里用。一个想法还只有一句话的时候，就能判断值不值得做。",
      ],
      limits: [],
      next: "找三个人来上一课，什么都不解释，记下他们卡在哪里。",
    },
  },
};
