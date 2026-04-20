import { MapContainer, TileLayer, Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const truckIcon = new L.DivIcon({
  html: `
    <div style="
      font-size: 28px;
      line-height: 28px;
      transform: translate(-2px, -2px);
    ">
      🚚
    </div>
  `,
  className: "",
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const startIcon = new L.DivIcon({
  html: `
    <div style="
      width: 14px;
      height: 14px;
      background: #22c55e;
      border: 2px solid white;
      border-radius: 999px;
      box-shadow: 0 0 8px rgba(34,197,94,0.8);
    "></div>
  `,
  className: "",
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const endIcon = new L.DivIcon({
  html: `
    <div style="
      width: 14px;
      height: 14px;
      background: #ef4444;
      border: 2px solid white;
      border-radius: 999px;
      box-shadow: 0 0 8px rgba(239,68,68,0.8);
    "></div>
  `,
  className: "",
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function MapView({ setDashboardData }) {
  const route = [
    [28.6139, 77.209],   // Delhi
    [29.3909, 76.9635],
    [30.3752, 76.7821],
    [30.7333, 76.7794],
    [31.1471, 75.3412],
    [31.634, 74.8723],   // Amritsar
  ];

  const truckPosition = route[2];

  return (
    <div style={{ height: "400px", width: "100%", borderRadius: "16px", overflow: "hidden" }}>
      <MapContainer
        center={[30.5, 76]}
        zoom={6}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <Polyline positions={route} pathOptions={{ color: "blue", weight: 5 }} />

        <Marker position={route[0]} icon={startIcon}>
          <Popup>Start: Delhi</Popup>
        </Marker>

        <Marker position={route[route.length - 1]} icon={endIcon}>
          <Popup>Destination: Amritsar</Popup>
        </Marker>

        <Marker position={truckPosition} icon={truckIcon}>
          <Popup>Truck is here</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default MapView;