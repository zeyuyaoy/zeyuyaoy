import { after, NextResponse } from "next/server";
import { compareProjectSummaries, toProjectSummary } from "@/lib/research/archive";
import { getPhotoSet } from "@/lib/research/conferenceSlides";
import { getDirectorySnapshot } from "@/lib/research/directory";
import { toPublicProject } from "@/lib/research/models";
import { getOrcidWorks } from "@/lib/research/orcid";
import type { ResearchPresentation } from "@/lib/research/presentation";
import { publicResearchProjects } from "@/lib/research/public-portfolio";
import { getRedisUrl } from "@/lib/research/redis";

export const dynamic = "force-dynamic";
export async function GET() {
  const empty = (availability: ResearchPresentation["availability"], status = 200) =>
    NextResponse.json(
      { availability, projects: [], collections: [] } satisfies ResearchPresentation,
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (!getRedisUrl()) {
    return empty("unconfigured");
  }
  try {
    const snapshot = await getDirectorySnapshot();
    const projects = publicResearchProjects(snapshot.projects);
    const publicSlugs = new Set(projects.map(({ slug }) => slug));
    const payload: ResearchPresentation = {
      availability: "ready",
      projects: projects.map((record) => {
        const detail = toPublicProject(record);
        return {
          summary: toProjectSummary(record),
          detail,
          photoSet: getPhotoSet(detail.photoSetId || detail.slug),
        };
      }),
      collections: snapshot.collections.map((collection) => ({
        ...collection,
        projects: collection.projects.filter((slug) => publicSlugs.has(slug)),
        photoSet: getPhotoSet(collection.id),
      })),
    };
    payload.projects.sort((a, b) => compareProjectSummaries(a.summary, b.summary, "newest"));
    const orcid = process.env.ORCID_ID;
    if (orcid) {
      after(async () => {
        await getOrcidWorks(orcid);
      });
    }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return empty("unavailable", 503);
  }
}
