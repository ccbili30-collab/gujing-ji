import type { PortraitId } from "../art/portraits";

export type ClueId =
  | "cheng_basin"
  | "chen_tail"
  | "well_claw"
  | "wine_fur"
  | "temple_ash";

export interface ClueInfo {
  id: ClueId;
  title: string;
  summary: string;
}

export const CLUE_CATALOG: Record<ClueId, ClueInfo> = {
  cheng_basin: {
    id: "cheng_basin",
    title: "砸湿半地的铜盆",
    summary: "丫鬟鹦鹉帮程雄端水洗脸时，一眼瞥见铜盆反光，手一抖连人带盆差点栽在青石板上。",
  },
  chen_tail: {
    id: "chen_tail",
    title: "西厢窗纸上的尾巴影",
    summary: "陈伯昨晚巡院，亲眼撞见西厢窗纸上晃过两只尖耳朵和一条比人还粗的大毛尾巴。",
  },
  well_claw: {
    id: "well_claw",
    title: "井口泥爪与水下青眼",
    summary: "水井边一排细长带钩的泥爪印；举古镜一照，漆黑井水里竟然短暂睁开过一双青绿竖瞳。",
  },
  wine_fur: {
    id: "wine_fur",
    title: "被撕开的陈酿酒坛",
    summary: "东檐下陈年烈酒的红布封口被利爪撕开一角，坛沿粘着几根暗褐色的粗硬兽毛。",
  },
  temple_ash: {
    id: "temple_ash",
    title: "华山山神庙焦黑红绸",
    summary: "墙角废香炉里塞着华山庙的旧红绸，带着挥不散的陈年庙灰味——这怪东西八成从华山老庙跑出来的。",
  },
};

export interface DialogueChoice {
  label: string;
  action:
    | "close"
    | "next"
    | "take_wine"
    | "recruit_chenbo"
    | "trigger_reveal"
    | "ending_wine"
    | "ending_spare"
    | "restart";
  nextIdx?: number;
}

export interface DialogueLine {
  speaker: string;
  portrait: PortraitId;
  text: string;
  choices?: DialogueChoice[];
}

export interface InvestigationState {
  clues: Set<ClueId>;
  hasWine: boolean;
  chenBoJoined: boolean;
  wellMirrorScanned: boolean;
  relicMirrorScanned: boolean;
  talkedCheng: boolean;
  talkedChen: boolean;
  talkedYingwu: boolean;
  revealed: boolean;
  ending: "none" | "wine" | "spare";
}

export function createInvestigationState(): InvestigationState {
  return {
    clues: new Set<ClueId>(),
    hasWine: false,
    chenBoJoined: false,
    wellMirrorScanned: false,
    relicMirrorScanned: false,
    talkedCheng: false,
    talkedChen: false,
    talkedYingwu: false,
    revealed: false,
    ending: "none",
  };
}

export function getIntroDialogue(): DialogueLine[] {
  return [
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "刚辞了京城御史的差事往回赶，偏偏在长安城外的长乐坡撞上这场暴雨。好在老熟人程雄就住在这坡上，二话不说留我避雨歇脚。",
    },
    {
      speaker: "八寸古铜镜",
      portrait: "mirror",
      text: "刚迈进朱漆大门，包袱里那面铜镜突然猛地烫了一下——这是上个月老老师侯先生临走前托付给我的，说只要带在身边，脏东西不敢近身。",
    },
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "雨夜安静得有点发邪，西厢房的窗户纸后面隐隐泛着一层冷青色。先在院子里走走，找程雄和打更的陈伯聊两句；随时按住【空格 / 右键】也能举镜照照暗处。",
    },
  ];
}

export function getBasinDialogue(state: InvestigationState): DialogueLine[] {
  state.clues.add("cheng_basin");
  return [
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "正堂台阶旁边放着个擦得锃亮的大铜盆，盆边青石板上泼了一大片水渍，看着像是刚才有人手一抖狠狠摔出来的。",
    },
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "寻常人洗个脸哪会被铜盆吓成这样？除非……水盆里照出来的，根本不是她现在这张脸。",
    },
  ];
}

export function getChengXiongDialogue(state: InvestigationState): DialogueLine[] {
  state.talkedCheng = true;
  state.clues.add("cheng_basin");

  if (state.clues.size >= 3) {
    return [
      {
        speaker: "程雄",
        portrait: "chengxiong",
        text: "王兄弟，你浑身淋得湿透，在井边和墙角转了半天，眼神怎么越来越冷？难道……西厢那个叫鹦鹉的丫鬟，真不是人？！",
      },
      {
        speaker: "王度",
        portrait: "wangdu",
        text: "程大哥，八九不离十了。你赶紧回正堂把门闩插上，千万别出来看热闹。我带着侯先生留下的古镜，过去试她一试。",
      },
    ];
  }

  return [
    {
      speaker: "程雄",
      portrait: "chengxiong",
      text: "王兄弟，快把湿披风脱了！这鬼天气说下就下，东厢房我让下人烧了炭盆，今晚安心住下。",
    },
    {
      speaker: "程雄",
      portrait: "chengxiong",
      text: "不过话说回来……兄弟你见多识广，我心里有件瘆人的事儿想找你参谋。前阵子朋友寄养在我家一个丫鬟，叫鹦鹉，就在西厢门口站着。",
    },
    {
      speaker: "程雄",
      portrait: "chengxiong",
      text: "这姑娘干活利索得吓人，可就是怪——白天死活不出太阳地，刚才端热水到门口铜盆架旁，低头瞅见铜盆反光，脸刷地白了，差点把整盆水砸地上！",
    },
  ];
}

export function getChenBoDialogue(state: InvestigationState): DialogueLine[] {
  state.talkedChen = true;
  state.clues.add("chen_tail");

  if (state.chenBoJoined) {
    return [
      {
        speaker: "老仆陈伯",
        portrait: "chenbo",
        text: "公子别回头，我这竹灯笼新添了厚油，亮堂着呢！真动起手来，我紧跟着您照死角，绝对不往后缩！",
      },
    ];
  }

  const lines: DialogueLine[] = [
    {
      speaker: "老仆陈伯",
      portrait: "chenbo",
      text: "嘘——公子您把声音压低点！我在这程家大院守了三十年夜，打死也没见过这两天这么邪门的事儿。",
    },
    {
      speaker: "老仆陈伯",
      portrait: "chenbo",
      text: "昨晚三更打更，我提灯从西厢门口过，您猜窗户纸上晃过去什么？尖尖两只大耳朵，屁股后头拖着一条毛茸茸、比扫帚还粗的大尾巴！等我眨巴眼再凑近，鹦鹉又笑眯眯在里头叠被子呢……",
    },
  ];

  if (state.hasWine || state.clues.size >= 3) {
    lines.push({
      speaker: "老仆陈伯",
      portrait: "chenbo",
      text: "公子您腰里揣着真法宝，还摸了老爷的好酒？行！我这把老骨头横竖活够本了，真要撕破脸，我拎着灯笼帮您照亮壮胆，算我一个！",
      choices: [
        { label: "好，陈伯跟紧我，待会儿帮我照亮死角（解锁战斗同伴）", action: "recruit_chenbo" },
        { label: "太危险了，陈伯你赶紧回东厢把门关严", action: "close" },
      ],
    });
  } else {
    lines.push({
      speaker: "老仆陈伯",
      portrait: "chenbo",
      text: "我现在两只手还抖得抓不稳灯笼呢……要是您能从东檐下摸壶老爷藏的陈年烈酒给我壮壮胆，或者多抓点实锤，我就敢陪您去西厢堵她！",
    });
  }

  return lines;
}

export function getWellDialogue(state: InvestigationState): DialogueLine[] {
  state.clues.add("well_claw");
  if (state.wellMirrorScanned) {
    return [
      {
        speaker: "王度",
        portrait: "wangdu",
        text: "刚才古镜一扫过去，漆黑的井水底下猛地睁开一双青绿竖瞳，眨眼又沉下去了——井沿全是细长带钩的泥爪印，这东西半夜准趴在这儿偷喝生水。",
      },
    ];
  }
  return [
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "井沿湿滑的青石板上，印着一串细长带钩的泥爪印，分量比大狼狗还重。井底下隐隐冒着一股老庙香灰的冷味儿——按住【空格 / 右键】拿古镜照一下井口看看。",
    },
  ];
}

export function getWineDialogue(state: InvestigationState): DialogueLine[] {
  state.clues.add("wine_fur");
  if (state.hasWine) {
    return [
      {
        speaker: "王度",
        portrait: "wangdu",
        text: "包袱里已经揣了一壶长乐陈酿。坛沿粘着的暗褐色长毛又粗又硬，绝不是寻常家畜。",
      },
    ];
  }
  return [
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "程雄藏在东檐下的老酒，最边上那坛红布封口被利爪撕开个大口子，酒香混着一股子骚味，坛沿还粘着几根暗褐色长毛。好家伙，藏在院里的老妖怪还挺馋酒。",
      choices: [
        { label: "顺手装走一壶【长乐陈酿】（壮胆、斗法、结局全有用）", action: "take_wine" },
        { label: "先不动程大哥的酒", action: "close" },
      ],
    },
  ];
}

export function getRelicDialogue(state: InvestigationState): DialogueLine[] {
  state.clues.add("temple_ash");
  if (state.relicMirrorScanned) {
    return [
      {
        speaker: "王度",
        portrait: "wangdu",
        text: "古镜照过之后，焦黑红绸上烫出残缺的墨字——“华山山神庙”。原来是那座古庙前修炼成精的老狸，趁着乱世溜到长安城外混进人堆里来了。",
      },
    ];
  }
  return [
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "老槐树后面的荒草堆里藏着半个破香炉，里头插着截焦黑的旧红绸，散着刺鼻的陈年庙灰味。红绸上缠着肉眼看不清的东西，举古镜扫一下就明白了。",
    },
  ];
}

export function getYingwuDialogue(state: InvestigationState): DialogueLine[] {
  state.talkedYingwu = true;
  const clueCount = state.clues.size;
  if (clueCount === 0) {
    return [
      {
        speaker: "丫鬟鹦鹉",
        portrait: "yingwu_human",
        text: "这位公子淋湿了吧？热茶刚沏好，您赶紧回东厢暖暖身子。雨夜里院子阴冷，别在西厢门口久站了。",
      },
      {
        speaker: "王度",
        portrait: "wangdu",
        text: "（她垂着眼皮，声音柔得像水，可我走近三步，腰间那面古铜镜却烫得隔着衣裳都能烧手……看她眼底那一闪而过的冷青色，绝不是普通丫鬟。）",
        choices: [
          { label: "二话不说，抽出八寸古镜直照她的脸！", action: "trigger_reveal" },
          { label: "先稳住她，再去院里多查几条线索", action: "close" },
        ],
      },
    ];
  }

  const evidenceNote =
    clueCount >= 3
      ? "井沿的泥爪印、酒坛上粘着的暗褐兽毛，还有槐树后头那截华山山神庙的焦黑红绸……你一个寄居丫鬟，倒是挺能藏啊？"
      : "程大哥说你见了铜盆就慌得摔水，刚才我在院里也瞧见不少奇怪痕迹——你到底是什么来头？";

  return [
    {
      speaker: "丫鬟鹦鹉",
      portrait: "yingwu_human",
      text: "公子雨下得这么大，怎么还端着架子站在我西厢房外头？难道是嫌茶凉了？",
    },
    {
      speaker: "王度",
      portrait: "wangdu",
      text: evidenceNote,
    },
    {
      speaker: "丫鬟鹦鹉",
      portrait: "yingwu_human",
      text: "……呵呵，公子真会说笑。这雨夜冷得很，有些不该管的事儿，睁一只眼闭一只眼睡过去，明天一早你还能平平安安进长安城。",
      choices: [
        { label: "亮出八寸古铜镜，当场照破她的假人皮！", action: "trigger_reveal" },
        { label: "先退一步，把院里漏掉的线索补全再动手", action: "close" },
      ],
    },
  ];
}

export function getRevealDialogue(clueCount: number): DialogueLine[] {
  const bonusText =
    clueCount >= 3
      ? "你提前摸清了老狸全部底细！开战自带【看破底细】：满三格镜光，首照伤害暴涨！"
      : "古镜金光直射西厢，再也藏不住这只千年老狸了！";
  return [
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "啊——！！拿开！快把你手里那面破铜镜拿开！！这金光照在皮肉上跟滚油浇铁一样……你到底是什么人？！",
    },
    {
      speaker: "王度",
      portrait: "wangdu",
      text: "脸皮都裂成碎壳了，那条大尾巴还往哪儿藏？华山老庙里蹲了一千年的老狸，今天撞上侯先生的古镜，算你倒霉！",
    },
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "老娘在华山庙前忍了一千年冷香苦雨，好不容易披张人皮来长安城外蹭口热酒……既然你不肯装糊涂，今天拼着散尽道行，我也得把你这面鬼镜子拍碎！",
    },
    {
      speaker: "八寸古铜镜",
      portrait: "mirror",
      text: `${bonusText}\n战术提醒：老狸会吐香灰雾隐身并唤出狐影——用【举镜直照】破隐清怪，她吸气蓄力大招时立刻用【敲镜清音】震晕打断！`,
    },
  ];
}

export function getPostCombatChoiceDialogue(hasWine: boolean): DialogueLine[] {
  const wineChoiceLabel = hasWine
    ? "照原著：递上顺手拿来的【长乐陈酿】，让她喝痛快了体面伏法"
    : "照原著：回正堂端来一大碗烈酒，让她喝痛快了体面伏法";

  return [
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "咳……行了，别照了。一千年攒下来的道行全叫这面镜子烤干了，今天这道坎儿我是迈不过去了。",
    },
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "说起来倒也可笑，我在华山庙前听了千年木鱼，没害过一条人命，就贪恋人间这一身绸缎、一碗热酒……结果偏偏栽在你这位辞官回家的书生手里。",
    },
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "王大人，横竖是个死。临走前能不能赏我最后一大碗好酒，让我痛痛快快喝醉了再闭眼？",
      choices: [
        { label: wineChoiceLabel, action: "ending_wine" },
        { label: "收起古镜放她一马：滚回华山深山，以后绝不许再进人烟地", action: "ending_spare" },
      ],
    },
  ];
}

export function getEndingDialogue(ending: "wine" | "spare"): DialogueLine[] {
  if (ending === "wine") {
    return [
      {
        speaker: "华山千年老狸 · 鹦鹉",
        portrait: "yingwu_demon",
        text: "好酒！够烈！哈哈……一千年修成一回人样，临了还能在长安城外的雨夜喝上这么一碗，值了！",
      },
      {
        speaker: "八寸古铜镜",
        portrait: "mirror",
        text: "老狸仰头喝干碗里烈酒，靠着西厢木柱哼起一段荒凉凄清的山歌，声音渐渐低下去。天边泛白雨势渐歇时，青石板上只剩一只安静蜷缩的老褐狸，周身妖气干干净净。",
      },
      {
        speaker: "程雄",
        portrait: "chengxiong",
        text: "我的老天爷……王兄弟，昨晚多亏你和这面宝贝铜镜！不过说来也怪，这老狐狸临走倒挺体面。走，进屋喝碗热粥暖暖胃，歇足了再进长安！",
      },
      {
        speaker: "第一回完 · 下一站：芮城县衙",
        portrait: "wangdu",
        text: "【结局一：一碗断肠酒（忠于《古镜记》原著）】\n你擦净古镜收进木匣，把长乐坡这一夜原原本本记进游记。半年后你外放去做芮城县令——听说县衙大堂前长着一棵几百年的老枣树，历任县官不磕头烧香就得丢命……",
        choices: [{ label: "重新体验长乐坡这一夜", action: "restart" }],
      },
    ];
  }

  return [
    {
      speaker: "华山千年老狸 · 鹦鹉",
      portrait: "yingwu_demon",
      text: "……你真肯把镜子收起来？行，王度，你这人比手里那块铜疙瘩心软。今天这碗没喝上的酒我记在账上，往后你在深山老林撞上难处，说不定还能还你个人情。",
    },
    {
      speaker: "八寸古铜镜",
      portrait: "mirror",
      text: "她一瘸一拐跃上青瓦院墙，回头望了眼暖灯通明的正堂，转眼钻进暴雨夜色。腰间的古镜轻轻震出一声低鸣，不知是叹气还是警醒。",
    },
    {
      speaker: "老仆陈伯",
      portrait: "chenbo",
      text: "公子，您这心肠也太软和了！放走一只千年老狸……不过话说回来，她在院里待了半个月，除了偷喝两口老酒，倒真没伤过谁。",
    },
    {
      speaker: "第一回完 · 下一站：芮城县衙",
      portrait: "wangdu",
      text: "【结局二：雨夜留一线（分支结局）】\n长乐坡重归宁静，只是你知道华山深处多了一双记着你的青眼睛。半年后你赴任芮城县令，百年古枣树下的怪事正等着你……",
        choices: [{ label: "重新体验长乐坡这一夜", action: "restart" }],
      },
  ];
}
