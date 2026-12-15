export type JsonNode = {
  type?: string;
  text?: string;
  content?: JsonNode[];
  attrs?: Record<string, unknown>;
  marks?: Record<string, unknown>[];
};

const t = (text: string): JsonNode => ({ type: "text", text });
const p = (...content: JsonNode[]): JsonNode => ({
  type: "paragraph",
  ...(content.length ? { content } : {}),
});
const h = (level: number, text: string): JsonNode => ({
  type: "heading",
  attrs: { level },
  content: [t(text)],
});
const ul = (...items: string[]): JsonNode => ({
  type: "bulletList",
  content: items.map((item) => ({
    type: "listItem",
    content: [p(t(item))],
  })),
});
const ol = (...items: string[]): JsonNode => ({
  type: "orderedList",
  attrs: { start: 1 },
  content: items.map((item) => ({
    type: "listItem",
    content: [p(t(item))],
  })),
});
const taskList = (...items: string[]): JsonNode => ({
  type: "taskList",
  content: items.map((item) => ({
    type: "taskItem",
    attrs: { checked: false },
    content: [p(t(item))],
  })),
});

const emptyDoc = (content: JsonNode[]) => ({ type: "doc" as const, content });

export type Template = {
  id: string;
  name: string;
  description: string;
  accent: string;
  title: string;
  content: { type: "doc"; content: JsonNode[] };
};

export const TEMPLATES: Template[] = [
  {
    id: "blank",
    name: "Blank page",
    description: "A clean canvas. Just start writing.",
    accent: "#8A8578",
    title: "Untitled document",
    content: emptyDoc([p()]),
  },
  {
    id: "proposal",
    name: "Project proposal",
    description: "Frame the problem, plan, and investment.",
    accent: "#F05D23",
    title: "Project proposal",
    content: emptyDoc([
      p(t("Prepared for [client] · [date]")),
      h(2, "Overview"),
      p(
        t(
          "Describe the opportunity in two or three sentences. Focus on the outcome, not the process.",
        ),
      ),
      h(2, "Scope"),
      ul(
        "Discovery and research",
        "Design direction and prototypes",
        "Build, test, and launch",
      ),
      h(2, "Timeline"),
      p(t("Week 1–2: discovery · Week 3–5: design · Week 6–9: build")),
      h(2, "Investment"),
      p(t("Outline the budget, payment schedule, and what is included.")),
      h(2, "Next steps"),
      p(t("Share this proposal, collect feedback, and schedule a kickoff.")),
    ]),
  },
  {
    id: "report",
    name: "Research report",
    description: "Summarize findings and recommendations.",
    accent: "#3F6B57",
    title: "Research report",
    content: emptyDoc([
      p(t("Research · [team] · [date]")),
      h(2, "Executive summary"),
      p(t("State the headline finding and why it matters in three sentences.")),
      h(2, "Method"),
      p(t("Briefly describe who you spoke to, how many, and what you asked.")),
      h(2, "Findings"),
      h(3, "Finding one"),
      p(t("Describe the pattern, then support it with a quote or data point.")),
      h(3, "Finding two"),
      p(t("Describe the pattern, then support it with a quote or data point.")),
      h(2, "Recommendations"),
      ol(
        "Start with the smallest change that unlocks the most value.",
        "Assign an owner and a date to each recommendation.",
        "Decide how you will know it worked.",
      ),
      h(2, "Appendix"),
      p(t("Add supporting detail, links, and raw notes here.")),
    ]),
  },
  {
    id: "letter",
    name: "Formal letter",
    description: "A simple, polite letter template.",
    accent: "#4A5BD8",
    title: "Formal letter",
    content: emptyDoc([
      p(t("[Your name]")),
      p(t("[Street address]")),
      p(t("[City, postcode]")),
      p(t("[Date]")),
      p(t("Dear [recipient],")),
      p(
        t(
          "Open with the reason for writing. Keep the first paragraph to two or three sentences.",
        ),
      ),
      p(
        t(
          "Use the second paragraph for context, and the third for the specific request or next step.",
        ),
      ),
      p(t("Thank you for your time.")),
      p(t("Sincerely,")),
      p(t("[Your name]")),
    ]),
  },
  {
    id: "notes",
    name: "Meeting notes",
    description: "Capture decisions, owners, and actions.",
    accent: "#B14D8E",
    title: "Meeting notes",
    content: emptyDoc([
      p(t("[Meeting name] · [date] · [duration]")),
      h(2, "Attendees"),
      p(t("List the people in the room and anyone who sent updates.")),
      h(2, "Agenda"),
      ol("Review progress since last time", "Decisions needed today", "Next steps"),
      h(2, "Decisions"),
      ul("Decision one — context and rationale", "Decision two — context and rationale"),
      h(2, "Action items"),
      taskList(
        "Owner — action — due date",
        "Owner — action — due date",
        "Owner — action — due date",
      ),
    ]),
  },
];

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((template) => template.id === id);
}
