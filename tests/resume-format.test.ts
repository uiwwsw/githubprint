import assert from "node:assert/strict";
import test from "node:test";
import {
  formatResumeDuration,
  dedupeResumeDetails,
  mergeResumeHeaderLinks,
  type ResumeHeaderLink,
} from "../lib/resume-format";

test("formatResumeDuration returns undefined when start is missing", () => {
  assert.equal(formatResumeDuration(undefined, "2025-12-01", false, "ko", "2026-12-01"), undefined);
});

test("formatResumeDuration returns undefined when start is unparsable", () => {
  assert.equal(formatResumeDuration("not-a-date", "2025-12-01", false, "ko", "2026-12-01"), undefined);
});

test("formatResumeDuration returns undefined when end is missing and not current", () => {
  assert.equal(formatResumeDuration("2024-01-01", undefined, false, "ko", "2026-12-01"), undefined);
});

test("formatResumeDuration returns undefined when end is unparsable", () => {
  assert.equal(formatResumeDuration("2024-01-01", "invalid", false, "ko", "2026-12-01"), undefined);
});

test("formatResumeDuration returns undefined when end is before start", () => {
  assert.equal(formatResumeDuration("2025-01-01", "2024-01-01", false, "ko", "2026-12-01"), undefined);
});

test("formatResumeDuration uses asOf when isCurrent is true", () => {
  assert.equal(formatResumeDuration("2026-04-01", undefined, true, "ko", "2026-12-01"), "8개월");
});

test("formatResumeDuration calculates 1년 5개월 for Korean", () => {
  assert.equal(formatResumeDuration("2024-07-01", "2025-12-01", false, "ko", "2026-12-01"), "1년 5개월");
});

test("formatResumeDuration calculates 8개월 for Korean with isCurrent", () => {
  assert.equal(formatResumeDuration("2026-04-01", undefined, true, "ko", "2026-12-01"), "8개월");
});

test("formatResumeDuration calculates 3 yrs for English", () => {
  assert.equal(formatResumeDuration("2020-05-01", "2023-05-01", false, "en", "2026-12-01"), "3 yrs");
});

test("formatResumeDuration calculates 1 mo for English when duration is less than 1 month", () => {
  assert.equal(formatResumeDuration("2020-05-01", "2020-05-20", false, "en", "2026-12-01"), "1 mo");
});

test("formatResumeDuration calculates 1 yr 6 mos for English", () => {
  assert.equal(formatResumeDuration("2024-01-01", "2025-07-01", false, "en", "2026-12-01"), "1 yr 6 mos");
});

test("formatResumeDuration calculates 2 yrs for English", () => {
  assert.equal(formatResumeDuration("2023-01-01", "2025-01-01", false, "en", "2026-12-01"), "2 yrs");
});

test("formatResumeDuration calculates 5 mos for English", () => {
  assert.equal(formatResumeDuration("2026-01-01", "2026-06-01", false, "en", "2026-12-01"), "5 mos");
});

test("formatResumeDuration calculates 3년 for Korean with years only", () => {
  assert.equal(formatResumeDuration("2020-05-01", "2023-05-01", false, "ko", "2026-12-01"), "3년");
});

test("dedupeResumeDetails removes bullet lines that exactly match authored bullets", () => {
  const markdown = "## Build\n\n- Built the parser.\n- Added a cache.\n\nRuns offline too.";
  const bullets = ["Built the parser.", "Added a cache."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "## Build\n\nRuns offline too.");
});

test("dedupeResumeDetails removes Korean bullet lines that exactly match", () => {
  const markdown = "## 개발\n\n- 파서를 구현했습니다.\n- 캐시를 추가했습니다.";
  const bullets = ["파서를 구현했습니다."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "## 개발\n\n- 캐시를 추가했습니다.");
});

test("dedupeResumeDetails removes heading when all content is removed", () => {
  const markdown = "## Build\n\n- Built the parser.";
  const bullets = ["Built the parser."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "");
});

test("dedupeResumeDetails keeps heading with Background when it has content", () => {
  const markdown = "## Background\n\nWhy it exists.\n\n## Build\n\n- Built the parser.\n- Added a cache.\n\nRuns offline too.";
  const bullets = ["Built the parser.", "Added a cache."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "## Background\n\nWhy it exists.\n\n## Build\n\nRuns offline too.");
});

test("dedupeResumeDetails removes paragraph lines that match bullets", () => {
  const markdown = "Built the parser.\n\nAdded a cache.\n\nRuns offline too.";
  const bullets = ["Built the parser.", "Added a cache."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "Runs offline too.");
});

test("dedupeResumeDetails normalises markdown emphasis before comparison", () => {
  const markdown = "- **Built** the _parser_.\n- Added `cache`.";
  const bullets = ["Built the parser.", "Added cache."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "");
});

test("dedupeResumeDetails removes when one contains the other and shorter >= 20 chars", () => {
  const markdown = "- Built the parser and added tests for it.";
  const bullets = ["Built the parser and added tests"];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "");
});

test("dedupeResumeDetails keeps when shorter text is under 20 characters", () => {
  const markdown = "- Built the parser and added tests.";
  const bullets = ["Built parser"];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "- Built the parser and added tests.");
});

test("dedupeResumeDetails removes nested heading when it has no content", () => {
  const markdown = "## Parent\n\nSome content.\n\n### Sub\n\n- Removed bullet.\n\n### Another\n\nStays.";
  const bullets = ["Removed bullet."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "## Parent\n\nSome content.\n\n### Another\n\nStays.");
});

test("dedupeResumeDetails collapses runs of 3+ newlines to 2", () => {
  const markdown = "Line one.\n\n\n\nLine two.";
  const bullets: string[] = [];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "Line one.\n\nLine two.");
});

test("dedupeResumeDetails returns trimmed input when nothing was removed", () => {
  const markdown = "  Line one.\n\nLine two.  ";
  const bullets = ["Something else"];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "Line one.\n\nLine two.");
});

test("dedupeResumeDetails normalises links in markdown", () => {
  const markdown = "- Check [the docs](https://example.com).";
  const bullets = ["Check the docs."];
  const result = dedupeResumeDetails(markdown, bullets);
  assert.equal(result, "");
});

test("mergeResumeHeaderLinks includes GitHub profile first", () => {
  const result = mergeResumeHeaderLinks("https://github.com/alex", undefined, []);
  assert.equal(result.length, 1);
  assert.equal(result[0].kind, "repo");
  assert.equal(result[0].label, "GitHub");
  assert.equal(result[0].url, "https://github.com/alex");
});

test("mergeResumeHeaderLinks includes website with display form as label", () => {
  const result = mergeResumeHeaderLinks(undefined, "https://alex.dev/", []);
  assert.equal(result.length, 1);
  assert.equal(result[0].kind, "live");
  assert.equal(result[0].label, "alex.dev");
  assert.equal(result[0].url, "https://alex.dev/");
});

test("mergeResumeHeaderLinks deduplicates by destination key (case-insensitive, ignores www and trailing slash)", () => {
  const links: ResumeHeaderLink[] = [
    { kind: "repo", label: "GitHub", url: "https://github.com/Alex/" },
    { kind: "live", label: "Portfolio", url: "https://www.alex.dev" },
    { kind: "live", label: "Tool", url: "https://tool.alex.dev" },
  ];
  const result = mergeResumeHeaderLinks("https://github.com/alex", "https://alex.dev/", links);
  assert.equal(result.length, 3);
  assert.equal(result[0].url, "https://github.com/alex");
  assert.equal(result[1].url, "https://alex.dev/");
  assert.equal(result[2].url, "https://tool.alex.dev");
});

test("mergeResumeHeaderLinks filters out contact kind links", () => {
  const links: ResumeHeaderLink[] = [
    { kind: "contact", label: "mail", url: "mailto:a@b.c" },
    { kind: "live", label: "Tool", url: "https://tool.alex.dev" },
  ];
  const result = mergeResumeHeaderLinks("https://github.com/alex", "https://alex.dev/", links);
  assert.equal(result.length, 3);
  assert.ok(!result.some(link => link.kind === "contact"));
});

test("mergeResumeHeaderLinks replaces label with display form when label equals URL", () => {
  const links: ResumeHeaderLink[] = [
    { kind: "live", label: "https://tool.alex.dev", url: "https://tool.alex.dev" },
  ];
  const result = mergeResumeHeaderLinks(undefined, undefined, links);
  assert.equal(result.length, 1);
  assert.equal(result[0].label, "tool.alex.dev");
});

test("mergeResumeHeaderLinks keeps original label when it differs from URL", () => {
  const links: ResumeHeaderLink[] = [
    { kind: "live", label: "My Tool", url: "https://tool.alex.dev" },
  ];
  const result = mergeResumeHeaderLinks(undefined, undefined, links);
  assert.equal(result.length, 1);
  assert.equal(result[0].label, "My Tool");
});

test("mergeResumeHeaderLinks handles unparsable URLs by using raw string", () => {
  const links: ResumeHeaderLink[] = [
    { kind: "other", label: "not-a-url", url: "not-a-url" },
  ];
  const result = mergeResumeHeaderLinks(undefined, undefined, links);
  assert.equal(result.length, 1);
  assert.equal(result[0].label, "not-a-url");
});

test("mergeResumeHeaderLinks returns empty array when all inputs are empty", () => {
  const result = mergeResumeHeaderLinks(undefined, undefined, []);
  assert.equal(result.length, 0);
});
