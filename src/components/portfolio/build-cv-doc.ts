import type { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { credentials, experiences, projects, references } from "@/content/portfolio";
import {
  cvLabels,
  cvObjective,
  cvSpecialty,
  cvPersonalSkills,
  cvSkillGroups,
  cvSummaryTopics,
  endTextToNumeric,
  l10n,
  ymToNumeric,
} from "@/content/cv";
import type { CVDoc } from "@/lib/cv-pdf";

type Translate = ReturnType<typeof useTranslations>;

const toStringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];

type Assets = { photoDataUrl?: string; badges: Record<string, string | undefined> };

/** Monta o curriculo a partir dos mesmos dados do site (portfolio.ts + mensagens) e do que e' so' do CV (cv.ts). */
export function buildCvDoc(t: Translate, locale: Locale, assets: Assets): CVDoc {
  const L = cvLabels[locale];
  const sorted = [...experiences].sort((a, b) => b.startYM.localeCompare(a.startYM));

  const periodOf = (id: string) => {
    const exp = experiences.find((e) => e.id === id);
    if (!exp) return "";
    return `${ymToNumeric(exp.startYM)} - ${endTextToNumeric(t(`content.experience.${id}.end`), locale)}`;
  };

  const credentialTitle = (id: string, fallback: string) => {
    const key = `content.credentials.${id}.title` as const;
    return t.has(key) ? t(key) : fallback;
  };

  const expOrder = new Map(sorted.map((e, i) => [e.id, i]));
  const cvProjects = projects
    .filter((p) => p.experienceId)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (expOrder.get(a.p.experienceId!) ?? 99) - (expOrder.get(b.p.experienceId!) ?? 99) || a.i - b.i)
    .map(({ p }) => ({
      title: t(`content.projects.${p.id}.title`),
      period: periodOf(p.experienceId!),
      stack: p.stack,
      summary: t(`content.projects.${p.id}.summary`),
    }));

  const refGroups = new Map<string, Array<{ name: string; linkedin: string }>>();
  for (const r of references) {
    const group = [r.role, r.company].filter(Boolean).join(", ");
    refGroups.set(group, [...(refGroups.get(group) ?? []), { name: r.name, linkedin: r.linkedin }]);
  }

  return {
    locale,
    name: t("hero.name"),
    title: t("hero.role"),
    photoDataUrl: assets.photoDataUrl,
    contact: {
      email: "dev@nicolasbelchior.com",
      phone: "+55 35 99743-4763",
      linkedin: "https://www.linkedin.com/in/nicolas-belchior/",
      location: t("about.location"),
    },
    languages: toStringArray(t.raw("content.skills.languages")).map((s) => {
      const m = s.match(/^(.*?)\s*\((.*)\)$/);
      return m ? { name: m[1], level: m[2] } : { name: s, level: "" };
    }),
    summaryTopics: cvSummaryTopics.map((s) => l10n(s, locale)),
    specialty: l10n(cvSpecialty, locale),
    objective: l10n(cvObjective, locale),
    experiences: sorted.map((exp) => ({
      name: exp.cv?.name ?? exp.company,
      subtitle: exp.cv?.subtitle,
      role: t(`content.experience.${exp.id}.role`),
      period: periodOf(exp.id),
      tag: exp.pj ? "PJ" : undefined,
      bullets: toStringArray(t.raw(`content.experience.${exp.id}.highlights`)),
    })),
    projects: cvProjects,
    skillGroups: cvSkillGroups.map((g) => ({
      label: l10n(g.label, locale),
      items: g.items.map((i) => ({ name: l10n(i.name, locale), level: i.level })),
    })),
    personalSkills: cvPersonalSkills.map((s) => l10n(s, locale)),
    certifications: credentials
      .filter((c) => c.kind === "certification")
      .map((c) => ({
        title: credentialTitle(c.id, c.title),
        date: c.issueYM ? ymToNumeric(c.issueYM) : undefined,
        badgeDataUrl: assets.badges[c.id],
        url: c.credlyUrl,
      })),
    courses: credentials
      .filter((c) => c.kind === "course")
      .map((c) => ({
        title: credentialTitle(c.id, c.title),
        issuer: c.issuer,
        date: c.issueYM ? ymToNumeric(c.issueYM) : undefined,
      })),
    education: credentials
      .filter((c) => c.kind === "higherEducation")
      .map((c) => ({
        title: credentialTitle(c.id, c.title),
        issuer: c.issuer,
        status: c.status === "inProgress" ? L.inProgress : undefined,
      })),
    references: [...refGroups.entries()].map(([group, people]) => ({ group, people })),
  };
}
