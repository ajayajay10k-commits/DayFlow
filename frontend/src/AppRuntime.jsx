import App from "./App";
import { AppProvider } from "./context/AppContext";
import "./styles/components.css";
import "./styles/responsive.css";
import "./styles/exerciseHabit.css";
import "./styles/premium.css";
import "./styles/redesign.css";
import "./styles/studio.css";
import "./styles/atlas.css";
import "./styles/rewards.css";
import "./styles/workout-plans.css";

export default function AppRuntime() {
  return <AppProvider><App /></AppProvider>;
}
