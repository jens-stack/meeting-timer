import React from "react";
import { createRoot } from "react-dom/client";
import Timer from "./Timer";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Timer />
  </React.StrictMode>
);
