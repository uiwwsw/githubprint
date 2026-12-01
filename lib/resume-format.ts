import type { Locale } from "@/lib/schemas";

/** Length of a period in whole months, written the way a resume does: "1년 6개월", "8개월", "3년" / "1 yr 6 mos", "8 mos", "3 yrs". */
export function formatResumeDuration(
  start: string | undefined,
  end: string | undefined,
  isCurrent: boolean,
  locale: Locale,
  asOf: string,
): string | undefined {
  if (!start) return undefined;
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) return undefined;

  const endPoint = isCurrent ? asOf : end;
  if (!endPoint) return undefined;
  const endDate = new Date(endPoint);
  if (Number.isNaN(endDate.getTime())) return undefined;

  if (endDate < startDate) return undefined;

  const startYear = startDate.getUTCFullYear();
  const startMonth = startDate.getUTCMonth();
  const endYear = endDate.getUTCFullYear();
  const endMonth = endDate.getUTCMonth();

  let months = (endYear - startYear) * 12 + (endMonth - startMonth);
  if (months < 1) months = 1;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (locale === "ko") {
    if (years > 0 && remainingMonths > 0) {
      return `${years}년 ${remainingMonths}개월`;
    } else if (years > 0) {
      return `${years}년`;
    } else {
      return `${remainingMonths}개월`;
    }
  } else {
    const yearPart = years === 1 ? "1 yr" : years > 1 ? `${years} yrs` : "";
    const monthPart =
      remainingMonths === 1 ? "1 mo" : remainingMonths > 1 ? `${remainingMonths} mos` : "";

    if (yearPart && monthPart) {
      return `${yearPart} ${monthPart}`;
    } else if (yearPart) {
      return yearPart;
    } else {
      return monthPart;
    }
  }
}

/** Removes from a details Markdown text everything that only repeats an authored bullet. */
export function dedupeResumeDetails(markdown: string, bullets: string[]): string {
  const normalise = (text: string): string => {
    let normalised = text
      .replace(/\*\*|__/g, "")
      .replace(/\*|_/g, "")
      .replace(/`/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .toLowerCase();
    normalised = normalised.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return normalised;
  };

  const normalisedBullets = bullets.map(normalise);

  const shouldRemove = (lineText: string): boolean => {
    const normalisedLine = normalise(lineText);
    for (const normalisedBullet of normalisedBullets) {
      if (normalisedLine === normalisedBullet) return true;
      const shorter = normalisedLine.length < normalisedBullet.length ? normalisedLine : normalisedBullet;
      const longer = normalisedLine.length < normalisedBullet.length ? normalisedBullet : normalisedLine;
      if (shorter.length >= 20 && longer.includes(shorter)) return true;
    }
    return false;
  };

  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const processedLines: string[] = [];
  let anyRemoved = false;

  for (const line of lines) {
    const bulletMatch = line.match(/^\s*[-*+]\s+(.*)$/);
    const headingMatch = line.match(/^\s*(#{1,6})\s+/);

    if (bulletMatch) {
      const bulletText = bulletMatch[1];
      if (shouldRemove(bulletText)) {
        anyRemoved = true;
        continue;
      }
    } else if (!headingMatch && line.trim() !== "") {
      if (shouldRemove(line)) {
        anyRemoved = true;
        continue;
      }
    }

    processedLines.push(line);
  }

  // Remove empty headings
  const finalLines: string[] = [];
  for (let i = 0; i < processedLines.length; i++) {
    const line = processedLines[i];
    const headingMatch = line.match(/^\s*(#{1,6})\s+/);

    if (headingMatch) {
      const headingLevel = headingMatch[1].length;
      let hasContent = false;

      for (let j = i + 1; j < processedLines.length; j++) {
        const nextLine = processedLines[j];
        const nextHeadingMatch = nextLine.match(/^\s*(#{1,6})\s+/);

        if (nextHeadingMatch) {
          const nextLevel = nextHeadingMatch[1].length;
          if (nextLevel <= headingLevel) break;
        } else if (nextLine.trim() !== "") {
          hasContent = true;
          break;
        }
      }

      if (!hasContent) {
        anyRemoved = true;
        continue;
      }
    }

    finalLines.push(line);
  }

  let result = finalLines.join("\n");
  result = result.replace(/\n{3,}/g, "\n\n").trim();

  return result;
}

export type ResumeHeaderLink = {
  kind: "contact" | "docs" | "live" | "other" | "repo";
  label: string;
  url: string;
};

/** One link per destination for the resume header: the GitHub profile first, then the website, then authored links. */
export function mergeResumeHeaderLinks(
  profileUrl: string | undefined,
  website: string | undefined,
  links: ResumeHeaderLink[],
): ResumeHeaderLink[] {
  const getDisplayForm = (url: string): string => {
    try {
      const parsed = new URL(url);
      let host = parsed.hostname.replace(/^www\./, "");
      let path = parsed.pathname.replace(/\/$/, "");
      return path ? `${host}${path}` : host;
    } catch {
      return url;
    }
  };

  const getDestinationKey = (url: string): string => {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
      const path = parsed.pathname.replace(/\/$/, "").toLowerCase();
      return `${host}${path}`;
    } catch {
      return url.toLowerCase();
    }
  };

  const candidates: ResumeHeaderLink[] = [];

  if (profileUrl && profileUrl.trim() !== "") {
    candidates.push({ kind: "repo", label: "GitHub", url: profileUrl });
  }

  if (website && website.trim() !== "") {
    candidates.push({ kind: "live", label: getDisplayForm(website), url: website });
  }

  for (const link of links) {
    if (link.kind !== "contact") {
      candidates.push(link);
    }
  }

  const seen = new Set<string>();
  const result: ResumeHeaderLink[] = [];

  for (const candidate of candidates) {
    const key = getDestinationKey(candidate.url);
    if (!seen.has(key)) {
      seen.add(key);
      let finalLabel = candidate.label;
      if (candidate.label.trim() === candidate.url.trim()) {
        finalLabel = getDisplayForm(candidate.url);
      }
      result.push({ ...candidate, label: finalLabel });
    }
  }

  return result;
}
