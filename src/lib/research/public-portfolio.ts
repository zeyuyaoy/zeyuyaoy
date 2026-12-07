import type { ProjectArtifact, ProjectRecord } from "./models";

const conferenceSources = [
  [
    "ACM BCB 2025",
    "Conference Programme",
    "https://acm-bcb.org/2025/downloads/ACM_BCB_2025_Program.pdf",
  ],
  [
    "ISMB/ECCB 2025",
    "Abstract Book",
    "https://www.iscb.org/documents/documents/document.AbstractsBook.ISMBECCB.2025.pdf#page=929",
  ],
  [
    "IEEE BHI 2024",
    "Conference Programme",
    "https://confcats-event-sessions.s3.us-east-1.amazonaws.com/bhi24/uploads/BHI_2024_Program_v15.pdf#page=48",
  ],
  [
    "ICIBM 2024",
    "Conference Programme",
    "https://icibm2024.iaibm.org/Schedule_files/ICIBM2024%20Program_Final.pdf#page=13",
  ],
  [
    "GIW / ISCB-Asia 2023",
    "Conference Programme",
    "https://static.wixstatic.com/ugd/8c072a_321da3e2c2b04848be9bef6a002c6d51.pdf#page=2",
  ],
].map(([venue, label, url]): ProjectArtifact => ({
  type: "file",
  title: `${venue} ${label}`,
  url,
  venue: null,
  date: null,
  featured: false,
}));

// Match this work even if a cached or re-imported record uses another URL.
const preprintReference =
  /(?:2024\.06\.25\.599250|detecting data embedding spatial patterns and identifying biomarkers with biorsp|biorsp:\s*a method for characterizing enrichment patterns in single-cell embeddings)/i;

export function isBioRSPPreprint(slug: string, target = "", title = "") {
  return (
    slug === "orcid-162573947" || preprintReference.test(target) || preprintReference.test(title)
  );
}

export function publicResearchProject(project: ProjectRecord): ProjectRecord | null {
  const { slug, target, metadata } = project;
  if (isBioRSPPreprint(slug, target, metadata.title)) {
    return null;
  }

  const artifacts = metadata.artifacts.filter(
    ({ url, title }) => !preprintReference.test(url ?? "") && !preprintReference.test(title),
  );
  if (slug === "biorsp-abstracts") {
    const existingUrls = new Set(artifacts.map(({ url }) => url));
    artifacts.push(...conferenceSources.filter(({ url }) => !existingUrls.has(url)));
  }

  return { ...project, metadata: { ...metadata, artifacts } };
}

export function publicResearchProjects(projects: ProjectRecord[]) {
  return projects.flatMap((project) => publicResearchProject(project) ?? []);
}
