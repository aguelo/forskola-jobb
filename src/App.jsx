import { useState } from "react";
import { jobCoordinates, jobs, placesWithJobs } from "./data.js";
import { distanceM } from "./matchJobs.js";
import JobsTab from "./JobsTab.jsx";
import MapView from "./MapView.jsx";
import PlacesTab from "./PlacesTab.jsx";
import { useHome } from "./useHome.js";

const roles = [...new Set(jobs.map((job) => job.role))].sort();
const hiringCount = placesWithJobs.filter((place) => place.jobs.length > 0).length;

export default function App() {
  const [tab, setTab] = useState("jobs");
  const [role, setRole] = useState("");
  const [ownership, setOwnership] = useState("");
  const [onlyHiring, setOnlyHiring] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [home, setHome] = useHome();
  const [pickingHome, setPickingHome] = useState(false);
  const [sortByDistance, setSortByDistance] = useState(true);

  const distanceTo = (coordinates) =>
    home && coordinates ? distanceM(home, coordinates) : null;
  const nearestFirst = (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity);
  const byDistance = home && sortByDistance;

  const shownJobs = jobs
    .filter((job) => !role || job.role === role)
    .map((job) => ({ ...job, distance: distanceTo(jobCoordinates(job)) }));
  if (byDistance) shownJobs.sort(nearestFirst);

  const shownPlaces = placesWithJobs
    .filter(
      (place) =>
        (!ownership || place.isMunicipal === (ownership === "municipal")) &&
        (!onlyHiring || place.jobs.length > 0),
    )
    .map((place) => ({ ...place, distance: distanceTo(place.coordinates) }));
  if (byDistance) {
    shownPlaces.sort((a, b) => (b.jobs.length > 0) - (a.jobs.length > 0) || nearestFirst(a, b));
  }

  const points =
    tab === "jobs"
      ? shownJobs
          .map((job) => ({
            id: job.id,
            coordinates: jobCoordinates(job),
            label: job.headline,
            hiring: true,
          }))
          .filter((point) => point.coordinates)
      : shownPlaces.map((place) => ({
          id: place.id,
          coordinates: place.coordinates,
          label: place.name,
          hiring: place.jobs.length > 0,
        }));

  function switchTab(next) {
    setTab(next);
    setSelectedId(null);
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Förskolejobb i Stockholm</h1>
          <p className="subtitle">
            {jobs.length} lediga jobb · {hiringCount} förskolor söker personal ·{" "}
            {placesWithJobs.length} förskolor totalt
          </p>
        </div>
        <nav className="tabs">
          <button className={tab === "jobs" ? "active" : ""} onClick={() => switchTab("jobs")}>
            Lediga jobb
          </button>
          <button className={tab === "places" ? "active" : ""} onClick={() => switchTab("places")}>
            Förskolor
          </button>
        </nav>
      </header>

      <div className="filters">
        {tab === "jobs" ? (
          <label>
            Roll
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="">Alla roller</option>
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label>
              Huvudman
              <select value={ownership} onChange={(e) => setOwnership(e.target.value)}>
                <option value="">Alla</option>
                <option value="municipal">Kommunal</option>
                <option value="private">Fristående</option>
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={onlyHiring}
                onChange={(e) => setOnlyHiring(e.target.checked)}
              />
              Bara de som söker personal
            </label>
          </>
        )}
        {home && (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={sortByDistance}
              onChange={(e) => setSortByDistance(e.target.checked)}
            />
            Närmast hem först
          </label>
        )}
        <button
          className={`home-button${pickingHome ? " active" : ""}`}
          onClick={() => setPickingHome(!pickingHome)}
        >
          {pickingHome ? "Klicka på kartan där du bor…" : home ? "Ändra hem" : "Sätt hem på kartan"}
        </button>
      </div>

      <main className="content">
        <div className="list">
          {tab === "jobs" ? (
            <JobsTab jobs={shownJobs} selectedId={selectedId} onSelect={setSelectedId} />
          ) : (
            <PlacesTab places={shownPlaces} selectedId={selectedId} onSelect={setSelectedId} />
          )}
        </div>
        <MapView
          points={points}
          selectedId={selectedId}
          onSelect={setSelectedId}
          home={home}
          pickingHome={pickingHome}
          onPickHome={(coordinates) => {
            setHome(coordinates);
            setPickingHome(false);
          }}
        />
      </main>
    </div>
  );
}
