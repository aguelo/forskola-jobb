import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import proj4 from "proj4";

const SCB_ZIP =
  "https://www.scb.se/contentassets/51c8cfbe88a94a36927ad34618e636b9/forskolor_2025_sweref2.zip";
const STOCKHOLM_STAD = "0180";
const MUNICIPAL_OWNER = "STOCKHOLMS KOMMUN";

proj4.defs(
  "EPSG:3006",
  "+proj=utm +zone=33 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
);

function pointFromGpkg(blob) {
  const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  const x = view.getFloat64(blob.byteLength - 16, true);
  const y = view.getFloat64(blob.byteLength - 8, true);
  return proj4("EPSG:3006", "WGS84", [x, y]);
}

function placeName(row) {
  const firm = row["Firmabenämning"]?.trim();
  return firm && firm !== "FÖRSKOLA" ? firm : row["Företagsnamn"];
}

const dir = await mkdtemp(join(tmpdir(), "scb-forskolor-"));
try {
  const res = await fetch(SCB_ZIP);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${SCB_ZIP}`);
  const zipPath = join(dir, "forskolor.zip");
  await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
  execFileSync("unzip", ["-q", "-o", zipPath, "-d", dir]);
  const gpkg = (await readdir(dir)).find((f) => f.endsWith(".gpkg"));

  const db = new DatabaseSync(join(dir, gpkg), { readOnly: true });
  const table = db
    .prepare("select table_name from gpkg_contents where data_type = 'features'")
    .get().table_name;
  const rows = db
    .prepare(`select * from "${table}" where Kommun = ?`)
    .all(STOCKHOLM_STAD);
  db.close();

  const places = rows.map((row) => ({
    id: String(row.fid),
    name: placeName(row),
    owner: row["Företagsnamn"],
    isMunicipal: row["Företagsnamn"] === MUNICIPAL_OWNER,
    streetAddress: row["Besöksadress"] || null,
    postcode: row["Postnummer"] || null,
    city: row["Besöksort"] || null,
    coordinates: pointFromGpkg(row.geom),
  }));

  const out = new URL("../data/places.json", import.meta.url);
  await writeFile(
    out,
    JSON.stringify({ fetchedAt: new Date().toISOString(), places }, null, 2),
  );
  console.log(`Saved ${places.length} förskolor to data/places.json`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
