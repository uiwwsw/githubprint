export type ReadmeDigest = {
  intro: string | null;
  highlights: string[];
  imageUrl: string | null;
};

export function digestReadme(
  markdown: string | null | undefined,
  context: { owner: string; repo: string; branch: string },
): ReadmeDigest {
  if (!markdown) {
    return { intro: null, highlights: [], imageUrl: null };
  }

  // Pre-clean: take first 20000 chars, remove HTML comments, normalize line endings
  let cleaned = markdown.slice(0, 20000).replace(/\r\n/g, "\n");
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, "");

  // Remove fenced code blocks
  cleaned = cleaned.replace(/^```[\s\S]*?^```$/gm, "");
  cleaned = cleaned.replace(/^~~~[\s\S]*?^~~~$/gm, "");

  const imageUrl = extractImageUrl(cleaned, context);
  const intro = extractIntro(cleaned);
  const highlights = extractHighlights(cleaned, intro);

  return { intro, highlights, imageUrl };
}

function extractImageUrl(
  markdown: string,
  context: { owner: string; repo: string; branch: string },
): string | null {
  // Regex for HTML images: <img with src
  const htmlImageRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;

  const images: Array<{ url: string; html?: string }> = [];

  // Extract markdown images manually to handle parentheses in URLs
  const mdImageStart = /!\[([^\]]*)\]\(/g;
  let match;
  while ((match = mdImageStart.exec(markdown)) !== null) {
    const startPos = match.index + match[0].length;
    // Find the matching closing paren, handling nested parens
    let depth = 1;
    let inQuotes = false;
    let quoteChar = '';
    let endPos = startPos;

    for (let i = startPos; i < markdown.length; i++) {
      const char = markdown[i];

      if (inQuotes) {
        if (char === quoteChar && markdown[i - 1] !== '\\') {
          inQuotes = false;
        }
      } else {
        if (char === '"' || char === "'") {
          inQuotes = true;
          quoteChar = char;
        } else if (char === '(') {
          depth++;
        } else if (char === ')') {
          depth--;
          if (depth === 0) {
            endPos = i;
            break;
          }
        }
      }
    }

    if (depth === 0) {
      let urlPart = markdown.slice(startPos, endPos).trim();
      // Remove optional title: url "title" or url 'title'
      urlPart = urlPart.replace(/\s+["'].*["']$/, "");
      images.push({ url: urlPart });
    }
  }

  while ((match = htmlImageRegex.exec(markdown)) !== null) {
    images.push({ url: match[1], html: match[0] });
  }

  for (const img of images) {
    if (isBadgeOrIcon(img.url, img.html)) {
      continue;
    }

    let url = img.url;

    // Skip non-https URLs except relative paths
    if (url.startsWith("http://") || url.startsWith("data:") || url.startsWith("//")) {
      continue;
    }

    if (url.startsWith("https://")) {
      // Convert GitHub blob URLs to raw.githubusercontent.com
      const blobMatch = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
      if (blobMatch) {
        return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`;
      }
      return url;
    }

    // Relative path
    if (url.includes("..")) {
      continue;
    }

    // Strip leading ./ or /
    url = url.replace(/^\.?\//, "");

    // Strip ?raw=true or # fragments
    if (url.includes("?") && !url.endsWith("?raw=true")) {
      continue;
    }
    url = url.replace(/\?raw=true$/, "");
    url = url.replace(/#.*$/, "");

    // Encode each path segment
    const segments = url.split("/").map((seg) => {
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch {
        return encodeURIComponent(seg);
      }
    });

    return `https://raw.githubusercontent.com/${context.owner}/${context.repo}/${context.branch}/${segments.join("/")}`;
  }

  return null;
}

function isBadgeOrIcon(url: string, html?: string): boolean {
  const badgeHosts = [
    "shields.io",
    "badgen.net",
    "badge.fury.io",
    "codecov.io",
    "coveralls.io",
    "travis-ci",
    "circleci.com",
    "app.netlify.com",
    "vercel.com/button",
    "deepscan.io",
  ];

  for (const host of badgeHosts) {
    if (url.includes(host)) {
      return true;
    }
  }

  // Strip query string for path checks
  const urlPath = url.split("?")[0];

  if (urlPath.includes("/badge") || urlPath.includes("/workflows/") || urlPath.includes("/actions/workflows/")) {
    return true;
  }

  if (urlPath.endsWith(".svg")) {
    return true;
  }

  // Check HTML img width/height < 120
  if (html) {
    const widthMatch = html.match(/\bwidth=["']?(\d+)["']?/i);
    const heightMatch = html.match(/\bheight=["']?(\d+)["']?/i);
    if (widthMatch && parseInt(widthMatch[1], 10) < 120) {
      return true;
    }
    if (heightMatch && parseInt(heightMatch[1], 10) < 120) {
      return true;
    }
  }

  return false;
}

function toPlainText(text: string): string {
  let plain = text;

  // Remove images
  plain = plain.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "");

  // Convert links: [text](url) → text
  plain = plain.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  // <br> → space
  plain = plain.replace(/<br\s*\/?>/gi, " ");

  // Remove all HTML tags
  plain = plain.replace(/<[^>]+>/g, "");

  // Remove emphasis markers
  plain = plain.replace(/\*\*([^*]+)\*\*/g, "$1");
  plain = plain.replace(/__([^_]+)__/g, "$1");
  plain = plain.replace(/\*([^*]+)\*/g, "$1");
  plain = plain.replace(/_([^_]+)_/g, "$1");
  plain = plain.replace(/`([^`]+)`/g, "$1");

  // Decode HTML entities
  plain = plain.replace(/&amp;/g, "&");
  plain = plain.replace(/&lt;/g, "<");
  plain = plain.replace(/&gt;/g, ">");
  plain = plain.replace(/&quot;/g, '"');
  plain = plain.replace(/&#39;/g, "'");
  plain = plain.replace(/&nbsp;/g, " ");

  // Collapse whitespace
  plain = plain.replace(/\s+/g, " ");

  return plain.trim();
}

function extractIntro(markdown: string): string | null {
  const blocks = markdown.split(/\n\s*\n/);

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    const firstLine = trimmed.split("\n")[0].trim();

    // Skip headings
    if (firstLine.startsWith("#")) continue;

    // Skip tables, blockquotes, lists
    if (firstLine.startsWith("|") || firstLine.startsWith(">")) continue;
    if (/^[-*+]\s/.test(firstLine)) continue;
    if (/^\d+\.\s/.test(firstLine)) continue;

    // Skip horizontal rules
    if (/^[-=]{3,}$/.test(firstLine)) continue;

    // Skip Setext headings (second line is === or ---)
    const lines = trimmed.split("\n");
    if (lines.length >= 2 && /^[=-]+$/.test(lines[1].trim())) {
      continue;
    }

    const plainText = toPlainText(trimmed);

    if (plainText.length < 30) continue;

    // Check if raw block is only images/links/HTML
    const withoutMarkup = trimmed
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (withoutMarkup.length < 30) continue;

    // Found intro
    let intro = plainText.replace(/\n/g, " ");

    if (intro.length > 260) {
      // Try to cut at sentence end between 80 and 260
      const sentenceEnds = [". ", "! ", "? ", "다. ", "。"];
      let bestCut = -1;
      for (const end of sentenceEnds) {
        let pos = 0;
        while (true) {
          const found = intro.indexOf(end, pos);
          if (found === -1 || found >= 260) break;
          if (found >= 80 && found <= 260) {
            bestCut = found + end.length;
          }
          pos = found + 1;
        }
      }

      if (bestCut > 0) {
        intro = intro.slice(0, bestCut).trim();
      } else {
        // Cut at last space before 260
        const cutPos = intro.lastIndexOf(" ", 260);
        if (cutPos > 0) {
          intro = intro.slice(0, cutPos) + "…";
        } else {
          intro = intro.slice(0, 260) + "…";
        }
      }
    }

    return intro;
  }

  return null;
}

function extractHighlights(markdown: string, intro: string | null): string[] {
  const blocks = markdown.split(/\n\s*\n/);

  let startIndex = 0;
  if (intro !== null) {
    // Find where intro block ended
    for (let i = 0; i < blocks.length; i++) {
      const plainText = toPlainText(blocks[i].trim()).replace(/\n/g, " ");
      if (intro.startsWith(plainText.slice(0, 50))) {
        startIndex = i + 1;
        break;
      }
    }
  }

  // A feature list sits near the top; a list found deep in the manual is about something else.
  let distance = 0;
  for (let i = startIndex; i < blocks.length && i < startIndex + 10 && distance < 2400; i++) {
    const block = blocks[i];
    distance += block.length;
    const lines = block.split("\n");

    // Check if this is a list block
    const listItems: string[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Top-level items only (leading spaces ≤ 1)
      const leadingSpaces = line.match(/^(\s*)/)?.[1].length || 0;
      if (leadingSpaces > 1) continue;

      if (/^[-*+]\s/.test(trimmed)) {
        listItems.push(trimmed.replace(/^[-*+]\s+/, ""));
      }
    }

    if (listItems.length === 0) continue;

    // Check if more than half are TOC links
    const tocCount = listItems.filter((item) => /^\[.+\]\(#.+\)/.test(item)).length;
    if (tocCount > listItems.length / 2) {
      continue;
    }

    // Process list items
    const highlights: string[] = [];
    for (let item of listItems) {
      // Remove checkbox
      item = item.replace(/^\[[ x]\]\s+/i, "");

      const plainText = toPlainText(item);
      if (plainText.length < 8) continue;

      // The first sentence is the claim; what follows is its explanation.
      const sentence = plainText.match(/^.{8,}?(?:[.!?](?=\s)|。|:(?=\s))/u)?.[0] ?? plainText;
      let highlight = sentence.replace(/[.:。]$/u, "");
      if (highlight.length > 96) {
        const cutPos = highlight.lastIndexOf(" ", 96);
        highlight = highlight.slice(0, cutPos > 40 ? cutPos : 96) + "…";
      }

      // A stray backtick means inline code was lost in conversion; the sentence no longer reads.
      if (highlight.includes("`")) continue;
      highlights.push(highlight);
      if (highlights.length >= 4) break;
    }

    if (highlights.length > 0) {
      return highlights;
    }
  }

  return [];
}
