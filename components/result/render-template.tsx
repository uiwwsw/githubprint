import { SectionBlock } from "@/components/result/common";
import { DocumentMasthead, DocumentShell } from "@/components/result/document-shell";
import { ResumeTemplate } from "@/components/templates/resume";
import type { RepositoryDocumentEntry } from "@/lib/github";
import { getDictionary } from "@/lib/i18n";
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

function RepositoryDocument({
  avatarUrl,
  generatedAt,
  locale,
  name,
  profileUrl,
  repositories,
  template,
}: RepositoryRenderProps) {
  const ko = locale === "ko";
  const dict = getDictionary(locale);
  const pinned = repositories.filter(
    (repo) => repo.pinned && repo.visibility === "public",
  );
  const recent = repositories.filter(
    (repo) => !repo.pinned && repo.visibility === "public",
  );
  const selectedPrivate = repositories.filter(
    (repo) => repo.visibility === "private",
  );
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
          <a className="identity-link" href={profileUrl} rel="noreferrer" target="_blank">
            {profileUrl.replace(/^https?:\/\//, "")}
          </a>
        </div>
      </header>
      {template === "insight" && repositories.length ? (
        <RepositoryOverview locale={locale} repositories={repositories} />
      ) : null}
      {groups.length ? (
        groups.map((group) => (
          <SectionBlock key={group.id} title={group.title}>
            <div className="repository-entries" data-repository-group={group.id}>
              {group.items.map((repo) => (
                <RepositoryCard
                  key={repo.repoUrl}
                  locale={locale}
                  repo={repo}
                  compact={template === "brief"}
                />
              ))}
            </div>
          </SectionBlock>
        ))
      ) : (
        <SectionBlock title={ko ? "저장소 목록" : "Repositories"}>
          <p>{ko ? "표시할 저장소가 없습니다." : "There are no repositories to show."}</p>
        </SectionBlock>
      )}
    </DocumentShell>
  );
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

function formatPeriod(repo: RepositoryDocumentEntry, locale: Locale) {
  const start = formatMonth(repo.createdAt, locale);
  const end = formatMonth(repo.pushedAt, locale);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  if (end) return locale === "ko" ? `최근 푸시 ${end}` : `Last pushed ${end}`;
  return start;
}

function formatShare(share: number) {
  const percent = Math.round(share * 100);
  return percent < 1 ? "<1%" : `${percent}%`;
}

/** Up to four named languages; the remainder is folded into one "other" segment. */
function languageSegments(repo: RepositoryDocumentEntry, locale: Locale) {
  const named = repo.languages.slice(0, 4);
  const rest = repo.languages.slice(4).reduce((sum, item) => sum + item.share, 0);
  return rest > 0.005
    ? [...named, { name: locale === "ko" ? "기타" : "Other", share: rest }]
    : named;
}

function repositoryFacts(repo: RepositoryDocumentEntry, locale: Locale) {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  const plural = (value: number, noun: string) =>
    `${count(value)} ${noun}${value === 1 ? "" : "s"}`;
  const releaseMonth = formatMonth(repo.latestRelease?.publishedAt ?? null, locale);
  const release = repo.latestRelease
    ? `${repo.latestRelease.tag}${releaseMonth ? ` (${releaseMonth})` : ""}`
    : null;
  // Zero counts say nothing about the work, so only observed non-zero values are printed.
  return [
    repo.commitCount
      ? ko ? `커밋 ${count(repo.commitCount)}회` : plural(repo.commitCount, "commit")
      : null,
    repo.releaseCount
      ? ko
        ? `릴리스 ${count(repo.releaseCount)}회${release ? ` · 최신 ${release}` : ""}`
        : `${plural(repo.releaseCount, "release")}${release ? `, latest ${release}` : ""}`
      : null,
    repo.stars ? (ko ? `스타 ${count(repo.stars)}` : plural(repo.stars, "star")) : null,
    repo.forks ? (ko ? `포크 ${count(repo.forks)}` : plural(repo.forks, "fork")) : null,
    repo.license ? (ko ? `${repo.license} 라이선스` : `${repo.license} license`) : null,
  ].filter((fact): fact is string => Boolean(fact));
}

function RepositoryCard({
  compact,
  locale,
  repo,
}: {
  compact: boolean;
  locale: Locale;
  repo: RepositoryDocumentEntry;
}) {
  const ko = locale === "ko";
  const period = formatPeriod(repo, locale);
  const segments = languageSegments(repo, locale);
  const facts = repositoryFacts(repo, locale);
  const languageLine = segments.length
    ? segments.map((item) => `${item.name} ${formatShare(item.share)}`).join(" · ")
    : repo.language
      ? `${ko ? "주 언어" : "Primary language"} ${repo.language}`
      : null;
  const compactLine = [repo.language, ...facts].filter(Boolean).join(" · ");

  return (
    <article className="document-project repository-card print-break-inside-avoid">
      <div className="repository-card-head">
        <h3 className="min-w-0 break-all font-semibold">
          <a href={repo.repoUrl} rel="noreferrer" target="_blank">
            {repo.name}
          </a>
        </h3>
        {repo.visibility === "private" ? (
          <p className="repository-flag text-xs">{ko ? "비공개" : "Private"}</p>
        ) : null}
        {period ? <p className="repository-period text-xs">{period}</p> : null}
      </div>
      {repo.description?.trim() ? (
        <p className="repository-description break-words">{repo.description.trim()}</p>
      ) : null}
      {compact ? (
        compactLine ? <p className="repository-facts text-xs">{compactLine}</p> : null
      ) : (
        <>
          {segments.length ? (
            <div aria-hidden className="repository-language-bar" data-export-ignore>
              {segments.map((item, index) => (
                <span
                  className={cn("repository-language-segment", `is-rank-${index + 1}`)}
                  key={item.name}
                  style={{ flexGrow: Math.max(item.share, 0.015) }}
                />
              ))}
            </div>
          ) : null}
          {languageLine ? (
            <p className="repository-languages text-xs">{languageLine}</p>
          ) : null}
          {facts.length ? (
            <p className="repository-facts text-xs">{facts.join(" · ")}</p>
          ) : null}
          {repo.topics.length ? (
            <p className="repository-topics text-xs">
              {repo.topics.map((topic) => `#${topic}`).join("  ")}
            </p>
          ) : null}
        </>
      )}
      {repo.homepageUrl ? (
        <p className="repository-link text-xs">
          <a href={repo.homepageUrl} rel="noreferrer" target="_blank">
            {repo.homepageUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        </p>
      ) : null}
    </article>
  );
}

/** Totals of the entries printed below; nothing here is inferred or compared. */
function RepositoryOverview({
  locale,
  repositories,
}: {
  locale: Locale;
  repositories: RepositoryDocumentEntry[];
}) {
  const ko = locale === "ko";
  const count = (value: number) => formatNumber(value, locale);
  const commits = repositories.reduce((sum, repo) => sum + (repo.commitCount ?? 0), 0);
  const releases = repositories.reduce((sum, repo) => sum + (repo.releaseCount ?? 0), 0);
  const primary = new Map<string, number>();
  repositories.forEach((repo) => {
    if (repo.language) primary.set(repo.language, (primary.get(repo.language) ?? 0) + 1);
  });
  const languages = [...primary.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 4)
    .map(([language, total]) => (ko ? `${language} ${total}곳` : `${language} × ${total}`))
    .join(" · ");
  const started = repositories
    .map((repo) => repo.createdAt)
    .filter((value): value is string => Boolean(value))
    .sort()[0];
  const latest = repositories
    .map((repo) => repo.pushedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  const span = [formatMonth(started ?? null, locale), formatMonth(latest ?? null, locale)]
    .filter(Boolean)
    .join(" – ");
  const facts = [
    {
      label: ko ? "담은 저장소" : "Repositories listed",
      value: ko ? `${count(repositories.length)}개` : count(repositories.length),
    },
    commits
      ? {
          label: ko ? "기본 브랜치 커밋" : "Default-branch commits",
          value: ko ? `${count(commits)}회` : count(commits),
        }
      : null,
    releases
      ? { label: ko ? "릴리스" : "Releases", value: ko ? `${count(releases)}회` : count(releases) }
      : null,
    languages ? { label: ko ? "주 언어" : "Primary languages", value: languages } : null,
    span ? { label: ko ? "기간" : "Period", value: span } : null,
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact));

  return (
    <div className="document-facts repository-overview">
      {facts.map((fact) => (
        <div data-document-fact key={fact.label}>
          <p>{fact.label}</p>
          <p>{fact.value}</p>
        </div>
      ))}
    </div>
  );
}
