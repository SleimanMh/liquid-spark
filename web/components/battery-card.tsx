import { LOW_BATTERY, type Reading } from "@/lib/boat";
import styles from "./battery-card.module.css";

const MODES: Record<string, string> = { SEARCH: "Searching", STOPPED: "Stopped" };

export function BatteryCard({ last }: { last?: Reading }) {
  const percent = last?.battery == null ? null : Math.round(last.battery);
  const low = percent !== null && percent <= LOW_BATTERY;
  const note = percent === null ? "Waiting for the boat" : low ? "Low, bring it back" : "Good level";

  return (
    <section className={styles.card} data-low={low || undefined} aria-label="Boat status">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle className={styles.back} cx="40" cy="40" r="33" />
        <circle
          className={styles.ring}
          cx="40"
          cy="40"
          r="33"
          pathLength="100"
          strokeDasharray={`${percent ?? 0} 100`}
        />
      </svg>
      <div className={styles.percent}>{percent === null ? "--" : `${percent}%`}</div>
      <div>
        <h2>Battery</h2>
        <p className={styles.note}>{note}</p>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Mode</dt>
          <dd>{last ? (MODES[last.mode] ?? last.mode) : "--"}</dd>
        </div>
        <div>
          <dt>Turbidity</dt>
          <dd>{last?.turbidity == null ? "--" : `${last.turbidity.toFixed(1)} NTU`}</dd>
        </div>
      </dl>
    </section>
  );
}
