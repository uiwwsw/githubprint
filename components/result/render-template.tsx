import type { ReactNode } from "react";
import { SectionBlock } from "@/components/result/common";
import { DocumentMasthead, DocumentShell } from "@/components/result/document-shell";
import { RepositoryFigure } from "@/components/result/repository-figure";
import { ResumeTemplate } from "@/components/templates/resume";
import type {
  RepositoryDocumentContributions,
  RepositoryDocumentEntry,
  RepositoryDocumentProfile,
} from "@/lib/github";
import { getDictionary } from "@/lib/i18n";
import { isNearDuplicate } from "@/lib/readme-digest";
import type { ResumeDocumentData } from "@/lib/resume";
import type { Locale, TemplateId } from "@/lib/schemas";
import { cn, formatNumber } from "@/lib/utils";

type SharedTemplateProps = {
  avatarUrl?: string;
  generatedAt: string;
  locale: Locale;
  profileUrl: string;
};

type RepositoryRenderProps = SharedTemplateProps & {
  name: string;
  /** True on a signed-in result, where linked sites can be pictured on request. */
  liveShots?: boolean;
  /** First day of the oldest month in each entry's monthlyCommits. */
  activityStart?: string | null;
  contributions?: RepositoryDocumentContributions | null;
  profile?: RepositoryDocumentProfile | null;
  repositories: RepositoryDocumentEntry[];
  template: Exclude<TemplateId, "resume">;
};

type ResumeRenderProps = SharedTemplateProps & {
  resumeDocument: ResumeDocumentData;
  template: "resume";
};

export function RenderTemplate(props: RepositoryRenderProps | ResumeRenderProps) {
  return (
    <section id="result-preview">
      {props.template === "resume" ? (
        <ResumeTemplate
          avatarUrl={props.avatarUrl}
          generatedAt={props.generatedAt}
          locale={props.locale}
          profileUrl={props.profileUrl}
          resume={props.resumeDocument}
        />
      ) : (
        <RepositoryDocument {...props} />
      )}
    </section>
  );
}

type Repo = RepositoryDocumentEntry;

function RepositoryDocument({
  activityStart,
  avatarUrl,
  contributions,
  generatedAt,
  liveShots = false,
  locale,
  name,
  profile,
  profileUrl,
  repositories,
  template,
}: RepositoryRenderProps) {
  const ko = locale === "ko";
  const dict = getDictionary(locale);
  const pinned = repositories.filter((repo) => repo.pinned && repo.visibility === "public");
  const recent = repositories.filter((repo) => !repo.pinned && repo.visibility === "public");
  const selectedPrivate = repositories.filter((repo) => repo.visibility === "private");
  // Without pins the recent list is the whole document, so it keeps the plain title.
  const groups = [
    { id: "pinned", title: ko ? "고정한 저장소" : "Pinned repositories", items: pinned },
    {
      id: "recent",
      title: pinned.length
        ? ko ? "최근 작업한 저장소" : "Recently pushed repositories"
        : ko ? "저장소 목록" : "Repositories",
      items: recent,
    },
    {
      id: "private",
      title: ko ? "선택한 비공개 저장소" : "Selected private repositories",
      items: selectedPrivate,
    },
  ].filter((group) => group.items.length);
  const image = (repo: Repo) => repositoryImage(repo, liveShots);
  const period = (repo: Repo) => formatPeriod(repo, locale, generatedAt);
  // Brief keeps to one page, so merged work elsewhere becomes one line of the header.
  const contributionSection = contributions && template !== "brief" ? (
    <SectionBlock title={ko ? "다른 저장소에 머지된 PR" : "Pull requests merged elsewhere"}>
      <RepositoryContributions
        contributions={contributions}
        locale={locale}
      />
    </SectionBlock>
  ) : null;
  const meta = [
    ...profileMeta(profile, locale),
    ...(contributions && template === "brief"
      ? [
          ko
            ? `다른 저장소에 머지된 PR ${formatNumber(contributions.total, locale)}건`
            : `${formatNumber(contributions.total, locale)} pull requests merged elsewhere`,
        ]
      : []),
  ];

  return (
    <DocumentShell
      template={template}
      accent={
        <DocumentMasthead
          template={dict.templateMeta[template].label}
          generatedAt={generatedAt}
          locale={locale}
        />
      }
    >
      <header className="document-identity">
        <div className="document-identity-top">
          {avatarUrl ? (
            <img className="document-avatar float-right" alt="" src={avatarUrl} />
          ) : null}
          <h1 className="break-words">{name}</h1>
          {profile?.bio ? <p className="identity-headline">{profile.bio}</p> : null}
          <p className="identity-meta text-xs">
            <a href={profileUrl} rel="noreferrer" target="_blank">
              {profileUrl.replace(/^https?:\/\//, "")}
            </a>
            {profile?.websiteUrl ? (
              <a href={profile.websiteUrl} rel="noreferrer" target="_blank">
                {displayUrl(profile.websiteUrl)}
              </a>
            ) : null}
            {meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
        </div>
      </header>
      {groups.length === 0 ? (
        <SectionBlock title={ko ? "저장소 목록" : "Repositories"}>
          <p>{ko ? "표시할 저장소가 없습니다." : "There are no repositories to show."}</p>
        </SectionBlock>
      ) : template === "insight" ? (
        <>
          <RepositoryOverview locale={locale} repositories={repositories} />
          {activityStart ? (
            <SectionBlock title={ko ? "최근 12개월 커밋" : "Commits, last 12 months"}>
              <RepositoryActivity
                activityStart={activityStart}
                locale={locale}
                repositories={repositories}
              />
            </SectionBlock>
          ) : null}
          <SectionBlock title={ko ? "작업 기간" : "Working periods"}>
            <RepositoryTimeline locale={locale} period={period} repositories={repositories} />
          </SectionBlock>
          <SectionBlock title={ko ? "저장소별 기록" : "Records by repository"}>
            <RepositoryLedger locale={locale} repositories={repositories} />
          </SectionBlock>
          {groups.map((group) => (
            <SectionBlock key={group.id} title={group.title}>
              <div className="repository-entries repository-notes" data-repository-group={group.id}>
                {group.items.map((repo) => (
                  <RepositoryNote key={repo.repoUrl} locale={locale} period={period(repo)} repo={repo} />
                ))}
              </div>
            </SectionBlock>
          ))}
          {contributionSection}
        </>
      ) : template === "brief" ? (
        groups.map((group) => (
          <SectionBlock key={group.id} title={group.title}>
            <div className="repository-entries repository-index" data-repository-group={group.id}>
              {group.items.map((repo) => (
                <RepositoryIndexItem
                  image={image(repo)}
                  key={repo.repoUrl}
                  locale={locale}
                  period={period(repo)}
                  repo={repo}
                />
              ))}
            </div>
          </SectionBlock>
        )).concat(contributionSection ? [<div key="contributions">{contributionSection}</div>] : [])
      ) : (
        groups.map((group, groupIndex) => (
          <SectionBlock key={group.id} title={group.title}>
            {/* Pinned work gets the full case study; the rest follows as an index. */}
            {groupIndex === 0 ? (
              <div className="repository-entries repository-cases" data-repository-group={group.id}>
                {group.items.map((repo, index) => (
                  <RepositoryCase
                    image={image(repo)}
                    key={repo.repoUrl}
                    lead={index === 0}
                    locale={locale}
                    period={period(repo)}
                    repo={repo}
                  />
                ))}
              </div>
            ) : (
              <div className="repository-entries repository-index" data-repository-group={group.id}>
                {group.items.map((repo) => (
                  <RepositoryIndexItem
                    image={image(repo)}
                    key={repo.repoUrl}
                    locale={locale}
                    period={period(repo)}
                    repo={repo}
                  />
                ))}
              </div>
            )}
          </SectionBlock>
        )).concat(contributionSection ? [<div key="contributions">{contributionSection}</div>] : [])
      )}
    </DocumentShell>
  );
}

/** Host and path only: a query string is for the browser, not for the reader. */
function displayUrl(value: string) {
  try {
    const url = new URL(value);
    const path = decodeURI(url.pathname).replace(/\/$/, "");
    return `${url.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return value;
  }
}

type RepoImage = { src: string; caption?: string } | null;

/** The author's own picture first; otherwise the linked site is pictured on request. */
function repositoryImage(repo: Repo, liveShots: boolean): RepoImage {
  if (repo.previewImageUrl) return { src: repo.previewImageUrl };
  if (liveShots && repo.visibility === "public" && repo.homepageUrl.startsWith("https://"))
    return {
      src: `/api/site-shot?repo=${encodeURIComponent(repo.name)}`,
      caption: displayUrl(repo.homepageUrl),
    };
  return null;
}

function profileMeta(profile: RepositoryDocumentProfile | null | undefined, locale: Locale) {
  if (!profile) return [];
  const ko = locale === "ko";
  const since = profile.createdAt ? new Date(profile.createdAt).getUTCFullYear() : null;
  return [
    profile.location,
    profile.company,
    since ? (ko ? `GitHub ${since}년부터` : `On GitHub since ${since}`) : null,
    profile.publicRepoCount
      ? ko
        ? `공개 저장소 ${formatNumber(profile.publicRepoCount, locale)}개`
        : `${formatNumber(profile.publicRepoCount, locale)} public repositories`
      : null,
    profile.followers
      ? ko
        ? `팔로워 ${formatNumber(profile.followers, locale)}명`
        : `${formatNumber(profile.followers, locale)} followers`
      : null,
  ].filter((item): item is string => Boolean(item));
}

function formatMonth(value: string | null, locale: Locale) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return locale === "ko"
    ? `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`
    : new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
}

const ACTIVE_WINDOW_MS = 60 * 24 * 60 * 60 * 1000;

/** A repository pushed within the last two months is still being worked on, so it has no end month yet. */
function formatPeriod(repo: Repo, locale: Locale, asOf: string) {
  const start = formatMonth(repo.createdAt, locale);
  const end = formatMonth(repo.pushedAt, locale);
  const active =
    repo.pushedAt !== null &&
    new Date(asOf).getTime() - new Date(repo.pushedAt).getTime() < ACTIVE_WINDOW_MS;
  if (start && active) return locale === "ko" ? `${start}부터` : `Since ${start}`;
  if (start && end) return start === end ? start : `${start} – ${end}`;
  if (end) return locale === "ko" ? `최근 푸시 ${end}` : `Last pushed ${end}`;
  return start;
}

function formatShare(share: number) {
  const percent = Math.round(share * 100);
  return percent < 1 ? "<1%" : `${percent}%`;
}

/** Up to four named languages; the remainder is folded into one "other" segment. */
function languageSegments(repo: Repo, locale: Locale) {
  const named = repo.languages.slice(0, 4);
  const rest = repo.languages.slice(4).reduce((sum, item) => sum + item.share, 0);
  return rest > 0.005
    ? [...named, { name: locale === "ko" ? "기타" : "Other", share: rest }]
    : named;
}

type Fact = { label: string; value: string };

/** Zero counts say nothing about the work, so only observed non-zero values are listed. */
function repositoryFacts(repo: Repo, locale: Locale): Fact[] {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  const releaseMonth = formatMonth(repo.latestRelease?.publishedAt ?? null, locale);
  const release = repo.latestRelease
    ? `${repo.latestRelease.tag}${releaseMonth ? ` (${releaseMonth})` : ""}`
    : null;
  const facts: Array<Fact | null> = [
    repo.commitCount
      ? {
          label: ko ? "커밋" : "Commits",
          value:
            repo.recentCommitCount && repo.recentCommitCount < repo.commitCount
              ? ko
                ? `${count(repo.commitCount)}회 (최근 1년 ${count(repo.recentCommitCount)}회)`
                : `${count(repo.commitCount)} (${count(repo.recentCommitCount)} in the last year)`
              : ko ? `${count(repo.commitCount)}회` : count(repo.commitCount),
        }
      : null,
    repo.releaseCount
      ? {
          label: ko ? "릴리스" : "Releases",
          value: ko
            ? `${count(repo.releaseCount)}회${release ? `, 최신 ${release}` : ""}`
            : `${count(repo.releaseCount)}${release ? `, latest ${release}` : ""}`,
        }
      : null,
    repo.npm
      ? {
          label: "npm",
          value: [
            repo.npm.name,
            repo.npm.version ? `v${repo.npm.version}` : null,
            repo.npm.monthlyDownloads
              ? ko
                ? `월 ${count(repo.npm.monthlyDownloads)}회 설치`
                : `${count(repo.npm.monthlyDownloads)} downloads a month`
              : null,
          ]
            .filter(Boolean)
            .join(", "),
        }
      : null,
    repo.stars ? { label: ko ? "스타" : "Stars", value: count(repo.stars) } : null,
    repo.forks ? { label: ko ? "포크" : "Forks", value: count(repo.forks) } : null,
    repo.license ? { label: ko ? "라이선스" : "License", value: repo.license } : null,
  ];
  return facts.filter((fact): fact is Fact => Boolean(fact));
}

function factSentence(facts: Fact[]) {
  return facts.map((fact) => `${fact.label} ${fact.value}`).join(" · ");
}

function RepositoryHeading({
  locale,
  period,
  repo,
}: {
  locale: Locale;
  period: string | null;
  repo: Repo;
}) {
  return (
    <div className="repository-card-head">
      <h3 className="min-w-0 break-all font-semibold">
        <a href={repo.repoUrl} rel="noreferrer" target="_blank">
          {repo.name}
        </a>
      </h3>
      {repo.visibility === "private" ? (
        <p className="repository-flag text-xs">{locale === "ko" ? "비공개" : "Private"}</p>
      ) : null}
      {period ? <p className="repository-period text-xs">{period}</p> : null}
    </div>
  );
}

function LanguageBar({ locale, repo }: { locale: Locale; repo: Repo }) {
  const segments = languageSegments(repo, locale);
  if (!segments.length)
    return repo.language ? (
      <p className="repository-languages text-xs">
        {locale === "ko" ? "주 언어" : "Primary language"} {repo.language}
      </p>
    ) : null;
  return (
    <>
      <div aria-hidden className="repository-language-bar">
        {segments.map((item, index) => (
          <span
            className={cn("repository-language-segment", `is-rank-${index + 1}`)}
            key={item.name}
            style={{ flexGrow: Math.max(item.share, 0.015) }}
          />
        ))}
      </div>
      <p className="repository-languages text-xs">
        {segments.map((item) => `${item.name} ${formatShare(item.share)}`).join(" · ")}
      </p>
    </>
  );
}

function RepositoryLinks({ repo }: { repo: Repo }) {
  return repo.homepageUrl ? (
    <p className="repository-link text-xs">
      <a href={repo.homepageUrl} rel="noreferrer" target="_blank">
        {displayUrl(repo.homepageUrl)}
      </a>
    </p>
  ) : null;
}

/** Brief: a contact sheet. One small picture, one sentence, one line of records. */
function RepositoryIndexItem({
  image,
  locale,
  period,
  repo,
}: {
  image: RepoImage;
  locale: Locale;
  period: string | null;
  repo: Repo;
}) {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  // One line only: the index has to hold every repository on a single page.
  const line = [
    repo.language,
    repo.commitCount ? (ko ? `커밋 ${count(repo.commitCount)}` : `${count(repo.commitCount)} commits`) : null,
    repo.releaseCount
      ? ko ? `릴리스 ${count(repo.releaseCount)}` : `${count(repo.releaseCount)} releases`
      : null,
    repo.npm?.monthlyDownloads
      ? ko
        ? `npm 월 ${count(repo.npm.monthlyDownloads)}`
        : `npm ${count(repo.npm.monthlyDownloads)}/mo`
      : null,
    repo.stars ? (ko ? `스타 ${count(repo.stars)}` : `${count(repo.stars)} stars`) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <article className="document-project repository-index-item print-break-inside-avoid">
      {image ? <RepositoryFigure alt="" className="repository-thumb" src={image.src} /> : null}
      <div className="min-w-0">
        <RepositoryHeading locale={locale} period={period} repo={repo} />
        {repo.description?.trim() ? (
          <p className="repository-description break-words">{repo.description.trim()}</p>
        ) : null}
        {line ? <p className="repository-facts text-xs">{line}</p> : null}
        <RepositoryLinks repo={repo} />
      </div>
    </article>
  );
}

/** Profile: each repository as a small case study, led by its picture. */
function RepositoryCase({
  image,
  lead,
  locale,
  period,
  repo,
}: {
  image: RepoImage;
  lead: boolean;
  locale: Locale;
  period: string | null;
  repo: Repo;
}) {
  const facts = repositoryFacts(repo, locale);
  const description = repo.description?.trim();
  // A README that opens by restating the description adds nothing on the page.
  const intro =
    repo.readme.intro && !isNearDuplicate(description, repo.readme.intro) ? repo.readme.intro : null;
  return (
    <article
      className={cn(
        "document-project repository-case",
        lead && "is-lead",
        image && "has-figure",
        !lead && "print-break-inside-avoid",
      )}
    >
      {image ? (
        <RepositoryFigure
          alt={locale === "ko" ? `${repo.name} 화면` : `${repo.name} screen`}
          caption={image.caption}
          className="repository-shot"
          src={image.src}
        />
      ) : null}
      <div className="repository-case-body">
        <RepositoryHeading locale={locale} period={period} repo={repo} />
        {description ? <p className="repository-description break-words">{description}</p> : null}
        {intro ? <p className="repository-intro break-words">{intro}</p> : null}
        {repo.readme.highlights.length ? (
          <ul className="repository-highlights">
            {repo.readme.highlights.slice(0, lead ? 4 : 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="repository-case-record">
        <LanguageBar locale={locale} repo={repo} />
        <ActivityBars locale={locale} repo={repo} />
        {facts.length ? (
          <dl className="repository-record">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {repo.topics.length ? (
          <p className="repository-topics text-xs">
            {/* A tag such as #ai-routing never splits at its hyphen; lines break between tags. */}
            {repo.topics.map((topic) => (
              <span className="repository-topic" key={topic}>
                #{topic}
              </span>
            ))}
          </p>
        ) : null}
        <RepositoryLinks repo={repo} />
      </div>
    </article>
  );
}

/** Insight: the prose that the charts above cannot carry. */
function RepositoryNote({
  locale,
  period,
  repo,
}: {
  locale: Locale;
  period: string | null;
  repo: Repo;
}) {
  const description = repo.description?.trim() || repo.readme.intro;
  return (
    <article className="document-project repository-note print-break-inside-avoid">
      <RepositoryHeading locale={locale} period={period} repo={repo} />
      {description ? <p className="repository-description break-words">{description}</p> : null}
      <LanguageBar locale={locale} repo={repo} />
      <RepositoryLinks repo={repo} />
    </article>
  );
}

/** Twelve bars, one per calendar month, scaled to this repository's busiest month. */
function ActivityBars({ locale, repo }: { locale: Locale; repo: Repo }) {
  const months = repo.monthlyCommits;
  const peak = months ? Math.max(...months) : 0;
  if (!months || peak === 0) return null;
  return (
    <div className="repository-activity-bars">
      <div aria-hidden className="repository-activity-chart">
        {months.map((value, index) => (
          <span key={index} style={{ height: `${value ? Math.max((value / peak) * 100, 8) : 0}%` }} />
        ))}
      </div>
      <p className="repository-activity-label text-xs">
        {locale === "ko" ? "최근 12개월 월별 커밋" : "Commits by month, last 12 months"}
      </p>
    </div>
  );
}

/** Repository by month. Shade is relative to the busiest cell in the table, so rows compare. */
function RepositoryActivity({
  activityStart,
  locale,
  repositories,
}: {
  activityStart: string;
  locale: Locale;
  repositories: Repo[];
}) {
  const rows = repositories
    .filter((repo) => repo.monthlyCommits?.some((value) => value > 0))
    .map((repo) => ({ repo, months: repo.monthlyCommits!, total: repo.monthlyCommits!.reduce((a, b) => a + b, 0) }))
    .sort((left, right) => right.total - left.total);
  if (!rows.length)
    return <p>{locale === "ko" ? "최근 12개월 커밋이 없습니다." : "No commits in the last 12 months."}</p>;
  const peak = Math.max(...rows.flatMap((row) => row.months));
  const first = new Date(activityStart);
  const labels = rows[0].months.map((_, index) => {
    const month = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + index, 1));
    return locale === "ko"
      ? `${month.getUTCMonth() + 1}`
      : new Intl.DateTimeFormat("en-US", { month: "narrow", timeZone: "UTC" }).format(month);
  });
  const totals = labels.map((_, index) => rows.reduce((sum, row) => sum + row.months[index], 0));
  // Square-root steps: one very busy month must not wash every other month out to the lightest shade.
  const level = (value: number) =>
    value === 0 ? 0 : Math.min(4, Math.ceil(Math.sqrt(value / peak) * 4));
  return (
    <div className="repository-activity">
      <p aria-hidden className="repository-activity-row is-head text-xs">
        <span />
        {labels.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
        <span>{locale === "ko" ? "합계" : "Total"}</span>
      </p>
      {rows.map(({ repo, months, total }) => (
        <p className="repository-activity-row text-xs" key={repo.repoUrl}>
          <span className="repository-activity-name">{repo.name}</span>
          {months.map((value, index) => (
            <span
              aria-hidden
              className={cn("repository-activity-cell", `is-level-${level(value)}`)}
              key={index}
              title={String(value)}
            />
          ))}
          <span className="repository-activity-total">{formatNumber(total, locale)}</span>
        </p>
      ))}
      <p className="repository-activity-row is-sum text-xs">
        <span className="repository-activity-name">{locale === "ko" ? "월별 합계" : "By month"}</span>
        {totals.map((value, index) => (
          <span key={index}>{value || "–"}</span>
        ))}
        <span className="repository-activity-total">
          {formatNumber(totals.reduce((a, b) => a + b, 0), locale)}
        </span>
      </p>
    </div>
  );
}

function RepositoryContributions({
  contributions,
  locale,
}: {
  contributions: RepositoryDocumentContributions;
  locale: Locale;
}) {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  const listed = contributions.repositories.reduce((sum, repo) => sum + repo.mergedCount, 0);
  const span = (repo: RepositoryDocumentContributions["repositories"][number]) => {
    const start = formatMonth(repo.firstMergedAt, locale);
    const end = formatMonth(repo.lastMergedAt, locale);
    return start === end ? start : `${start} – ${end}`;
  };
  return (
    <div className="repository-contributions">
      <p className="repository-contributions-summary">
        {ko
          ? `다른 사람이나 조직의 공개 저장소에 머지된 PR은 모두 ${count(contributions.total)}건입니다.`
          : `${count(contributions.total)} pull requests merged into public repositories owned by other people or organizations.`}
        {contributions.total > listed
          ? ko
            ? ` 아래는 최근 100건 가운데 많이 기여한 저장소입니다.`
            : " The repositories below are the most frequent among the latest hundred."
          : ""}
      </p>
      {contributions.repositories.map((repo) => (
        <p className="repository-contribution-row text-xs" key={repo.name}>
          <a href={repo.url} rel="noreferrer" target="_blank">
            {repo.name}
          </a>
          <span>{ko ? `${count(repo.mergedCount)}건` : `${count(repo.mergedCount)} merged`}</span>
          <span>{span(repo)}</span>
        </p>
      ))}
    </div>
  );
}

/** Totals of the entries printed below; nothing here is inferred or compared. */
function RepositoryOverview({ locale, repositories }: { locale: Locale; repositories: Repo[] }) {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  const sum = (pick: (repo: Repo) => number | null | undefined) =>
    repositories.reduce((total, repo) => total + (pick(repo) ?? 0), 0);
  const commits = sum((repo) => repo.commitCount);
  const recentCommits = sum((repo) => repo.recentCommitCount);
  const releases = sum((repo) => repo.releaseCount);
  const downloads = sum((repo) => repo.npm?.monthlyDownloads);
  const primary = new Map<string, number>();
  repositories.forEach((repo) => {
    if (repo.language) primary.set(repo.language, (primary.get(repo.language) ?? 0) + 1);
  });
  const languages = [...primary.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 3)
    .map(([language, total]) => (ko ? `${language} ${total}곳` : `${language} × ${total}`))
    .join(" · ");
  const facts: Array<Fact | null> = [
    {
      label: ko ? "담은 저장소" : "Repositories listed",
      value: ko ? `${count(repositories.length)}개` : count(repositories.length),
    },
    commits
      ? { label: ko ? "기본 브랜치 커밋" : "Default-branch commits", value: ko ? `${count(commits)}회` : count(commits) }
      : null,
    recentCommits
      ? { label: ko ? "최근 1년 커밋" : "Commits, last year", value: ko ? `${count(recentCommits)}회` : count(recentCommits) }
      : null,
    releases
      ? { label: ko ? "릴리스" : "Releases", value: ko ? `${count(releases)}회` : count(releases) }
      : null,
    downloads
      ? { label: ko ? "npm 월 설치" : "npm downloads a month", value: ko ? `${count(downloads)}회` : count(downloads) }
      : null,
    languages ? { label: ko ? "주 언어" : "Primary languages", value: languages } : null,
  ];

  return (
    <div className="document-facts repository-overview">
      {facts
        .filter((fact): fact is Fact => Boolean(fact))
        .map((fact) => (
          <div data-document-fact key={fact.label}>
            <p>{fact.label}</p>
            <p>{fact.value}</p>
          </div>
        ))}
    </div>
  );
}

/** One bar per repository, from its creation to its latest push, on a shared year axis. */
function RepositoryTimeline({
  locale,
  period,
  repositories,
}: {
  locale: Locale;
  period: (repo: Repo) => string | null;
  repositories: Repo[];
}) {
  const rows = repositories
    .map((repo) => ({
      repo,
      start: repo.createdAt ? new Date(repo.createdAt).getTime() : NaN,
      end: repo.pushedAt ? new Date(repo.pushedAt).getTime() : NaN,
    }))
    .filter((row) => Number.isFinite(row.start) && Number.isFinite(row.end) && row.end >= row.start)
    .sort((left, right) => left.start - right.start);
  if (!rows.length)
    return <p>{locale === "ko" ? "기간을 확인할 수 있는 저장소가 없습니다." : "No repository reports its dates."}</p>;
  const firstYear = new Date(Math.min(...rows.map((row) => row.start))).getUTCFullYear();
  const lastYear = new Date(Math.max(...rows.map((row) => row.end))).getUTCFullYear();
  const axisStart = Date.UTC(firstYear, 0, 1);
  const axisEnd = Date.UTC(lastYear + 1, 0, 1);
  const position = (time: number) => ((time - axisStart) / (axisEnd - axisStart)) * 100;
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  // Long histories would crowd the axis, so only every n-th year is labelled.
  const step = Math.ceil(years.length / 8);
  const grid: ReactNode = years.map((year) => (
    <span
      className="repository-timeline-year"
      key={year}
      style={{ left: `${position(Date.UTC(year, 0, 1))}%` }}
    >
      {(year - firstYear) % step === 0 ? year : ""}
    </span>
  ));

  return (
    <div className="repository-timeline">
      <div aria-hidden className="repository-timeline-axis">
        <span />
        <div>{grid}</div>
      </div>
      {rows.map(({ repo, start, end }) => (
        <p className="repository-timeline-row text-xs" key={repo.repoUrl}>
          <span className="repository-timeline-name">{repo.name}</span>
          <span className="repository-timeline-track">
            <span
              className={cn("repository-timeline-bar", !repo.pinned && "is-quiet")}
              style={{
                left: `${position(start)}%`,
                width: `${Math.max(position(end) - position(start), 0.8)}%`,
              }}
            />
          </span>
          <span className="repository-timeline-period">{period(repo)}</span>
        </p>
      ))}
    </div>
  );
}

function RepositoryLedger({ locale, repositories }: { locale: Locale; repositories: Repo[] }) {
  const ko = locale === "ko";
  const cell = (value: number | null | undefined) => (value ? formatNumber(value, locale) : "–");
  const columns = ko
    ? ["저장소", "주 언어", "커밋", "최근 1년", "릴리스", "스타", "npm 월 설치"]
    : ["Repository", "Language", "Commits", "Last year", "Releases", "Stars", "npm / month"];
  return (
    <div className="repository-ledger">
      <p className="repository-ledger-row is-head text-xs">
        {columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </p>
      {repositories.map((repo) => (
        <p className="repository-ledger-row text-xs" key={repo.repoUrl}>
          <span>{repo.name}</span>
          <span>{repo.language ?? "–"}</span>
          <span>{cell(repo.commitCount)}</span>
          <span>{cell(repo.recentCommitCount)}</span>
          <span>{cell(repo.releaseCount)}</span>
          <span>{cell(repo.stars)}</span>
          <span>{cell(repo.npm?.monthlyDownloads)}</span>
        </p>
      ))}
    </div>
  );
}
