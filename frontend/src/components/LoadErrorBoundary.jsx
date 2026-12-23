import { Component } from "react";

export default class LoadErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("DayFlow could not load this page", error);
    if (/dynamically imported module|loading chunk|preload|module script/i.test(String(error))) {
      const key = "dayflow_chunk_reload";
      try {
        const last = Number(sessionStorage.getItem(key) || 0);
        if (navigator.onLine && Date.now() - last > 60000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
        }
      } catch {}
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main role="alert" style={{ padding: 32, fontFamily: "system-ui" }}>
      <h1>DayFlow couldn’t load this page</h1>
      <p>Check your connection and reload to try again.</p>
      <button type="button" onClick={() => window.location.reload()}>Reload DayFlow</button>
    </main>;
  }
}
