import type { Metadata } from "next";
import { InstallTip } from "@/components/install-tip";
import { LoginForm } from "@/components/login-form";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Log in | Liquid Spark" };

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.wordmark}>LIQUID SPARK</h1>
      <LoginForm />
      <InstallTip />
    </main>
  );
}
