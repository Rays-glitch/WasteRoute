import { Fragment, useEffect } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./WasteReportsMap.css";

function reportIcon(number) {
  return L.divIcon({
    className: "wr-waste-report-marker",
    html: `<span class="wr-waste-report-marker-pulse"></span><span class="wr-waste-report-marker-core"><i class="fa-solid fa-recycle"></i><b>${String(number).padStart(2, "0")}</b></span>`,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -23],
  });
}

function FitReports({ reports }) {
  const map = useMap();
  useEffect(() => {
    if (!reports.length) return;
    if (reports.length === 1) {
      map.setView([Number(reports[0].latitude), Number(reports[0].longitude)], 16, { animate: true });
      return;
    }
    const bounds = reports.map((report) => [Number(report.latitude), Number(report.longitude)]);
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 16, animate: true });
  }, [map, reports]);
  return null;
}

export default function WasteReportsMap({ reports }) {
  const barangayCount = new Set(reports.map((report) => report.barangay).filter(Boolean)).size;
  const totalWaste = reports.reduce((total, report) => total + Number(report.quantity_kg || 0), 0);
  const center = reports.length
    ? [Number(reports[0].latitude), Number(reports[0].longitude)]
    : [12.58, 121.5];

  return (
    <div className="wr-waste-map-game-shell">
      <div className="wr-waste-map-game-header">
        <span className="wr-waste-map-mission-icon"><i className="fa-solid fa-map-location-dot" /></span>
        <div><small>ACTIVE CLEANUP QUEST</small><b>Community hotspot map</b></div>
        <span className="wr-waste-map-live"><i /> LIVE</span>
      </div>
      <div className="wr-waste-map-stats">
        <div><i className="fa-solid fa-location-dot" /><b>{reports.length}</b><small>hotspots</small></div>
        <div><i className="fa-solid fa-map" /><b>{barangayCount}</b><small>barangays</small></div>
        <div><i className="fa-solid fa-weight-hanging" /><b>{totalWaste.toLocaleString("en-PH", { maximumFractionDigits: 1 })}</b><small>kg reported</small></div>
      </div>
      <div className="wr-waste-map-canvas">
        <div className="wr-waste-map-hud"><span><i className="fa-solid fa-crosshairs" /> FIELD MAP</span><small>Tap a numbered pin for its mission</small></div>
        <MapContainer center={center} zoom={13} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitReports reports={reports} />
          {reports.map((report, index) => {
            const position = [Number(report.latitude), Number(report.longitude)];
            const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${position[0]},${position[1]}`)}`;
            return <Fragment key={report.id}>
              <CircleMarker center={position} radius={31} pathOptions={{ className: "wr-waste-report-radius", color: "#ffbd45", weight: 2, fillColor: "#ff7b32", fillOpacity: 0.14 }} />
              <Marker position={position} icon={reportIcon(index + 1)}>
                <Popup>
                  <div className="wr-report-map-popup">
                    <b><i className="fa-solid fa-flag-checkered" /> Cleanup mission #{String(index + 1).padStart(2, "0")}</b>
                    <span>{report.waste_type} · {Number(report.quantity_kg || 0).toLocaleString()} kg</span>
                    <small>{report.barangay || "Barangay not set"} · {report.household_name || "Household"}</small>
                    {report.description && <p>{report.description}</p>}
                    <a href={directionsUrl} target="_blank" rel="noreferrer"><i className="fa-solid fa-diamond-turn-right" /> Navigate to hotspot</a>
                  </div>
                </Popup>
              </Marker>
            </Fragment>;
          })}
        </MapContainer>
        <div className="wr-waste-map-legend"><span><i /> Reported hotspot</span><span><i className="fa-solid fa-hand-pointer" /> Tap pin for details</span></div>
      </div>
    </div>
  );
}
