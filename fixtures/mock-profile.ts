import type {
  GitHubSourceData,
  RepositoryDocumentContributions,
  RepositoryDocumentEntry,
  RepositoryDocumentProfile,
} from "@/lib/github";

/** Drawn stand-ins for the example document: no real product is pictured. */
function sampleScreen(tint: string, ink: string, layout: "editor" | "board" | "page") {
  const body =
    layout === "editor"
      ? `<rect x="40" y="96" width="250" height="424" fill="${ink}" opacity=".1"/><rect x="330" y="96" width="590" height="34" fill="${ink}" opacity=".85"/><rect x="330" y="156" width="520" height="14" fill="${ink}" opacity=".3"/><rect x="330" y="186" width="560" height="14" fill="${ink}" opacity=".3"/><rect x="330" y="216" width="410" height="14" fill="${ink}" opacity=".3"/><rect x="330" y="276" width="590" height="244" fill="#fff"/><rect x="360" y="306" width="300" height="16" fill="${ink}" opacity=".55"/><rect x="360" y="340" width="480" height="10" fill="${ink}" opacity=".2"/><rect x="360" y="362" width="440" height="10" fill="${ink}" opacity=".2"/>`
      : layout === "board"
        ? [0, 1, 2]
            .map(
              (column) =>
                `<rect x="${40 + column * 300}" y="96" width="280" height="424" fill="${ink}" opacity=".07"/><rect x="${58 + column * 300}" y="116" width="120" height="14" fill="${ink}" opacity=".7"/>` +
                [0, 1, 2]
                  .slice(0, 3 - column)
                  .map(
                    (row) =>
                      `<rect x="${58 + column * 300}" y="${150 + row * 112}" width="244" height="96" fill="#fff"/><rect x="${74 + column * 300}" y="${168 + row * 112}" width="150" height="10" fill="${ink}" opacity=".45"/><rect x="${74 + column * 300}" y="${190 + row * 112}" width="200" height="8" fill="${ink}" opacity=".2"/>`,
                  )
                  .join(""),
            )
            .join("")
        : `<rect x="140" y="110" width="680" height="40" fill="${ink}" opacity=".85"/><rect x="140" y="176" width="620" height="12" fill="${ink}" opacity=".3"/><rect x="140" y="200" width="660" height="12" fill="${ink}" opacity=".3"/><rect x="140" y="224" width="480" height="12" fill="${ink}" opacity=".3"/><rect x="140" y="276" width="680" height="150" fill="${ink}" opacity=".1"/><rect x="140" y="452" width="560" height="12" fill="${ink}" opacity=".3"/><rect x="140" y="476" width="610" height="12" fill="${ink}" opacity=".3"/>`;
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560"><rect width="960" height="560" fill="${tint}"/><rect width="960" height="56" fill="#fff"/><circle cx="34" cy="28" r="7" fill="${ink}" opacity=".3"/><circle cx="58" cy="28" r="7" fill="${ink}" opacity=".3"/><rect x="330" y="16" width="300" height="24" rx="12" fill="${tint}"/>${body}</svg>`,
    )
  );
}

export const mockRepositoryDocumentProfile: RepositoryDocumentProfile = {
  bio: "MVP를 빠르게 만들고 제품 문서를 깔끔하게 다듬는 개발자",
  company: null,
  location: "Seoul",
  websiteUrl: "https://example.com",
  followers: 128,
  publicRepoCount: 18,
  createdAt: "2022-05-10T09:00:00.000Z",
};

export const mockRepositoryDocumentActivityStart = "2025-04-01T00:00:00.000Z";

export const mockRepositoryDocumentContributions: RepositoryDocumentContributions = {
  total: 14,
  repositories: [
    {
      name: "example-org/design-tokens",
      url: "https://github.com/example-org/design-tokens",
      mergedCount: 9,
      firstMergedAt: "2024-06-12T09:00:00.000Z",
      lastMergedAt: "2025-11-03T09:00:00.000Z",
    },
    {
      name: "example-org/docs-site",
      url: "https://github.com/example-org/docs-site",
      mergedCount: 5,
      firstMergedAt: "2025-02-20T09:00:00.000Z",
      lastMergedAt: "2025-09-18T09:00:00.000Z",
    },
  ],
};

export const mockRepositoryDocumentDetails: Record<
  string,
  Pick<
    RepositoryDocumentEntry,
    | "languages"
    | "createdAt"
    | "commitCount"
    | "recentCommitCount"
    | "monthlyCommits"
    | "releaseCount"
    | "latestRelease"
    | "license"
    | "readme"
    | "previewImageUrl"
    | "npm"
  >
> = {
  "githubprint-web": {
    languages: [
      { name: "TypeScript", share: 0.82 },
      { name: "CSS", share: 0.11 },
      { name: "MDX", share: 0.07 },
    ],
    createdAt: "2025-10-02T09:00:00.000Z",
    commitCount: 412,
    recentCommitCount: 268,
    monthlyCommits: [8, 14, 6, 0, 12, 21, 44, 38, 27, 31, 46, 21],
    releaseCount: 9,
    latestRelease: { tag: "v1.4.0", publishedAt: "2026-02-20T09:00:00.000Z" },
    license: "MIT",
    readme: {
      intro:
        "GitHub에 쌓인 저장소를 한 장의 문서로 정리합니다. 로그인하면 고정한 저장소와 최근 작업을 읽어 PDF, Word, HTML로 저장할 수 있는 화면을 만듭니다.",
      highlights: [
        "한국어와 영어 문서를 같은 구성으로 출력",
        "A4 인쇄에 맞춘 페이지 나눔",
        "편집 가능한 Word 파일 내보내기",
      ],
      imageUrl: null,
    },
    previewImageUrl: sampleScreen("#e9f0ec", "#27674c", "page"),
    npm: null,
  },
  "proto-kit": {
    languages: [
      { name: "TypeScript", share: 0.64 },
      { name: "CSS", share: 0.36 },
    ],
    createdAt: "2025-03-11T09:00:00.000Z",
    commitCount: 138,
    recentCommitCount: 41,
    monthlyCommits: [9, 11, 6, 0, 0, 4, 0, 3, 0, 5, 3, 0],
    releaseCount: 0,
    latestRelease: null,
    license: "MIT",
    readme: {
      intro:
        "아이디어를 하루 안에 화면으로 옮기기 위한 컴포넌트 모음입니다. 폼, 목록, 빈 화면 같은 자주 쓰는 조각을 바로 붙여 쓸 수 있습니다.",
      highlights: ["복사해서 쓰는 화면 조각 24종", "밝은 화면과 어두운 화면 지원"],
      imageUrl: null,
    },
    previewImageUrl: sampleScreen("#eaeff5", "#365c82", "board"),
    npm: { name: "proto-kit", version: "0.9.2", monthlyDownloads: 1840 },
  },
  "doc-polish": {
    languages: [
      { name: "MDX", share: 0.58 },
      { name: "TypeScript", share: 0.42 },
    ],
    createdAt: "2024-11-05T09:00:00.000Z",
    commitCount: 76,
    recentCommitCount: 12,
    monthlyCommits: [0, 0, 3, 0, 0, 0, 5, 0, 0, 2, 2, 0],
    releaseCount: 2,
    latestRelease: { tag: "v0.2.0", publishedAt: "2025-12-01T09:00:00.000Z" },
    license: null,
    readme: {
      intro:
        "제품 문서의 제목 단계, 링크, 표를 점검하고 읽기 좋은 구조로 다시 정리하는 Markdown 도구입니다.",
      highlights: [],
      imageUrl: null,
    },
    previewImageUrl: null,
    npm: null,
  },
};

export const mockGitHubProfile: GitHubSourceData = {
  account: {
    avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
    bio: "MVP를 빠르게 만들고 제품 문서를 깔끔하게 다듬는 개발자",
    blogUrl: "https://githubprint.dev",
    company: "GitHubPrint",
    createdAt: "2022-05-10T09:00:00.000Z",
    email: null,
    followers: 128,
    following: 21,
    location: "Seoul",
    name: "Mock Developer",
    profileUrl: "https://github.com/mockdeveloper",
    publicGistCount: 3,
    publicRepoCount: 18,
    twitterUsername: "mockdeveloper",
    type: "User",
    updatedAt: "2026-03-10T09:00:00.000Z",
    username: "mockdeveloper",
  },
  activity: {
    lastActiveAt: "2026-03-08T15:10:00.000Z",
    note: "최근 한 달 안에도 여러 저장소가 갱신되어 활동성이 꾸준히 보입니다.",
    recentRepoCount: 6,
  },
  authorizedPrivateInsights: null,
  cacheKey: "mockdeveloper::2026-03-10::2026-03-08::githubprint-web:2026-03-08",
  dataMode: "public",
  evidenceSignals: [
    "주요 언어는 TypeScript, MDX, CSS 순으로 나타났습니다.",
    "대표 저장소 중 README가 비교적 충실한 프로젝트가 확인됩니다.",
    "대표 프로젝트 중 실행 가능한 demo 혹은 외부 링크가 연결된 사례가 있습니다.",
  ],
  pinnedRepoNames: ["githubprint-web", "proto-kit", "doc-polish"],
  privateExposureMode: "aggregate",
  representativeRepos: [
    {
      archived: false,
      defaultBranch: "main",
      description: "GitHub URL을 전달 가능한 개발자 문서로 바꾸는 Next.js 앱",
      forks: 2,
      homepageUrl: "https://githubprint.dev/demo",
      isFork: false,
      isPinned: true,
      language: "TypeScript",
      name: "githubprint-web",
      openIssuesCount: 1,
      pushedAt: "2026-03-08T15:10:00.000Z",
      readme:
        "# GitHubPrint\n\nGitHub 프로필을 분석해 PDF 친화 문서로 바꾸는 제품입니다.\n\n## Stack\n- Next.js\n- OpenAI\n- Tailwind CSS",
      recentCommitMessages: [
        "feat: add bilingual landing and result routes",
        "refactor: simplify template rendering pipeline",
        "docs: tighten README for collaborator onboarding",
      ],
      repoUrl: "https://github.com/mockdeveloper/githubprint-web",
      rootFiles: [
        "app",
        "components",
        "package.json",
        "next.config.ts",
        "tailwind.config.ts",
        ".github",
        "playwright.config.ts",
      ],
      score: 92,
      size: 3012,
      stars: 42,
      techSignals: ["TypeScript", "Next.js", "OpenAI", "tailwind"],
      topics: ["nextjs", "openai", "portfolio", "pdf"],
      updatedAt: "2026-03-08T15:10:00.000Z",
      visibility: "public",
    },
    {
      archived: false,
      defaultBranch: "main",
      description: "아이디어를 하루 안에 검증하기 위한 UI 프로토타이핑 킷",
      forks: 1,
      homepageUrl: "https://proto-kit.dev",
      isFork: false,
      isPinned: true,
      language: "TypeScript",
      name: "proto-kit",
      openIssuesCount: 0,
      pushedAt: "2026-02-21T09:30:00.000Z",
      readme:
        "빠르게 조합 가능한 컴포넌트와 템플릿을 모아 둔 프로젝트입니다. 디자인 토큰과 템플릿 구조를 중시합니다.",
      recentCommitMessages: [
        "feat: add starter cards for internal demos",
        "refactor: reorganize packages and tokens",
        "test: cover button and card primitives",
      ],
      repoUrl: "https://github.com/mockdeveloper/proto-kit",
      rootFiles: [
        "packages",
        "apps",
        "package.json",
        "pnpm-workspace.yaml",
        "turbo.json",
        ".storybook",
        "vitest.config.ts",
      ],
      score: 81,
      size: 2130,
      stars: 28,
      techSignals: ["TypeScript", "React", "design-system"],
      topics: ["react", "ui", "prototype", "component-library"],
      updatedAt: "2026-02-21T09:30:00.000Z",
      visibility: "public",
    },
    {
      archived: false,
      defaultBranch: "main",
      description: "제품 문서를 읽기 좋은 구조로 재정리하는 Markdown 툴링",
      forks: 0,
      homepageUrl: "",
      isFork: false,
      isPinned: true,
      language: "MDX",
      name: "doc-polish",
      openIssuesCount: 0,
      pushedAt: "2026-01-30T20:00:00.000Z",
      readme:
        "문서의 문장 길이와 섹션 흐름을 점검해 PDF로도 읽기 좋게 바꾸는 작은 도구 모음입니다.",
      recentCommitMessages: [
        "docs: add usage guide and examples",
        "feat: support markdown section linting",
        "fix: reduce false positives in document scoring",
      ],
      repoUrl: "https://github.com/mockdeveloper/doc-polish",
      rootFiles: [
        "docs",
        "package.json",
        "README.md",
        ".github",
      ],
      score: 75,
      size: 980,
      stars: 16,
      techSignals: ["MDX", "documentation", "content"],
      topics: ["docs", "markdown", "content-design"],
      updatedAt: "2026-01-30T20:00:00.000Z",
      visibility: "public",
    },
  ],
  repos: [
    {
      archived: false,
      defaultBranch: "main",
      description: "GitHub URL을 전달 가능한 개발자 문서로 바꾸는 Next.js 앱",
      forks: 2,
      homepageUrl: "https://githubprint.dev/demo",
      isFork: false,
      isPinned: true,
      language: "TypeScript",
      name: "githubprint-web",
      openIssuesCount: 1,
      pushedAt: "2026-03-08T15:10:00.000Z",
      readme:
        "# GitHubPrint\n\nGitHub 프로필을 분석해 PDF 친화 문서로 바꾸는 제품입니다.\n\n## Stack\n- Next.js\n- OpenAI\n- Tailwind CSS",
      recentCommitMessages: [
        "feat: add bilingual landing and result routes",
        "refactor: simplify template rendering pipeline",
        "docs: tighten README for collaborator onboarding",
      ],
      repoUrl: "https://github.com/mockdeveloper/githubprint-web",
      rootFiles: [
        "app",
        "components",
        "package.json",
        "next.config.ts",
        "tailwind.config.ts",
        ".github",
        "playwright.config.ts",
      ],
      score: 92,
      size: 3012,
      stars: 42,
      techSignals: ["TypeScript", "Next.js", "OpenAI", "tailwind"],
      topics: ["nextjs", "openai", "portfolio", "pdf"],
      updatedAt: "2026-03-08T15:10:00.000Z",
      visibility: "public",
    },
    {
      archived: false,
      defaultBranch: "main",
      description: "아이디어를 하루 안에 검증하기 위한 UI 프로토타이핑 킷",
      forks: 1,
      homepageUrl: "https://proto-kit.dev",
      isFork: false,
      isPinned: true,
      language: "TypeScript",
      name: "proto-kit",
      openIssuesCount: 0,
      pushedAt: "2026-02-21T09:30:00.000Z",
      readme:
        "빠르게 조합 가능한 컴포넌트와 템플릿을 모아 둔 프로젝트입니다. 디자인 토큰과 템플릿 구조를 중시합니다.",
      recentCommitMessages: [
        "feat: add starter cards for internal demos",
        "refactor: reorganize packages and tokens",
        "test: cover button and card primitives",
      ],
      repoUrl: "https://github.com/mockdeveloper/proto-kit",
      rootFiles: [
        "packages",
        "apps",
        "package.json",
        "pnpm-workspace.yaml",
        "turbo.json",
        ".storybook",
        "vitest.config.ts",
      ],
      score: 81,
      size: 2130,
      stars: 28,
      techSignals: ["TypeScript", "React", "design-system"],
      topics: ["react", "ui", "prototype", "component-library"],
      updatedAt: "2026-02-21T09:30:00.000Z",
      visibility: "public",
    },
    {
      archived: false,
      defaultBranch: "main",
      description: "제품 문서를 읽기 좋은 구조로 재정리하는 Markdown 툴링",
      forks: 0,
      homepageUrl: "",
      isFork: false,
      isPinned: true,
      language: "MDX",
      name: "doc-polish",
      openIssuesCount: 0,
      pushedAt: "2026-01-30T20:00:00.000Z",
      readme:
        "문서의 문장 길이와 섹션 흐름을 점검해 PDF로도 읽기 좋게 바꾸는 작은 도구 모음입니다.",
      recentCommitMessages: [
        "docs: add usage guide and examples",
        "feat: support markdown section linting",
        "fix: reduce false positives in document scoring",
      ],
      repoUrl: "https://github.com/mockdeveloper/doc-polish",
      rootFiles: [
        "docs",
        "package.json",
        "README.md",
        ".github",
      ],
      score: 75,
      size: 980,
      stars: 16,
      techSignals: ["MDX", "documentation", "content"],
      topics: ["docs", "markdown", "content-design"],
      updatedAt: "2026-01-30T20:00:00.000Z",
      visibility: "public",
    },
  ],
  topLanguages: [
    {
      name: "TypeScript",
      repoCount: 9,
      score: 33.4,
    },
    {
      name: "MDX",
      repoCount: 4,
      score: 12.6,
    },
    {
      name: "CSS",
      repoCount: 3,
      score: 8.2,
    },
  ],
};
