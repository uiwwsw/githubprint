import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ResumeTemplate } from "../components/templates/resume";
import type { ResumeDocumentData } from "../lib/resume";

test("embedded authored-only Resume keeps the original template and authored content in both locales", () => {
  const project = {
    title: "Authored project", bullets: ["Authored responsibility"], current: false,
    links: [], tech: ["TypeScript"], projectLabels: ["automation"],
    repoVerified: true, repoDescription: "Repository description enrichment",
    repoCreatedAt: "2020-01-01",
  };
  const resume: ResumeDocumentData = {
    basics: { name: "Author", links: [] }, projects: [project], allProjects: [project],
    experience: [], education: [], customSections: [], skills: [], warnings: [],
    source: { repoName: "resume", repoUrl: "https://github.com/author/resume", visibility: "private" },
  };
  for (const locale of ["ko", "en"] as const) {
    const props = { resume, locale, generatedAt: "2026-10-16T00:00:00Z", profileUrl: "" };
    const normal = renderToStaticMarkup(createElement(ResumeTemplate, props));
    const authored = renderToStaticMarkup(createElement(ResumeTemplate, { ...props, authoredOnly: true }));
    assert.match(normal, /Repository description enrichment/);
    assert.doesNotMatch(authored, /Repository description enrichment|2020|자동화|Automation|중심으로 확인|primarily/);
    assert.match(authored, /data-template="resume"/);
    assert.match(authored, /Authored project/);
    assert.match(authored, /Authored responsibility/);
    assert.match(authored, /TypeScript/);
  }
});

test("Resume prints tenure, one line of stack, one link per destination and no repeated sentence", () => {
  const entry = {
    title: "Acme", subtitle: "Engineer", start: "2024-07-01", end: "2025-12-01", current: false,
    bullets: ["Built the parser."], links: [],
    detailsMarkdown: "## Build\n\n- Built the parser.\n\nRuns offline too.",
  };
  const resume: ResumeDocumentData = {
    basics: {
      name: "Author", website: "https://author.dev/",
      links: [
        { kind: "repo", label: "GitHub", url: "https://github.com/Author/" },
        { kind: "live", label: "Portfolio", url: "https://www.author.dev" },
      ],
    },
    experience: [{ ...entry, id: "acme", tech: ["TypeScript", "React"] }],
    projects: [], allProjects: [], education: [],
    skills: [{ title: "Core", items: ["TypeScript", "React"] }],
    customSections: [{
      id: "training", title: "Training", layout: "list",
      items: [{ title: "Course", subtitle: "School", start: "2020-08-01", current: false, bullets: [], links: [] }],
    }],
    warnings: [],
    source: { repoName: "resume", repoUrl: "https://github.com/author/resume", visibility: "private" },
  };
  const html = renderToStaticMarkup(createElement(ResumeTemplate, {
    resume, locale: "en", generatedAt: "2026-10-16T00:00:00Z", profileUrl: "https://github.com/author",
  }));
  assert.match(html, /1 yr 5 mos/);
  assert.match(html, /class="resume-tech[^"]*"[^>]*>TypeScript · React</);
  assert.equal(html.split("Built the parser.").length - 1, 1);
  assert.match(html, /Runs offline too\./);
  assert.match(html, /class="resume-detail/);
  assert.equal(html.split('href="https://github.com/').length - 1, 1);
  assert.equal(html.split("author.dev").length - 1 >= 1, true);
  assert.doesNotMatch(html, />Portfolio</);
  assert.match(html, /class="resume-row[^"]*"/);
  assert.match(html, /class="resume-skill-row"/);
});
