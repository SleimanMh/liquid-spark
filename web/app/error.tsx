"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="message" role="alert">
      <h1>The app could not load</h1>
      <p>Check your internet and try again. If the boat must stop now, use the RC remote.</p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
