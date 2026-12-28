import { describeCommand, nextCommand, type CommandType, type Reading, type SentCommand } from "@/lib/boat";
import styles from "./command-bar.module.css";

type Props = {
  last?: Reading;
  command: SentCommand | null;
  now: number;
  send: (type: CommandType) => void;
};

export function CommandBar({ last, command, now, send }: Props) {
  const type = nextCommand(last, command);
  const { text, warn } = describeCommand(command, now);
  return (
    <footer className={styles.bar}>
      <p role="status" data-warn={warn || undefined}>
        {text}
      </p>
      <button className={type === "stop" ? "button stop" : "button"} onClick={() => send(type)}>
        {type === "stop" ? "Stop" : "Start"}
      </button>
    </footer>
  );
}
