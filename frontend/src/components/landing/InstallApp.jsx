import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download } from "lucide-react";
import { takeInstallPrompt } from "../../utils/install";
import Dialog from "../ui/Dialog";

export default function InstallApp() {
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(
    () => navigator.standalone || matchMedia("(display-mode: standalone)").matches,
  );

  useEffect(() => {
    const done = () => setInstalled(true);
    window.addEventListener("appinstalled", done);
    return () => window.removeEventListener("appinstalled", done);
  }, []);

  async function install() {
    const prompt = takeInstallPrompt();
    if (prompt) {
      try {
        await prompt.prompt();
        return;
      } catch {
        // The browser may withdraw install eligibility before the click.
      }
    }
    setHelp(true);
  }

  if (installed) return null;
  return (
    <>
      <button
        type="button"
        className="install-app"
        aria-label="Install Cipher AI"
        title="Install Cipher AI"
        onClick={install}
      >
        <Download size={18} aria-hidden="true" />
        <span>Install</span>
      </button>
      {help && createPortal(
        <Dialog title="Install Cipher AI" onClose={() => setHelp(false)}>
          <p><strong>iPhone or iPad</strong><br />
            Open in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.
          </p>
          <p><strong>Android</strong><br />
            Open the Chrome menu and select Add to Home screen, then Install.
          </p>
          <p><strong>Computer</strong><br />
            Look for the install icon in the Chrome or Edge address bar. In Safari on Mac, choose File, then Add to Dock.
          </p>
          <p>If no option appears, check whether the app is already installed or try a supported browser. Chat needs an internet connection.</p>
        </Dialog>,
        document.body,
      )}
    </>
  );
}
