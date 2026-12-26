import { about, contact, experience, hero, impact, person, site, social, whatIDo } from "@/content/site";

// llms.txt (llmstxt.org): a plain Markdown summary of the site for language models, built from content/site.ts so it
// never drifts from the page. Prerendered at build time.

function body() {
  const u = site.url;
  const lines = [
    `# ${person.name}`,
    "",
    `> ${site.description}`,
    "",
    hero.intro,
    "",
    `${person.role}, based in ${person.location}. Status: ${person.status.toLowerCase()}.`,
    "",
    "## Sections",
    "",
    `- [${whatIDo.heading}](${u}/#what): ${whatIDo.disciplines.map((d) => d.title).join(", ")}`,
    `- [${impact.heading}](${u}/#impact)`,
    `- [${experience.heading}](${u}/#work)`,
    `- [${about.heading}](${u}/#about)`,
    `- [${contact.heading}](${u}/#contact)`,
    "",
    `## ${whatIDo.heading}`,
    "",
    ...whatIDo.disciplines.map(
      (d) => `- **${d.title}: ${d.subtitle}.** ${d.description} Highlights: ${d.highlights.join("; ")}. Tools: ${d.tools.join(", ")}.`,
    ),
    "",
    `## ${impact.heading}`,
    "",
    ...impact.figures.map((f) => `- **${f.value}+ ${f.label}.** ${f.description}`),
    "",
    `## ${experience.heading}`,
    "",
    ...experience.roles.map((r) => {
      const path = r.promotions ? ` ${r.promotions.heading}: ${r.promotions.steps.map((s) => `${s.title} (${s.date})`).join(", ")}.` : "";
      return `- **${r.title}, ${r.company}** (${r.dates}, ${r.duration}). ${r.summary}${path} Stack: ${r.tools.join(", ")}.`;
    }),
    "",
    `## ${about.heading}`,
    "",
    `${about.lead} ${about.body.join(" ")}`,
    "",
    `${about.exploringLabel}:`,
    "",
    ...about.exploring.map((x) => `- ${x}`),
    "",
    ...[about.recognition, about.education].flatMap((l) => [`${l.heading}:`, "", ...l.items.map((x) => `- ${x.title} (${x.note})`), ""]),
    `## ${contact.heading}`,
    "",
    contact.lead,
    "",
    `- [Email](mailto:${person.email}): ${person.email}`,
    `- [${social.linkedin.label}](${social.linkedin.href})`,
    `- [${social.github.label}](${social.github.href})`,
    `- [${social.instagram.label}](${social.instagram.href})`,
    "",
  ];
  return lines.join("\n");
}

export function GET() {
  return new Response(body(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
