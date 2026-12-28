"use client";

import { useSyncExternalStore } from "react";
import styles from "./login-form.module.css";

const never = () => () => {};
const isIPhoneBrowser = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) && !matchMedia("(display-mode: standalone)").matches;

/** Shown only in the iPhone browser, not once the app is on the Home Screen. */
export function InstallTip() {
  const show = useSyncExternalStore(never, isIPhoneBrowser, () => false);
  if (!show) return null;
  return (
    <p className={styles.tip}>
      To install on iPhone: open Safari&apos;s <b>Share</b> menu, then choose <b>Add to Home Screen</b>.
    </p>
  );
}
