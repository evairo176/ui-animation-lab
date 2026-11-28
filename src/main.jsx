import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { ZyDashboard } from "./pages/ZyDashboard.jsx";
import { Motion } from "./motion/Motion.jsx";
import { usePath } from "./use-path.js";
import "./index.css";

function Root() {
  const { path } = usePath();
  if (path.startsWith("/motion")) return <Motion />;
  return path.startsWith("/dashboard") ? <ZyDashboard /> : <App />;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
