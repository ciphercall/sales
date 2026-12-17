import { TileLayer } from "react-leaflet";

export default function DetailedMapLayer() {
  return (
    <TileLayer
      maxZoom={19}
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}
