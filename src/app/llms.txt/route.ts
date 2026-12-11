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
    ...whatIDo.disciplines.map((d) => `- **${d.title}: ${d.subtitle}.** ${d.description} Tools: ${d.tools.join(", ")}.`),
    "",
    `## ${impact.heading}`,
    "",
    ...impact.figures.map((f) => `- **${f.value}+ ${f.label}.** ${f.description}`),
    "",
    `## ${experience.heading}`,
    "",
    ...experience.roles.map((r) => `- **${r.title}, ${r.company}** (${r.dates}, ${r.duration}). ${r.summary} Stack: ${r.tools.join(", ")}.`),
    "",
    `## ${about.heading}`,
    "",
    `${about.lead} ${about.body}`,
    "",
    `${about.exploringLabel}:`,
    "",
    ...about.exploring.map((x) => `- ${x}`),
    "",
    `## ${contact.heading}`,
    "",
    contact.lead,
    "",
    `- [Email](mailto:${person.email}): ${person.email}`,
    `- [${social.linkedin.label}](${social.linkedin.href})`,
    `- [${social.instagram.label}](${social.instagram.href})`,
    "",
  ];
  return lines.join("\n");
}

export function GET() {
  return new Response(body(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
