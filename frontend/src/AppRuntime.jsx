import App from "./App";
import { AppProvider } from "./context/AppContext";

export default function AppRuntime() {
  return <AppProvider><App /></AppProvider>;
}
