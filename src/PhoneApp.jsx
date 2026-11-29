import { useEffect, useState } from "react";
import { appName } from "./studio";
import {
  Check,
  ChevronRight,
  Download,
  RefreshCw,
  Smartphone,
} from "lucide-react";

const manifest = document.querySelector('link[rel="manifest"]');
export const hasPhoneApp = Boolean(import.meta.env.PROD && manifest);

async function readyWorker() {
  const scope = new URL(".", manifest.href).href;
  let registration = await navigator.serviceWorker.getRegistration(scope);
  if (!registration || registration.scope !== scope) {
    registration = await navigator.serviceWorker.register(
      new URL("sw.js", scope).href,
      { scope, updateViaCache: "none" },
    );
  } else if (
    !registration.active &&
    !registration.installing &&
    !registration.waiting
  ) {
    await registration.update();
  }
  const worker =
    registration.active || registration.installing || registration.waiting;
  if (!worker) throw new Error("Offline download unavailable");
  if (worker.state !== "activated") {
    await new Promise((resolve, reject) => {
      const check = () => {
        if (worker.state !== "activated" && worker.state !== "redundant")
          return;
        worker.removeEventListener("statechange", check);
        if (worker.state === "activated") resolve();
        else reject(new Error("Offline download interrupted"));
      };
      worker.addEventListener("statechange", check);
      check();
    });
  }
  return worker;
}

async function checkOfflineCopy() {
  const worker = await readyWorker();
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error("Offline status unavailable"));
    }, 60000);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      channel.port1.close();
      if (data === true) resolve();
      else reject(new Error("Offline assets unavailable"));
    };
    worker.postMessage("check-offline-copy", [channel.port2]);
  });
}

export function usePhoneApp() {
  const supported =
    hasPhoneApp && window.isSecureContext && "serviceWorker" in navigator;
  const [status, setStatus] = useState(supported ? "preparing" : "unavailable");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!supported) return;
    let current = true;
    setStatus("preparing");
    checkOfflineCopy().then(
      () => {
        if (current) setStatus("ready");
      },
      () => {
        if (current) setStatus("failed");
      },
    );
    return () => {
      current = false;
    };
  }, [attempt, supported]);
  return {
    status,
    retry: () => setAttempt((value) => value + 1),
    installed:
      window.navigator.standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches,
    iphone: /iPhone|iPod/i.test(navigator.userAgent),
  };
}

const statusText = {
  preparing: "Preparing offline use…",
  ready: "Ready for offline use",
  failed: "Offline download incomplete",
  unavailable: "Secure web address needed",
};

export function PhoneShortcut({ phone }) {
  if (!hasPhoneApp || !phone.iphone) return null;
  return (
    <a href="#/iphone" className="phone-shortcut">
      <Smartphone />
      <span>{phone.installed ? "Home Screen app" : "Install on iPhone"}</span>
      <small>{statusText[phone.status]}</small>
      <ChevronRight />
    </a>
  );
}

export default function PhoneApp({ phone }) {
  return (
    <>
      <div className="page-title">
        <div>
          <h1>{appName} on iPhone</h1>
          <p>Open your personal workspace from the {appName} icon.</p>
        </div>
      </div>
      <div className="lesson-grid">
        <section className="panel form-panel">
          <span className="icon-tile rose">
            <Smartphone />
          </span>
          <h2>
            {phone.installed
              ? "Installed on your Home Screen"
              : "Add to Home Screen"}
          </h2>
          {phone.installed ? (
            <p className="prose">
              Tap the {appName} icon whenever you need your studio tools.
            </p>
          ) : (
            <ol className="phone-steps">
              <li>Open this web address in Safari on your iPhone.</li>
              <li>
                Tap <b>Share</b>. In Safari’s compact layout, tap <b>More</b>{" "}
                first.
              </li>
              <li>
                Choose <b>Add to Home Screen</b>. Leave <b>Open as Web App</b>{" "}
                on if shown, then tap <b>Add</b>.
              </li>
              <li>
                Open the new {appName} icon while online and wait for{" "}
                <b>Ready for offline use</b>.
              </li>
            </ol>
          )}
        </section>
        <section className="panel form-panel">
          <span className="icon-tile sky">
            {phone.status === "ready" ? <Check /> : <Download />}
          </span>
          <h2 aria-live="polite">{statusText[phone.status]}</h2>
          <p className="prose">
            {
              {
                preparing:
                  "Keep the app open while it saves the lessons, announcement templates and photo reader on this device.",
                ready:
                  "You can practise grammar, write announcements, read a roster photo and export Excel files in your device workspace, even in flight mode.",
                failed:
                  "Connect to the internet and retry the download. If storage is full, free some space on this device.",
                unavailable:
                  "Open this app’s HTTPS address in Safari to download the offline copy.",
              }[phone.status]
            }
          </p>
          {phone.status === "failed" && (
            <button className="btn secondary" onClick={phone.retry}>
              <RefreshCw /> Retry download
            </button>
          )}
          <p className="muted">
            Open the same Home Screen icon each time to access work saved on
            this iPhone. Account sync and optional AI features use an internet
            connection.
          </p>
        </section>
      </div>
    </>
  );
}
