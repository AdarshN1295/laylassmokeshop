import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./main.css";
import App from "./App.jsx";
import { CustomerSession } from "./lib/CustomerSession.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <CustomerSession><App /></CustomerSession>
  </BrowserRouter>,
);
