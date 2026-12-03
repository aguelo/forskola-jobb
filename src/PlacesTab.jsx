import Card from "./Card.jsx";
import { formatKm } from "./data.js";

export default function PlacesTab({ places, selectedId, onSelect }) {
  return (
    <>
      <h2>Förskolor ({places.length})</h2>
      <ul className="cards">
        {places.map((place) => (
          <Card
            key={place.id}
            isSelected={place.id === selectedId}
            onSelect={() => onSelect(place.id)}
          >
            <div className="card-top">
              <span className={`badge${place.isMunicipal ? " neutral" : " outline"}`}>
                {place.isMunicipal ? "Kommunal" : "Fristående"}
              </span>
              {place.jobs.length > 0 && (
                <span className="badge hiring">Söker personal · {place.jobs.length}</span>
              )}
              {place.distance != null && (
                <span className="distance">{formatKm(place.distance)}</span>
              )}
            </div>
            <div className="card-title">{place.name}</div>
            <div className="muted">
              {place.streetAddress}, {place.postcode} {place.city}
            </div>
            {!place.isMunicipal && place.owner !== place.name && (
              <div className="muted small">{place.owner}</div>
            )}
            {place.jobs.length > 0 && (
              <ul className="job-links">
                {place.jobs.map((job) => (
                  <li key={job.id}>
                    <a href={job.url} target="_blank" rel="noreferrer">
                      {job.headline}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </ul>
    </>
  );
}
