const assert = require("node:assert/strict");
const test = require("node:test");
const { fetchNpmPackageFacts } = require("../lib/npm-package.ts");

test("matching repository object url returns facts with correct registry URL encoding", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];

  globalThis.fetch = async (url, options) => {
    requestedUrls.push(url);
    if (url === "https://registry.npmjs.org/@acme%2Fwidget/latest") {
      return {
        ok: true,
        json: async () => ({
          name: "@acme/widget",
          version: "1.2.3",
          repository: {
            url: "git+https://github.com/Acme/Widget.git",
          },
        }),
      };
    }
    if (url === "https://api.npmjs.org/downloads/point/last-month/@acme%2Fwidget") {
      return {
        ok: true,
        json: async () => ({ downloads: 4321 }),
      };
    }
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "@acme/widget" }),
      { owner: "acme", repo: "widget" },
    );
    assert.deepEqual(result, {
      name: "@acme/widget",
      version: "1.2.3",
      monthlyDownloads: 4321,
    });
    assert.equal(requestedUrls[0], "https://registry.npmjs.org/@acme%2Fwidget/latest");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("repository pointing to another repo returns null and skips downloads request", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];

  globalThis.fetch = async (url, options) => {
    requestedUrls.push(url);
    if (url === "https://registry.npmjs.org/mypackage/latest") {
      return {
        ok: true,
        json: async () => ({
          name: "mypackage",
          version: "1.0.0",
          repository: {
            url: "https://github.com/someone/else",
          },
        }),
      };
    }
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "mypackage" }),
      { owner: "myuser", repo: "myrepo" },
    );
    assert.equal(result, null);
    assert.equal(requestedUrls.length, 1);
    assert.ok(!requestedUrls.some((url) => url.includes("downloads")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("private package returns null with zero fetch calls", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];

  globalThis.fetch = async (url, options) => {
    requestedUrls.push(url);
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "private-pkg", private: true }),
      { owner: "user", repo: "repo" },
    );
    assert.equal(result, null);
    assert.equal(requestedUrls.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("invalid JSON returns null", async () => {
  const result = await fetchNpmPackageFacts(
    "not valid json{",
    { owner: "user", repo: "repo" },
  );
  assert.equal(result, null);
});

test("registry 404 returns null", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, options) => {
    if (url.includes("registry.npmjs.org")) {
      return { ok: false, status: 404 };
    }
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "nonexistent" }),
      { owner: "user", repo: "repo" },
    );
    assert.equal(result, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("downloads request throws but returns facts with monthlyDownloads null", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, options) => {
    if (url.includes("registry.npmjs.org")) {
      return {
        ok: true,
        json: async () => ({
          name: "mypackage",
          version: "2.0.0",
          repository: "user/repo",
        }),
      };
    }
    if (url.includes("downloads")) {
      throw new Error("Network error");
    }
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "mypackage" }),
      { owner: "user", repo: "repo" },
    );
    assert.deepEqual(result, {
      name: "mypackage",
      version: "2.0.0",
      monthlyDownloads: null,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("repository prefix must not match a longer name", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, options) => {
    if (url.includes("registry.npmjs.org")) {
      return {
        ok: true,
        json: async () => ({
          name: "mypackage",
          version: "1.0.0",
          repository: {
            url: "https://github.com/acme/widget-extra",
          },
        }),
      };
    }
    return { ok: false };
  };

  try {
    const result = await fetchNpmPackageFacts(
      JSON.stringify({ name: "mypackage" }),
      { owner: "acme", repo: "widget" },
    );
    assert.equal(result, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
