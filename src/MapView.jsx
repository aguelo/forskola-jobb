import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const STOCKHOLM = [59.325, 18.03];

const toLatLng = ([lon, lat]) => [lat, lon];

function FlyToSelected({ point }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo(toLatLng(point.coordinates), Math.max(map.getZoom(), 14));
  }, [point, map]);
  return null;
}

function PickHome({ onPick }) {
  useMapEvents({ click: (e) => onPick([e.latlng.lng, e.latlng.lat]) });
  return null;
}

function markerStyle(point, isSelected) {
  if (isSelected) {
    return { radius: 10, color: "#ffffff", weight: 3, fillColor: "#e0793a", fillOpacity: 1 };
  }
  if (point.hiring) {
    return { radius: 7, color: "#ffffff", weight: 2, fillColor: "#2f7d5b", fillOpacity: 1 };
  }
  return { radius: 4, color: "#7d8b84", weight: 1, fillColor: "#a9b4ae", fillOpacity: 0.6 };
}

export default function MapView({
  points,
  selectedId,
  onSelect,
  home,
  pickingHome,
  onPickHome,
}) {
  const ordered = [...points].sort(
    (a, b) => a.hiring - b.hiring || (a.id === selectedId) - (b.id === selectedId),
  );
  const selected = points.find((p) => p.id === selectedId);

  return (
    <MapContainer
      center={STOCKHOLM}
      zoom={11}
      preferCanvas
      className={`map${pickingHome ? " picking" : ""}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {ordered.map((point) => {
        const { radius, ...pathOptions } = markerStyle(point, point.id === selectedId);
        return (
          <CircleMarker
            key={point.id}
            center={toLatLng(point.coordinates)}
            radius={radius}
            pathOptions={pathOptions}
            eventHandlers={{ click: () => onSelect(point.id) }}
          >
            <Tooltip>{point.label}</Tooltip>
          </CircleMarker>
        );
      })}
      {home && (
        <CircleMarker
          center={toLatLng(home)}
          radius={9}
          pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#1f2a24", fillOpacity: 1 }}
          interactive={false}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            Hem
          </Tooltip>
        </CircleMarker>
      )}
      {pickingHome && <PickHome onPick={onPickHome} />}
      <FlyToSelected point={selected} />
    </MapContainer>
  );
}
