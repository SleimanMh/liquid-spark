"use client";

import dynamic from "next/dynamic";
import { logOut } from "@/app/login/actions";
import { useBoat } from "@/hooks/use-boat";
import { describeLink, type Reading } from "@/lib/boat";
import { BatteryCard } from "./battery-card";
import { CommandBar } from "./command-bar";
import styles from "./dashboard.module.css";

// The map library only works in a browser, so the server leaves its place empty.
const BoatMap = dynamic(() => import("./boat-map"), { ssr: false, loading: () => <div className={styles.mapSpace} /> });

type Props = { device: { id: string; name: string }; initialTrack: Reading[]; loadedAt: number };

export function Dashboard({ device, initialTrack, loadedAt }: Props) {
  const { track, last, command, send, now, phoneOnline } = useBoat(device.id, initialTrack, loadedAt);
  const link = describeLink(last, now, phoneOnline);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>{device.name}</h1>
          <p className={styles.link} data-state={link.state}>
            <span className={styles.dot} />
            {link.text}
          </p>
        </div>
        <form action={logOut}>
          <button className="text-button">Log out</button>
        </form>
      </header>
      <BatteryCard last={last} />
      <section className={styles.map} aria-label="Boat location">
        <BoatMap track={track} live={link.state === "live"} />
        <p className={styles.position}>
          <span>{last ? `${last.lat.toFixed(5)}, ${last.lng.toFixed(5)}` : "No position yet"}</span>
          <span>{last?.speed != null && `${last.speed.toFixed(1)} m/s`}</span>
        </p>
      </section>
      <CommandBar last={last} command={command} now={now} send={send} />
    </main>
  );
}
