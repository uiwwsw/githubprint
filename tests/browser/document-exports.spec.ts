import { test, expect } from "@playwright/test";
import JSZip from "jszip";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const output = path.join(process.cwd(), ".cache/document-qa");
const plain = (value: string) => value.replace(/\s+/g, "").toLocaleLowerCase();
const unescapeXml = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

for (const locale of ["ko", "en"] as const) {
  for (const template of ["brief", "profile", "insight", "resume"] as const) {
    test(`${locale} ${template} exports the preview text, A4 styles, links and standard fonts without encrypted or embedded font parts`, async ({
      page,
    }) => {
      await mkdir(output, { recursive: true });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const response = await page.goto(
        `${locale === "en" ? "/en" : ""}/preview?template=${template}`,
      );
      expect(response?.status()).toBe(200);
      await expect(page.locator("[data-document]")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (template !== "resume") {
        await expect(page.locator("[data-document]")).not.toContainText(
          /상위\s*\d|Top\s*\d+%|비교 집단|Peer benchmark|\d+\/100/,
        );
      }
      if (template !== "resume") {
        const repositories = page.locator(".repository-entries h3 a");
        await expect(repositories).toHaveText(["githubprint-web", "proto-kit", "doc-polish"]);
        await expect(repositories.first()).toHaveAttribute("href", "https://github.com/example/githubprint-web");
        const first = page.locator(".document-project").first();
        if (template === "brief") {
          await expect(first).toContainText(
            locale === "ko" ? "TypeScript · 커밋 412 · 릴리스 9 · 스타 42" : "TypeScript · 412 commits · 9 releases · 42 stars",
          );
          await expect(page.locator(".repository-thumb img")).toHaveCount(2);
        } else if (template === "profile") {
          await expect(first.locator(".repository-shot img")).toHaveCount(1);
          await expect(first.locator(".repository-highlights li")).toHaveCount(3);
          await expect(first.locator(".repository-record")).toContainText("MIT");
          await expect(first.locator(".repository-activity-chart span")).toHaveCount(12);
          await expect(page.locator(".repository-contribution-row")).toHaveCount(2);
        } else {
          await expect(page.locator(".repository-overview")).toHaveCount(1);
          await expect(page.locator(".repository-timeline-row")).toHaveCount(3);
          await expect(page.locator(".repository-ledger-row")).toHaveCount(4);
          await expect(page.locator(".repository-activity-row")).toHaveCount(5);
          await expect(page.locator(".repository-contribution-row")).toHaveCount(2);
        }
      } else {
        const company = page.locator(".resume-company");
        await expect(company.getByRole("heading", { level: 3 })).toHaveText(
          locale === "ko" ? "스튜디오 예시" : "Example Studio",
        );
        await expect(company.getByRole("heading", { level: 4 })).toHaveText("Component Notes");
        await expect(page.getByRole("heading", { name: "Component Notes", exact: true })).toHaveCount(1);
        await expect(company.getByRole("heading", { name: "GitHubPrint", exact: true })).toHaveCount(0);
      }
      const expectedText = await page
        .locator("[data-document]")
        .evaluate((root) => {
          return Array.from(root.querySelectorAll("h1,h2,h3,h4,h5,p,li,a,span"))
            .filter((el) => !el.closest("[data-export-ignore], .screen-only"))
            .map((el) => el.textContent?.trim() ?? "")
            .filter(Boolean);
        });
      await page
        .getByRole("button", {
          name: locale === "ko" ? "저장·공유" : "Save & share",
        })
        .click();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page
          .getByRole("button", {
            name: locale === "ko" ? "Word로 저장" : "Save Word",
          })
          .click(),
      ]);
      const filename = `${template}-${locale}`;
      await download.saveAs(path.join(output, `${filename}.docx`));
      expect(await download.failure()).toBeNull();
      expect(download.suggestedFilename()).toBe(
        `githubprint-example-${template}-2026-09-01.docx`,
      );
      const zip = await JSZip.loadAsync(
        await readFile(path.join(output, `${filename}.docx`)),
      );
      const xml = await zip.file("word/document.xml")!.async("string");
      const text = plain(
        unescapeXml(
          [...xml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
            .map((match) => match[1])
            .join(""),
        ),
      );
      for (const expected of expectedText)
        expect(text, `Missing preview text: ${expected}`).toContain(
          plain(expected),
        );
      if (template === "resume") {
        const company = plain(locale === "ko" ? "스튜디오 예시" : "Example Studio");
        const standalone = plain(locale === "ko" ? "대표 프로젝트" : "Selected Projects");
        const project = plain("Component Notes");
        expect(text.match(new RegExp(project, "g"))).toHaveLength(1);
        expect(text.indexOf(company)).toBeLessThan(text.indexOf(project));
        expect(text.indexOf(project)).toBeLessThan(text.indexOf(standalone));
      }
      expect(xml).toContain('w:w="11906"');
      expect(xml).toContain('w:h="16838"');
      expect(xml).toContain('w:pStyle w:val="Title"');
      const titleParagraph = [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)]
        .map((match) => match[0])
        .find((paragraph) => paragraph.includes('w:pStyle w:val="Title"'));
      expect(titleParagraph).not.toContain("w:pBdr");
      expect(xml).toContain('w:pStyle w:val="Heading1"');
      expect(xml).toContain("w:keepNext");
      expect(xml).toContain("w:widowControl");
      // A text-only rebuild would pass content checks but lose the template.
      if (template !== "brief") {
        expect((xml.match(/<w:tbl>/g) ?? []).length).toBeGreaterThan(0);
        // Only Profile tints a block: its lead repository.
        if (template === "profile") expect(xml).toContain("w:shd");
      }
      const accent =
        template === "profile"
          ? "365C82"
          : template === "insight"
            ? "866B39"
            : "27674C";
      expect(xml).toContain(`w:color="${accent}"`);
      const fonts = await zip.file("word/fontTable.xml")!.async("string");
      expect(fonts).not.toMatch(/w:embed|w:fontKey/);
      expect(
        Object.keys(zip.files).filter((key) => key.startsWith("word/fonts/")),
      ).toEqual([]);
      expect(
        await zip.file("word/_rels/fontTable.xml.rels")!.async("string"),
      ).not.toContain('relationships/font"');
      const settings = await zip.file("word/settings.xml")!.async("string");
      expect(settings).not.toMatch(
        /documentProtection|writeProtection|cryptProvider|cryptAlgorithm/,
      );
      expect(xml).not.toContain("Pretendard");
      expect(xml).toContain('w:ascii="Arial"');
      expect(xml).toContain('w:eastAsia="Malgun Gothic"');
      expect(xml).not.toMatch(/<w:cantSplit w:val="false"/);
      if ((await page.locator("[data-document] img").count()) > 0) {
        expect(
          Object.keys(zip.files).some(
            (key) => key.startsWith("word/media/") && key.endsWith(".png"),
          ),
        ).toBe(true);
      }
      const footer = await zip.file("word/footer1.xml")!.async("string");
      expect(footer).toContain("PAGE");
      expect(footer).toContain("NUMPAGES");
      await page
        .getByRole("button", {
          name: locale === "ko" ? "닫기" : "Close",
          exact: true,
        })
        .click();
      const pdf = await page.pdf({
        path: path.join(output, `${filename}.pdf`),
        preferCSSPageSize: true,
        printBackground: true,
        tagged: true,
      });
      if (template !== "resume") {
        // Brief is the one-page index; pictures and charts may carry the others onto a second page.
        const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? [];
        if (template === "brief") expect(pages).toHaveLength(1);
        else expect(pages.length).toBeLessThanOrEqual(2);
      }
      await page.screenshot({
        path: path.join(output, `${filename}-screen.png`),
        fullPage: true,
      });
      expect(errors).toEqual([]);
    });
  }
}

test("mobile home, templates and toolbar fit without horizontal scrolling", async ({
  page,
}) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of [
      "/",
      "/en",
      "/preview?template=resume",
      "/en/preview?template=profile",
    ]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
      if (width === 390)
        await page.screenshot({
          path: path.join(
            output,
            `mobile-${route === "/" ? "home" : route.replace(/[^a-z]/g, "")}.png`,
          ),
          fullPage: true,
        });
    }
  }
});

test("PDF uses the filename and restores the title after print, including a cancelled dialog", async ({
  page,
}) => {
  await page.goto("/preview?template=resume");
  const originalTitle = await page.title();
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.testPrintTitle = document.title;
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await expect(page.locator(".export-toolbar").getByRole("button")).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "저장·공유" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "PDF로 저장" })
    .click();
  await expect(page.getByRole("button", { name: "저장·공유" })).toBeEnabled();
  expect(await page.title()).toBe(originalTitle);
  expect(await page.locator("html").getAttribute("data-test-print-title")).toBe(
    "githubprint-example-resume-2026-09-01",
  );
  await page.getByLabel("인쇄 간격").selectOption("compact");
  await page.emulateMedia({ media: "print" });
  expect(
    await page
      .locator("[data-document]")
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--document-gap").trim(),
      ),
  ).toBe("9pt");
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-print-density");
});

test("download failure is actionable and the button can be retried", async ({
  page,
}) => {
  await page.goto("/preview?template=resume");
  await page.evaluate(() => {
    const original = URL.createObjectURL;
    URL.createObjectURL = () => {
      URL.createObjectURL = original;
      throw new Error("Simulated download failure");
    };
  });
  await page.getByRole("button", { name: "저장·공유" }).click();
  await page.getByRole("button", { name: "Word로 저장" }).click();
  await expect(page.locator(".screen-toolbar [role=alert]")).toContainText(
    "다시 시도",
  );
  await expect(page.getByRole("button", { name: "Word로 저장" })).toBeEnabled();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Word로 저장" }).click(),
  ]);
  expect(await download.failure()).toBeNull();
});

test("long entries keep every paragraph and only safe hyperlink targets", async ({
  page,
}) => {
  await page.goto("/preview?template=resume");
  await page.locator("[data-document]").evaluate((root) => {
    const article = document.createElement("article");
    const heading = document.createElement("h2");
    heading.textContent = "긴 프로젝트 상세";
    article.append(heading);
    for (let i = 0; i < 55; i++) {
      const p = document.createElement("p");
      p.textContent = `검증 문단 ${i} — 긴 문서에서도 한글과 TypeScript 설명을 누락 없이 전달합니다. 프로젝트 구성, 접근성, 사용자 흐름을 설명하는 예시 문장입니다.`;
      article.append(p);
    }
    const link = document.createElement("a");
    link.href = "javascript:alert(1)";
    link.textContent = "안전하지 않은 링크의 표시 문구";
    article.append(link);
    root.append(article);
  });
  await page.getByRole("button", { name: "저장·공유" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Word로 저장" }).click(),
  ]);
  await download.saveAs(path.join(output, "stress-ko.docx"));
  const zip = await JSZip.loadAsync(
    await readFile(path.join(output, "stress-ko.docx")),
  );
  const xml = await zip.file("word/document.xml")!.async("string");
  for (let i = 0; i < 55; i++) expect(xml).toContain(`검증 문단 ${i}`);
  expect(xml).toContain("안전하지 않은 링크의 표시 문구");
  expect(
    await zip.file("word/_rels/document.xml.rels")!.async("string"),
  ).not.toContain("javascript:");
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.pdf({
    path: path.join(output, "stress-ko.pdf"),
    preferCSSPageSize: true,
    printBackground: true,
  });
});

for (const locale of ["ko", "en"] as const) {
  test(`${locale} Word export has no dependency on web font downloads`, async ({
    page,
  }) => {
    await page.goto(`${locale === "ko" ? "" : "/en"}/preview?template=resume`);
    await page.evaluate(() => document.fonts.ready);
    const requestedFonts: string[] = [];
    await page.route(
      /\.(?:woff2?|ttf|otf)(?:\?|$)|\/fonts\/OFL\.txt/,
      (route) => {
        // The toolbar can load a CSS glyph subset for its progress text.
        // Export bundling uses fetch; none of those requests should be needed.
        if (route.request().resourceType() === "fetch")
          requestedFonts.push(route.request().url());
        return route.fulfill({ status: 503, body: "Font asset unavailable" });
      },
    );
    await page
      .getByRole("button", {
        name: locale === "ko" ? "저장·공유" : "Save & share",
      })
      .click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page
        .getByRole("button", {
          name: locale === "ko" ? "Word로 저장" : "Save Word",
        })
        .click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(requestedFonts).toEqual([]);
    await expect(
      page.locator(".screen-toolbar [role=alert]"),
    ).not.toBeVisible();
  });
}
