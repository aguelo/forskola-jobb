import { writeFile } from "node:fs/promises";

const API = "https://jobsearch.api.jobtechdev.se/search";
const STOCKHOLM_STAD = "AvNB_uwa_6n6";
const QUERIES = ["förskola", "förskollärare", "barnskötare"];
const PAGE_SIZE = 100;
const FORSKOLA_ROLES = new Set(["Barnskötare", "Förskollärare", "Förskolerektor"]);
const NANNY = /nanny|nannies|barnvakt|barnflicka/i;
const AGENCIES = new Set(["People Productions Sweden AB", "Tellusgruppen AB"]);

function isForskolaJob(job) {
  if (NANNY.test(`${job.headline} ${job.employer} ${job.workplace} ${job.role}`)) {
    return false;
  }
  return FORSKOLA_ROLES.has(job.role) || /förskol/i.test(job.headline);
}

async function search(q, offset) {
  const params = new URLSearchParams({
    q,
    municipality: STOCKHOLM_STAD,
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });
  const res = await fetch(`${API}?${params}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for q=${q}`);
  return res.json();
}

async function fetchAll(q) {
  const hits = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await search(q, offset);
    hits.push(...page.hits);
    if (hits.length >= page.total.value || page.hits.length === 0) return hits;
  }
}

function toJob(hit) {
  const address = hit.workplace_address ?? {};
  return {
    id: hit.id,
    url: hit.webpage_url,
    headline: hit.headline,
    role: hit.occupation?.label ?? null,
    isAgency: AGENCIES.has(hit.employer?.name),
    employer: hit.employer?.name ?? null,
    workplace: hit.employer?.workplace ?? null,
    orgNumber: hit.employer?.organization_number ?? null,
    streetAddress: address.street_address ?? null,
    postcode: address.postcode ?? null,
    coordinates: address.coordinates?.[0] != null ? address.coordinates : null,
    employmentType: hit.employment_type?.label ?? null,
    published: hit.publication_date,
    deadline: hit.application_deadline,
  };
}

const byId = new Map();
for (const q of QUERIES) {
  const hits = await fetchAll(q);
  console.log(`"${q}": ${hits.length} ads`);
  for (const hit of hits) byId.set(hit.id, toJob(hit));
}

const jobs = [...byId.values()].filter(isForskolaJob).sort((a, b) =>
  b.published.localeCompare(a.published),
);
const out = new URL("../data/jobs.json", import.meta.url);
await writeFile(
  out,
  JSON.stringify({ fetchedAt: new Date().toISOString(), jobs }, null, 2),
);
console.log(`Saved ${jobs.length} unique ads to data/jobs.json`);
