import assert from "node:assert/strict";
import test from "node:test";
import { digestReadme, isNearDuplicate } from "../lib/readme-digest";

test("null input returns empty digest", () => {
  const result = digestReadme(null, { owner: "acme", repo: "widget", branch: "main" });
  assert.deepEqual(result, { intro: null, highlights: [], imageUrl: null });
});

test("undefined input returns empty digest", () => {
  const result = digestReadme(undefined, { owner: "acme", repo: "widget", branch: "main" });
  assert.deepEqual(result, { intro: null, highlights: [], imageUrl: null });
});

test("comprehensive README with badges, logo, prose, TOC, features list, and screenshot", () => {
  const markdown = `# My Widget

<div align="center">
  <img src="logo.svg" width="80" alt="Logo">
</div>

![Build](https://shields.io/github/workflow/status/acme/widget/ci)
![Coverage](https://codecov.io/gh/acme/widget/branch/main/graph/badge.svg)
![Version](https://badge.fury.io/js/widget.svg)

**Widget** is a powerful tool that helps you build amazing things. It supports multiple platforms and comes with **extensive documentation**. Visit [our website](https://example.com) for more information.

## Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Contributing](#contributing)

## Features

- Fast and efficient processing
- Cross-platform compatibility
- Extensive plugin ecosystem
- Built-in TypeScript support
- Real-time collaboration features

## Demo

![demo](./docs/demo.png)

## Installation

\`\`\`bash
npm install widget
\`\`\`
`;

  const result = digestReadme(markdown, { owner: "acme", repo: "widget", branch: "main" });

  assert.equal(
    result.intro,
    "Widget is a powerful tool that helps you build amazing things. It supports multiple platforms and comes with extensive documentation. Visit our website for more information.",
  );

  assert.deepEqual(result.highlights, [
    "Fast and efficient processing",
    "Cross-platform compatibility",
    "Extensive plugin ecosystem",
    "Built-in TypeScript support",
  ]);

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/acme/widget/main/docs/demo.png");
});

test("github.com blob URL is converted to raw.githubusercontent.com", () => {
  const markdown = `# Project

![screenshot](https://github.com/owner/repo/blob/develop/assets/screenshot.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/owner/repo/develop/assets/screenshot.png");
});

test("http:// image is skipped", () => {
  const markdown = `# Project

![first](http://example.com/insecure.png)
![second](https://example.com/secure.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://example.com/secure.png");
});

test("code block content is never used as intro", () => {
  const markdown = `# Project

\`\`\`javascript
// This is a code block with more than thirty characters in it.
// It should not be extracted as the intro paragraph.
const example = "code";
\`\`\`

This is the actual introduction paragraph that should be extracted as the intro text.
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.intro, "This is the actual introduction paragraph that should be extracted as the intro text.");
});

test("long intro is cut at sentence end before 260 characters", () => {
  const markdown = `# Project

This is a relatively short first sentence. This is a medium-length second sentence that adds more context. This is a third sentence that would push the total character count well over the two hundred and sixty character limit when combined with all the previous sentences together.
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.ok(result.intro);
  assert.ok(result.intro.length <= 260);
  assert.ok(result.intro.length >= 80);
  assert.ok(result.intro.endsWith("context.") || result.intro.endsWith("sentence."));
  assert.ok(!result.intro.includes("…"));
});

test("long intro without sentence end is cut at last space with ellipsis", () => {
  const markdown = `# Project

This is a very long paragraph without proper sentence endings that just keeps going and going and going with commas and conjunctions and other connecting words but never actually ends a sentence properly with a period or other terminal punctuation mark so it needs to be cut at a word boundary instead
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.ok(result.intro);
  assert.ok(result.intro.endsWith("…"));
  assert.ok(result.intro.length <= 261); // 260 + ellipsis
});

test("Korean prose paragraph is returned as intro", () => {
  const markdown = `# 프로젝트

이것은 한국어로 작성된 소개 문단입니다. 이 프로젝트는 다양한 기능을 제공합니다. 사용자 친화적인 인터페이스를 갖추고 있습니다.

## 기능

- 빠른 처리 속도
- 직관적인 사용자 인터페이스
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.intro, "이것은 한국어로 작성된 소개 문단입니다. 이 프로젝트는 다양한 기능을 제공합니다. 사용자 친화적인 인터페이스를 갖추고 있습니다.");
  assert.deepEqual(result.highlights, ["빠른 처리 속도", "직관적인 사용자 인터페이스"]);
});

test("relative image path with leading ./ is stripped", () => {
  const markdown = `# Project

![screenshot](./assets/screenshot.png)
`;

  const result = digestReadme(markdown, { owner: "acme", repo: "widget", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/acme/widget/main/assets/screenshot.png");
});

test("relative image path with leading / is stripped", () => {
  const markdown = `# Project

![screenshot](/docs/image.png)
`;

  const result = digestReadme(markdown, { owner: "acme", repo: "widget", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/acme/widget/main/docs/image.png");
});

test("badges from various services are skipped", () => {
  const markdown = `# Project

![shields](https://shields.io/badge/test-badge)
![badgen](https://badgen.net/npm/v/pkg)
![fury](https://badge.fury.io/js/pkg.svg)
![codecov](https://codecov.io/gh/user/repo/badge.svg)
![travis](https://travis-ci.org/user/repo.svg)
![netlify](https://app.netlify.com/api/v1/badges/status)
![vercel](https://vercel.com/button)
![workflow](https://github.com/user/repo/workflows/ci/badge.svg)
![action](https://github.com/user/repo/actions/workflows/test.yml/badge.svg)
![real](https://example.com/screenshot.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://example.com/screenshot.png");
});

test("HTML img with small width/height is skipped", () => {
  const markdown = `# Project

<img src="icon.png" width="50">
<img src="logo.png" height="80">
<img src="screenshot.png" width="800">
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/owner/repo/main/screenshot.png");
});

test("table of contents list is skipped", () => {
  const markdown = `# Project

This is the introduction paragraph.

## Contents

- [Section One](#section-one)
- [Section Two](#section-two)
- [Section Three](#section-three)

## Features

- Actual feature one
- Actual feature two
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Actual feature one", "Actual feature two"]);
});

test("list items shorter than 8 characters are dropped", () => {
  const markdown = `# Project

## Features

- Fast
- Secure
- Very powerful feature
- Extensible architecture
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Very powerful feature", "Extensible architecture"]);
});

test("list items longer than 110 characters are cut with ellipsis", () => {
  const markdown = `# Project

## Features

- This is a very long feature description that goes on and on explaining all the wonderful capabilities and benefits in excessive detail beyond what anyone would want
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.highlights.length, 1);
  assert.ok(result.highlights[0].endsWith("…"));
  assert.ok(result.highlights[0].length <= 111);
});

test("checkbox markers are removed from list items", () => {
  const markdown = `# Project

## Features

- [x] Completed feature
- [ ] Planned feature
- Regular feature
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Completed feature", "Planned feature", "Regular feature"]);
});

test("only top-level list items are extracted", () => {
  const markdown = `# Project

## Features

- Top level item one
  - Nested item (should be ignored)
  - Another nested item
- Top level item two
   - Indented nested (3 spaces)
- Top level item three
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Top level item one", "Top level item two", "Top level item three"]);
});

test("markdown emphasis and links in list items are converted to plain text", () => {
  const markdown = `# Project

## Features

- **Bold feature** with emphasis
- *Italic feature* description
- Feature with [a link](https://example.com)
- Feature with \`code\` snippet
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, [
    "Bold feature with emphasis",
    "Italic feature description",
    "Feature with a link",
    "Feature with code snippet",
  ]);
});

test("only first 4 highlights are returned", () => {
  const markdown = `# Project

## Features

- Feature one
- Feature two
- Feature three
- Feature four
- Feature five
- Feature six
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.highlights.length, 4);
  assert.deepEqual(result.highlights, ["Feature one", "Feature two", "Feature three", "Feature four"]);
});

test("image with data: URI is skipped", () => {
  const markdown = `# Project

![data](data:image/png;base64,iVBORw0KG)
![real](https://example.com/image.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://example.com/image.png");
});

test("image with protocol-relative URL is skipped", () => {
  const markdown = `# Project

![protocol-relative](//example.com/image.png)
![absolute](https://example.com/image.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://example.com/image.png");
});

test("relative path with .. is skipped", () => {
  const markdown = `# Project

![suspicious](../../../etc/passwd)
![safe](docs/image.png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/owner/repo/main/docs/image.png");
});

test("path segments are properly URL-encoded", () => {
  const markdown = `# Project

![image](docs/my image (copy).png)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.imageUrl, "https://raw.githubusercontent.com/owner/repo/main/docs/my%20image%20(copy).png");
});

test("HTML h1 heading is converted to markdown heading", () => {
  const markdown = `<h1>My Project</h1>

This is the introduction paragraph.
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.intro, "This is the introduction paragraph.");
});

test("HTML heading with inner tags is stripped", () => {
  const markdown = `<h2>Project <strong>Name</strong></h2>

This is the introduction text that should be extracted.
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.intro, "This is the introduction text that should be extracted.");
});

test("centered HTML h1 block is converted correctly", () => {
  const markdown = `<div align="center">
<h1>GitHubPrint</h1>
<p>Turn GitHub into a considered document.</p>
<a href="https://a.dev">Live</a> · <a href="#en">English</a> · <a href="#ko">한국어</a>
</div>

GitHubPrint reads your pinned repositories and prepares a document you can save as PDF.`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  // The intro should be "Turn GitHub into a considered document." (39 chars)
  // OR "GitHubPrint reads..." but NOT both
  assert.ok(result.intro);
  assert.ok(!result.intro.includes("Live"));
  assert.ok(!result.intro.startsWith("GitHubPrint Turn"));
  assert.ok(
    result.intro === "Turn GitHub into a considered document." ||
      result.intro === "GitHubPrint reads your pinned repositories and prepares a document you can save as PDF.",
  );
});

test("navigation row with 2+ links and few other chars is dropped", () => {
  const markdown = `# Project

Test real pages with any API response. Keep your application code untouched for every run.
[Live demo ↗](https://x.dev) · [Quick start](#quick-start) · [API guide](#api)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(
    result.intro,
    "Test real pages with any API response. Keep your application code untouched for every run.",
  );
});

test("inline link run is cut from the line", () => {
  const markdown = `# Project

This is prose text with content. [Link one](http://a.dev) · [Link two](http://b.dev)
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.equal(result.intro, "This is prose text with content.");
});

test("list under non-feature heading is skipped", () => {
  const markdown = `# Project

This is the introduction paragraph.

## Story map

- First item in story map
- Second item in story map

## Features

- Actual feature one
- Actual feature two
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Actual feature one", "Actual feature two"]);
});

test("list directly after intro with no heading is accepted", () => {
  const markdown = `# Project

This is the introduction paragraph with enough text to be valid.

- Feature one item
- Feature two item
- Feature three item
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Feature one item", "Feature two item", "Feature three item"]);
});

test("list under heading matching feature pattern is accepted", () => {
  const markdown = `# Project

This is the introduction paragraph.

## Why use this

- Benefit one
- Benefit two

## What it does

- Feature one
- Feature two
`;

  const result = digestReadme(markdown, { owner: "owner", repo: "repo", branch: "main" });

  assert.deepEqual(result.highlights, ["Benefit one", "Benefit two"]);
});

test("isNearDuplicate returns true for similar texts", () => {
  const a = "Test real Next.js pages with any API response. Change data from DevTools.";
  const b = "Test real Next.js pages with any API response. Change API data from DevTools. Preview the page.";

  assert.equal(isNearDuplicate(a, b), true);
});

test("isNearDuplicate returns false for different texts", () => {
  const a = "A YAML visual novel engine for browser games";
  const b = "Type your story. Play your novel.";

  assert.equal(isNearDuplicate(a, b), false);
});

test("isNearDuplicate returns false when one input is null", () => {
  assert.equal(isNearDuplicate(null, "some text"), false);
  assert.equal(isNearDuplicate("some text", null), false);
  assert.equal(isNearDuplicate(null, null), false);
});

test("isNearDuplicate returns false when one input is undefined", () => {
  assert.equal(isNearDuplicate(undefined, "some text"), false);
  assert.equal(isNearDuplicate("some text", undefined), false);
});

test("isNearDuplicate returns false when texts have fewer than 3 tokens", () => {
  assert.equal(isNearDuplicate("x", "y"), false);
  assert.equal(isNearDuplicate("ab cd", "ab cd ef gh"), false);
});
