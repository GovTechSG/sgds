/**
 * Generates llms.txt and per-component markdown files for AI agent consumption.
 *
 * Reads the resolved component documentation from component-docs.ts and outputs:
 * - docs/public/llms.txt  (master index)
 * - docs/public/llms/<component>.md  (per-component usage, a11y, guidelines)
 *
 * Usage:
 *   node --experimental-strip-types scripts/generateLlms.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repoRoot = path.resolve(new URL("..", import.meta.url).pathname);
const outputDir = path.join(repoRoot, "docs/public/llms");

// Dynamically import the TS module (requires --experimental-strip-types on Node 22+)
const { getComponentDoc, componentDocSummaries } = await import(
  pathToFileURL(path.join(repoRoot, "docs/.vitepress/data/component-docs.ts")).href
);

// Clear and recreate output directory
if (fs.existsSync(outputDir)) {
  fs.rmSync(outputDir, { recursive: true });
}
fs.mkdirSync(outputDir, { recursive: true });

const PORTAL_BASE = "https://designsystem.tech.gov.sg";
const SKILLS_URL = "https://www.skills.sh/govtechsg/sgds-web-component";

const indexEntries = [];

for (const [key, summary] of Object.entries(componentDocSummaries).sort(([a], [b]) => a.localeCompare(b))) {
  const doc = getComponentDoc(key);
  if (!doc) continue;

  const parts = [];

  // Header
  parts.push(`# ${doc.tag}`);
  // Add alias when the doc title differs significantly from the tag name
  const tagName = doc.tag.replace(/^sgds-/, "").replaceAll("-", " ");
  if (!tagName.includes(doc.title.toLowerCase()) && !doc.title.toLowerCase().includes(tagName.split(" ")[0])) {
    parts.push(`> Also known as: ${doc.title}`);
  }
  parts.push("");
  parts.push(doc.summary);

  // Usage Guidelines
  const guidance = doc.usage?.guidance || [];
  if (guidance.length > 0) {
    parts.push("");
    parts.push("## Usage Guidelines");
    for (const g of guidance) {
      parts.push("");
      parts.push(`### ${g.title}`);
      for (const item of g.items || []) {
        parts.push(`- ${item}`);
      }
    }
  }

  // Best Practices (Do's and Don'ts)
  const bestPractices = doc.usage?.bestPractices || [];
  if (bestPractices.length > 0) {
    parts.push("");
    parts.push("## Best Practices");
    for (const bp of bestPractices) {
      const icon = bp.tone === "do" ? "Do" : "Don't";
      parts.push("");
      parts.push(`### ${icon}: ${bp.title}`);
      if (bp.description) {
        parts.push(bp.description);
      }
    }
  }

  // Content Guidelines
  const contentGuidelines = doc.usage?.contentGuidelines || [];
  if (contentGuidelines.length > 0) {
    parts.push("");
    parts.push("## Content Guidelines");
    for (const cg of contentGuidelines) {
      const icon = cg.tone === "do" ? "Do" : "Don't";
      parts.push("");
      parts.push(`### ${icon}: ${cg.title}`);
      if (cg.description) {
        parts.push(cg.description);
      }
    }
  }

  // Accessibility
  const a11y = doc.accessibility;
  if (a11y?.sections?.length > 0 || a11y?.keyboardInteractions?.length > 0) {
    parts.push("");
    parts.push("## Accessibility");

    for (const section of a11y.sections || []) {
      parts.push("");
      parts.push(`### ${section.title}`);
      if (section.description?.length > 0) {
        for (const desc of section.description) {
          parts.push("");
          parts.push(desc);
        }
      }
      if (section.items?.length > 0) {
        parts.push("");
        for (const item of section.items) {
          parts.push(`- ${item}`);
        }
      }
    }

    if (a11y.keyboardInteractions?.length > 0) {
      parts.push("");
      parts.push("### Keyboard Interactions");
      parts.push("");
      parts.push("| Key | Description |");
      parts.push("| --- | --- |");
      for (const row of a11y.keyboardInteractions) {
        parts.push(`| ${row.key} | ${row.description} |`);
      }
    }

    if (a11y.keyboardNotes?.length > 0) {
      parts.push("");
      for (const note of a11y.keyboardNotes) {
        parts.push(`> ${note}`);
      }
    }
  }

  // API Reference — portal page + AI skills
  parts.push("");
  parts.push("## API Reference");
  parts.push("");
  parts.push(`Full documentation: ${PORTAL_BASE}/components/${key}/`);
  parts.push("");
  parts.push(`For props, events, slots, CSS properties, and AI-assisted development, install SGDS skills: \`npx skills add govtechsg/sgds-web-component -y\``);
  parts.push(`Browse skills: ${SKILLS_URL}`);

  // Write file
  const fileName = `${key}.md`;
  fs.writeFileSync(path.join(outputDir, fileName), parts.join("\n") + "\n");

  // Index entry — split on sentence-ending period (not periods inside domain names like .gov.sg)
  const shortSummary = (summary || "").match(/^(.+?[^.]\.)(?:\s|$)/)?.[1] || summary;
  indexEntries.push(`- [${doc.tag}](/llms/${fileName}): ${shortSummary}`);

  console.log(`  Generated llms/${fileName}`);
}

// Write llms.txt
const indexContent = `# Singapore Government Design System (SGDS)

> Official design system for Singapore Government digital services.

## Components

${indexEntries.join("\n")}

## Foundations

- [Colour System](${PORTAL_BASE}/foundations/colour-system/)
- [Typography](${PORTAL_BASE}/foundations/typography/)
- [Spacing](${PORTAL_BASE}/foundations/spacing/)
- [Icons](${PORTAL_BASE}/foundations/icons/)

## Getting Started

- [Overview](${PORTAL_BASE}/get-started/overview/)
- [For Developers](${PORTAL_BASE}/get-started/for-developers/)
- [For Designers](${PORTAL_BASE}/get-started/for-designers/)

## AI Skills

For component API docs (props, events, slots, CSS properties) and AI-assisted development, install SGDS skills to give your AI coding tool full component API knowledge, usage guidelines, and best practices.

Browse skills: ${SKILLS_URL}

Install:
\`\`\`
npx skills add govtechsg/sgds-web-component -y
\`\`\`

Key skills available: sgds-workflow, sgds-components, sgds-utilities, sgds-theming, sgds-forms, sgds-layouts, sgds-templates, sgds-blocks, sgds-data-visualisation, sgds-writing.
`;

fs.writeFileSync(path.join(repoRoot, "docs/public/llms.txt"), indexContent);
console.log(`\nGenerated llms.txt with ${indexEntries.length} components`);
