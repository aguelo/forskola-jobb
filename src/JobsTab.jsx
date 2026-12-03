import Card from "./Card.jsx";
import { formatDate, formatKm, placeForJob } from "./data.js";

function JobCard({ job, isSelected, onSelect }) {
  const place = placeForJob(job);
  return (
    <Card isSelected={isSelected} onSelect={onSelect}>
      <div className="card-top">
        <span className="badge">{job.role}</span>
        {job.distance != null && <span className="distance">{formatKm(job.distance)}</span>}
      </div>
      <a className="card-title" href={job.url} target="_blank" rel="noreferrer">
        {job.headline}
      </a>
      <div className="muted">
        {job.workplace ?? job.employer}
        {job.streetAddress && ` · ${job.streetAddress}`}
      </div>
      {place && <div className="place-link">Förskola: {place.name}</div>}
      <div className="muted small">
        {[job.employmentType, job.deadline && `Sök senast ${formatDate(job.deadline)}`]
          .filter(Boolean)
          .join(" · ")}
      </div>
    </Card>
  );
}

export default function JobsTab({ jobs, selectedId, onSelect }) {
  const direct = jobs.filter((job) => !job.isAgency);
  const agencies = jobs.filter((job) => job.isAgency);

  return (
    <>
      <h2>Förskolor som söker ({direct.length})</h2>
      <ul className="cards">
        {direct.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            isSelected={job.id === selectedId}
            onSelect={() => onSelect(job.id)}
          />
        ))}
      </ul>

      {agencies.length > 0 && (
        <>
          <h2>Bemanningsföretag ({agencies.length})</h2>
          <ul className="cards">
            {agencies.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isSelected={job.id === selectedId}
                onSelect={() => onSelect(job.id)}
              />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
