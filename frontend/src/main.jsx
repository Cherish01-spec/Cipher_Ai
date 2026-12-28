import "./utils/install";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./styles/global.css";
import "./styles/landing.css";
import "./styles/chat.css";
import { AuthProvider } from "./context/AuthContext";
import { migrateStorage } from "./utils/storage";
import App from "./App";
migrateStorage();
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
