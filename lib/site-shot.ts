import "server-only";

import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import path from "node:path";

const VIEWPORT = { width: 1280, height: 800, deviceScaleFactor: 1 };
const NAVIGATION_TIMEOUT_MS = 12_000;
const SETTLE_MS = 700;

function isPrivateAddress(address: string) {
  if (isIP(address) === 6) {
    const value = address.toLowerCase();
    return (
      value === "::" ||
      value === "::1" ||
      value.startsWith("fc") ||
      value.startsWith("fd") ||
      value.startsWith("fe80") ||
      value.startsWith("::ffff:")
    );
  }
  const [a, b] = address.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

/** A linked site must be an https page on a public host name; addresses and local names are refused. */
export function parsePublicSiteUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      (url.port && url.port !== "443") ||
      isIP(host.replace(/^\[|\]$/g, "")) ||
      !host.includes(".") ||
      /(^|\.)(localhost|local|internal|lan|home|test|invalid|example)$/.test(host)
    )
      return null;
    return url;
  } catch {
    return null;
  }
}

async function resolvesPublicly(host: string) {
  try {
    const addresses = await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every((entry) => !isPrivateAddress(entry.address));
  } catch {
    return false;
  }
}

async function launchBrowser() {
  const { default: puppeteer } = await import("puppeteer-core");
  if (process.platform === "linux") {
    const { default: chromium } = await import("@sparticuz/chromium");
    const executablePath = await chromium.executablePath();
    // The bundled Chromium ships Latin fonts only; /tmp/fonts is on its font path,
    // so one Korean face is added there for pages that rely on system fonts.
    const font = path.join(
      process.cwd(),
      "node_modules/pretendard/dist/public/static/Pretendard-Regular.otf",
    );
    if (existsSync(font)) {
      await mkdir("/tmp/fonts", { recursive: true }).catch(() => undefined);
      await copyFile(font, "/tmp/fonts/Pretendard-Regular.otf").catch(() => undefined);
    }
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath,
      headless: "shell",
    });
  }
  const executablePath = [
    process.env.SITE_SHOT_CHROME_PATH,
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((candidate): candidate is string => Boolean(candidate && existsSync(candidate)));
  return executablePath ? puppeteer.launch({ executablePath, headless: true }) : null;
}

/** Captures the first screen of a public page as JPEG. Throws when no picture could be taken. */
export async function captureSite(value: string): Promise<Buffer> {
  const url = parsePublicSiteUrl(value);
  if (!url || !(await resolvesPublicly(url.hostname))) throw new Error("site-shot: refused url");
  const browser = await launchBrowser();
  if (!browser) throw new Error("site-shot: no browser");
  try {
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      // Sub-resources and redirects are held to the same rule as the page itself.
      const target = request.url();
      const allowed =
        target.startsWith("data:") || target.startsWith("blob:") || Boolean(parsePublicSiteUrl(target));
      void (allowed ? request.continue() : request.abort()).catch(() => undefined);
    });
    page.on("dialog", (dialog) => void dialog.dismiss().catch(() => undefined));
    const response = await page
      .goto(url.href, { waitUntil: "networkidle2", timeout: NAVIGATION_TIMEOUT_MS })
      .catch(() => null);
    // A slow page that never goes idle is still worth a picture once it has rendered.
    const status = response?.status() ?? (page.url().startsWith("https://") ? 200 : 0);
    if (status < 200 || status >= 400) throw new Error("site-shot: page unavailable");
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    // A consent prompt belongs to the visit, not to the work being pictured.
    await page
      .evaluate(() => {
        for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
          const position = getComputedStyle(element).position;
          if (position !== "fixed" && position !== "sticky") continue;
          const text = element.innerText ?? "";
          if (
            text.length < 600 &&
            element.querySelector("button, a") &&
            /cookie|consent|analytics|쿠키|동의|허용/i.test(text)
          )
            element.style.setProperty("display", "none", "important");
        }
      })
      .catch(() => undefined);
    const image = await page.screenshot({
      type: "jpeg",
      quality: 74,
      clip: { x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height },
    });
    return Buffer.from(image);
  } finally {
    await browser.close().catch(() => undefined);
  }
}
