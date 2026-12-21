import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { useUiStore } from "@/stores/useUiStore";
import { App } from "./App";
import "./styles/globals.css";

// Register Workbox Service Worker with non-disruptive prompt (never forces mid-form reloads!)
if ("serviceWorker" in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      useUiStore.getState().setSwUpdateAvailable(true, () => {
        updateSW(true);
      });
    },
    onRegisteredSW(_swUrl, registration) {
      // Purge any legacy v1-v4 pamasahe-cache-* entries once V2 SW is active
      if (registration && "caches" in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((k) => k.startsWith("pamasahe-cache-"))
                .map((k) => caches.delete(k))
            )
          )
          .catch(() => {});
      }
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
