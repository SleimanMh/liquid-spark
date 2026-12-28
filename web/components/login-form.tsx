"use client";

import { useActionState } from "react";
import { logIn } from "@/app/login/actions";
import styles from "./login-form.module.css";

export function LoginForm() {
  const [state, action, sending] = useActionState(logIn, { email: "", error: "" });
  return (
    <form action={action} className={styles.form}>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        defaultValue={state.email}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
      />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <p className={styles.error} role="alert">
        {state.error}
      </p>
      <button className="button" disabled={sending}>
        {sending ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
