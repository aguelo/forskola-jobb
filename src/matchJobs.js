const GENERIC_WORDS = new Set([
  "förskola", "förskolan", "förskolor", "förskolorna", "förskolors", "enhet",
  "kontor", "huvudkontor", "ab", "aktiebolag", "aktiebolaget", "ek", "för",
  "fören", "förening", "föreningen", "ekonomisk", "ekonomiska", "eko",
  "föräldrakooperativet", "föräldraföreningen", "personalkooperativet",
  "kooperativet", "stockholm", "stockholms", "i", "och", "på", "the", "of",
  "pysslingen", "montessoriförskolan", "montessori", "stiftelsen", "kommun",
  "skola", "skolan", "grundskola", "familjedaghem", "nya", "lilla", "stora",
  "norra", "södra", "östra", "västra", "svenska", "engelska", "franska",
  "internationell", "internationella", "kök", "education", "school", "sverige",
  "utbildning", "stadsdelsförvaltning", "stadsdelsförvaltningen", "personal",
  "kooperativa",
]);
const DISTRICT_WORDS = new Set([
  "södermalm", "kungsholmen", "kungsholmens", "östermalm", "norrmalm",
  "vasastan", "älvsjö", "hägersten", "skarpnäck", "farsta", "bromma", "kista",
  "rinkeby", "spånga", "tensta", "vällingby", "hässelby", "skärholmen",
  "enskede", "årsta", "vantör", "liljeholmen", "bromsten", "östberga",
]);
const SAME_EMPLOYER_RADIUS_M = 200;

function words(text) {
  return (text ?? "")
    .toLowerCase()
    .split(/[^a-zåäöéü0-9]+/)
    .filter(Boolean);
}

function distinctiveWords(name) {
  return words(name).filter((w) => w.length >= 4 && !GENERIC_WORDS.has(w));
}

export function distanceM([lon1, lat1], [lon2, lat2]) {
  const dx = (lon1 - lon2) * Math.cos((59.3 * Math.PI) / 180) * 111320;
  const dy = (lat1 - lat2) * 110574;
  return Math.hypot(dx, dy);
}

function nearest(places, coordinates) {
  return places.reduce((a, b) =>
    distanceM(a.coordinates, coordinates) <= distanceM(b.coordinates, coordinates)
      ? a
      : b,
  );
}

function sameEmployerNearby(job, places) {
  if (!job.coordinates) return null;
  const employerWords = new Set(distinctiveWords(`${job.employer} ${job.workplace}`));
  const nearby = places.filter(
    (place) =>
      distanceM(place.coordinates, job.coordinates) <= SAME_EMPLOYER_RADIUS_M &&
      distinctiveWords(place.owner).some(
        (w) => !DISTRICT_WORDS.has(w) && employerWords.has(w),
      ),
  );
  return nearby.length > 0 ? nearest(nearby, job.coordinates) : null;
}

export function matchJobsToPlaces(jobs, places) {
  const candidates = places
    .map((place) => ({ place, words: distinctiveWords(place.name) }))
    .filter((c) => c.words.some((w) => !DISTRICT_WORDS.has(w)));

  const placeIdByJobId = new Map();
  for (const job of jobs) {
    if (job.isAgency) continue;
    const jobWords = new Set(words(`${job.headline} ${job.workplace}`));
    const matches = candidates
      .filter((c) => c.words.every((w) => jobWords.has(w)))
      .map((c) => c.place);

    const best =
      matches.length > 0
        ? job.coordinates
          ? nearest(matches, job.coordinates)
          : matches.length === 1
            ? matches[0]
            : null
        : sameEmployerNearby(job, places);
    if (best) placeIdByJobId.set(job.id, best.id);
  }
  return placeIdByJobId;
}
