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
const p = (...content: JsonNode[]): JsonNode => ({
  type: "paragraph",
  ...(content.length ? { content } : {}),
});
const h = (level: number, text: string): JsonNode => ({
  type: "heading",
  attrs: { level },
  content: [t(text)],
});
const ul = (...items: JsonNode[][]): JsonNode => ({
  type: "bulletList",
  content: items.map((item) => ({
    type: "listItem",
    content: [p(...item)],
  })),
});
const ol = (...items: JsonNode[][]): JsonNode => ({
  type: "orderedList",
  attrs: { start: 1 },
  content: items.map((item) => ({
    type: "listItem",
    content: [p(...item)],
  })),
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
const quote = (text: string): JsonNode => ({
  type: "blockquote",
  content: [p(t(text))],
});

export type StarterDocument = {
  title: string;
  content: { type: "doc"; content: JsonNode[] };
};

export const starterDocuments: StarterDocument[] = [
  {
    title: "Project brief",
    content: {
      type: "doc",
      content: [
        p(italic("Project brief · Draft")),
        h(2, "Overview"),
        p(
          t("Use this page to align everyone on what we are building, why it matters, and what done looks like. Keep the overview short enough to read in one sitting."),
        ),
        h(2, "Goals"),
        ul(
          [bold("Primary goal: "), t("the single outcome this project must deliver.")],
          [bold("Success signals: "), t("how we will know it worked.")],
          [bold("Out of scope: "), t("what we are deliberately leaving for later.")],
        ),
        h(2, "Milestones"),
        table([
          ["Milestone", "Owner", "Target"],
          ["Kickoff and research", "Team", "Week 1"],
          ["First review", "Design", "Week 3"],
          ["Launch", "Everyone", "Week 6"],
        ]),
        h(2, "Open questions"),
        taskList([
          ["Confirm the target audience and core message", false],
          ["Agree on the launch checklist", false],
          ["Schedule the first review meeting", false],
        ]),
        quote(
          "A clear brief gives the team something to aim at — and something to push back against.",
        ),
      ],
    },
  },
  {
    title: "Meeting notes",
    content: {
      type: "doc",
      content: [
        p(italic("Team sync · Agenda, decisions, and next steps")),
        h(2, "Attendees"),
        p(t("List the people in the room and anyone who sent updates ahead of time.")),
        h(2, "Agenda"),
        ol(
          [t("Review progress since the last meeting")],
          [t("Discuss decisions that need input today")],
          [t("Assign owners and dates for next steps")],
        ),
        h(2, "Decisions"),
        ul(
          [t("Decision one — summarize the choice and the reason behind it.")],
          [t("Decision two — note any trade-offs or follow-up needed.")],
        ),
        h(2, "Action items"),
        taskList([
          ["Owner — action — due date", false],
          ["Owner — action — due date", false],
          ["Owner — action — due date", false],
        ]),
      ],
    },
  },
  {
    title: "Weekly plan",
    content: {
      type: "doc",
      content: [
        p(italic("Weekly plan · Focus and priorities")),
        h(2, "Top priorities"),
        ol(
          [t("Finish the most important task before opening email.")],
          [t("Make progress on the one project that matters most this week.")],
          [t("Leave space for unexpected work and review.")],
        ),
        h(2, "Tasks"),
        taskList([
          ["Outline the week's main deliverable", false],
          ["Block focused time for deep work", false],
          ["Review notes and send a short update", false],
          ["Clear small loose ends on Friday", false],
        ]),
        h(2, "Notes"),
        p(
          t("Capture anything worth carrying into next week: a lesson learned, a question to revisit, or an idea that needs more thought."),
        ),
      ],
    },
  },
];
