import { cvLabels } from "@/content/cv";

/**
 * Curriculo em dois PDFs, no formato do Hanna AI:
 * - simples: uma coluna, texto real (jsPDF), secoes canonicas para ATS;
 * - completo: folhas A4 com barra lateral, linha do tempo e barras de nivel (html2canvas por folha,
 *   com camada de texto invisivel para o ATS).
 */

export type CVDoc = {
  locale: "pt" | "en";
  name: string;
  title: string;
  photoDataUrl?: string;
  contact: { email: string; phone: string; linkedin: string; location: string };
  languages: Array<{ name: string; level: string }>;
  summaryTopics: string[];
  specialty: string;
  objective: string;
  experiences: Array<{ name: string; subtitle?: string; role: string; period: string; tag?: string; bullets: string[] }>;
  projects: Array<{ title: string; period: string; stack: string[]; summary: string }>;
  skillGroups: Array<{ label: string; items: Array<{ name: string; level: number }> }>;
  personalSkills: string[];
  certifications: Array<{ title: string; date?: string; badgeDataUrl?: string; url?: string }>;
  courses: Array<{ title: string; issuer: string; date?: string }>;
  education: Array<{ title: string; issuer: string; status?: string }>;
  references: Array<{ group: string; people: Array<{ name: string; linkedin: string }> }>;
};

/** As fontes padrao do jsPDF so codificam Latin-1; o resto vira equivalente ASCII. */
function toPdfLatin1(s: string): string {
  return s
    .replace(/↔/g, "<->")
    .replace(/→/g, "->")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E -ÿ]/g, "");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const linkedinHref = (u: string) => (u.startsWith("http") ? u : `https://${u}`);
const linkedinLabel = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/* ------------------------------------------------------------------ PDF simples */

export async function downloadSimplePDF(cv: CVDoc, filename: string): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const L = cvLabels[cv.locale];
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210;
  const H = 297;
  const ML = 18;
  const MT = 18;
  const MB = 16;
  const CW = W - ML * 2;
  const MM_PT = 0.3528;
  let y = MT;

  const font = (style: "normal" | "bold", size: number) => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
  };
  const lineH = (size: number) => size * MM_PT * 1.4;
  const ensure = (need: number) => {
    if (y + need > H - MB) {
      pdf.addPage();
      y = MT;
    }
  };

  /** Escreve um paragrafo quebrado em linhas. */
  const para = (
    text: string,
    opts: { size?: number; style?: "normal" | "bold"; indent?: number; gap?: number; bullet?: boolean } = {}
  ) => {
    const { size = 9.5, style = "normal", indent = 0, gap = 0, bullet = false } = opts;
    font(style, size);
    const lines = pdf.splitTextToSize(toPdfLatin1(text), CW - indent) as string[];
    const h = lineH(size);
    lines.forEach((line, i) => {
      ensure(h);
      const baseline = y + h * 0.78;
      if (bullet && i === 0) pdf.circle(ML + 1.3, baseline - size * MM_PT * 0.32, 0.45, "F");
      pdf.text(line, ML + indent, baseline);
      y += h;
    });
    y += gap;
  };

  const heading = (text: string) => {
    ensure(lineH(11.5) + lineH(9.5) * 3 + 4);
    y += 3;
    para(text.toUpperCase(), { size: 11.5, style: "bold", gap: 0.6 });
  };

  // Cabecalho
  para(cv.name, { size: 22, style: "bold", gap: 1 });
  para(cv.title, { size: 10.5, style: "bold", gap: 2 });
  para(`${cv.contact.phone} | ${cv.contact.email}`);
  {
    const h = lineH(9.5);
    font("normal", 9.5);
    const phoneW = pdf.getTextWidth(toPdfLatin1(`${cv.contact.phone} | `));
    const emailW = pdf.getTextWidth(toPdfLatin1(cv.contact.email));
    pdf.link(ML + phoneW, y - h, emailW, h, { url: `mailto:${cv.contact.email}` });
  }
  para(linkedinLabel(cv.contact.linkedin));
  {
    const h = lineH(9.5);
    font("normal", 9.5);
    pdf.link(ML, y - h, pdf.getTextWidth(toPdfLatin1(linkedinLabel(cv.contact.linkedin))), h, {
      url: linkedinHref(cv.contact.linkedin),
    });
  }
  para(cv.contact.location);
  para(cv.languages.map((l) => `${l.name} ${l.level}`).join(" | "));

  heading(L.summary);
  for (const line of cv.specialty.split("\n").map((s) => s.trim()).filter(Boolean)) para(line, { gap: 1 });

  heading(L.skills);
  for (const g of cv.skillGroups) {
    para(`${g.label}: ${g.items.map((i) => i.name).join(", ")}`, { gap: 1 });
  }
  para(`${L.personal}: ${cv.personalSkills.join(", ")}`, { gap: 1 });

  if (cv.certifications.length) {
    heading(L.certifications);
    for (const c of cv.certifications) para(c.date ? `${c.title} | ${c.date}` : c.title);
  }

  heading(L.experience);
  for (const exp of cv.experiences) {
    const head = `${exp.name}${exp.subtitle ? ` (${exp.subtitle})` : ""} | ${exp.role} | ${exp.period}${exp.tag ? ` | ${exp.tag}` : ""}`;
    ensure(lineH(10) * 2 + lineH(9.5) * 2 + 2);
    y += 1.5;
    para(head, { size: 10, style: "bold", gap: 0.8 });
    for (const b of exp.bullets) para(b, { indent: 3.8, bullet: true, gap: 0.6 });
  }

  heading(L.projects);
  for (const p of cv.projects) {
    ensure(lineH(10) + lineH(9.5) * 3 + 2);
    y += 1.5;
    para(`${p.title} | ${p.period}`, { size: 10, style: "bold", gap: 0.5 });
    para(p.summary, { gap: 0.3 });
    para(`${L.technologies}: ${p.stack.join(", ")}`, { size: 9, gap: 0.8 });
  }

  if (cv.education.length) {
    heading(L.education);
    for (const e of cv.education) {
      para(e.title, { size: 10, style: "bold", gap: 0.3 });
      para(e.status ? `${e.issuer} | ${e.status}` : e.issuer, { gap: 1 });
    }
  }

  if (cv.courses.length) {
    heading(L.courses);
    for (const c of cv.courses) para(c.date ? `${c.title} (${c.issuer}) | ${c.date}` : `${c.title} (${c.issuer})`);
  }

  pdf.setProperties({
    title: `${cv.name} - ${cv.title}`,
    author: cv.name,
    subject: cv.title,
    keywords: "SAP, ABAP, Fiori, SAPUI5, RAP, CDS, SAP BTP, S/4HANA, ECC, Clean Core",
  });
  pdf.save(filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`);
}

/* ---------------------------------------------------------------- PDF completo */

const SHEET_W = 794;
const SHEET_H = 1123;
const BAR_TOP = 12;
const BAR_BOTTOM = 10;
const SIDEBAR_W = 286;
const PAD_Y = 22;
const TEAL = "#0b6b7b";

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #fff; color: #3b4650; font-family: "Segoe UI", "Helvetica Neue", Arial, Helvetica, sans-serif; font-weight: 400; font-size: 10.5px; line-height: 1.45; -webkit-font-smoothing: antialiased; }
b, strong { font-weight: 700; }
a { color: inherit; text-decoration: none; }
.sheet { position: relative; width: ${SHEET_W}px; height: ${SHEET_H}px; overflow: hidden; background: #fff; }
.sheet.measure { position: absolute; left: -20000px; top: 0; height: auto; overflow: visible; visibility: hidden; }
.bar-top, .bar-bottom { position: absolute; left: 0; right: 0; background: ${TEAL}; }
.bar-top { top: 0; height: ${BAR_TOP}px; }
.bar-bottom { bottom: 0; height: ${BAR_BOTTOM}px; }
.sidebar { position: absolute; left: 0; top: ${BAR_TOP}px; bottom: ${BAR_BOTTOM}px; width: ${SIDEBAR_W}px; background: #eff3f5; padding: ${PAD_Y}px 22px; }
.content { position: absolute; left: ${SIDEBAR_W}px; top: ${BAR_TOP}px; bottom: ${BAR_BOTTOM}px; right: 0; padding: ${PAD_Y}px 30px ${PAD_Y}px 40px; }
.sheet.measure .sidebar, .sheet.measure .content { position: static; display: block; }
.sheet.measure .sidebar { width: ${SIDEBAR_W}px; }
.sheet.measure .content { width: ${SHEET_W - SIDEBAR_W}px; }
.tl-line { position: absolute; left: 25px; top: 0; bottom: 0; width: 1.5px; background: #5a9ba6; }
.blk { padding-bottom: 16px; position: relative; }
.h { display: flex; align-items: center; gap: 12px; margin-bottom: 11px; }
.h-title { font-size: 14px; font-weight: 300; letter-spacing: 0.2em; text-transform: uppercase; color: #3d4a54; white-space: nowrap; padding-bottom: 3px; }
.h-line { flex: 1; height: 1px; background: #5a9ba6; margin-top: 2px; }
.sidebar .h-line { margin-right: -22px; }
.content .h { margin-left: -29px; margin-top: 8px; }
.content .h-line { margin-right: -30px; }
.dia { position: relative; width: 36px; height: 36px; flex-shrink: 0; }
.dia span { position: absolute; left: 6px; top: 6px; width: 24px; height: 24px; border: 1.5px solid ${TEAL}; background: #fff; transform: rotate(45deg); }
.dia img { position: absolute; left: 9px; top: 9px; width: 18px; height: 18px; }
.sdia { position: relative; width: 26px; height: 26px; flex-shrink: 0; }
.sdia span { position: absolute; left: 4px; top: 4px; width: 18px; height: 18px; border: 1.2px solid ${TEAL}; background: #fff; transform: rotate(45deg); }
.sdia img { position: absolute; left: 7px; top: 7px; width: 12px; height: 12px; }
.dot { position: absolute; left: -19px; top: 4px; width: 9px; height: 9px; border-radius: 50%; background: ${TEAL}; }
.photo { width: 210px; height: 186px; margin: 0 auto 14px; border-radius: 16px; border: 2.5px solid ${TEAL}; background-repeat: no-repeat; background-size: 100% auto; background-position: 50% 17%; }
.pname { text-align: center; font-size: 16px; font-weight: 300; letter-spacing: 0.04em; text-transform: uppercase; color: #3d4a54; }
.pname b { color: ${TEAL}; font-weight: 700; }
.ptitle { text-align: center; margin: 8px 4px 0; font-size: 10.5px; line-height: 1.6; letter-spacing: 0.03em; color: #55626f; }
.topics { list-style: none; position: relative; padding-left: 20px; }
.topics::before { content: ""; position: absolute; left: 4px; top: 9px; bottom: 14px; width: 1.5px; background: #5a9ba6; }
.topics li { position: relative; font-weight: 700; font-size: 10.5px; margin-bottom: 8px; color: #25313c; line-height: 1.5; }
.topics li::before { content: ""; position: absolute; left: -20px; top: 5px; width: 8px; height: 8px; border-radius: 50%; background: #3d4a54; }
.para { font-size: 10px; line-height: 1.5; text-align: justify; hyphens: auto; -webkit-hyphens: auto; color: #3b4650; }
.row { display: flex; align-items: center; gap: 10px; margin-bottom: 7px; font-size: 10px; word-break: break-all; }
.lang { margin-bottom: 11px; }
.lang-top { display: flex; justify-content: space-between; align-items: baseline; font-size: 10.5px; margin-bottom: 7px; }
.lang-top span:last-child { color: #6b7785; font-size: 9px; }
.bar { position: relative; height: 4px; background: #d3dde1; border-radius: 2px; }
.bar b { position: absolute; left: 0; top: 0; bottom: 0; background: ${TEAL}; border-radius: 2px; }
.bar u { position: absolute; top: -2px; width: 8px; height: 8px; border-radius: 50%; background: ${TEAL}; margin-left: -4px; }
.sg { font-size: 9.5px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #3d4a54; margin: 6px 0 9px; }
.skills { display: flex; flex-wrap: wrap; gap: 0 16px; }
.sk { margin-bottom: 9px; width: 100%; }
.sk.half { width: calc(50% - 8px); }
.sk-name { font-size: 10px; margin-bottom: 6px; }
.chips { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
.chip { background: #d9e2e6; border-radius: 14px; padding: 6px 12px 9px; text-align: center; font-size: 9.5px; font-weight: 700; color: #3d4a54; line-height: 1.3; }
.ref-g { font-size: 8.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #3d4a54; margin-bottom: 6px; }
.refs { display: flex; flex-wrap: wrap; gap: 10px; }
.ref { width: 150px; background: #eff3f5; border-radius: 6px; padding: 9px 10px 11px; font-size: 9px; word-break: break-all; }
.ref b { display: block; font-size: 10.5px; margin-bottom: 3px; word-break: normal; color: #25313c; }
.ex-name { font-size: 11px; font-weight: 700; color: #25313c; }
.ex-name span { font-weight: 300; color: #6b7785; }
.ex-name .tag { float: right; font-style: normal; font-weight: 400; font-size: 8.5px; line-height: 13px; letter-spacing: 0.12em; color: #8a95a1; }
.ex-sub { font-size: 10.5px; color: #6b7785; }
.ex-role { font-size: 10.5px; font-weight: 700; text-decoration: underline; margin: 3px 0 4px; color: #25313c; }
.ex-p { font-size: 10px; line-height: 1.55; margin-bottom: 4px; text-align: justify; hyphens: auto; -webkit-hyphens: auto; color: #3b4650; }
.pj-t { font-size: 10.5px; font-weight: 700; color: #25313c; }
.pj-t span { font-weight: 300; color: #6b7785; }
.pj-s { font-size: 10px; margin: 2px 0 3px; color: #3b4650; }
.pj-s b { font-weight: 700; color: #25313c; }
.edu-t { font-size: 10.5px; font-weight: 700; color: #25313c; }
.edu-m { font-size: 10px; color: #6b7785; }
.certs { display: flex; flex-wrap: wrap; justify-content: center; gap: 22px; padding-top: 2px; }
.cert { width: 104px; text-align: center; font-size: 9.5px; font-weight: 700; color: #25313c; line-height: 1.3; }
.cert img { width: 62px; height: 62px; object-fit: contain; display: block; margin: 0 auto 8px; }
.cert span { display: block; font-weight: 300; font-size: 9px; color: #6b7785; margin-top: 3px; }
`;

/** Icones (lucide) como imagens SVG: o html2canvas desenha <img> com mais fidelidade que SVG inline. */
const ICON_NAMES = ["summary", "specialty", "objectives", "contact", "languages", "skills", "references", "experience", "education", "courses", "certifications", "projects", "phone", "mail", "linkedin", "pin"] as const;
type IconName = (typeof ICON_NAMES)[number];
let ICONS: Partial<Record<IconName, string>> = {};

async function loadIcons(): Promise<void> {
  const [{ renderToStaticMarkup }, { createElement }, lucide] = await Promise.all([
    import("react-dom/server"),
    import("react"),
    import("lucide-react"),
  ]);
  const map: Record<IconName, unknown> = {
    summary: lucide.BookOpen,
    specialty: lucide.Medal,
    objectives: lucide.TrendingUp,
    contact: lucide.Phone,
    languages: lucide.Globe,
    skills: lucide.ChartPie,
    references: lucide.User,
    experience: lucide.Briefcase,
    education: lucide.GraduationCap,
    courses: lucide.FileBadge,
    certifications: lucide.Award,
    projects: lucide.FilePenLine,
    phone: lucide.Smartphone,
    mail: lucide.Mail,
    linkedin: lucide.Linkedin,
    pin: lucide.MapPin,
  };
  const out: Partial<Record<IconName, string>> = {};
  for (const name of ICON_NAMES) {
    const svg = renderToStaticMarkup(
      createElement(map[name] as never, { size: 24, color: TEAL, strokeWidth: 1.7 } as never)
    );
    out[name] = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }
  ICONS = out;
}

const ic = (name: IconName) => `<img src="${ICONS[name] ?? ""}" alt="" />`;

function iconHeader(title: string, icon: IconName): string {
  return `<div class="h"><div class="dia"><span></span>${ic(icon)}</div><div class="h-title">${esc(title)}</div><div class="h-line"></div></div>`;
}

function bar(level: number): string {
  const pct = Math.max(0, Math.min(5, level)) * 20;
  return `<div class="bar"><b style="width:${pct}%"></b><u style="left:${pct}%"></u></div>`;
}

type Block = { html: string; keepWithNext?: boolean };

function contactRow(icon: IconName, inner: string): string {
  return `<div class="row"><div class="sdia"><span></span>${ic(icon)}</div>${inner}</div>`;
}

function sidebarBlocks(cv: CVDoc): Block[] {
  const L = cvLabels[cv.locale];
  const [first, ...rest] = cv.name.split(" ");
  const blocks: Block[] = [];

  blocks.push({
    html: `<div class="blk">${cv.photoDataUrl ? `<div class="photo" style="background-image:url(${cv.photoDataUrl})"></div>` : ""}
      <div class="pname">${esc(first)} <b>${esc(rest.join(" "))}</b></div>
      <div class="ptitle">${esc(cv.title)}</div></div>`,
  });
  blocks.push({
    html: `<div class="blk">${iconHeader(L.summary, "summary")}<ul class="topics">${cv.summaryTopics.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`,
  });
  blocks.push({
    html: `<div class="blk">${iconHeader(L.specialty, "specialty")}${cv.specialty
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `<p class="para" lang="${cv.locale}" style="margin-bottom:5px">${esc(s)}</p>`)
      .join("")}</div>`,
  });
  blocks.push({ html: `<div class="blk">${iconHeader(L.objectives, "objectives")}<p class="para" lang="${cv.locale}">${esc(cv.objective)}</p></div>` });
  blocks.push({
    html: `<div class="blk">${iconHeader(L.contact, "contact")}
      ${contactRow("phone", `<span>${esc(cv.contact.phone)}</span>`)}
      ${contactRow("mail", `<a href="mailto:${esc(cv.contact.email)}">${esc(cv.contact.email)}</a>`)}
      ${contactRow("linkedin", `<a href="${esc(linkedinHref(cv.contact.linkedin))}">${esc(linkedinHref(cv.contact.linkedin))}</a>`)}
      ${contactRow("pin", `<span>${esc(cv.contact.location)}</span>`)}</div>`,
  });
  blocks.push({
    html: `<div class="blk">${iconHeader(L.languages, "languages")}${cv.languages
      .map(
        (l, i) =>
          `<div class="lang"><div class="lang-top"><span>${esc(l.name)}</span><span>${esc(l.level)}</span></div>${bar([5, 4, 3][i] ?? 3)}</div>`
      )
      .join("")}</div>`,
  });
  blocks.push({ html: `<div class="blk" style="padding-bottom:0">${iconHeader(L.skillsShort, "skills")}</div>`, keepWithNext: true });
  for (const g of cv.skillGroups) {
    blocks.push({
      html: `<div class="blk" style="padding-bottom:6px"><div class="sg">${esc(g.label)}</div><div class="skills">${(() => {
          // Meia coluna so quando o item tem par; item sozinho usa a largura toda, para a barra nao parecer menor.
          const short = g.items.map((s) => s.name.length <= 22);
          const half: boolean[] = [];
          for (let i = 0; i < short.length; i++) {
            if (short[i] && short[i + 1]) { half[i] = true; half[i + 1] = true; i++; } else half[i] = false;
          }
          return g.items
            .map((s, i) => `<div class="sk${half[i] ? " half" : ""}"><div class="sk-name">${esc(s.name)}</div>${bar(s.level)}</div>`)
            .join("");
        })()}</div></div>`,
    });
  }
  blocks.push({
    html: `<div class="blk"><div class="sg">${esc(L.personal)}</div><div class="chips">${cv.personalSkills.map((s) => `<div class="chip">${esc(s)}</div>`).join("")}</div></div>`,
  });
  return blocks;
}

function mainBlocks(cv: CVDoc): Block[] {
  const L = cvLabels[cv.locale];
  const blocks: Block[] = [];

  blocks.push({ html: `<div class="blk" style="padding-bottom:0">${iconHeader(L.experienceShort, "experience")}</div>`, keepWithNext: true });
  for (const e of cv.experiences) {
    blocks.push({
      html: `<div class="blk" style="padding-bottom:16px"><i class="dot"></i>
        <div class="ex-name">${e.tag ? `<em class="tag">${esc(e.tag)}</em>` : ""}${esc(e.name)} <span>(${esc(e.period)})</span></div>
        ${e.subtitle ? `<div class="ex-sub">${esc(e.subtitle)}</div>` : ""}
        <div class="ex-role">${esc(e.role)}</div>
        ${e.bullets.map((b) => `<p class="ex-p" lang="${cv.locale}">${esc(b)}</p>`).join("")}</div>`,
    });
  }

  if (cv.education.length) {
    blocks.push({ html: `<div class="blk" style="padding-bottom:0">${iconHeader(L.educationShort, "education")}</div>`, keepWithNext: true });
    for (const e of cv.education) {
      blocks.push({
        html: `<div class="blk"><i class="dot"></i><div class="edu-t">${esc(e.title)}</div><div class="edu-m">${esc(e.issuer)}${e.status ? ` | ${esc(e.status)}` : ""}</div></div>`,
      });
    }
  }

  if (cv.courses.length) {
    blocks.push({ html: `<div class="blk" style="padding-bottom:0">${iconHeader(L.courses, "courses")}</div>`, keepWithNext: true });
    for (const c of cv.courses) {
      blocks.push({
        html: `<div class="blk"><i class="dot"></i><div class="edu-t">${esc(c.title)}</div><div class="edu-m">${esc(c.issuer)}${c.date ? ` - ${esc(c.date)}` : ""}</div></div>`,
      });
    }
  }

  if (cv.certifications.length) {
    blocks.push({
      html: `<div class="blk">${iconHeader(L.certifications, "certifications")}<div class="certs">${cv.certifications
        .map(
          (c) =>
            `<div class="cert">${c.badgeDataUrl ? `<img src="${c.badgeDataUrl}" alt="" />` : ""}${
              c.url ? `<a href="${esc(c.url)}">${esc(c.title)}</a>` : esc(c.title)
            }${c.date ? `<span>${esc(c.date)}</span>` : ""}</div>`
        )
        .join("")}</div></div>`,
    });
  }

  blocks.push({ html: `<div class="blk" style="padding-bottom:0">${iconHeader(L.projectsShort, "projects")}</div>`, keepWithNext: true });
  for (const p of cv.projects) {
    blocks.push({
      html: `<div class="blk" style="padding-bottom:16px"><i class="dot"></i>
        <div class="pj-t">${esc(p.title)} <span>(${esc(p.period)})</span></div>
        <div class="pj-s"><b>${esc(L.technologies)}:</b> ${esc(p.stack.join(", "))}</div>
        <p class="para" lang="${cv.locale}">${esc(p.summary)}</p></div>`,
    });
  }

  if (cv.references.length) {
    blocks.push({
      html: `<div class="blk">${iconHeader(L.references, "references")}<div class="refs">${cv.references
        .flatMap((g) => g.people.map((p) => ({ group: g.group, ...p })))
        .map(
          (p) =>
            `<div class="ref"><div class="ref-g">${esc(p.group)}</div><b>${esc(p.name)}</b><a href="${esc(linkedinHref(p.linkedin))}">${esc(linkedinLabel(p.linkedin))}</a></div>`
        )
        .join("")}</div></div>`,
    });
  }
  return blocks;
}

/** Junta blocos "keepWithNext" ao seguinte e distribui por folhas pela altura medida. */
function paginate(heights: number[], blocks: Block[], capacity: number): number[][] {
  const groups: number[][] = [];
  let current: number[] = [];
  blocks.forEach((b, i) => {
    current.push(i);
    if (!b.keepWithNext) {
      groups.push(current);
      current = [];
    }
  });
  if (current.length) groups.push(current);

  const sheets: number[][] = [[]];
  let used = 0;
  for (const g of groups) {
    const h = g.reduce((sum, i) => sum + heights[i], 0);
    if (used + h > capacity && sheets[sheets.length - 1].length > 0) {
      sheets.push([]);
      used = 0;
    }
    sheets[sheets.length - 1].push(...g);
    used += h;
  }
  return sheets;
}

function buildSheetsHTML(doc: Document, cv: CVDoc): string {
  const side = sidebarBlocks(cv);
  const main = mainBlocks(cv);

  const measure = doc.createElement("div");
  measure.className = "sheet measure";
  measure.innerHTML = `<aside class="sidebar"></aside><main class="content"></main>`;
  doc.body.appendChild(measure);
  const sideCol = measure.querySelector(".sidebar") as HTMLElement;
  const mainCol = measure.querySelector(".content") as HTMLElement;
  const heightOf = (col: HTMLElement, html: string) => {
    const wrap = doc.createElement("div");
    wrap.innerHTML = html;
    const el = wrap.firstElementChild as HTMLElement;
    col.appendChild(el);
    const h = el.getBoundingClientRect().height;
    col.removeChild(el);
    return h;
  };
  const sideH = side.map((b) => heightOf(sideCol, b.html));
  const mainH = main.map((b) => heightOf(mainCol, b.html));
  doc.body.removeChild(measure);

  const capacity = SHEET_H - BAR_TOP - BAR_BOTTOM - PAD_Y * 2 - 2;
  const sideSheets = paginate(sideH, side, capacity);
  const mainSheets = paginate(mainH, main, capacity);
  const total = Math.max(sideSheets.length, mainSheets.length);

  let out = "";
  for (let s = 0; s < total; s++) {
    out += `<section class="sheet"><div class="bar-top"></div><div class="bar-bottom"></div>
      <aside class="sidebar">${(sideSheets[s] ?? []).map((i) => side[i].html).join("")}</aside>
      <main class="content"><div class="tl-line"></div>${(mainSheets[s] ?? []).map((i) => main[i].html).join("")}</main></section>`;
  }
  return out;
}

function waitForImages(doc: Document): Promise<void> {
  const pending = Array.from(doc.images ?? [])
    .filter((img) => !img.complete)
    .map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
    );
  return Promise.all(pending).then(() => undefined);
}

type LinkRect = { href: string; x: number; y: number; w: number; h: number };
type WordRect = { text: string; x: number; y: number; w: number; h: number };

function collectLinks(root: Element): LinkRect[] {
  const rootRect = root.getBoundingClientRect();
  const links: LinkRect[] = [];
  root.querySelectorAll("a[href]").forEach((el) => {
    const a = el as HTMLAnchorElement;
    if (!/^(https?:|mailto:|tel:)/.test(a.href)) return;
    const r = a.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    links.push({ href: a.href, x: r.left - rootRect.left, y: r.top - rootRect.top, w: r.width, h: r.height });
  });
  return links;
}

/** Palavras na ordem de leitura do ATS: lateral (nome, titulo, resumo) antes da coluna principal. */
function collectWords(doc: Document, root: Element): WordRect[] {
  const rootRect = root.getBoundingClientRect();
  const range = doc.createRange();
  const words: WordRect[] = [];
  const blocks = [root.querySelector("aside.sidebar"), root.querySelector("main.content")].filter(Boolean) as Element[];
  for (const block of blocks) {
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue ?? "";
      if (!node.parentElement || !text.trim()) continue;
      const re = /\S+/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (r.width < 0.5 || r.height < 0.5) continue;
        words.push({ text: m[0], x: r.left - rootRect.left, y: r.top - rootRect.top, w: r.width, h: r.height });
      }
    }
  }
  return words;
}

export async function downloadCompletePDF(cv: CVDoc, filename: string): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);

  const iframe = document.createElement("iframe");
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${SHEET_W}px;height:${SHEET_H}px;border:0`;
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error("No iframe document");
    doc.open();
    doc.write(
      `<!DOCTYPE html><html lang="${cv.locale}"><head><meta charset="UTF-8"><title>${esc(cv.name)}</title><style>${CSS}</style></head><body></body></html>`
    );
    doc.close();
    await (doc.fonts?.ready ?? Promise.resolve());
    await loadIcons();
    doc.body.innerHTML = buildSheetsHTML(doc, cv);
    await waitForImages(doc);
    await new Promise((r) => setTimeout(r, 150));

    const sheets = Array.from(doc.querySelectorAll(".sheet")) as HTMLElement[];
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    const k = 210 / SHEET_W;

    for (let i = 0; i < sheets.length; i++) {
      const sheet = sheets[i];
      const links = collectLinks(sheet);
      const words = collectWords(doc, sheet);
      const canvas = await html2canvas(sheet, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: SHEET_W,
      });
      if (i > 0) pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.88), "JPEG", 0, 0, 210, 297, undefined, "FAST");

      for (const l of links) pdf.link(l.x * k, l.y * k, l.w * k, l.h * k, { url: l.href });

      pdf.setFont("helvetica", "normal");
      for (const w of words) {
        const text = toPdfLatin1(w.text);
        if (!text) continue;
        const hMm = w.h * k;
        const wMm = w.w * k;
        pdf.setFontSize(Math.max(1, (hMm / 0.3528) * 0.8));
        const natural = pdf.getTextWidth(text);
        pdf.text(text, w.x * k, w.y * k + hMm * 0.8, {
          renderingMode: "invisible",
          horizontalScale: natural > 0 ? wMm / natural : 1,
        });
      }
    }

    pdf.setProperties({
      title: `${cv.name} - ${cv.title}`,
      author: cv.name,
      subject: cv.title,
      keywords: "SAP, ABAP, Fiori, SAPUI5, RAP, CDS, SAP BTP, S/4HANA, ECC, Clean Core",
    });
    pdf.save(filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`);
  } finally {
    document.body.removeChild(iframe);
  }
}
