type JsonNode = {
  type?: string;
  text?: string;
  content?: JsonNode[];
  attrs?: Record<string, unknown>;
  marks?: Record<string, unknown>[];
};

const t = (text: string, marks?: Record<string, unknown>[]): JsonNode => ({
  type: "text",
  text,
  ...(marks ? { marks } : {}),
});

const bold = (text: string) => t(text, [{ type: "bold" }]);
const italic = (text: string) => t(text, [{ type: "italic" }]);
const highlight = (text: string) =>
  t(text, [{ type: "highlight", attrs: { color: "#FDE9A9" } }]);

const p = (...content: JsonNode[]): JsonNode => ({ type: "paragraph", content });
const h = (level: number, text: string): JsonNode => ({
  type: "heading",
  attrs: { level },
  content: [t(text)],
});
const ul = (...items: JsonNode[][]): JsonNode => ({
  type: "bulletList",
  content: items.map((item) => ({ type: "listItem", content: [p(...item)] })),
});
const ol = (...items: JsonNode[][]): JsonNode => ({
  type: "orderedList",
  attrs: { start: 1 },
  content: items.map((item) => ({ type: "listItem", content: [p(...item)] })),
});
const quote = (text: string): JsonNode => ({
  type: "blockquote",
  content: [p(t(text))],
});

const cell = (text: string, header = false): JsonNode => ({
  type: header ? "tableHeader" : "tableCell",
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [p(t(text))],
});

const table = (rows: string[][]): JsonNode => ({
  type: "table",
  content: [
    {
      type: "tableRow",
      content: rows[0].map((value) => cell(value, true)),
    },
    ...rows.slice(1).map((row) => ({
      type: "tableRow",
      content: row.map((value) => cell(value)),
    })),
  ],
});

const taskList = (items: [string, boolean][]): JsonNode => ({
  type: "taskList",
  content: items.map(([label, checked]) => ({
    type: "taskItem",
    attrs: { checked },
    content: [p(t(label))],
  })),
});

export type DemoDocument = {
  id: string;
  title: string;
  content: { type: "doc"; content: JsonNode[] };
  starred: boolean;
  trashed?: boolean;
  aiEdits: number;
  plainText: string;
  wordCount: number;
};

function plainTextOf(node: JsonNode): string {
  if (node.text) return node.text;
  if (!node.content) return "";
  const separator =
    node.type === "doc" || node.type === "bulletList" || node.type === "orderedList"
      ? "\n"
      : "";
  return node.content.map(plainTextOf).join(separator);
}

function buildDoc(
  doc: Omit<DemoDocument, "plainText" | "wordCount">,
): DemoDocument {
  const plainText = plainTextOf(doc.content).replace(/\s+/g, " ").trim();
  const wordCount =
    plainText.length === 0 ? 0 : plainText.split(/\s+/).length;
  return { ...doc, plainText, wordCount };
}

export const demoDocuments: DemoDocument[] = [
  buildDoc({
    id: "doc_launch_brief",
    title: "Product launch brief",
    starred: true,
    aiEdits: 14,
    content: {
      type: "doc",
      content: [
        p(
          italic("Prepared by the product team · Internal"),
        ),
        h(2, "The short version"),
        p(
          t("Dox is not another place to store documents. It is a writing surface that "),
          bold("thinks alongside you"),
          t(". The launch focuses on one promise: a calm editor with an AI partner that edits in the open, in real time, without taking the pen out of your hand."),
        ),
        p(
          t("Our early testers described the experience as "),
          highlight("“like pair-writing with someone who has read everything you have”"),
          t(". That is the bar we are holding ourselves to."),
        ),
        h(2, "Where we are"),
        ul(
          [bold("Editor core shipped. "), t("Fonts, headings, tables, tasks, and exports are working.")],
          [bold("AI agent in beta. "), t("Real-time edits with visible cursor and a one-click revert.")],
          [bold("Collaboration next. "), t("Presence, comments, and sharing arrive in the next release.")],
        ),
        quote(
          "The best writing tools disappear. You should notice your ideas getting sharper, not the interface getting louder.",
        ),
        h(2, "Launch sequence"),
        table([
          ["Stage", "Owner", "Window"],
          ["Private beta", "Product", "Week 1–2"],
          ["Creator preview", "Marketing", "Week 3"],
          ["Public launch", "Everyone", "Week 5"],
        ]),
        h(2, "What success looks like"),
        ol(
          [t("A first document created within 90 seconds of sign-up.")],
          [t("At least one accepted AI edit in every active session.")],
          [t("Weekly retention above 40% for invited testers.")],
        ),
        p(
          t("If we deliver the calm, the AI becomes a quiet advantage rather than a spectacle. That is the difference between a demo and a daily habit."),
        ),
      ],
    },
  }),
  buildDoc({
    id: "doc_research_notes",
    title: "Quarterly research notes",
    aiEdits: 6,
    starred: false,
    content: {
      type: "doc",
      content: [
        p(italic("Research · Q3 synthesis · 8 interviews")),
        h(2, "What we set out to learn"),
        p(
          t("We wanted to understand why knowledgeable people still avoid writing long documents. The hypothesis was simple: the bottleneck is not ideas, it is the distance between an idea and a finished page."),
        ),
        h(2, "Three patterns"),
        h(3, "1. Blank pages are a tax"),
        p(
          t("Every participant described a moment of friction before starting. Templates helped, but only when they suggested a structure without demanding one."),
        ),
        h(3, "2. Editing is the real work"),
        p(
          t("People rarely struggle to produce a first draft. They struggle to decide whether it is good. Most wanted a second reader who could point at the weak sentence, not rewrite the whole page."),
        ),
        h(3, "3. Trust is earned in small moves"),
        p(
          t("AI that changed an entire paragraph felt risky. AI that fixed a comma, tightened a phrase, or offered two alternatives felt useful. "),
          highlight("Small, reversible edits built trust faster than large ones."),
        ),
        h(2, "Open questions"),
        ul(
          [t("How much editing should happen without an explicit prompt?")],
          [t("Does visible AI activity increase or reduce anxiety?")],
          [t("What makes an AI suggestion feel like a collaborator rather than a critic?")],
        ),
        quote(
          "I do not want a robot to write for me. I want it to sit next to me and notice the things I would have missed.",
        ),
      ],
    },
  }),
  buildDoc({
    id: "doc_clear_writing",
    title: "The quiet power of clear writing",
    starred: true,
    aiEdits: 3,
    content: {
      type: "doc",
      content: [
        p(italic("An essay on editing, attention, and the tools we choose")),
        h(2, "Clarity is a courtesy"),
        p(
          t("Most writing advice treats clarity as an aesthetic. It is really a form of respect. Every unnecessary clause asks the reader to do work that the writer could have done first."),
        ),
        p(
          t("The best editors are not the ones who add the most. They are the ones who remove the right things: the hedge, the throat-clearing, the sentence that exists only because the writer was afraid to stop."),
        ),
        h(2, "A slower kind of speed"),
        p(
          t("We tend to measure writing tools by how fast they help us produce text. But good writing is usually a practice of slowing down at the exact moment everyone else speeds up. A useful tool protects that pause."),
        ),
        quote(
          "Write quickly, edit slowly, and never let a tool confuse motion with progress.",
        ),
        h(2, "The role of a co-writer"),
        p(
          t("An AI co-writer should feel less like autocomplete and more like a good colleague leaning over your shoulder: brief, specific, and easy to ignore. It should point at the sentence, not take over the page."),
        ),
        p(
          t("That is the whole design brief. Everything else is detail."),
        ),
      ],
    },
  }),
  buildDoc({
    id: "doc_onboarding",
    title: "Onboarding checklist",
    aiEdits: 0,
    starred: false,
    content: {
      type: "doc",
      content: [
        p(italic("For new teammates · Week one")),
        h(2, "Before day one"),
        taskList([
          ["Send welcome note and calendar invite", true],
          ["Create workspace account", true],
          ["Ship the laptop and a handwritten card", false],
        ]),
        h(2, "Day one"),
        taskList([
          ["Coffee with the team lead", false],
          ["Read the product brief", false],
          ["Set up development environment", false],
          ["Write a two-sentence introduction in #general", false],
        ]),
        h(2, "End of week one"),
        p(
          t("Share one thing that surprised you, one thing that confused you, and one thing you would improve. We will read all three."),
        ),
      ],
    },
  }),
  buildDoc({
    id: "doc_press_release_old",
    title: "Press release draft (old)",
    aiEdits: 1,
    starred: false,
    trashed: true,
    content: {
      type: "doc",
      content: [
        h(2, "Dox launches a calmer way to write"),
        p(
          t("This draft has been superseded by the launch brief. Keeping it around for reference."),
        ),
        p(
          t("Dox brings together a focused editor and an AI collaborator that edits documents in real time."),
        ),
      ],
    },
  }),
];
