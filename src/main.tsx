import React from "react";
import ReactDOM from "react-dom/client";
import { GothamBeacon } from "./GothamBeacon";
import type { BeaconVariant } from "./GothamBeacon";
import "./styles.css";

const embed = new URLSearchParams(window.location.search).get("embed");
const variant: BeaconVariant =
  embed === "component" || embed === "background" ? embed : "playground";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <GothamBeacon variant={variant} />
  </React.StrictMode>,
);
