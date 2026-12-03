import { jobs } from "../data/jobs.json";
import { places } from "../data/places.json";
import { matchJobsToPlaces } from "./matchJobs.js";

const placeIdByJobId = matchJobsToPlaces(jobs, places);

const jobsByPlaceId = new Map();
for (const job of jobs) {
  const placeId = placeIdByJobId.get(job.id);
  if (!placeId) continue;
  jobsByPlaceId.set(placeId, [...(jobsByPlaceId.get(placeId) ?? []), job]);
}

const LOWERCASE_WORDS = new Set(["och", "i", "på", "för", "vid"]);

function softenCaps(text) {
  if (!text || text !== text.toUpperCase()) return text;
  return text
    .toLowerCase()
    .replace(/[\p{L}\d]+/gu, (word, offset) => {
      if (word === "ab") return "AB";
      if (offset > 0 && LOWERCASE_WORDS.has(word)) return word;
      return word[0].toUpperCase() + word.slice(1);
    });
}

const displayPlaces = places.map((place) => ({
  ...place,
  name: softenCaps(place.name),
  owner: softenCaps(place.owner),
  streetAddress: softenCaps(place.streetAddress),
  city: softenCaps(place.city),
}));

const placeById = new Map(displayPlaces.map((place) => [place.id, place]));

export { jobs };

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const placesWithJobs = displayPlaces
  .map((place) => ({ ...place, jobs: jobsByPlaceId.get(place.id) ?? [] }))
  .sort(
    (a, b) =>
      b.jobs.length - a.jobs.length || a.name.localeCompare(b.name, "sv"),
  );

export function placeForJob(job) {
  return placeById.get(placeIdByJobId.get(job.id));
}

export function jobCoordinates(job) {
  return placeForJob(job)?.coordinates ?? job.coordinates;
}

export function formatKm(meters) {
  return `${(meters / 1000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} km`;
}
