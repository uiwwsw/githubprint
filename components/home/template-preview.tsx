import type { Locale, TemplateId } from "@/lib/schemas";

/**
 * A miniature of each template. It uses real words at a small size and follows
 * the hierarchy and accent colour of the actual document.
 */
export function TemplatePreview({
  locale,
  template,
}: {
  locale: Locale;
  template: TemplateId;
}) {
  const ko = locale === "ko";
  const t = (k: string, e: string) => (ko ? k : e);
  const chips = (
    <div className="gp-mini-chips">
      <span>TypeScript</span>
      <span>Next.js</span>
      <span>React</span>
    </div>
  );
  const identity = (
    <>
      <p className="gp-mini-name">{t("김하늘", "Alex Morgan")}</p>
      {template === "resume" ? (
        <p className="gp-mini-role">{t("웹 개발자", "Web developer")}</p>
      ) : null}
      <div className="gp-mini-rule" />
    </>
  );
  const projectA = (
    <div className="gp-mini-project">
      <strong>githubprint-web</strong>
      <span className="gp-mini-text">
        {t(
          "GitHub 기록을 A4 문서로 바꾸는 웹 앱",
          "Turns GitHub work into A4 documents",
        )}
      </span>
    </div>
  );
  const projectB = (
    <div className="gp-mini-project">
      <strong>proto-kit</strong>
      <span className="gp-mini-text">
        {t("화면 시안용 컴포넌트 모음", "Components for screen drafts")}
      </span>
    </div>
  );

  const projectC = (
    <div className="gp-mini-project">
      <strong>doc-polish</strong>
      <span className="gp-mini-text">
        {t("제품 문서용 Markdown 도구", "Markdown tooling for docs")}
      </span>
    </div>
  );
  const projectD = (
    <div className="gp-mini-project">
      <strong>field-notes</strong>
      <span className="gp-mini-text">{t("작업 기록 정리 도구", "A tool for work notes")}</span>
    </div>
  );

  return (
    <div aria-hidden="true" className={`gp-mini gp-mini-${template}`}>
      {identity}
      {template === "brief" ? (
        <>
          <p className="gp-mini-label">{t("고정한 저장소", "Pinned repositories")}</p>
          <div className="gp-mini-index">
            {[projectA, projectB, projectC, projectD].map((project, index) => (
              <div className="gp-mini-index-item" key={index}>
                <span className="gp-mini-picture" />
                {project}
              </div>
            ))}
          </div>
        </>
      ) : template === "profile" ? (
        <>
          <p className="gp-mini-label">{t("고정한 저장소", "Pinned repositories")}</p>
          <div className="gp-mini-lead">
            <span className="gp-mini-picture" />
            {projectA}
          </div>
          <div className="gp-mini-case">
            <span className="gp-mini-picture" />
            {projectB}
          </div>
        </>
      ) : template === "insight" ? (
        <>
          <p className="gp-mini-label">{t("작업 기간", "Working periods")}</p>
          <div className="gp-mini-timeline">
            {[
              ["githubprint-web", 38, 60],
              ["proto-kit", 20, 44],
              ["doc-polish", 4, 70],
            ].map(([name, left, width]) => (
              <div key={name}>
                <span>{name}</span>
                <i>
                  <b style={{ left: `${left}%`, width: `${width}%` }} />
                </i>
              </div>
            ))}
          </div>
          <p className="gp-mini-label">{t("저장소별 기록", "Records by repository")}</p>
          <div className="gp-mini-ledger">
            {[
              ["githubprint-web", "412", "9"],
              ["proto-kit", "138", "–"],
              ["doc-polish", "76", "2"],
            ].map((row) => (
              <div key={row[0]}>
                {row.map((cell) => (
                  <span key={cell}>{cell}</span>
                ))}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="gp-mini-label">{t("경력", "Experience")}</p>
          <div className="gp-mini-job">
            {t("스튜디오 예시", "Example Studio")}
            <span>{t("2024년부터", "Since 2024")}</span>
          </div>
          <p className="gp-mini-text">
            {t(
              "문서형 웹 도구의 화면 설계와 개발",
              "Designing and building document tools",
            )}
          </p>
          <p className="gp-mini-label">{t("프로젝트", "Projects")}</p>
          {projectA}
          <p className="gp-mini-label">{t("기술", "Skills")}</p>
          {chips}
        </>
      )}
    </div>
  );
}
