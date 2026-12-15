import Link from "next/link";
import { SelfGenerator } from "@/components/home/self-generator";
import type { DocumentOptions } from "@/lib/document-options";
import { DocumentShell, MetaRibbon } from "@/components/result/document-shell";
import { ResumeActivationPanel } from "@/components/resume/resume-activation-panel";
import { getDictionary, getLocalizedPathname } from "@/lib/i18n";
import { getResumeCopy } from "@/lib/resume-copy";
import type { ResumeTemplateAvailability } from "@/lib/resume";
import type { Locale } from "@/lib/schemas";

type ResumeResultStateProps = {
  availability: Exclude<ResumeTemplateAvailability, { state: "ready" }>;
  locale: Locale;
  recovery?: {
    username: string;
    canReadPrivate: boolean;
    privateLoginHref: string;
    loginHref: string;
    initialOptions: DocumentOptions;
  };
};

export function ResumeResultState({
  availability,
  locale,
  recovery,
}: ResumeResultStateProps) {
  const dict = getDictionary(locale);
  const copy = getResumeCopy(locale);
  const homeHref = getLocalizedPathname("/", locale);
  const checking = recovery && availability.state === "locked_missing_repo";
  const invalid = availability.state === "locked_invalid_schema";
  const title = checking
    ? (locale === "ko" ? "이력서 열기" : "Open your resume")
    : (invalid ? copy.resultState.invalidTitle : copy.resultState.missingTitle);
  const message = invalid ? copy.resultState.invalidMessage : copy.resultState.missingMessage;
  const status = checking
    ? (locale === "ko" ? "원본 확인 중" : "Checking source")
    : invalid
      ? (locale === "ko" ? "원본 수정 필요" : "Source needs a fix")
      : (locale === "ko" ? "이력서 없음" : "No resume yet");

  return (
    <DocumentShell
      accent={
        <MetaRibbon label={dict.result.stateStatusLabel} value={status} />
      }
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
            {title}
          </h1>
          {!checking ? (
            <p className="mt-4 max-w-3xl text-[15px] leading-7 text-ink">
              {message}
            </p>
          ) : null}
        </div>

        {recovery && availability.state === "locked_missing_repo" ? (
          <div className="screen-only">
            <SelfGenerator
              {...recovery}
              initialTemplate="resume"
              resumeOnly
              locale={locale}
            />
          </div>
        ) : (
          <ResumeActivationPanel availability={availability} locale={locale} />
        )}

        <div className="screen-only flex gap-3">
          {!checking && !invalid ? (
            <a className="gp-button" href="https://github.com/new?name=resume">
              {locale === "ko" ? "GitHub에서 저장소 만들기" : "Create repository on GitHub"}
            </a>
          ) : null}
          <Link className="gp-button gp-button-quiet" href={homeHref}>
            {dict.result.backHome}
          </Link>
        </div>
      </div>
    </DocumentShell>
  );
}
