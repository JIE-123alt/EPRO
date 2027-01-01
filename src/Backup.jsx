import React, { useEffect, useRef, useState } from "react";
import {
  ArchiveRestore,
  Check,
  Download,
  RotateCcw,
  Share2,
  ShieldCheck,
} from "lucide-react";
import {
  backupFilename,
  backupText,
  describeWorkspace,
  makeBackup,
  maxBackupSize,
  readBackup,
} from "./backup";
import { formatDay, today, writePractice } from "./studio";

export default function Backup({ data, change, status, toast }) {
  const [prepared, setPrepared] = useState(null);
  const [pending, setPending] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [error, setError] = useState("");
  const picker = useRef(null),
    url = useRef(null),
    review = useRef(null);
  const forget = () => {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    setPrepared(null);
  };
  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );
  useEffect(() => {
    if (pending) review.current?.focus();
  }, [pending]);

  const markSaved = () =>
    change((old) => ({ ...old, lastBackup: today() }));
  function save() {
    forget();
    setError("");
    const date = today();
    let file;
    try {
      file = new File(
        [backupText({ ...data, lastBackup: date })],
        backupFilename(date),
        { type: "application/json" },
      );
    } catch (e) {
      setError(e.message);
      return;
    }
    url.current = URL.createObjectURL(file);
    setPrepared({ file, url: url.current });
    // On a phone, the share sheet is the dependable way to reach Files.
    if (
      window.matchMedia("(pointer: coarse)").matches &&
      navigator.canShare?.({ files: [file] })
    ) {
      void share(file);
      return;
    }
    const link = document.createElement("a");
    link.href = url.current;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    markSaved();
  }
  async function share(file) {
    setError("");
    try {
      await navigator.share({ files: [file], title: file.name });
      markSaved();
    } catch (e) {
      if (e.name !== "AbortError")
        setError("Sharing is unavailable here. Use “Download” instead.");
    }
  }
  async function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(null);
    setError("");
    try {
      if (file.size > maxBackupSize)
        throw new Error("This file is too large to be a CXE backup.");
      const text = await file.text().catch(() => {
        throw new Error("The file could not be opened. Please try again.");
      });
      setPending(readBackup(text));
    } catch (e) {
      setError(e.message);
    }
  }
  function apply(backup) {
    writePractice(backup.practice);
    change(() => backup.workspace);
  }
  function restore() {
    setPrevious({ workspace: data, practice: makeBackup(data).practice });
    apply(pending);
    setPending(null);
    forget();
    toast("Backup restored.");
  }
  function undo() {
    apply(previous);
    setPrevious(null);
    toast("Restore undone.");
  }

  return (
    <section className="panel form-panel backup">
      <span className="icon-tile sky">
        <ShieldCheck />
      </span>
      <h2>Backup</h2>
      <p className="prose">
        Save a copy of your drafts, name lists, notes, calendar and lessons.
        Keep the file somewhere safe, such as Files, iCloud or Google Drive.
      </p>
      <p className="muted">
        {data.lastBackup
          ? "Last backup: " + formatDay(data.lastBackup) + "."
          : "No backup yet."}{" "}
        The file can contain students’ names, so keep it private.
      </p>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn" disabled={!!status} onClick={save}>
          <Download /> Save backup
        </button>
        <button
          className="btn secondary"
          disabled={!!status}
          onClick={() => picker.current.click()}
        >
          <ArchiveRestore /> Restore backup
        </button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          aria-label="Choose a backup file"
          hidden
          onChange={choose}
        />
      </div>
      {prepared && (
        <div className="file-ready" role="status">
          <span>
            <Check /> {prepared.file.name} is ready.
          </span>
          <a
            className="text-btn"
            download={prepared.file.name}
            href={prepared.url}
            onClick={markSaved}
          >
            <Download /> Download
          </a>
          {navigator.canShare?.({ files: [prepared.file] }) && (
            <button className="text-btn" onClick={() => share(prepared.file)}>
              <Share2 /> Share file
            </button>
          )}
        </div>
      )}
      {pending && (
        <div className="restore-check">
          <h3 tabIndex={-1} ref={review}>
            Restore the backup from {formatDay(pending.savedAt)}?
          </h3>
          <div>
            <p>
              <b>In the backup</b>
            </p>
            <ul>
              {describeWorkspace(pending.workspace).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <p>
              <b>Here now (will be replaced)</b>
            </p>
            <ul>
              {describeWorkspace(data).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="actions">
            <button className="btn" disabled={!!status} onClick={restore}>
              Replace with backup
            </button>
            <button
              className="btn secondary"
              onClick={() => setPending(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {previous && !pending && (
        <div className="file-ready" role="status">
          <span>
            <Check /> Backup restored.
          </span>
          <button className="text-btn" disabled={!!status} onClick={undo}>
            <RotateCcw /> Undo restore
          </button>
          <span className="muted">Available until you leave this page.</span>
        </div>
      )}
    </section>
  );
}
