import { Document as DocxDocument, Packer, Paragraph, HeadingLevel } from "docx";

export type CVLocale = "pt" | "en";

export type CVCredentialSection = {
  title: string;
  issuer: string;
  examCode?: string;
  credentialId?: string;
  period?: string;
  status?: string;
  credlyUrl?: string;
  kind?: string;
  badgeDataUrl?: string;
};

export type CVSkillGroup = { label: string; items: string[] };

export type CVData = {
  locale: CVLocale;
  name: string;
  role: string;
  photoDataUrl?: string;
  photoAlt?: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  about: string;
  highlightsTitle?: string;
  highlights?: Array<{ label: string; value: string }>;
  experienceTitle: string;
  experienceSections: Array<{
    company: string;
    role: string;
    period: string;
    tag?: string;
    highlights: string[];
    subtopics?: Array<{
      title: string;
      items: string[];
    }>;
  }>;
  skillsTitle: string;
  skillGroups: CVSkillGroup[];
  languages: string[];
  projectsTitle: string;
  projectsSections: Array<{
    title: string;
    summary: string;
    stack: string[];
  }>;
  credentialsTitle: string;
  credentialsSections: CVCredentialSection[];
  recommendationsTitle?: string;
  recommendationGroups?: Array<{
    title?: string;
    people: Array<{
      name: string;
      role?: string;
      company?: string;
      context?: string;
      location?: string;
      linkedin?: string;
    }>;
  }>;
};

function formatLinkedInLabel(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** Projetos no CV: so' os principais (a lista ja' vem ordenada por relevancia em portfolio.ts). */
const CV_PROJECTS = 6;

export async function getAssetAsDataUrl(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => reject(new Error("Failed to read blob"));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function docxP(
  text: string,
  heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel]
): Paragraph {
  return new Paragraph(heading ? { text, heading } : { text });
}

/**
 * DOCX otimizado para ATS (Gupy, SuccessFactors, Workday, Greenhouse):
 * - coluna unica, sem tabelas, sem caixas de texto, sem header/footer
 * - contato imediatamente abaixo do nome, em linha unica delimitada por "|"
 * - secoes com nomes canonicos (Resumo, Competencias, Experiencia, Formacao, Certificacoes)
 * - hierarquia Heading 1/2/3 nativa do Word + bullets nativos
 * - sem dados pessoais de terceiros
 */
export async function generateCVDocx(data: CVData): Promise<Blob> {
  const strings =
    data.locale === "pt"
      ? {
          summary: "Resumo Profissional",
          skills: "Competências Técnicas",
          primary: "SAP",
          secondary: "Web / Full Stack",
          languages: "Idiomas",
          experience: "Experiência Profissional",
          education: "Formação Acadêmica",
          certifications: "Certificações e Cursos",
          projects: "Projetos Relevantes",
          references: "Referências",
          stack: "Stack",
          onRequest: "Contatos diretos disponíveis mediante solicitação.",
        }
      : {
          summary: "Professional Summary",
          skills: "Technical Skills",
          primary: "SAP",
          secondary: "Web / Full Stack",
          languages: "Languages",
          experience: "Professional Experience",
          education: "Education",
          certifications: "Certifications and Courses",
          projects: "Selected Projects",
          references: "References",
          stack: "Stack",
          onRequest: "Direct contact details available upon request.",
        };

  const contactLine = [data.email, data.phone, data.linkedin, data.location]
    .filter(Boolean)
    .join(" | ");

  const children: Paragraph[] = [
    docxP(data.name, HeadingLevel.TITLE),
    docxP(data.role),
    docxP(contactLine),
    new Paragraph({ text: "" }),

    docxP(strings.summary, HeadingLevel.HEADING_1),
    ...data.about
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => docxP(line)),
    new Paragraph({ text: "" }),

  ];

  const educationItems = data.credentialsSections.filter((c) => c.kind === "higherEducation");
  const otherCredentials = data.credentialsSections.filter((c) => c.kind !== "higherEducation");

  const renderCredential = (cred: CVCredentialSection) => {
    const heading = cred.examCode ? `${cred.title} (${cred.examCode})` : cred.title;
    children.push(docxP(heading, HeadingLevel.HEADING_2));
    const meta = [
      cred.issuer,
      cred.period,
      cred.status,
      cred.credentialId ? `ID: ${cred.credentialId}` : undefined,
      cred.credlyUrl,
    ]
      .filter(Boolean)
      .join(" | ");
    if (meta) children.push(docxP(meta));
  };

  // Recrutador e ATS procuram a experiencia logo apos o resumo; certificacoes e competencias vem em seguida.
  children.push(docxP(strings.experience, HeadingLevel.HEADING_1));

  for (const exp of data.experienceSections) {
    children.push(docxP(`${exp.role} — ${exp.company}`, HeadingLevel.HEADING_2));
    children.push(docxP(exp.tag ? `${exp.period} | ${exp.tag}` : exp.period));
    for (const h of exp.highlights) {
      children.push(new Paragraph({ text: h, bullet: { level: 0 } }));
    }
    if (exp.subtopics?.length) {
      for (const sub of exp.subtopics) {
        children.push(docxP(sub.title, HeadingLevel.HEADING_3));
        for (const item of sub.items) {
          children.push(new Paragraph({ text: item, bullet: { level: 0 } }));
        }
      }
    }
    children.push(new Paragraph({ text: "" }));
  }

  children.push(docxP(strings.projects, HeadingLevel.HEADING_1));
  for (const proj of data.projectsSections.slice(0, CV_PROJECTS)) {
    children.push(docxP(proj.title, HeadingLevel.HEADING_2));
    children.push(docxP(proj.summary));
    children.push(docxP(`${strings.stack}: ${proj.stack.join(", ")}`));
  }
  children.push(new Paragraph({ text: "" }));

  // Em SAP a certificacao e' criterio de triagem: logo depois da experiencia e dos projetos.
  if (otherCredentials.length) {
    children.push(docxP(strings.certifications, HeadingLevel.HEADING_1));
    otherCredentials.forEach(renderCredential);
    children.push(new Paragraph({ text: "" }));
  }

  children.push(docxP(strings.skills, HeadingLevel.HEADING_1));
  for (const group of data.skillGroups) {
    children.push(docxP(`${group.label}: ${group.items.join(", ")}`));
  }
  children.push(docxP(`${strings.languages}: ${data.languages.join(", ")}`));
  children.push(new Paragraph({ text: "" }));

  if (educationItems.length) {
    children.push(docxP(strings.education, HeadingLevel.HEADING_1));
    educationItems.forEach(renderCredential);
    children.push(new Paragraph({ text: "" }));
  }

  if (data.recommendationGroups?.length) {
    children.push(docxP(strings.references, HeadingLevel.HEADING_1));
    for (const g of data.recommendationGroups) {
      for (const person of g.people) {
        children.push(docxP(person.name, HeadingLevel.HEADING_2));
        const roleLine = [person.role, person.company].filter(Boolean).join(" | ");
        const detail = [roleLine, person.context, person.location]
          .filter(Boolean)
          .join(" — ");
        if (detail) children.push(docxP(detail));
        if (person.linkedin) children.push(docxP(formatLinkedInLabel(person.linkedin)));
      }
    }
    children.push(docxP(strings.onRequest));
  }

  const doc = new DocxDocument({
    title: `${data.name} - ${data.role}`,
    description: data.role,
    creator: data.name,
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}
