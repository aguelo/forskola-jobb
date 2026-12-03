import { useEffect, useState } from "react";

const STORAGE_KEY = "home";

function parseLatLon(text) {
  const [lat, lon] = (text ?? "").split(",").map(Number);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lon, lat] : null;
}

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function useHome() {
  const [home, setHomeState] = useState(readStored);

  function setHome(coordinates) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(coordinates));
    setHomeState(coordinates);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const fromLink = parseLatLon(url.searchParams.get("home"));
    if (!url.searchParams.has("home")) return;
    if (fromLink) setHome(fromLink);
    url.searchParams.delete("home");
    window.history.replaceState(null, "", url);
  }, []);

  return [home, setHome];
}
