import React, { useState, useEffect } from "react";
import {
  Home,
  BookOpen,
  RotateCcw,
  PenLine,
  Flame,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Languages,
  Calendar,
  ArrowRight,
  GraduationCap,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  FileText,
  Award,
  LogOut,
} from "lucide-react";
import { supabase } from "./supabaseClient";
import Auth from "./Auth";

/* ============================== DESIGN TOKENS ============================== */
const C = {
  bg: "#EEF1F5",
  ink: "#15181D",
  inkSoft: "#667085",
  inkFaint: "#9AA3AF",
  line: "rgba(15,23,42,0.08)",
  card: "rgba(255,255,255,0.72)",
  fill: "rgba(15,23,42,0.045)",
  blue: "#0A84FF",
  blueSoft: "rgba(10,132,255,0.12)",
  teal: "#0D9488",
  tealSoft: "rgba(13,148,136,0.12)",
  gold: "#CA8A04",
  goldSoft: "rgba(202,138,4,0.14)",
  red: "#E11D48",
  redSoft: "rgba(225,29,72,0.12)",
};

/* ================================ UTILITIES ================================ */
function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function todayStr() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function addDays(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function highlightWord(example, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(" + escaped + ")", "i");
  const parts = example.split(re);
  return parts.map((part, i) =>
    re.test(part) && part.length > 0 && i % 2 === 1 ? (
      <strong key={i} style={{ color: C.blue }}>
        {part}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}
function extractJson(text) {
  const cleaned = text.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    /* fall through */
  }
  const startArr = cleaned.indexOf("[");
  const startObj = cleaned.indexOf("{");
  let start = -1;
  let endChar = "";
  if (startArr !== -1 && (startObj === -1 || startArr < startObj)) {
    start = startArr;
    endChar = "]";
  } else if (startObj !== -1) {
    start = startObj;
    endChar = "}";
  }
  if (start !== -1) {
    const end = cleaned.lastIndexOf(endChar);
    if (end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
  }
  throw new Error("Could not parse JSON from AI response");
}
async function callClaude(promptText) {
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: promptText }),
  });
  if (!response.ok) {
    const errJson = await response.json().catch(() => ({}));
    throw new Error(errJson.error || "AI request failed");
  }
  const json = await response.json();
  if (!json.text) throw new Error("Empty response");
  return json.text;
}

/* ================================ CONTENT DATA ================================ */
const TRACKS = [
  { id: "admin", name: "Admin Professional", blurb: "Vocabulary and grammar for talking with customers and parents at work." },
  { id: "general", name: "General English", blurb: "Everyday English for daily life, small talk, and casual situations." },
];

const LEVELS = [
  { id: "beginner", name: "Beginner", tagline: "Everyday basics", color: C.teal, colorSoft: C.tealSoft },
  { id: "intermediate", name: "Intermediate", tagline: "Real situations", color: C.gold, colorSoft: C.goldSoft },
  { id: "advanced", name: "Advanced", tagline: "Nuance & tone", color: C.red, colorSoft: C.redSoft },
];

const LESSONS = [
  {
    id: "beg-1", track: "admin", level: "beginner", title: "Greetings & Introducing Yourself", grammarTopic: "Simple Present Tense",
    grammar: {
      en: "Use the simple present tense to talk about facts, routines, and your job. Structure: subject + base verb (add -s for he/she/it). Example: I work at a clinic. She helps customers every day.",
      zh: "简单现在时用于描述事实、日常习惯和你的工作。结构：主语 + 动词原形（第三人称单数加 s）。例如：I work at a clinic.（我在诊所工作。）She helps customers every day.（她每天都帮助顾客。）",
    },
    grammarQuestion: { question: "Which sentence correctly uses the simple present tense for a routine?", options: ["She help customers every day.", "She helps customers every day.", "She helping customers every day.", "She is helps customers every day."], answer: "She helps customers every day." },
    vocab: [
      { id: "beg1-greet", word: "greet", pos: "v.", en: "to say hello to someone in a friendly way", zh: "问候，打招呼", example: "I greet every customer with a smile." },
      { id: "beg1-assist", word: "assist", pos: "v.", en: "to help someone do something", zh: "帮助，协助", example: "Can I assist you with the form?" },
      { id: "beg1-inquiry", word: "inquiry", pos: "n.", en: "a question asking for information", zh: "询问，查询", example: "She has an inquiry about the fees." },
      { id: "beg1-appointment", word: "appointment", pos: "n.", en: "an arranged time to meet someone", zh: "预约，约定", example: "Your appointment is at 3 pm." },
      { id: "beg1-available", word: "available", pos: "adj.", en: "free or able to be used", zh: "有空的，可用的", example: "Mr. Tan is available tomorrow." },
    ],
  },
  {
    id: "beg-2", track: "admin", level: "beginner", title: "Asking & Giving Information", grammarTopic: "Wh- Questions",
    grammar: {
      en: "Wh- questions start with What, Where, When, Who, Why, or How and ask for specific information. Structure: Wh-word + auxiliary verb + subject + main verb? Example: What time does the office open?",
      zh: "Wh-疑问句以 What, Where, When, Who, Why, How 开头，用来询问具体信息。结构：疑问词 + 助动词 + 主语 + 动词？例如：What time does the office open?（办公室几点开门？）",
    },
    grammarQuestion: { question: "Which is a correctly formed Wh- question?", options: ["What time the office opens?", "What time does the office open?", "What time do the office opens?", "What time the office does open?"], answer: "What time does the office open?" },
    vocab: [
      { id: "beg2-inform", word: "inform", pos: "v.", en: "to tell someone official information", zh: "通知，告知", example: "Please inform the parents about the change." },
      { id: "beg2-confirm", word: "confirm", pos: "v.", en: "to say that something is definitely true or agreed", zh: "确认", example: "I will confirm your booking by email." },
      { id: "beg2-schedule", word: "schedule", pos: "n.", en: "a plan of times when things will happen", zh: "时间表，安排", example: "Let me check the schedule for you." },
      { id: "beg2-require", word: "require", pos: "v.", en: "to need something", zh: "需要，要求", example: "You may require additional documents." },
      { id: "beg2-detail", word: "detail", pos: "n.", en: "a small piece of information", zh: "细节，详情", example: "Could you provide more detail on this?" },
    ],
  },
  {
    id: "beg-3", track: "admin", level: "beginner", title: "Making Polite Requests", grammarTopic: "Modal Verbs for Politeness",
    grammar: {
      en: "Use Could, Would, or Can before a verb to make a request sound polite. Could you is the most polite; Can you is more casual. Example: Could you please wait a moment?",
      zh: "用 Could、Would、Can 加动词来表示礼貌的请求。Could you 最礼貌；Can you 比较随意。例如：Could you please wait a moment?（请您稍等一下好吗？）",
    },
    grammarQuestion: { question: "Which is the most polite way to make a request?", options: ["Give me the form.", "Could you please give me the form?", "You give me the form now.", "Form, please, now."], answer: "Could you please give me the form?" },
    vocab: [
      { id: "beg3-kindly", word: "kindly", pos: "adv.", en: "in a polite way (used to soften a request)", zh: "请，劳驾", example: "Kindly fill in this form." },
      { id: "beg3-request", word: "request", pos: "n./v.", en: "to politely or formally ask for something", zh: "请求，要求", example: "We received your request." },
      { id: "beg3-prefer", word: "prefer", pos: "v.", en: "to like one thing more than another", zh: "更喜欢，倾向于", example: "Would you prefer morning or afternoon?" },
      { id: "beg3-arrange", word: "arrange", pos: "v.", en: "to plan or organize something in advance", zh: "安排", example: "I will arrange a callback for you." },
      { id: "beg3-patience", word: "patience", pos: "n.", en: "the ability to stay calm while waiting", zh: "耐心", example: "Thank you for your patience." },
    ],
  },
  {
    id: "int-1", track: "admin", level: "intermediate", title: "Handling Complaints", grammarTopic: "Past Tense & Present Perfect",
    grammar: {
      en: "Use the past tense for a finished action at a specific time (I called yesterday). Use the present perfect for an action that connects the past to now (I have called three times). Structure: have/has + past participle.",
      zh: "过去时用于描述过去某个特定时间已完成的动作（I called yesterday.）。现在完成时用于连接过去与现在的动作（I have called three times.）。结构：have/has + 过去分词。",
    },
    grammarQuestion: { question: "Which sentence uses the present perfect correctly?", options: ["I have called three times yesterday.", "I have called three times already.", "I called three times already, have.", "I have call three times."], answer: "I have called three times already." },
    vocab: [
      { id: "int1-apologize", word: "apologize", pos: "v.", en: "to say sorry for something", zh: "道歉", example: "I apologize for the delay." },
      { id: "int1-resolve", word: "resolve", pos: "v.", en: "to find a solution to a problem", zh: "解决", example: "We will resolve this issue today." },
      { id: "int1-inconvenience", word: "inconvenience", pos: "n.", en: "trouble or difficulty caused to someone", zh: "不便", example: "Sorry for the inconvenience caused." },
      { id: "int1-complaint", word: "complaint", pos: "n.", en: "a statement that something is unsatisfactory", zh: "投诉，抱怨", example: "She filed a complaint about the delay." },
      { id: "int1-refund", word: "refund", pos: "n./v.", en: "money given back to a customer", zh: "退款", example: "You are eligible for a full refund." },
    ],
  },
  {
    id: "int-2", track: "admin", level: "intermediate", title: "Phone & Email Etiquette", grammarTopic: "First Conditional",
    grammar: {
      en: "The first conditional describes a real, possible future result. Structure: If + present simple, ... will + base verb. Example: If you send the form today, we will process it tomorrow.",
      zh: "第一条件句用于描述真实可能发生的未来结果。结构：If + 现在简单时, ... will + 动词原形。例如：If you send the form today, we will process it tomorrow.（如果你今天寄出表格，我们明天就会处理。）",
    },
    grammarQuestion: { question: "Complete the sentence: \"If you send the form today, we ___ it tomorrow.\"", options: ["process", "will process", "processed", "processing"], answer: "will process" },
    vocab: [
      { id: "int2-regarding", word: "regarding", pos: "prep.", en: "about; concerning a topic", zh: "关于", example: "I am writing regarding your inquiry." },
      { id: "int2-attach", word: "attach", pos: "v.", en: "to add a file to an email", zh: "附上，附加", example: "Please attach the completed form." },
      { id: "int2-followup", word: "follow up", pos: "phr.v.", en: "to check on something again later", zh: "跟进", example: "I will follow up next week." },
      { id: "int2-urgent", word: "urgent", pos: "adj.", en: "needing immediate attention", zh: "紧急的", example: "This matter is urgent." },
      { id: "int2-respond", word: "respond", pos: "v.", en: "to reply to someone", zh: "回应，回复", example: "Please respond by Friday." },
    ],
  },
  {
    id: "int-3", track: "admin", level: "intermediate", title: "Explaining Procedures", grammarTopic: "Passive Voice",
    grammar: {
      en: "The passive voice focuses on the action or result, not on who does it. Structure: be + past participle. Example: The form is processed within three days. (Active: We process the form.)",
      zh: "被动语态强调动作或结果，而不是谁做的。结构：be + 过去分词。例如：The form is processed within three days.（表格会在三天内处理完毕。）",
    },
    grammarQuestion: { question: "Which sentence is written in the passive voice?", options: ["We process the form in three days.", "The form is processed within three days.", "Processing the form takes three days.", "They will process the form."], answer: "The form is processed within three days." },
    vocab: [
      { id: "int3-procedure", word: "procedure", pos: "n.", en: "an official way of doing something", zh: "程序，步骤", example: "Please follow this procedure." },
      { id: "int3-submit", word: "submit", pos: "v.", en: "to give a document for approval", zh: "提交", example: "Submit the form before Friday." },
      { id: "int3-process", word: "process", pos: "v.", en: "to deal with something officially", zh: "处理", example: "It takes three days to process." },
      { id: "int3-deadline", word: "deadline", pos: "n.", en: "the latest time something must be done", zh: "截止日期", example: "The deadline is next Monday." },
      { id: "int3-document", word: "document", pos: "n.", en: "an official paper with information", zh: "文件", example: "Please bring the required documents." },
    ],
  },
  {
    id: "adv-1", track: "admin", level: "advanced", title: "Negotiating & Persuading", grammarTopic: "Reported Speech",
    grammar: {
      en: "Reported speech tells what someone said without quoting their exact words; verb tenses usually shift one step back. Example: \"I will call you\" becomes She said she would call me.",
      zh: "间接引语用来转述别人说的话，通常时态要往前推一步。例如：\"I will call you\" 变成 She said she would call me.（她说她会打电话给我。）",
    },
    grammarQuestion: { question: "Change to reported speech: She said, \"I will call you.\"", options: ["She said she will call me.", "She said she would call me.", "She said she calls me.", "She said I will call her."], answer: "She said she would call me." },
    vocab: [
      { id: "adv1-negotiate", word: "negotiate", pos: "v.", en: "to discuss something in order to reach an agreement", zh: "谈判，协商", example: "We can negotiate a better rate." },
      { id: "adv1-compromise", word: "compromise", pos: "n./v.", en: "an agreement where each side gives up something", zh: "妥协，折中", example: "Let's find a compromise." },
      { id: "adv1-benefit", word: "benefit", pos: "n.", en: "an advantage or helpful result", zh: "好处，利益", example: "This plan has many benefits." },
      { id: "adv1-propose", word: "propose", pos: "v.", en: "to suggest a plan or idea", zh: "提议，建议", example: "I propose we meet on Monday." },
      { id: "adv1-alternative", word: "alternative", pos: "n.", en: "another option or choice", zh: "替代方案", example: "Here is an alternative solution." },
    ],
  },
  {
    id: "adv-2", track: "admin", level: "advanced", title: "Professional Tone & Diplomacy", grammarTopic: "Hedging Language",
    grammar: {
      en: "Hedging softens a statement so it sounds less direct or forceful — useful for polite disagreement. Example: \"That's wrong\" becomes \"I'm not sure that's quite right\" or \"It might be worth double-checking.\"",
      zh: "缓和语气用于让陈述听起来不那么直接或强硬，适合礼貌地表达不同意见。例如：\"That's wrong\" 可改为 \"I'm not sure that's quite right.\"（我不太确定这是否正确。）",
    },
    grammarQuestion: { question: "Which is the more diplomatic (softened) way to disagree?", options: ["That's wrong.", "I'm not sure that's quite right.", "No, you're mistaken.", "That is completely incorrect."], answer: "I'm not sure that's quite right." },
    vocab: [
      { id: "adv2-diplomatic", word: "diplomatic", pos: "adj.", en: "careful not to upset or offend people", zh: "圆滑的，有外交手腕的", example: "She gave a diplomatic answer." },
      { id: "adv2-tactful", word: "tactful", pos: "adj.", en: "careful and sensitive when dealing with others", zh: "得体的，圆滑的", example: "He was tactful when declining the request." },
      { id: "adv2-clarify", word: "clarify", pos: "v.", en: "to make something clearer or easier to understand", zh: "澄清，说明", example: "Let me clarify the policy." },
      { id: "adv2-reassure", word: "reassure", pos: "v.", en: "to say something to make someone feel less worried", zh: "安慰，使安心", example: "I reassured the parent about safety." },
      { id: "adv2-escalate", word: "escalate", pos: "v.", en: "to pass a problem to someone with more authority", zh: "上报，升级处理", example: "I will escalate this to my manager." },
    ],
  },
  {
    id: "adv-3", track: "admin", level: "advanced", title: "Cross-Cultural Communication", grammarTopic: "Complex Sentences with Connectors",
    grammar: {
      en: "Connectors like although, because, since, and while join two ideas in one sentence and show how they relate. Example: Although she was busy, she answered every call.",
      zh: "连接词如 although, because, since, while 用来连接两个意思，并显示它们之间的关系。例如：Although she was busy, she answered every call.（虽然她很忙，但她还是接了每一个电话。）",
    },
    grammarQuestion: { question: "Choose the sentence that correctly uses a connector to join two ideas.", options: ["She was busy. She answered every call.", "Although she was busy, she answered every call.", "She was busy, answered every call.", "Because she answered every call she was busy."], answer: "Although she was busy, she answered every call." },
    vocab: [
      { id: "adv3-courteous", word: "courteous", pos: "adj.", en: "polite and respectful", zh: "礼貌的，谦恭的", example: "Always be courteous to visitors." },
      { id: "adv3-formal", word: "formal", pos: "adj.", en: "following official rules or style", zh: "正式的", example: "Use formal language in emails." },
      { id: "adv3-informal", word: "informal", pos: "adj.", en: "relaxed and friendly, not official", zh: "非正式的", example: "We can be informal with regular customers." },
      { id: "adv3-tone", word: "tone", pos: "n.", en: "the general feeling or attitude in speech or writing", zh: "语气", example: "Keep a friendly tone in your emails." },
      { id: "adv3-nuance", word: "nuance", pos: "n.", en: "a small but important difference in meaning", zh: "细微差别", example: "There is a nuance between 'can' and 'could'." },
    ],
  },
  {
    id: "gen-1", track: "general", level: "beginner", title: "Talking About Your Weekend", grammarTopic: "Simple Past Tense",
    grammar: {
      en: "Use the simple past tense to talk about finished actions in the past. Regular verbs add -ed; irregular verbs change form. Example: I visited my parents. We watched a movie.",
      zh: "简单过去时用于描述过去已完成的动作。规则动词加 -ed；不规则动词有特殊变化。例如：I visited my parents.（我拜访了父母。）We watched a movie.（我们看了电影。）",
    },
    grammarQuestion: { question: "Which sentence correctly uses the simple past tense?", options: ["I visit my parents yesterday.", "I visited my parents yesterday.", "I visiting my parents yesterday.", "I have visit my parents yesterday."], answer: "I visited my parents yesterday." },
    vocab: [
      { id: "gen1-visit", word: "visit", pos: "v.", en: "to go see a person or place", zh: "拜访，参观", example: "I visited my parents last weekend." },
      { id: "gen1-cook", word: "cook", pos: "v.", en: "to prepare food by heating it", zh: "做饭，烹饪", example: "She cooked dinner for the family." },
      { id: "gen1-watch", word: "watch", pos: "v.", en: "to look at something for a period of time", zh: "观看", example: "We watched a movie together." },
      { id: "gen1-travel", word: "travel", pos: "v.", en: "to go from one place to another, often for a trip", zh: "旅行", example: "They traveled to Penang last month." },
      { id: "gen1-relax", word: "relax", pos: "v.", en: "to rest and stop feeling worried or tense", zh: "放松", example: "I relaxed at home all Sunday." },
    ],
  },
  {
    id: "gen-2", track: "general", level: "intermediate", title: "Small Talk & Everyday Opinions", grammarTopic: "Comparatives & Superlatives",
    grammar: {
      en: "Comparatives compare two things (add -er or use more); superlatives compare three or more (add -est or use most). Example: This cafe is busier than that one. It is the busiest cafe in town.",
      zh: "比较级用于比较两者（加 -er 或用 more）；最高级用于比较三者或以上（加 -est 或用 most）。例如：This cafe is busier than that one.（这家咖啡馆比那家忙。）It is the busiest cafe in town.（它是镇上最忙的咖啡馆。）",
    },
    grammarQuestion: { question: "Choose the correct superlative sentence.", options: ["This is the more busy cafe in town.", "This is the busiest cafe in town.", "This is busier cafe in town.", "This is the most busiest cafe in town."], answer: "This is the busiest cafe in town." },
    vocab: [
      { id: "gen2-weather", word: "weather", pos: "n.", en: "the condition of the sky and temperature outside", zh: "天气", example: "The weather is lovely today." },
      { id: "gen2-traffic", word: "traffic", pos: "n.", en: "the cars and vehicles moving on the road", zh: "交通，车流", example: "The traffic was terrible this morning." },
      { id: "gen2-hobby", word: "hobby", pos: "n.", en: "an activity you do for fun in your free time", zh: "爱好", example: "Gardening is my favorite hobby." },
      { id: "gen2-recommend", word: "recommend", pos: "v.", en: "to suggest that something is good or suitable", zh: "推荐", example: "Can you recommend a good restaurant?" },
      { id: "gen2-opinion", word: "opinion", pos: "n.", en: "what you think or believe about something", zh: "意见，看法", example: "What is your opinion on the new policy?" },
    ],
  },
  {
    id: "gen-3", track: "general", level: "advanced", title: "Expressing Opinions & Light Debate", grammarTopic: "Contrast Connectors",
    grammar: {
      en: "Contrast connectors like however and on the other hand show that two ideas are different or opposite. Example: I like the plan. However, I have one concern.",
      zh: "转折连接词如 however, on the other hand 用来表示两个想法不同或相反。例如：I like the plan. However, I have one concern.（我喜欢这个计划，不过我有一个顾虑。）",
    },
    grammarQuestion: { question: "Which sentence correctly uses a contrast connector?", options: ["I like the plan, so I have one concern.", "I like the plan. However, I have one concern.", "I like the plan, because I have one concern.", "I like the plan, and then I have one concern."], answer: "I like the plan. However, I have one concern." },
    vocab: [
      { id: "gen3-perspective", word: "perspective", pos: "n.", en: "a particular way of thinking about something", zh: "观点，角度", example: "Try to see it from her perspective." },
      { id: "gen3-controversial", word: "controversial", pos: "adj.", en: "causing a lot of disagreement", zh: "有争议的", example: "It's a controversial topic." },
      { id: "gen3-argument", word: "argument", pos: "n.", en: "a set of reasons given to support an idea", zh: "论点，论据", example: "She made a strong argument." },
      { id: "gen3-evidence", word: "evidence", pos: "n.", en: "facts or information that show something is true", zh: "证据", example: "We need more evidence before deciding." },
      { id: "gen3-convince", word: "convince", pos: "v.", en: "to make someone believe or agree to something", zh: "说服", example: "He convinced me to try it." },
    ],
  },
];

const VOCAB_BY_ID = {};
LESSONS.forEach((l) => l.vocab.forEach((v) => (VOCAB_BY_ID[v.id] = { ...v, lessonId: l.id, lessonTitle: l.title })));

const NOTICE_PHRASES = [
  { en: "We wish to inform you that...", zh: "我们谨此通知您……" },
  { en: "Please be advised that...", zh: "请注意……" },
  { en: "Kindly note that...", zh: "请留意……" },
  { en: "We apologize for any inconvenience caused.", zh: "对于造成的不便，我们深表歉意。" },
  { en: "Should you have any questions, please feel free to contact us.", zh: "如有任何疑问，请随时与我们联系。" },
  { en: "Thank you for your understanding and cooperation.", zh: "感谢您的理解与配合。" },
];

const DEFAULT_DATA = {
  completedLessons: {},
  streak: { current: 0, longest: 0, lastDate: null },
  xp: 0,
  srs: {},
  activityLog: [],
  notices: [],
  customLessons: [],
  track: "admin",
};

/* ================================ GLOBAL STYLE ================================ */
function GlobalStyles() {
  return (
    <style>{`
      .glass-nav { backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%); }
      .glass-card { backdrop-filter: blur(14px) saturate(160%); -webkit-backdrop-filter: blur(14px) saturate(160%); }
      .press { transition: transform 0.15s ease; }
      .press:active { transform: scale(0.96); }
      .flip-card-inner { transition: transform 0.6s cubic-bezier(0.34,1.56,0.64,1); transform-style: preserve-3d; }
      .flip-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
      .view-enter { animation: viewEnter 0.35s cubic-bezier(0.22,1,0.36,1) both; }
      .badge-3d { animation: badgeFlipIn 0.9s cubic-bezier(0.34,1.56,0.64,1) both; }
      .sweep-anim { animation: sweep 1.6s ease-out 0.9s 1 both; }
      .particle { animation: floatUp 1.2s ease-out both; }
      @keyframes viewEnter { from { opacity:0; transform: translateY(12px) scale(0.985);} to {opacity:1; transform:translateY(0) scale(1);} }
      @keyframes badgeFlipIn { 0% {opacity:0; transform: perspective(900px) rotateY(-110deg) scale(0.6);} 55% {opacity:1; transform: perspective(900px) rotateY(12deg) scale(1.06);} 100% {opacity:1; transform: perspective(900px) rotateY(0deg) scale(1);} }
      @keyframes sweep { 0% { transform: translateX(-160%) skewX(-20deg);} 100% { transform: translateX(220%) skewX(-20deg);} }
      @keyframes floatUp { 0% {opacity:0; transform: translateY(0) scale(0.4);} 20% {opacity:1;} 100% {opacity:0; transform: translateY(-60px) scale(1);} }
    `}</style>
  );
}

/* ================================ SMALL PIECES ================================ */
function GlassCard({ children, className = "", style = {}, tint }) {
  const tintBg = tint === "blue" ? C.blueSoft : tint === "teal" ? C.tealSoft : tint === "gold" ? C.goldSoft : tint === "red" ? C.redSoft : C.card;
  return (
    <div className={`glass-card rounded-3xl border ${className}`} style={{ backgroundColor: tintBg, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 2px rgba(15,23,42,0.04), 0 12px 28px -10px rgba(15,23,42,0.14)", ...style }}>
      {children}
    </div>
  );
}

function LevelBadge({ levelId, small }) {
  const lvl = LEVELS.find((l) => l.id === levelId);
  if (!lvl) return null;
  return (
    <span style={{ backgroundColor: lvl.colorSoft, color: lvl.color }} className={`inline-flex items-center rounded-full font-semibold uppercase tracking-wide ${small ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
      {lvl.name}
    </span>
  );
}

function TopicPill({ topic, small }) {
  return (
    <span style={{ backgroundColor: C.blueSoft, color: C.blue }} className={`inline-flex items-center gap-1 rounded-full font-semibold ${small ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
      <Sparkles size={small ? 9 : 11} /> {topic}
    </span>
  );
}

function Eyebrow({ children }) {
  return (
    <div style={{ color: C.inkSoft }} className="text-[11px] tracking-[0.1em] uppercase font-semibold mb-1">
      {children}
    </div>
  );
}

function SegmentedControl({ options, value, onChange }) {
  return (
    <div style={{ backgroundColor: C.fill }} className="inline-flex rounded-2xl p-1 gap-1 w-full sm:w-auto">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button key={opt.value} onClick={() => onChange(opt.value)} className="press flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-semibold uppercase tracking-wide transition-all duration-200" style={active ? { backgroundColor: "#fff", color: C.ink, boxShadow: "0 1px 2px rgba(15,23,42,0.08), 0 4px 10px -4px rgba(15,23,42,0.18)" } : { backgroundColor: "transparent", color: C.inkSoft }}>
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Spinner({ size = 16, color }) {
  const c = color || C.blue;
  return <div style={{ width: size, height: size, borderColor: c + "33", borderTopColor: c }} className="rounded-full border-2 animate-spin shrink-0" />;
}

function Badge3D({ size = 48, icon: Icon = CheckCircle2, sweep = false, particles = false }) {
  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <div className="badge-3d relative rounded-full flex items-center justify-center overflow-hidden" style={{ width: size, height: size, background: "linear-gradient(135deg, #EAF3FF, #ffffff 55%)", border: "1px solid rgba(255,255,255,0.9)", boxShadow: `0 ${Math.round(size / 6)}px ${Math.round(size / 3)}px -${Math.round(size / 10)}px rgba(10,132,255,0.3), inset 0 1px 0 rgba(255,255,255,0.9)` }}>
        <Icon size={Math.round(size * 0.42)} color={C.blue} />
        {sweep && <div className="sweep-anim absolute inset-y-0" style={{ width: "50%", left: "-30%", background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.85), transparent)" }} />}
      </div>
      {particles &&
        Array.from({ length: 10 }).map((_, i) => {
          const angle = (i / 10) * Math.PI * 2;
          const dist = size * 0.4;
          return <div key={i} className="particle absolute rounded-full" style={{ width: 6, height: 6, left: `calc(50% + ${Math.cos(angle) * dist}px)`, top: `calc(50% + ${Math.sin(angle) * dist}px)`, backgroundColor: i % 2 === 0 ? C.blue : C.gold, animationDelay: `${0.5 + i * 0.05}s` }} />;
        })}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div style={{ backgroundColor: C.bg }} className="min-h-[100dvh] w-full flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Spinner size={36} />
        <div style={{ color: C.inkSoft }} className="text-xs font-semibold uppercase tracking-wide">
          Opening ClearTalk...
        </div>
      </div>
    </div>
  );
}

/* ================================ FLIP CARDS (3D) ================================ */
function FlipVocabCard({ v }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div onClick={() => setFlipped((f) => !f)} style={{ perspective: "1200px" }} className="cursor-pointer select-none">
      <div className="flip-card-inner relative w-full" style={{ minHeight: 172, transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-4 flex flex-col" style={{ backgroundColor: C.card, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 20px -10px rgba(15,23,42,0.14)" }}>
          <div className="flex items-baseline gap-2 mb-1">
            <span style={{ color: C.ink }} className="font-bold">{v.word}</span>
            <span style={{ color: C.inkFaint }} className="text-xs italic">{v.pos}</span>
          </div>
          <p style={{ color: C.ink }} className="text-sm leading-snug mb-2">{v.en}</p>
          <p style={{ color: C.inkSoft, borderColor: C.line }} className="text-xs italic border-t pt-2 leading-snug mt-auto">{highlightWord(v.example, v.word)}</p>
          <div style={{ color: C.blue }} className="text-[9px] font-bold uppercase tracking-wide mt-2 flex items-center gap-1"><Languages size={10} /> Tap for 中文</div>
        </div>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-4 flex flex-col items-start justify-center" style={{ transform: "rotateY(180deg)", backgroundColor: C.blueSoft, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 20px -10px rgba(15,23,42,0.14)" }}>
          <span style={{ color: C.inkFaint }} className="text-xs italic mb-1">{v.word}</span>
          <p style={{ color: C.blue }} className="text-xl font-bold leading-snug">{v.zh}</p>
        </div>
      </div>
    </div>
  );
}

function FlipGrammarCard({ lesson }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div onClick={() => setFlipped((f) => !f)} style={{ perspective: "1200px" }} className="cursor-pointer select-none">
      <div className="flip-card-inner relative w-full" style={{ minHeight: 150, transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-5" style={{ backgroundColor: C.card, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 20px -10px rgba(15,23,42,0.14)" }}>
          <Eyebrow>Grammar point · {lesson.grammarTopic}</Eyebrow>
          <p style={{ color: C.ink }} className="text-sm leading-relaxed">{lesson.grammar.en}</p>
          <div style={{ color: C.blue }} className="text-[9px] font-bold uppercase tracking-wide mt-3 flex items-center gap-1"><Languages size={10} /> Tap for 中文</div>
        </div>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-5" style={{ transform: "rotateY(180deg)", backgroundColor: C.blueSoft, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 20px -10px rgba(15,23,42,0.14)" }}>
          <Eyebrow>语法点 · {lesson.grammarTopic}</Eyebrow>
          <p style={{ color: C.ink }} className="text-sm leading-relaxed">{lesson.grammar.zh}</p>
        </div>
      </div>
    </div>
  );
}

function ReviewFlipCard({ v, flipped }) {
  return (
    <div style={{ perspective: "1200px" }} className="w-full">
      <div className="flip-card-inner relative w-full" style={{ minHeight: 220, transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-8 flex flex-col items-center justify-center text-center gap-3" style={{ backgroundColor: C.card, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 24px -10px rgba(15,23,42,0.16)" }}>
          <div style={{ color: C.ink }} className="text-2xl font-bold">{v.word}</div>
          <p style={{ color: C.inkSoft }} className="text-sm italic">{highlightWord(v.example.replace(new RegExp(v.word, "i"), "＿＿＿＿"), "＿＿＿＿")}</p>
        </div>
        <div className="flip-face glass-card absolute inset-0 rounded-3xl border p-8 flex flex-col items-center justify-center text-center gap-2" style={{ transform: "rotateY(180deg)", backgroundColor: C.blueSoft, borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 8px 24px -10px rgba(15,23,42,0.16)" }}>
          <div style={{ color: C.ink }} className="text-lg font-bold">{v.word}</div>
          <p style={{ color: C.ink }} className="text-sm">{v.en}</p>
          <p style={{ color: C.blue }} className="text-base font-semibold">{v.zh}</p>
        </div>
      </div>
    </div>
  );
}

/* ================================ HEADER + BOTTOM NAV ================================ */
function TopHeader({ streak }) {
  return (
    <div className="glass-nav w-full sticky top-0 z-10 border-b" style={{ backgroundColor: "rgba(255,255,255,0.65)", borderColor: C.line }}>
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div style={{ background: `linear-gradient(135deg, ${C.blue}, #4DA3FF)`, boxShadow: "0 4px 12px -2px rgba(10,132,255,0.5), inset 0 1px 0 rgba(255,255,255,0.4)" }} className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0">
            <GraduationCap size={18} color="#fff" />
          </div>
          <div>
            <div style={{ color: C.ink }} className="text-sm font-bold tracking-tight leading-tight">ClearTalk</div>
            <div style={{ color: C.inkFaint }} className="text-[10px] leading-tight">English for work &amp; life</div>
          </div>
        </div>
        <div style={{ backgroundColor: C.goldSoft, color: C.gold }} className="flex items-center gap-1.5 rounded-full px-3 py-1.5">
          <Flame size={14} />
          <span className="font-bold text-xs">{streak.current}</span>
        </div>
      </div>
    </div>
  );
}

function BottomNav({ view, setView, dueCount }) {
  const tabs = [
    { id: "dashboard", label: "Desk", icon: Home },
    { id: "levels", label: "Learn", icon: BookOpen },
    { id: "review", label: "Review", icon: RotateCcw, badge: dueCount },
    { id: "journal", label: "Notes", icon: PenLine },
  ];
  const learnGroup = ["levels", "lessonList", "lesson", "quiz", "result", "topicBuilder"];
  return (
    <div className="glass-nav fixed bottom-0 left-0 right-0 z-20 border-t" style={{ backgroundColor: "rgba(255,255,255,0.72)", borderColor: C.line }}>
      <div className="max-w-5xl mx-auto flex px-2 pt-2" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)" }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = t.id === "levels" ? learnGroup.includes(view) : view === t.id;
          return (
            <button key={t.id} onClick={() => setView(t.id)} className="press relative flex-1 flex flex-col items-center justify-center gap-1 py-1.5 min-w-0">
              <div className="relative flex items-center justify-center rounded-2xl transition-all duration-300" style={{ width: 44, height: 30, backgroundColor: active ? C.blueSoft : "transparent", transform: active ? "scale(1)" : "scale(0.9)" }}>
                <Icon size={19} color={active ? C.blue : C.inkSoft} />
                {t.badge > 0 && <span style={{ backgroundColor: C.red }} className="absolute -top-1 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full text-white text-[8px] font-bold flex items-center justify-center">{t.badge}</span>}
              </div>
              <span className="text-[10px] font-semibold" style={{ color: active ? C.blue : C.inkFaint }}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ DASHBOARD ================================ */
function Dashboard({ data, dueCount, nextLesson, setView, openLesson, quickAdd, setQuickAdd, onQuickSave, onReset, userEmail, onSignOut }) {
  const trackLessons = LESSONS.filter((l) => l.track === data.track);
  const completedInTrack = trackLessons.filter((l) => data.completedLessons[l.id]).length;
  const wordsLearned = Object.keys(data.srs).length;
  const recent = data.activityLog.slice(0, 5);
  const trackMeta = TRACKS.find((t) => t.id === data.track);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Eyebrow>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</Eyebrow>
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight">Welcome back to your desk.</h1>
        <button onClick={() => setView("levels")} style={{ color: C.inkSoft }} className="text-xs mt-1">
          Track: <span style={{ color: C.ink }} className="font-semibold">{trackMeta.name}</span> · switch
        </button>
      </div>

      <button onClick={() => setView("topicBuilder")} className="text-left press">
        <GlassCard tint="blue" className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles size={16} color={C.blue} />
            <span style={{ color: C.ink }} className="text-sm font-semibold">AI Topic Builder — generate vocabulary for any work topic</span>
          </div>
          <ChevronRight size={16} color={C.blue} />
        </GlassCard>
      </button>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Flame} label="Day streak" value={data.streak.current} accent={C.red} />
        <StatCard icon={CheckCircle2} label="Lessons done" value={`${completedInTrack}/${trackLessons.length}`} accent={C.teal} />
        <StatCard icon={Languages} label="Words learned" value={wordsLearned} accent={C.gold} />
        <StatCard icon={Sparkles} label="XP earned" value={data.xp} accent={C.blue} />
      </div>

      {dueCount > 0 && (
        <button onClick={() => setView("review")} className="text-left press">
          <GlassCard tint="teal" className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RotateCcw size={20} color={C.teal} />
              <div>
                <div style={{ color: C.ink }} className="font-semibold text-sm">{dueCount} word{dueCount === 1 ? "" : "s"} ready for review</div>
                <div style={{ color: C.inkSoft }} className="text-xs">A quick flashcard round keeps them in memory.</div>
              </div>
            </div>
            <ChevronRight size={18} color={C.teal} />
          </GlassCard>
        </button>
      )}

      <GlassCard className="p-5">
        <Eyebrow>Continue learning · {trackMeta.name}</Eyebrow>
        {nextLesson ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <LevelBadge levelId={nextLesson.level} small />
                <span style={{ color: C.inkSoft }} className="text-xs">{nextLesson.grammarTopic}</span>
              </div>
              <div style={{ color: C.ink }} className="text-lg font-bold">{nextLesson.title}</div>
            </div>
            <button onClick={() => openLesson(nextLesson)} className="press flex items-center justify-center gap-2 text-white text-xs font-bold uppercase tracking-wide px-4 py-3 rounded-2xl" style={{ backgroundColor: C.blue, boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)" }}>
              Start lesson <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div style={{ color: C.ink }} className="font-semibold">You've completed every lesson in this track! Try the other track, or keep words sharp in Review. 🎉</div>
        )}
      </GlassCard>

      <GlassCard className="p-5">
        <Eyebrow>Log what you learned today</Eyebrow>
        <textarea value={quickAdd} onChange={(e) => setQuickAdd(e.target.value)} placeholder="e.g. Practiced saying 'Could you please...' when a parent called about a late payment." rows={2} style={{ backgroundColor: C.fill, color: C.ink }} className="w-full resize-none rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0" />
        <div className="flex justify-end mt-2">
          <button onClick={onQuickSave} disabled={!quickAdd.trim()} className="press text-xs font-bold uppercase tracking-wide px-4 py-2.5 rounded-xl" style={{ backgroundColor: quickAdd.trim() ? C.ink : C.fill, color: quickAdd.trim() ? "#fff" : C.inkFaint }}>Save entry</button>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <Eyebrow>Recent activity</Eyebrow>
        {recent.length === 0 ? (
          <div style={{ color: C.inkSoft }} className="text-sm py-2">Nothing logged yet — finish a lesson or add a note above to get started.</div>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: C.line }}>
            {recent.map((a) => <ActivityRow key={a.id} activity={a} />)}
          </div>
        )}
        <button onClick={() => setView("journal")} style={{ color: C.inkSoft }} className="text-xs font-semibold uppercase tracking-wide mt-3">View notes →</button>
      </GlassCard>

      <GlassCard className="p-4 flex items-center justify-between">
        <div className="min-w-0">
          <div style={{ color: C.inkFaint }} className="text-[10px] font-semibold uppercase tracking-wide">Signed in as</div>
          <div style={{ color: C.ink }} className="text-xs font-medium truncate">{userEmail}</div>
        </div>
        <button onClick={onSignOut} className="press flex items-center gap-1.5 shrink-0 rounded-xl px-3 py-2 text-[11px] font-bold uppercase tracking-wide" style={{ backgroundColor: C.fill, color: C.inkSoft }}>
          <LogOut size={13} /> Sign out
        </button>
      </GlassCard>

      <button onClick={onReset} style={{ color: C.inkFaint }} className="text-[11px] font-semibold uppercase tracking-wide self-start mb-6">Reset all progress</button>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <GlassCard className="p-3.5 flex flex-col gap-1.5">
      <Icon size={16} color={accent} />
      <div style={{ color: C.ink }} className="text-xl font-bold leading-none">{value}</div>
      <div style={{ color: C.inkSoft }} className="text-[10px] font-semibold uppercase tracking-wide">{label}</div>
    </GlassCard>
  );
}

function ActivityRow({ activity }) {
  const iconMap = { lesson: CheckCircle2, manual: PenLine, review: RotateCcw };
  const colorMap = { lesson: C.teal, manual: C.gold, review: C.blue };
  const Icon = iconMap[activity.type] || PenLine;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon size={14} color={colorMap[activity.type]} className="mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <div style={{ color: C.ink }} className="text-sm leading-snug break-words">{activity.text}</div>
        <div style={{ color: C.inkFaint }} className="text-[10px] font-semibold uppercase tracking-wide mt-0.5">{formatDate(activity.date)}</div>
      </div>
    </div>
  );
}

/* ================================ LEVELS VIEW ================================ */
function LevelsView({ data, onOpenLevel, onChangeTrack, onOpenTopicBuilder }) {
  const trackLessons = LESSONS.filter((l) => l.track === data.track);
  const trackMeta = TRACKS.find((t) => t.id === data.track);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Eyebrow>Choose a track</Eyebrow>
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight">Learn</h1>
      </div>

      <button onClick={onOpenTopicBuilder} className="text-left press">
        <GlassCard tint="blue" className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles size={18} color={C.blue} />
            <div>
              <div style={{ color: C.ink }} className="font-semibold text-sm">AI Topic Builder</div>
              <div style={{ color: C.inkSoft }} className="text-xs">Generate vocabulary for any Malaysian admin work topic</div>
            </div>
          </div>
          <ChevronRight size={16} color={C.blue} />
        </GlassCard>
      </button>

      <SegmentedControl options={TRACKS.map((t) => ({ value: t.id, label: t.name }))} value={data.track} onChange={onChangeTrack} />
      <p style={{ color: C.inkSoft }} className="text-xs -mt-2">{trackMeta.blurb}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {LEVELS.map((lvl) => {
          const lessons = trackLessons.filter((l) => l.level === lvl.id);
          const done = lessons.filter((l) => data.completedLessons[l.id]).length;
          return (
            <button key={lvl.id} onClick={() => onOpenLevel(lvl.id)} className="text-left press">
              <GlassCard className="p-5 h-full">
                <div style={{ backgroundColor: lvl.color }} className="w-full h-1.5 rounded-full mb-4" />
                <div style={{ color: C.ink }} className="text-lg font-bold mb-1">{lvl.name}</div>
                <div style={{ color: C.inkSoft }} className="text-sm mb-4">{lvl.tagline}</div>
                <div className="flex items-center justify-between">
                  <span style={{ color: lvl.color }} className="text-xs font-bold uppercase tracking-wide">{done}/{lessons.length} lessons</span>
                  <ChevronRight size={16} color={C.inkSoft} />
                </div>
              </GlassCard>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ LESSON LIST ================================ */
function LessonListView({ levelId, data, onOpenLesson, onBack }) {
  const lvl = LEVELS.find((l) => l.id === levelId);
  const lessons = LESSONS.filter((l) => l.level === levelId && l.track === data.track);
  return (
    <div className="flex flex-col gap-4">
      <button onClick={onBack} style={{ color: C.inkSoft }} className="press flex items-center gap-1 text-xs font-semibold uppercase tracking-wide w-fit"><ChevronLeft size={14} /> All levels</button>
      <div>
        <LevelBadge levelId={levelId} />
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight mt-2">{lvl.name} lessons</h1>
      </div>
      {lessons.length === 0 ? (
        <GlassCard className="p-5"><div style={{ color: C.inkSoft }} className="text-sm">No lessons yet for this level in this track.</div></GlassCard>
      ) : (
        <div className="flex flex-col gap-3">
          {lessons.map((lesson) => {
            const rec = data.completedLessons[lesson.id];
            return (
              <button key={lesson.id} onClick={() => onOpenLesson(lesson)} className="text-left press">
                <GlassCard className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div style={{ color: C.inkSoft }} className="text-xs font-semibold uppercase tracking-wide mb-0.5">{lesson.grammarTopic}</div>
                    <div style={{ color: C.ink }} className="font-bold">{lesson.title}</div>
                    <div style={{ color: C.inkFaint }} className="text-xs mt-1">{lesson.vocab.length} words {rec ? `· best score ${rec.bestScore}/6` : ""}</div>
                  </div>
                  {rec ? <Badge3D size={40} icon={CheckCircle2} /> : <ChevronRight size={18} color={C.inkSoft} className="shrink-0" />}
                </GlassCard>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ================================ LESSON VIEW ================================ */
function LessonView({ lesson, onBack, onStartQuiz }) {
  return (
    <div className="flex flex-col gap-4">
      <button onClick={onBack} style={{ color: C.inkSoft }} className="press flex items-center gap-1 text-xs font-semibold uppercase tracking-wide w-fit"><ChevronLeft size={14} /> Back</button>
      <div>
        <LevelBadge levelId={lesson.level} small />
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight mt-2">{lesson.title}</h1>
      </div>
      <FlipGrammarCard lesson={lesson} />
      <div>
        <Eyebrow>Key vocabulary ({lesson.vocab.length}) · tap a card to flip</Eyebrow>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
          {lesson.vocab.map((v) => <FlipVocabCard key={v.id} v={v} />)}
        </div>
      </div>
      <button onClick={onStartQuiz} className="press flex items-center justify-center gap-2 text-white text-sm font-bold uppercase tracking-wide px-5 py-4 rounded-2xl mb-4" style={{ backgroundColor: C.blue, boxShadow: "0 10px 24px -8px rgba(10,132,255,0.5)" }}>
        Start activity <ArrowRight size={16} />
      </button>
    </div>
  );
}

/* ================================ QUIZ ================================ */
function QuizView({ quiz, onAnswer, onNext, onExit }) {
  const q = quiz.questions[quiz.index];
  const answered = quiz.selected !== null;
  const isLast = quiz.index === quiz.questions.length - 1;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button onClick={onExit} style={{ color: C.inkSoft }} className="press flex items-center gap-1 text-xs font-semibold uppercase tracking-wide"><ChevronLeft size={14} /> Exit</button>
        <span style={{ color: C.inkSoft }} className="text-xs font-semibold uppercase tracking-wide">Question {quiz.index + 1} of {quiz.questions.length}</span>
      </div>
      <div style={{ backgroundColor: C.fill }} className="w-full h-1.5 rounded-full overflow-hidden">
        <div style={{ backgroundColor: C.blue, width: `${((quiz.index + (answered ? 1 : 0)) / quiz.questions.length) * 100}%` }} className="h-full transition-all duration-300" />
      </div>
      <GlassCard className="p-5">
        <Eyebrow>{q.kind === "grammar" ? "Grammar check" : "Vocabulary"}</Eyebrow>
        <div style={{ color: C.ink }} className="text-lg font-semibold leading-snug">{q.question}</div>
      </GlassCard>
      <div className="flex flex-col gap-2.5">
        {q.options.map((opt) => {
          const isCorrect = opt === q.answer;
          const isSelected = opt === quiz.selected;
          let style = { backgroundColor: C.card, borderColor: "rgba(255,255,255,0.6)", color: C.ink };
          if (answered && isCorrect) style = { backgroundColor: C.tealSoft, borderColor: C.teal, color: C.ink };
          else if (answered && isSelected && !isCorrect) style = { backgroundColor: C.redSoft, borderColor: C.red, color: C.ink };
          return (
            <button key={opt} disabled={answered} onClick={() => onAnswer(opt)} style={style} className="glass-card press text-left border rounded-2xl px-4 py-4 text-sm font-medium flex items-center justify-between transition-colors">
              {opt}
              {answered && isCorrect && <CheckCircle2 size={16} color={C.teal} />}
              {answered && isSelected && !isCorrect && <XCircle size={16} color={C.red} />}
            </button>
          );
        })}
      </div>
      {answered && (
        <button onClick={onNext} className="press flex items-center justify-center gap-2 text-white text-sm font-bold uppercase tracking-wide px-5 py-4 rounded-2xl mb-4" style={{ backgroundColor: C.ink }}>
          {isLast ? "See results" : "Next question"} <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

/* ================================ RESULT ================================ */
function ResultView({ lesson, score, total, onBackToLessons, onDashboard }) {
  const pct = Math.round((score / total) * 100);
  const message = pct >= 80 ? "Excellent work!" : pct >= 60 ? "Good job — keep practicing." : "Keep going. Practice makes perfect.";
  return (
    <div className="flex flex-col items-center gap-5 py-6">
      <Badge3D size={128} icon={Award} sweep particles />
      <div className="text-center">
        <div style={{ color: C.ink }} className="text-3xl font-bold tracking-tight">{score}/{total}</div>
        <div style={{ color: C.inkSoft }} className="text-sm mt-1">{message}</div>
      </div>
      <GlassCard className="p-5 w-full max-w-md">
        <Eyebrow>Added to your review queue</Eyebrow>
        <div className="flex flex-wrap gap-2 mt-1">
          {lesson.vocab.map((v) => <span key={v.id} style={{ backgroundColor: C.fill, color: C.ink }} className="rounded-full px-3 py-1 text-xs font-medium">{v.word}</span>)}
        </div>
      </GlassCard>
      <div className="flex gap-3 w-full max-w-md mb-6">
        <button onClick={onBackToLessons} style={{ borderColor: C.line, color: C.ink }} className="press flex-1 border rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide">Back</button>
        <button onClick={onDashboard} className="press flex-1 text-white rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide" style={{ backgroundColor: C.blue, boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)" }}>Dashboard</button>
      </div>
    </div>
  );
}

/* ================================ REVIEW (SRS) ================================ */
function ReviewView({ dueItems, sessionIndex, sessionCount, flipped, setFlipped, onRate, onDashboard, sessionDone }) {
  if (sessionCount === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <RotateCcw size={32} color={C.inkFaint} />
        <div style={{ color: C.ink }} className="font-bold text-lg">All caught up!</div>
        <div style={{ color: C.inkSoft }} className="text-sm max-w-xs">No words are due for review today. Come back tomorrow, or start a new lesson to add more words.</div>
      </div>
    );
  }
  if (sessionDone) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Badge3D size={112} icon={RotateCcw} sweep particles />
        <div style={{ color: C.ink }} className="font-bold text-lg">Review session complete!</div>
        <div style={{ color: C.inkSoft }} className="text-sm">You went through {sessionCount} word{sessionCount === 1 ? "" : "s"}.</div>
        <button onClick={onDashboard} className="press text-white rounded-2xl px-6 py-3.5 text-xs font-bold uppercase tracking-wide" style={{ backgroundColor: C.blue }}>Back to dashboard</button>
      </div>
    );
  }
  const v = dueItems[sessionIndex];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span style={{ color: C.inkSoft }} className="text-xs font-semibold uppercase tracking-wide">Card {sessionIndex + 1} of {sessionCount}</span>
        {v.isCustom ? <TopicPill topic={v.topic} small /> : <LevelBadge levelId={LESSONS.find((l) => l.id === v.lessonId)?.level || "beginner"} small />}
      </div>
      <ReviewFlipCard v={v} flipped={flipped} />
      {!flipped ? (
        <button onClick={() => setFlipped(true)} className="press text-white rounded-2xl py-4 text-sm font-bold uppercase tracking-wide" style={{ backgroundColor: C.ink }}>Show answer</button>
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          <button onClick={() => onRate("again")} style={{ backgroundColor: C.redSoft, color: C.red }} className="press rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide">Again</button>
          <button onClick={() => onRate("good")} style={{ backgroundColor: C.goldSoft, color: C.gold }} className="press rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide">Good</button>
          <button onClick={() => onRate("easy")} style={{ backgroundColor: C.tealSoft, color: C.teal }} className="press rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide">Easy</button>
        </div>
      )}
    </div>
  );
}

/* ================================ TOPIC BUILDER (AI) ================================ */
function TopicBuilderView({ data, topic, setTopic, generating, generatedVocab, generateError, onGenerate, onSaveOnly, onSaveAndQuiz, onBack, onOpenCustomLesson }) {
  return (
    <div className="flex flex-col gap-4">
      <button onClick={onBack} style={{ color: C.inkSoft }} className="press flex items-center gap-1 text-xs font-semibold uppercase tracking-wide w-fit"><ChevronLeft size={14} /> Back</button>
      <div>
        <Eyebrow>AI-powered · Malaysian admin English</Eyebrow>
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight">Topic Builder</h1>
        <p style={{ color: C.inkSoft }} className="text-sm mt-1">Type any work topic and get vocabulary tailored for Malaysian admin & customer-facing English.</p>
      </div>
      <GlassCard className="p-5">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. parent-teacher meetings, fee reminders, school event notices" style={{ backgroundColor: C.fill, color: C.ink }} className="w-full rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0 mb-3" />
        <button onClick={onGenerate} disabled={!topic.trim() || generating} className="press w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold" style={topic.trim() && !generating ? { backgroundColor: C.blue, color: "#fff", boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)" } : { backgroundColor: C.fill, color: C.inkFaint }}>
          {generating ? (<><Spinner size={15} color={topic.trim() ? "#fff" : C.inkFaint} /> Generating...</>) : (<><Sparkles size={16} /> Generate vocabulary</>)}
        </button>
        {generateError && <div style={{ color: C.red }} className="text-xs mt-2.5">{generateError}</div>}
      </GlassCard>
      {generatedVocab && (
        <>
          <div>
            <Eyebrow>{generatedVocab.length} words for "{topic}" · tap a card to flip</Eyebrow>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
              {generatedVocab.map((v, i) => <FlipVocabCard key={i} v={{ ...v, id: "preview-" + i }} />)}
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={onSaveOnly} style={{ backgroundColor: C.fill, color: C.ink }} className="press flex-1 rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide">Save to review</button>
            <button onClick={onSaveAndQuiz} className="press flex-1 rounded-2xl py-3.5 text-xs font-bold uppercase tracking-wide text-white" style={{ backgroundColor: C.blue, boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)" }}>Practice quiz</button>
          </div>
        </>
      )}
      {data.customLessons && data.customLessons.length > 0 && (
        <div>
          <Eyebrow>Your custom topics</Eyebrow>
          <div className="flex flex-col gap-2.5 mb-4">
            {data.customLessons.map((cl) => (
              <GlassCard key={cl.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div style={{ color: C.ink }} className="font-bold text-sm">{cl.topic}</div>
                  <div style={{ color: C.inkFaint }} className="text-[10px] font-semibold uppercase tracking-wide mt-0.5">{cl.vocab.length} words · {formatDate(cl.createdDate)}</div>
                </div>
                <button onClick={() => onOpenCustomLesson(cl)} style={{ backgroundColor: C.blueSoft, color: C.blue }} className="press shrink-0 rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-wide">Practice</button>
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================ NOTICE PHRASES ================================ */
function NoticePhrasesCard() {
  const [open, setOpen] = useState(false);
  return (
    <GlassCard tint="gold" className="p-4">
      <button onClick={() => setOpen(!open)} className="press w-full flex items-center justify-between">
        <span style={{ color: C.ink }} className="text-xs font-bold uppercase tracking-wide">Useful phrases for notices</span>
        {open ? <ChevronUp size={14} color={C.ink} /> : <ChevronDown size={14} color={C.ink} />}
      </button>
      {open && (
        <div className="flex flex-col gap-2.5 mt-3.5">
          {NOTICE_PHRASES.map((p, i) => (
            <div key={i} style={{ borderColor: "rgba(202,138,4,0.2)" }} className={i > 0 ? "border-t pt-2.5" : ""}>
              <div style={{ color: C.ink }} className="text-sm font-medium">{p.en}</div>
              <div style={{ color: C.inkSoft }} className="text-xs mt-0.5">{p.zh}</div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

/* ================================ NOTES (Learning Notes + Notice Drafts) ================================ */
function NotesView({ data, learningDraft, setLearningDraft, onSaveLearning, noticeRough, setNoticeRough, noticeGenerating, noticeAiError, noticeKeyPhrases, onGenerateNotice, noticeTitle, setNoticeTitle, noticeBody, setNoticeBody, editingNoticeId, onSaveNotice, onEditNotice, onDeleteNotice, onCancelEditNotice }) {
  const [subTab, setSubTab] = useState("learning");
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Eyebrow>Write it down</Eyebrow>
        <h1 style={{ color: C.ink }} className="text-2xl font-bold tracking-tight">Notes</h1>
      </div>
      <SegmentedControl options={[{ value: "learning", label: "Learning Notes" }, { value: "notices", label: "Notice Drafts" }]} value={subTab} onChange={setSubTab} />

      {subTab === "learning" && (
        <>
          <GlassCard className="p-5">
            <textarea value={learningDraft} onChange={(e) => setLearningDraft(e.target.value)} placeholder="What did you practice or notice today? e.g. A parent used 'Could you kindly...' on the phone — I understood it right away!" rows={3} style={{ backgroundColor: C.fill, color: C.ink }} className="w-full resize-none rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0" />
            <div className="flex justify-end mt-2">
              <button onClick={onSaveLearning} disabled={!learningDraft.trim()} className="press text-xs font-bold uppercase tracking-wide px-4 py-2.5 rounded-xl" style={{ backgroundColor: learningDraft.trim() ? C.ink : C.fill, color: learningDraft.trim() ? "#fff" : C.inkFaint }}>Save entry</button>
            </div>
          </GlassCard>
          <div className="flex flex-col gap-2.5 mb-4">
            {data.activityLog.length === 0 ? (
              <div style={{ color: C.inkSoft }} className="text-sm py-6 text-center">Your timeline is empty. Complete a lesson or write your first entry above.</div>
            ) : (
              data.activityLog.map((a) => (
                <GlassCard key={a.id} className="p-3.5 flex items-start gap-3">
                  {a.type === "lesson" ? <CheckCircle2 size={15} color={C.teal} className="mt-0.5 shrink-0" /> : a.type === "review" ? <RotateCcw size={15} color={C.blue} className="mt-0.5 shrink-0" /> : <PenLine size={15} color={C.gold} className="mt-0.5 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div style={{ color: C.ink }} className="text-sm leading-snug">{a.text}</div>
                    <div style={{ color: C.inkFaint }} className="text-[10px] font-semibold uppercase tracking-wide mt-1 flex items-center gap-1"><Calendar size={10} /> {formatDate(a.date)}</div>
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </>
      )}

      {subTab === "notices" && (
        <>
          <NoticePhrasesCard />
          <GlassCard tint="blue" className="p-5">
            <Eyebrow>✨ Draft with AI · Malaysian admin tone</Eyebrow>
            <textarea value={noticeRough} onChange={(e) => setNoticeRough(e.target.value)} placeholder="Rough notes — e.g. 'office closed next Monday for public holiday, reopen Tuesday as usual'" rows={2} style={{ backgroundColor: "rgba(255,255,255,0.6)", color: C.ink }} className="w-full resize-none rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0" />
            <button onClick={onGenerateNotice} disabled={!noticeRough.trim() || noticeGenerating} className="press w-full mt-2.5 flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold uppercase tracking-wide" style={noticeRough.trim() && !noticeGenerating ? { backgroundColor: C.blue, color: "#fff", boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)" } : { backgroundColor: "rgba(255,255,255,0.5)", color: C.inkFaint }}>
              {noticeGenerating ? (<><Spinner size={13} color={noticeRough.trim() ? "#fff" : C.inkFaint} /> Generating...</>) : (<><Sparkles size={13} /> Generate professional draft</>)}
            </button>
            {noticeAiError && <div style={{ color: C.red }} className="text-xs mt-2">{noticeAiError}</div>}
          </GlassCard>
          <GlassCard className="p-5">
            <Eyebrow>{editingNoticeId ? "Edit notice" : "New notice"}</Eyebrow>
            <input value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder="Title, e.g. Office Closure Notice" style={{ backgroundColor: C.fill, color: C.ink }} className="w-full rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0 mb-2.5" />
            <textarea value={noticeBody} onChange={(e) => setNoticeBody(e.target.value)} placeholder="Write your notice in a clear, professional tone, or generate one with AI above." rows={5} style={{ backgroundColor: C.fill, color: C.ink }} className="w-full resize-none rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0" />
            {noticeKeyPhrases && noticeKeyPhrases.length > 0 && (
              <div style={{ borderColor: C.line }} className="border-t mt-3 pt-3 flex flex-col gap-1.5">
                <Eyebrow>Phrases used in this draft</Eyebrow>
                {noticeKeyPhrases.map((p, i) => (
                  <div key={i} className="text-xs">
                    <span style={{ color: C.ink }} className="font-medium">{p.en}</span>
                    <span style={{ color: C.inkSoft }}> — {p.zh}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 mt-3">
              {editingNoticeId && <button onClick={onCancelEditNotice} style={{ borderColor: C.line, color: C.inkSoft }} className="press border font-bold text-xs uppercase tracking-wide px-4 py-2.5 rounded-xl">Cancel</button>}
              <button onClick={onSaveNotice} disabled={!noticeTitle.trim() && !noticeBody.trim()} className="press flex items-center gap-1.5 font-bold text-xs uppercase tracking-wide px-4 py-2.5 rounded-xl" style={{ backgroundColor: noticeTitle.trim() || noticeBody.trim() ? C.ink : C.fill, color: noticeTitle.trim() || noticeBody.trim() ? "#fff" : C.inkFaint }}>
                {editingNoticeId ? <Pencil size={13} /> : <Plus size={13} />}
                {editingNoticeId ? "Update notice" : "Save notice"}
              </button>
            </div>
          </GlassCard>
          <div className="flex flex-col gap-2.5 mb-4">
            {data.notices.length === 0 ? (
              <div style={{ color: C.inkSoft }} className="text-sm py-6 text-center flex flex-col items-center gap-2"><FileText size={22} color={C.inkFaint} />No saved notices yet. Draft one above.</div>
            ) : (
              data.notices.map((n) => (
                <GlassCard key={n.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div style={{ color: C.ink }} className="font-bold text-sm">{n.title || "Untitled notice"}</div>
                      <div style={{ color: C.inkFaint }} className="text-[10px] font-semibold uppercase tracking-wide mt-0.5">{formatDate(n.updatedAt || n.date)}</div>
                    </div>
                    <div className="flex gap-2.5 shrink-0">
                      <button onClick={() => onEditNotice(n)} style={{ color: C.inkSoft }} className="press"><Pencil size={15} /></button>
                      <button onClick={() => onDeleteNotice(n.id)} style={{ color: C.red }} className="press"><Trash2 size={15} /></button>
                    </div>
                  </div>
                  {n.body && <p style={{ color: C.ink, borderColor: C.line }} className="text-sm mt-2.5 pt-2.5 border-t whitespace-pre-wrap leading-snug">{n.body}</p>}
                </GlassCard>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ================================ MAIN APP ================================ */
export default function App() {
  const [session, setSession] = useState(undefined); // undefined = checking, null = signed out
  const [data, setData] = useState(null);
  const [view, setView] = useState("dashboard");
  const [activeLevelId, setActiveLevelId] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [quickAdd, setQuickAdd] = useState("");
  const [learningDraft, setLearningDraft] = useState("");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [noticeKeyPhrases, setNoticeKeyPhrases] = useState([]);
  const [noticeRough, setNoticeRough] = useState("");
  const [noticeGenerating, setNoticeGenerating] = useState(false);
  const [noticeAiError, setNoticeAiError] = useState(null);

  const [topicInput, setTopicInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedVocab, setGeneratedVocab] = useState(null);
  const [generateError, setGenerateError] = useState(null);

  const [reviewDue, setReviewDue] = useState([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewFlipped, setReviewFlipped] = useState(false);
  const [reviewSessionDone, setReviewSessionDone] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      if (!sess) setData(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      try {
        const { data: row, error } = await supabase.from("progress").select("data").eq("user_id", session.user.id).maybeSingle();
        if (error) throw error;
        const loaded = row && row.data ? row.data : {};
        setData({
          completedLessons: loaded.completedLessons || {},
          streak: { ...DEFAULT_DATA.streak, ...(loaded.streak || {}) },
          xp: loaded.xp || 0,
          srs: loaded.srs || {},
          activityLog: loaded.activityLog || [],
          notices: loaded.notices || [],
          customLessons: loaded.customLessons || [],
          track: loaded.track || "admin",
        });
      } catch (e) {
        console.error(e);
        setData(DEFAULT_DATA);
      }
    })();
  }, [session]);

  const customVocabById = {};
  if (data) {
    (data.customLessons || []).forEach((cl) => cl.vocab.forEach((v) => (customVocabById[v.id] = { ...v, isCustom: true, topic: cl.topic })));
  }
  const allVocabById = { ...VOCAB_BY_ID, ...customVocabById };

  useEffect(() => {
    if (view === "review" && data) {
      const due = Object.entries(data.srs).filter(([id, item]) => item.nextReview <= todayStr()).map(([id]) => allVocabById[id]).filter(Boolean);
      setReviewDue(shuffle(due));
      setReviewIndex(0);
      setReviewFlipped(false);
      setReviewSessionDone(false);
      setReviewedCount(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  function applyUpdate(fn) {
    setData((prev) => {
      const base = prev || DEFAULT_DATA;
      const next = fn(base);
      if (session) {
        supabase.from("progress").upsert({ user_id: session.user.id, data: next, updated_at: new Date().toISOString() }).then(({ error }) => {
          if (error) console.error("save failed", error);
        });
      }
      return next;
    });
  }

  function updateStreak(streak) {
    const t = todayStr();
    if (streak.lastDate === t) return streak;
    const y = addDays(t, -1);
    const current = streak.lastDate === y ? streak.current + 1 : 1;
    const longest = Math.max(streak.longest || 0, current);
    return { current, longest, lastDate: t };
  }

  function buildQuiz(lesson) {
    const vocabQs = lesson.vocab.map((v) => {
      const distractors = shuffle(lesson.vocab.filter((x) => x.id !== v.id)).slice(0, 3).map((x) => x.word);
      const options = shuffle([v.word, ...distractors]);
      return { id: "vq-" + v.id, kind: "vocab", question: 'Which word means: "' + v.en + '"', options, answer: v.word };
    });
    const gq = { id: "gq-" + lesson.id, kind: "grammar", question: lesson.grammarQuestion.question, options: lesson.grammarQuestion.options, answer: lesson.grammarQuestion.answer };
    return shuffle([...vocabQs, gq]);
  }

  function buildVocabOnlyQuiz(vocabList) {
    const vocabQs = vocabList.map((v) => {
      const distractors = shuffle(vocabList.filter((x) => x.id !== v.id)).slice(0, 3).map((x) => x.word);
      while (distractors.length < 3) distractors.push("—");
      const options = shuffle([v.word, ...distractors]);
      return { id: "vq-" + v.id, kind: "vocab", question: 'Which word means: "' + v.en + '"', options, answer: v.word };
    });
    return shuffle(vocabQs);
  }

  function openLesson(lesson) {
    setActiveLesson(lesson);
    setView("lesson");
  }

  function startQuiz(lesson) {
    setQuiz({ questions: buildQuiz(lesson), index: 0, selected: null, score: 0 });
    setView("quiz");
  }

  function answerQuiz(opt) {
    if (quiz.selected !== null) return;
    const correct = opt === quiz.questions[quiz.index].answer;
    setQuiz((q) => ({ ...q, selected: opt, score: q.score + (correct ? 1 : 0) }));
  }

  function nextQuizQuestion() {
    const isLast = quiz.index === quiz.questions.length - 1;
    if (isLast) {
      finishQuiz(activeLesson, quiz.score, quiz.questions.length);
      return;
    }
    setQuiz((q) => ({ ...q, index: q.index + 1, selected: null }));
  }

  function finishQuiz(lesson, score, total) {
    setLastResult({ lesson, score, total });
    applyUpdate((prev) => {
      let completedLessons = prev.completedLessons;
      const srs = { ...prev.srs };
      let xp = prev.xp;
      let activityLogEntry;
      if (lesson.isCustom) {
        xp = prev.xp + score * 10;
        activityLogEntry = { id: uid(), date: todayStr(), type: "lesson", text: 'Practiced "' + lesson.title + '" (custom topic) — scored ' + score + "/" + total };
        lesson.vocab.forEach((v) => { if (!srs[v.id]) srs[v.id] = { interval: 1, reps: 0, nextReview: addDays(todayStr(), 1) }; });
      } else {
        const prevRec = prev.completedLessons[lesson.id];
        const isFirstTime = !prevRec;
        completedLessons = { ...prev.completedLessons, [lesson.id]: { score, total, date: todayStr(), attempts: (prevRec?.attempts || 0) + 1, bestScore: Math.max(score, prevRec?.bestScore || 0) } };
        lesson.vocab.forEach((v) => { if (!srs[v.id]) srs[v.id] = { interval: 1, reps: 0, nextReview: addDays(todayStr(), 1) }; });
        xp = prev.xp + score * 10 + (isFirstTime ? 20 : 0);
        activityLogEntry = { id: uid(), date: todayStr(), type: "lesson", text: 'Completed "' + lesson.title + '" — scored ' + score + "/" + total, lessonId: lesson.id };
      }
      const streak = updateStreak(prev.streak);
      const activityLog = [activityLogEntry, ...prev.activityLog].slice(0, 300);
      return { ...prev, completedLessons, srs, streak, xp, activityLog };
    });
    setView("result");
  }

  function rateReviewCard(quality) {
    const v = reviewDue[reviewIndex];
    applyUpdate((prev) => {
      const item = prev.srs[v.id] || { interval: 1, reps: 0 };
      let interval = item.interval || 1;
      let reps = item.reps || 0;
      if (quality === "again") { interval = 1; reps = 0; }
      else if (quality === "good") { interval = Math.max(2, Math.round(interval * 2)); reps += 1; }
      else { interval = Math.max(3, Math.round(interval * 3)); reps += 1; }
      const srs = { ...prev.srs, [v.id]: { interval, reps, nextReview: addDays(todayStr(), interval) } };
      return { ...prev, srs };
    });
    setReviewedCount((c) => c + 1);
    setReviewFlipped(false);
    if (reviewIndex + 1 >= reviewDue.length) {
      applyUpdate((prev) => {
        const streak = updateStreak(prev.streak);
        const activityLog = [{ id: uid(), date: todayStr(), type: "review", text: "Reviewed " + reviewDue.length + " word" + (reviewDue.length === 1 ? "" : "s") + " in a flashcard session" }, ...prev.activityLog].slice(0, 300);
        return { ...prev, streak, activityLog };
      });
      setReviewSessionDone(true);
    } else {
      setReviewIndex((i) => i + 1);
    }
  }

  function saveJournal(text, fromDashboard) {
    if (!text.trim()) return;
    applyUpdate((prev) => {
      const streak = updateStreak(prev.streak);
      const activityLog = [{ id: uid(), date: todayStr(), type: "manual", text: text.trim() }, ...prev.activityLog].slice(0, 300);
      return { ...prev, streak, activityLog };
    });
    if (fromDashboard) setQuickAdd("");
    else setLearningDraft("");
  }

  function saveNotice() {
    if (!noticeTitle.trim() && !noticeBody.trim()) return;
    applyUpdate((prev) => {
      let notices;
      if (editingNoticeId) {
        notices = prev.notices.map((n) => (n.id === editingNoticeId ? { ...n, title: noticeTitle.trim(), body: noticeBody.trim(), keyPhrases: noticeKeyPhrases, updatedAt: todayStr() } : n));
      } else {
        notices = [{ id: uid(), title: noticeTitle.trim(), body: noticeBody.trim(), keyPhrases: noticeKeyPhrases, date: todayStr(), updatedAt: todayStr() }, ...prev.notices];
      }
      return { ...prev, notices };
    });
    setNoticeTitle(""); setNoticeBody(""); setEditingNoticeId(null); setNoticeKeyPhrases([]); setNoticeRough("");
  }

  function editNotice(n) {
    setNoticeTitle(n.title); setNoticeBody(n.body); setEditingNoticeId(n.id); setNoticeKeyPhrases(n.keyPhrases || []);
  }

  function cancelEditNotice() {
    setNoticeTitle(""); setNoticeBody(""); setEditingNoticeId(null); setNoticeKeyPhrases([]); setNoticeRough("");
  }

  function deleteNotice(id) {
    applyUpdate((prev) => ({ ...prev, notices: prev.notices.filter((n) => n.id !== id) }));
    if (editingNoticeId === id) cancelEditNotice();
  }

  function changeTrack(t) {
    applyUpdate((prev) => ({ ...prev, track: t }));
  }

  async function generateTopicVocab() {
    if (!topicInput.trim() || generating) return;
    setGenerating(true); setGenerateError(null); setGeneratedVocab(null);
    try {
      const prompt =
        'You are an English-learning content writer helping a Malaysian office or school administrative staff member improve their professional workplace English for talking with parents, customers, and clients.\n\n' +
        'Topic: "' + topicInput.trim() + '"\n\n' +
        "Generate exactly 6 useful English words or short phrases (a mix of verbs and other useful vocabulary) that a Malaysian admin professional would need when discussing this topic at work. Use British/Malaysian English spelling conventions.\n\n" +
        'Respond ONLY with a raw JSON array (no markdown, no code fences, no explanation) in this exact format:\n' +
        '[{"word": "...", "pos": "v.", "en": "a simple one-sentence English definition", "zh": "Simplified Chinese translation or short explanation", "example": "A natural workplace example sentence using the word"}]\n' +
        "pos must be one of: v., n., adj., adv., prep., phr.v.";
      const text = await callClaude(prompt);
      const parsed = extractJson(text);
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("empty");
      setGeneratedVocab(parsed);
    } catch (e) {
      console.error(e);
      setGenerateError("Couldn't generate vocabulary right now. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  function saveAndMaybeQuiz(topic, rawVocab, startQuizAfter) {
    if (!rawVocab || rawVocab.length === 0) return;
    const lessonId = "custom-" + uid();
    const vocab = rawVocab.map((v, i) => ({ id: lessonId + "-" + i, word: v.word, pos: v.pos, en: v.en, zh: v.zh, example: v.example }));
    const customLesson = { id: lessonId, isCustom: true, topic, title: topic, createdDate: todayStr(), vocab };
    applyUpdate((prev) => {
      const customLessons = [customLesson, ...(prev.customLessons || [])].slice(0, 50);
      const srs = { ...prev.srs };
      vocab.forEach((v) => { if (!srs[v.id]) srs[v.id] = { interval: 1, reps: 0, nextReview: addDays(todayStr(), 1) }; });
      const activityLog = [{ id: uid(), date: todayStr(), type: "manual", text: 'Generated AI vocabulary for "' + topic + '" (' + vocab.length + " words)" }, ...prev.activityLog].slice(0, 300);
      return { ...prev, customLessons, srs, activityLog };
    });
    setGeneratedVocab(null); setTopicInput("");
    if (startQuizAfter) {
      setActiveLesson(customLesson);
      setQuiz({ questions: buildVocabOnlyQuiz(vocab), index: 0, selected: null, score: 0 });
      setView("quiz");
    }
  }

  function practiceCustomLesson(cl) {
    setActiveLesson(cl);
    setQuiz({ questions: buildVocabOnlyQuiz(cl.vocab), index: 0, selected: null, score: 0 });
    setView("quiz");
  }

  async function generateNoticeDraft() {
    if (!noticeRough.trim() || noticeGenerating) return;
    setNoticeGenerating(true); setNoticeAiError(null);
    try {
      const prompt =
        "You are helping a Malaysian office or school administrative staff member write a professional notice or announcement in English for parents, customers, or clients.\n\n" +
        'Their rough notes: "' + noticeRough.trim() + '"\n\n' +
        "Write a polished, polite, professional notice in English using Malaysian English conventions, appropriately formal for a school/office context.\n\n" +
        "Respond ONLY with raw JSON (no markdown, no code fences) in this exact format:\n" +
        '{"title": "a short clear title for the notice", "body": "the full notice text, 3-6 sentences, professional tone", "keyPhrases": [{"en": "a professional phrase used in the notice", "zh": "Chinese translation"}]}\n' +
        "Include exactly 3 keyPhrases.";
      const text = await callClaude(prompt);
      const parsed = extractJson(text);
      setNoticeTitle(parsed.title || ""); setNoticeBody(parsed.body || ""); setNoticeKeyPhrases(parsed.keyPhrases || []);
    } catch (e) {
      console.error(e);
      setNoticeAiError("Couldn't generate a draft right now. Please try again or write it manually.");
    } finally {
      setNoticeGenerating(false);
    }
  }

  async function resetProgress() {
    if (!window.confirm("This will erase all saved progress for your account. Continue?")) return;
    setData(DEFAULT_DATA);
    if (session) {
      try {
        await supabase.from("progress").upsert({ user_id: session.user.id, data: DEFAULT_DATA, updated_at: new Date().toISOString() });
      } catch (e) {
        console.error("reset failed", e);
      }
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setData(null);
    setView("dashboard");
  }

  if (session === undefined) return <LoadingScreen />;
  if (session === null) return <Auth />;
  if (!data) return <LoadingScreen />;

  const dueCount = Object.values(data.srs).filter((item) => item.nextReview <= todayStr()).length;
  const nextLesson = LESSONS.filter((l) => l.track === data.track).find((l) => !data.completedLessons[l.id]) || null;

  return (
    <div style={{ background: `radial-gradient(1000px 500px at 50% -10%, rgba(10,132,255,0.08), transparent 60%), ${C.bg}` }} className="min-h-[100dvh] w-full font-sans flex flex-col">
      <GlobalStyles />
      <TopHeader streak={data.streak} />
      <main key={view} className="view-enter max-w-5xl mx-auto px-4 py-5 pb-32 w-full flex-1">
        {view === "dashboard" && (
          <Dashboard data={data} dueCount={dueCount} nextLesson={nextLesson} setView={setView} openLesson={openLesson} quickAdd={quickAdd} setQuickAdd={setQuickAdd} onQuickSave={() => saveJournal(quickAdd, true)} onReset={resetProgress} userEmail={session.user.email} onSignOut={signOut} />
        )}
        {view === "levels" && (
          <LevelsView data={data} onChangeTrack={changeTrack} onOpenTopicBuilder={() => setView("topicBuilder")} onOpenLevel={(id) => { setActiveLevelId(id); setView("lessonList"); }} />
        )}
        {view === "lessonList" && activeLevelId && <LessonListView levelId={activeLevelId} data={data} onOpenLesson={openLesson} onBack={() => setView("levels")} />}
        {view === "lesson" && activeLesson && <LessonView lesson={activeLesson} onBack={() => setView(activeLevelId ? "lessonList" : "levels")} onStartQuiz={() => startQuiz(activeLesson)} />}
        {view === "quiz" && quiz && <QuizView quiz={quiz} onAnswer={answerQuiz} onNext={nextQuizQuestion} onExit={() => setView(activeLesson?.isCustom ? "topicBuilder" : "lesson")} />}
        {view === "result" && lastResult && (
          <ResultView lesson={lastResult.lesson} score={lastResult.score} total={lastResult.total} onBackToLessons={() => setView(lastResult.lesson.isCustom ? "topicBuilder" : activeLevelId ? "lessonList" : "levels")} onDashboard={() => setView("dashboard")} />
        )}
        {view === "review" && (
          <ReviewView dueItems={reviewDue} sessionIndex={reviewIndex} sessionCount={reviewDue.length} flipped={reviewFlipped} setFlipped={setReviewFlipped} onRate={rateReviewCard} onDashboard={() => setView("dashboard")} sessionDone={reviewSessionDone} />
        )}
        {view === "topicBuilder" && (
          <TopicBuilderView data={data} topic={topicInput} setTopic={setTopicInput} generating={generating} generatedVocab={generatedVocab} generateError={generateError} onGenerate={generateTopicVocab} onSaveOnly={() => saveAndMaybeQuiz(topicInput.trim(), generatedVocab, false)} onSaveAndQuiz={() => saveAndMaybeQuiz(topicInput.trim(), generatedVocab, true)} onBack={() => setView("levels")} onOpenCustomLesson={practiceCustomLesson} />
        )}
        {view === "journal" && (
          <NotesView data={data} learningDraft={learningDraft} setLearningDraft={setLearningDraft} onSaveLearning={() => saveJournal(learningDraft, false)} noticeRough={noticeRough} setNoticeRough={setNoticeRough} noticeGenerating={noticeGenerating} noticeAiError={noticeAiError} noticeKeyPhrases={noticeKeyPhrases} onGenerateNotice={generateNoticeDraft} noticeTitle={noticeTitle} setNoticeTitle={setNoticeTitle} noticeBody={noticeBody} setNoticeBody={setNoticeBody} editingNoticeId={editingNoticeId} onSaveNotice={saveNotice} onEditNotice={editNotice} onDeleteNotice={deleteNotice} onCancelEditNotice={cancelEditNotice} />
        )}
      </main>
      <BottomNav view={view} setView={setView} dueCount={dueCount} />
    </div>
  );
}
