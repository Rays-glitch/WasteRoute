import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function FollowLocation({ position }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, Math.max(map.getZoom(), 15), { animate: true });
  }, [map, position]);

  return null;
}

export default function LeafletMap({ position, label }) {
  return (
    <MapContainer center={position} zoom={15} scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FollowLocation position={position} />
      <CircleMarker
        center={position}
        radius={18}
        pathOptions={{ className: "wr-live-marker-pulse", color: "#159447", weight: 1, fillColor: "#159447", fillOpacity: 0.35 }}
      />
      <CircleMarker center={position} radius={7} pathOptions={{ color: "#fff", weight: 3, fillColor: "#159447", fillOpacity: 1 }}>
        <Popup>{label}</Popup>
      </CircleMarker>
    </MapContainer>
  );
}
