import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { border, center, inside, type Point } from "./geo";
import { X } from "lucide-react";
export default function Choose({
  saved,
  done,
  close,
}: {
  saved: Point | null;
  done: (p: Point | null) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    area = useRef<HTMLDivElement>(null);
  const [point, set] = useState<Point>(saved || center);
  const mark = useRef<L.CircleMarker | null>(null);
  useEffect(() => {
    dialog.current!.showModal();
    const map = L.map(area.current!, {
      maxZoom: 14,
      minZoom: 9,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const shape = L.polygon(
      border.map(([x, y]) => [y, x]),
      { color: "#167454", weight: 2, fillOpacity: 0.09 },
    ).addTo(map);
    map.fitBounds(shape.getBounds());
    mark.current = L.circleMarker(point, {
      color: "white",
      radius: 9,
      fillColor: "#155643",
      fillOpacity: 1,
      interactive: false,
    }).addTo(map);
    map.on("click", (e) => set([e.latlng.lat, e.latlng.lng]));
    map.on("keypress", (e) => {
      if (e.originalEvent.key === "Enter") {
        const c = map.getCenter();
        set([c.lat, c.lng]);
      }
    });
    return () => {
      map.remove();
    };
  }, []);
  useEffect(() => {
    mark.current?.setLatLng(point);
  }, [point]);
  return (
    <dialog ref={dialog} onCancel={close}>
      <div className="line">
        <h2>Escolher no mapa</h2>
        <button aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </div>
      <p>
        Toque dentro de Passo Fundo ou mova o mapa com as setas e pressione
        Enter para usar o centro.
      </p>
      <div ref={area} className="map" aria-label="Mapa de Passo Fundo" />
      <p role="status">
        {inside(point)
          ? "O ponto fica neste navegador. A previsão usa uma referência próxima."
          : "Selecione um ponto dentro do município."}
      </p>
      <div className="line">
        {saved && <button onClick={() => done(null)}>Apagar local</button>}
        <button
          className="primary"
          disabled={!inside(point)}
          onClick={() => done(point)}
        >
          Salvar neste dispositivo
        </button>
      </div>
    </dialog>
  );
}
