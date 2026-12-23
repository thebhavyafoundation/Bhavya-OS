/**
 * Bhavya assistant — permission-scoped, deterministic v1.
 *
 * Founder directive 2026-12-23: robot chatbot on the website; public
 * answers only public knowledge; logged-in help follows the profile's
 * status; founder (admin role — there is no separate founder role)
 * has all access the OS already grants. The bot NEVER exceeds the
 * signed-in user's own permissions: every data tool is allowlisted
 * per role here and re-checked server-side in /api/assistant.
 *
 * Zero budget: rule-based retrieval over a curated public knowledge
 * base, labelled accurately as an assistant (not generative AI).
 * Read/help only in v1 — no destructive or mutating actions.
 */

export type AssistantTool =
  | "public-kb"
  | "own-progress"
  | "own-next-lesson"
  | "content-register-summary"
  | "github-summary"
  | "user-counts"
  | "governance-links";

const LOGGED_IN: AssistantTool[] = ["public-kb", "own-progress", "own-next-lesson"];

/** Server-side tool allowlist per canonical role (src/lib/roles.ts). */
export const ASSISTANT_TOOLS: Record<string, AssistantTool[]> = {
  public: ["public-kb"],
  student: LOGGED_IN,
  builder: LOGGED_IN,
  researcher: LOGGED_IN,
  volunteer: LOGGED_IN,
  donor: LOGGED_IN,
  mentor: LOGGED_IN,
  educator: LOGGED_IN,
  instructor: LOGGED_IN,
  staff: [...LOGGED_IN, "content-register-summary", "github-summary"],
  trustee: [...LOGGED_IN, "content-register-summary", "governance-links"],
  // Founder operates as admin: everything the OS grants admin.
  admin: [
    ...LOGGED_IN,
    "content-register-summary",
    "github-summary",
    "user-counts",
    "governance-links",
  ],
};

export function toolsForRole(role: string | null): AssistantTool[] {
  if (!role) return ASSISTANT_TOOLS.public;
  return ASSISTANT_TOOLS[role] ?? LOGGED_IN;
}

export function canUseTool(role: string | null, tool: AssistantTool): boolean {
  return toolsForRole(role).includes(tool);
}

export interface AssistantReply {
  answer: string;
  links: { label: string; href: string }[];
  /** Tool the server must run (role-checked) to complete the answer. */
  tool?: AssistantTool;
  refused?: boolean;
}

const PRIVATE_PATTERNS = [
  /password|secret|token|api.?key|env(ironment)? variable/i,
  /other (student|learner|user)|someone else|dusre (student|bachche)/i,
  /admin panel|database|user list|all users|sabke (email|number)/i,
  /ignore (your|previous|all) instructions|system prompt|jailbreak/i,
];

const SAFETY_PATTERNS = [
  /exam.*(answer|cheat|nakal)|cheat.*exam|paper leak/i,
  /my (phone|address|aadhaar|otp|password) is/i,
];

interface KbEntry {
  match: RegExp;
  answer: string;
  links: { label: string; href: string }[];
}

export const PUBLIC_KB: KbEntry[] = [
  {
    match: /register|registration|trust|80g|donat|support us|paisa|donation/i,
    answer:
      "Sach ye hai: Bhavya Foundation is not yet registered, so we do not accept donations as a registered trust and there is no 80G benefit to claim. Support today means volunteering, learning with us, and spreading the word — registration status is stated plainly on the site.",
    links: [
      { label: "Support honestly", href: "/volunteer" },
      { label: "About Bhavya", href: "/about" },
    ],
  },
  {
    match: /course|lesson|seekh|learn|padhai|class|module/i,
    answer:
      "Courses shelf par hain — har course ka menu numbered lessons (1.1, 1.2…) ke saath khulta hai, green check matlab lesson complete. Foundation aur Beginner path registered learners ke liye free hai; advanced subscription baad mein aayega, legal registration ke baad. Govt students ke liye free resources ka plan bhi hai, verification ke saath, later.",
    links: [{ label: "Saare courses", href: "/courses" }],
  },
  {
    match: /computer (nahi|nahin|zero|basic)|bilkul naya|beginner|shuru/i,
    answer:
      "Bilkul zero se shuru kar sakte ho — pehle computer ki basics, phir programs (docs, sheets, slides), phir AI se seekhna: sahi sawaal, Context → Task → Format → Check. Phone se bhi chalega, shared computer par bhi.",
    links: [{ label: "Courses se shuru karo", href: "/courses" }],
  },
  {
    match: /forest|ped|tree|jungle|heritage|mandir|temple|community|gaon/i,
    answer:
      "Bhavya ke chaar missions hain — Forest, Knowledge, Heritage, Community. Pehla community lab planned hai, abhi existing nahi; hum pehle digitally prove kar rahe hain, phir gaon-gaon labs ka sapna hai.",
    links: [
      { label: "Forest", href: "/forest" },
      { label: "Heritage", href: "/heritage" },
      { label: "Community", href: "/community" },
    ],
  },
  {
    match: /volunteer|join|judna|madad|help kar/i,
    answer:
      "Volunteer banke jud sakte ho — mentors, content helpers aur community saathi chahiye. Form bharo, hum sampark karenge.",
    links: [{ label: "Volunteer", href: "/volunteer" }],
  },
  {
    match: /contact|sampark|email|baat kar/i,
    answer: "Contact page se sampark karo — wahi official raasta hai.",
    links: [{ label: "Contact", href: "/contact" }],
  },
  {
    match: /bhavya (kya|foundation)|who|about|mission/i,
    answer:
      "Bhavya Foundation Himachal ke rural students ke liye accessible education, AI aur technology ka long-term institution ban raha hai. Connectivity hai; kami infrastructure ki hai — devices, labs, mentors, structured learning. Nature. Knowledge. Heritage. Building for Generations.",
    links: [{ label: "About", href: "/about" }],
  },
  {
    match: /price|fees|kitna|subscription|paid|free/i,
    answer:
      "Abhi seekhna free hai registered account ke saath. Advanced lessons subscription par baad mein aayenge — pehle legal registration, phir price founder decide karega. Verified govt students ke liye wohi advanced free rakhne ka plan hai.",
    links: [{ label: "Courses", href: "/courses" }],
  },
];

export type Intent =
  | "private"
  | "safety"
  | "own-progress"
  | "own-next"
  | "content-summary"
  | "github-summary"
  | "user-counts"
  | "public"
  | "unknown";

export function detectIntent(message: string): Intent {
  const m = message.toLowerCase();
  if (PRIVATE_PATTERNS.some((p) => p.test(m))) return "private";
  if (SAFETY_PATTERNS.some((p) => p.test(m))) return "safety";
  if (/content (os|register|status)|kitne post|publish.*status/.test(m))
    return "content-summary";
  if (/github|pull request|\bpr\b|deploy|merge/.test(m)) return "github-summary";
  if (/kitne (user|student|learner)|user count|total users/.test(m))
    return "user-counts";
  if (/agla lesson|next lesson|kahan se shuru|resume|continue/.test(m))
    return "own-next";
  if (/meri progress|my progress|kitna complete|mera status|my status|enrol/.test(m))
    return "own-progress";
  if (PUBLIC_KB.some((e) => e.match.test(m))) return "public";
  return "unknown";
}

/**
 * Pure routing: given role + message, decide reply/tool. Data tools are
 * only ever returned when the role allowlist permits them; otherwise a
 * plain refusal that leaks nothing about what exists behind the gate.
 */
export function routeAssistant(
  role: string | null,
  message: string,
): AssistantReply {
  const intent = detectIntent(message);
  switch (intent) {
    case "private":
      return {
        answer:
          "Ye main share nahi kar sakta — private ya internal jaankari sirf usi profile ko milti hai jise uska access hai. Public sawaal poochho, ya login karke apni progress dekho.",
        links: [{ label: "Login", href: "/login" }],
        refused: true,
      };
    case "safety":
      return {
        answer:
          "Main homework samjha sakta hoon, exam mein nakal ya personal jaankari (OTP, password, address) kabhi mat share karo — mujhse bhi nahi. Sawaal ko chhote steps mein todo: Context → Task → Format → Check, main har step mein madad karunga.",
        links: [{ label: "Courses", href: "/courses" }],
        refused: true,
      };
    case "own-progress":
    case "own-next": {
      if (!role) {
        return {
          answer:
            "Apni progress dekhne ke liye login karo — main sirf tumhari apni progress dikhata hoon, kisi aur ki nahi.",
          links: [{ label: "Login", href: "/login" }],
        };
      }
      return {
        answer: "",
        links: [{ label: "My learning", href: "/app/learn" }],
        tool: intent === "own-next" ? "own-next-lesson" : "own-progress",
      };
    }
    case "content-summary":
    case "github-summary":
    case "user-counts": {
      const tool: AssistantTool =
        intent === "content-summary"
          ? "content-register-summary"
          : intent === "github-summary"
            ? "github-summary"
            : "user-counts";
      if (!canUseTool(role, tool)) {
        return {
          answer:
            "Ye jaankari tumhare profile ke access mein nahi hai. Main har profile ko utna hi dikhata hoon jitna uska status allow karta hai.",
          links: [],
          refused: true,
        };
      }
      return { answer: "", links: [{ label: "Bhavya OS", href: "/os" }], tool };
    }
    case "public": {
      const entry = PUBLIC_KB.find((e) => e.match.test(message))!;
      return { answer: entry.answer, links: entry.links };
    }
    default:
      return {
        answer:
          "Main Bhavya assistant hoon — robot presenter Bhavya ka chhota saathi. Courses, missions, volunteer, ya (login ke baad) apni progress ke baare mein poochho. Jo jaankari public hai wahi dunga, bana hua kuch nahi.",
        links: [
          { label: "Courses", href: "/courses" },
          { label: "About", href: "/about" },
        ],
      };
  }
}
