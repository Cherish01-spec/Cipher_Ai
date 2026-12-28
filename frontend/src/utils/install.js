// Capture the one-use browser event before the lazy public pages mount.
let pending;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  pending = event;
});
window.addEventListener("appinstalled", () => {
  pending = null;
});

export function takeInstallPrompt() {
  const event = pending;
  pending = null;
  return event;
}
