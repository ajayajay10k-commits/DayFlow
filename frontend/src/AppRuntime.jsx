import App from "./App";
import { AppProvider } from "./context/AppContext";
import "./styles/components.css";
import "./styles/responsive.css";
import "./styles/exerciseHabit.css";
import "./styles/premium.css";
import "./styles/redesign.css";
import "./styles/studio.css";

export default function AppRuntime() {
  return <AppProvider><App /></AppProvider>;
}
