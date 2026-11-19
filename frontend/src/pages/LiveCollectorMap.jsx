import { lazy, Suspense } from "react";
import "./LiveCollectorMap.css";

const LeafletMap = lazy(() => import("./LeafletMap"));

export default function LiveCollectorMap({ location, label = "Live collector location" }) {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const position = [latitude, longitude];
  const updatedAt = new Date(location.last_updated_at);
  const timeLabel = Number.isNaN(updatedAt.getTime()) ? "time unavailable" : updatedAt.toLocaleTimeString();

  return (
    <div className="wr-live-map" aria-label={label}>
      <Suspense fallback={<div className="wr-map-loading">Loading live map…</div>}>
        <LeafletMap position={position} label={label} />
      </Suspense>
      <p><i className="fa-solid fa-location-dot" /> Live location · {timeLabel}</p>
    </div>
  );
}
