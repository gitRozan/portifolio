/**
 * Conteudo que existe so' no curriculo (PDF simples e completo): objetivo, topicos do resumo,
 * skills com nivel e habilidades pessoais. O site usa skillGroups em portfolio.ts; aqui o formato
 * segue o curriculo do Hanna AI. Niveis de 1 a 5 vieram do proprio usuario.
 */
import type { Locale } from "@/i18n/locales";

type L10n = { pt: string; en: string };

export type CVSkill = { name: L10n; level: number };
export type CVSkillGroupDef = { id: string; label: L10n; items: CVSkill[] };

const t = (pt: string, en: string = pt): L10n => ({ pt, en });

export const cvSummaryTopics: L10n[] = [
  t("2x SAP Certified: Fiori e ABAP Cloud", "2x SAP Certified: Fiori and ABAP Cloud"),
  t("Consultor SAP Full Stack Sênior (ECC e S/4HANA)", "Senior SAP Full Stack Consultant (ECC and S/4HANA)"),
  t("ABAP, RAP e CDS Views com serviços OData", "ABAP, RAP and CDS Views with OData services"),
  t("Fiori/SAPUI5 Freestyle e Fiori Elements"),
  t("Extensões side-by-side no SAP BTP, Clean Core", "Side-by-side extensions on SAP BTP, Clean Core"),
];

/** Texto de "Especialidade" do curriculo (mais curto que o Sobre do site, para caber na lateral). */
export const cvSpecialty: L10n = t(
  "Consultor SAP Full Stack Sênior que atua dos dois lados da migração: mantém e evolui o ECC que roda a operação e leva esse legado para o S/4HANA, em conversão brownfield, implantação greenfield e sustentação (AMS). No ABAP clássico, trabalha com BAdIs, User Exits e Enhancement Points, relatórios ALV, SmartForms, Adobe Forms e interfaces via BAPI, RFC e IDoc. No ABAP moderno, desenvolve com ABAP Cloud, RAP e CDS Views, expondo serviços OData (SEGW e RAP) para apps Fiori/SAPUI5 Freestyle e Fiori Elements. No SAP BTP, constrói extensões side-by-side com CAP, Integration Suite, Destinations e Cloud Connector, publicadas no SAP Build Work Zone, seguindo Clean Core. Experiência em mineração, petroquímica, indústria farmacêutica, varejo, telecom e agronegócio.",
  "Senior SAP Full Stack Consultant who works on both sides of the migration: maintains and evolves the ECC that runs operations and takes that legacy to S/4HANA, through brownfield conversion, greenfield implementation and support (AMS). In classic ABAP, works with BAdIs, User Exits and Enhancement Points, ALV reports, SmartForms, Adobe Forms and interfaces via BAPI, RFC and IDoc. In modern ABAP, develops with ABAP Cloud, RAP and CDS Views, exposing OData services (SEGW and RAP) to Fiori/SAPUI5 Freestyle and Fiori Elements apps. On SAP BTP, builds side-by-side extensions with CAP, Integration Suite, Destinations and Cloud Connector, published on SAP Build Work Zone, following Clean Core. Experience in mining, petrochemicals, pharmaceuticals, retail, telecom and agribusiness."
);

export const cvObjective: L10n = t(
  "Crescer como especialista e referência técnica em SAP Fiori, RAP e SAP BTP, atuando como consultor sênior em consultorias, em projetos S/4HANA e ECC (greenfield, brownfield e AMS), 100% remoto. Com a evolução, assumir a liderança técnica de equipes: orientar desenvolvedores, definir a arquitetura e tomar decisões.",
  "Grow as a specialist and technical reference in SAP Fiori, RAP and SAP BTP, working as a senior consultant at consultancies on S/4HANA and ECC projects (greenfield, brownfield and AMS), 100% remote. With experience, take on technical team leadership: mentoring developers, defining the architecture and making decisions."
);

export const cvSkillGroups: CVSkillGroupDef[] = [
  {
    id: "abapFiori",
    label: t("SAP ABAP e Fiori", "SAP ABAP and Fiori"),
    items: [
      { name: t("SAP Fiori / SAPUI5"), level: 5 },
      { name: t("Fiori Elements"), level: 5 },
      { name: t("ABAP Cloud e ABAP OO", "ABAP Cloud and ABAP OO"), level: 4 },
      { name: t("RAP"), level: 4 },
      { name: t("CDS Views"), level: 5 },
      { name: t("ABAP clássico (BAdI, BAPI, IDoc, ALV)", "Classic ABAP (BAdI, BAPI, IDoc, ALV)"), level: 3 },
      { name: t("OData V2 e V4 / SAP Gateway", "OData V2 and V4 / SAP Gateway"), level: 4 },
    ],
  },
  {
    id: "platforms",
    label: t("SAP BTP e Plataformas", "SAP BTP and Platforms"),
    items: [
      { name: t("SAP BTP"), level: 4 },
      { name: t("SAP CAP"), level: 4 },
      { name: t("SAP Integration Suite"), level: 3 },
      { name: t("SAP HANA Cloud"), level: 4 },
      { name: t("SAP S/4HANA e ECC", "SAP S/4HANA and ECC"), level: 4 },
      { name: t("SAP Build Work Zone e Fiori Launchpad", "SAP Build Work Zone and Fiori Launchpad"), level: 4 },
      { name: t("SAP HANA Nativo (Calculation Views e Table Functions)", "Native SAP HANA (Calculation Views and Table Functions)"), level: 3 },
      { name: t("SAP EWM"), level: 2 },
      { name: t("SAP EHS Environment Management"), level: 2 },
    ],
  },
  {
    id: "architecture",
    label: t("Arquitetura e Qualidade", "Architecture and Quality"),
    items: [
      { name: t("Clean Core"), level: 5 },
      { name: t("ATC e performance (ST05 e SAT)", "ATC and performance (ST05 and SAT)"), level: 5 },
      { name: t("Conversão brownfield (SPAU e SPDD)", "Brownfield conversion (SPAU and SPDD)"), level: 3 },
    ],
  },
  {
    id: "webTools",
    label: t("Web e Ferramentas", "Web and Tools"),
    items: [
      { name: t("JavaScript / TypeScript"), level: 5 },
      { name: t("Node.js"), level: 5 },
      { name: t("React.js e Vue.js", "React.js and Vue.js"), level: 5 },
      { name: t("PHP e MySQL", "PHP and MySQL"), level: 5 },
      { name: t("Git e Azure DevOps", "Git and Azure DevOps"), level: 5 },
    ],
  },
];

export const cvPersonalSkills: L10n[] = [
  t("Análise de causa raiz", "Root cause analysis"),
  t("Comunicação com funcionais e times técnicos", "Communication with functional and technical teams"),
  t("Documentação técnica", "Technical documentation"),
  t("Adaptação a novos contextos", "Adapting to new contexts"),
  t("Autonomia em equipe remota", "Autonomy in remote teams"),
  t("Aprendizado contínuo", "Continuous learning"),
];

export const cvLabels = {
  pt: {
    summary: "Resumo profissional",
    specialty: "Especialidade",
    objectives: "Objetivos",
    skills: "Competências técnicas",
    skillsShort: "Skills",
    personal: "Pessoais",
    certifications: "Certificações",
    courses: "Principais cursos",
    experience: "Experiência profissional",
    experienceShort: "Experiências",
    projects: "Projetos selecionados",
    projectsShort: "Projetos",
    education: "Formação acadêmica",
    educationShort: "Escolaridade",
    contact: "Contato",
    languages: "Idiomas",
    references: "Referência",
    technologies: "Tecnologias",
    present: "atual",
    inProgress: "Em andamento",
  },
  en: {
    summary: "Professional summary",
    specialty: "Specialty",
    objectives: "Objectives",
    skills: "Technical skills",
    skillsShort: "Skills",
    personal: "Personal",
    certifications: "Certifications",
    courses: "Main courses",
    experience: "Professional experience",
    experienceShort: "Experience",
    projects: "Selected projects",
    projectsShort: "Projects",
    education: "Education",
    educationShort: "Education",
    contact: "Contact",
    languages: "Languages",
    references: "References",
    technologies: "Technologies",
    present: "present",
    inProgress: "In progress",
  },
} as const;

export function l10n(value: L10n, locale: Locale): string {
  return locale === "pt" ? value.pt : value.en;
}

const MONTHS: Record<string, number> = {
  jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12,
};

/** "2026-09" -> "09/2026" */
export function ymToNumeric(ym: string): string {
  const [y, m] = ym.split("-");
  return `${m}/${y}`;
}

/** "Ago 2026" ou "Aug 2026" -> "08/2026"; "Presente"/"Present" -> texto de "atual". */
export function endTextToNumeric(text: string, locale: Locale): string {
  const m = text.trim().match(/^([A-Za-z]{3})\w*\s+(\d{4})$/);
  if (!m) return cvLabels[locale].present;
  const month = MONTHS[m[1].toLowerCase()];
  return month ? `${String(month).padStart(2, "0")}/${m[2]}` : cvLabels[locale].present;
}
