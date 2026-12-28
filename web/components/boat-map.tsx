"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { turnTo, type Reading } from "@/lib/boat";
import styles from "./boat-map.module.css";

const LAKE_QARAOUN: L.LatLngTuple = [33.5692, 35.6942]; // shown until the first reading
const boatIcon = (heading: number) =>
  `<svg style="rotate: ${heading}deg" viewBox="0 0 44 44"><path d="M22 5c6 6 9 13 9 20v11l-9-4-9 4V25c0-7 3-14 9-20z"/></svg>`;

type Parts = { map: L.Map; line: L.Polyline; marker?: L.Marker; heading: number };

export default function BoatMap({ track, live }: { track: Reading[]; live: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const parts = useRef<Parts | null>(null);
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    const map = L.map(box.current!, { zoomControl: false }).setView(LAKE_QARAOUN, 17);
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const line = L.polyline([], { color: "#0c7a6d", weight: 3, opacity: 0.65 }).addTo(map);
    map.on("dragstart", () => setFollowing(false));
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(box.current!);
    parts.current = { map, line, heading: 0 };
    return () => {
      observer.disconnect();
      map.remove();
      parts.current = null;
    };
  }, []);

  useEffect(() => {
    const now = track.at(-1);
    const current = parts.current;
    if (!now || !current) return;
    const { map, line } = current;
    const here: L.LatLngTuple = [now.lat, now.lng];

    line.setLatLngs(track.map((point) => [point.lat, point.lng]));
    if (!current.marker) {
      current.heading = now.heading ?? 0;
      const icon = L.divIcon({ className: styles.boat, iconSize: [44, 44], html: boatIcon(current.heading) });
      current.marker = L.marker(here, { icon, keyboard: false, interactive: false }).addTo(map);
      map.setView(here, 18, { animate: false });
    } else {
      current.marker.setLatLng(here);
      current.heading = turnTo(current.heading, now.heading ?? 0);
      // Move the map only when the boat nears the edge, so it stays easy to look at.
      if (following && !map.getBounds().pad(-0.3).contains(here)) map.panTo(here);
    }
    const element = current.marker.getElement();
    if (element) {
      element.dataset.state = !live ? "lost" : now.mode === "STOPPED" ? "stopped" : "moving";
      (element.firstElementChild as SVGElement).style.rotate = `${current.heading}deg`;
    }
  }, [track, live, following]);

  function follow() {
    const now = track.at(-1);
    if (now) parts.current?.map.panTo([now.lat, now.lng]);
    setFollowing(true);
  }

  return (
    <>
      <div ref={box} className={styles.map} />
      {!following && (
        <button className={styles.follow} onClick={follow}>
          Center on boat
        </button>
      )}
    </>
  );
}
