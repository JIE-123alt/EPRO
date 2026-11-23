import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Download,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  PencilLine,
  Plus,
  RefreshCw,
  Save,
  ScanLine,
  Share2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatDay, id } from "./studio";
import { supabase } from "./supabaseClient";
import { createWorkbook, excelFilename, exportRows } from "./roster";
const xlsxType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export default function PhotoRoster({
  data,
  change,
  signedIn,
  onDirtyChange,
  toast,
  refresh,
}) {
  const [tab, setTab] = useState("create"),
    [title, setTitle] = useState("Studio name list"),
    [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null),
    [dirty, setDirty] = useState(false),
    [photo, setPhoto] = useState(null);
  const [raw, setRaw] = useState(""),
    [scanning, setScanning] = useState(false),
    [progress, setProgress] = useState(null);
  const [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false),
    [prepared, setPrepared] = useState(null);
  const picker = useRef(null),
    camera = useRef(null),
    preview = useRef(null),
    job = useRef(null),
    active = useRef(true),
    downloadUrl = useRef(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      job.current?.abort();
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    };
  }, []);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );
  useEffect(() => {
    onDirtyChange(dirty || scanning);
  }, [dirty, scanning, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function forgetDownload() {
    if (downloadUrl.current) {
      URL.revokeObjectURL(downloadUrl.current);
      downloadUrl.current = null;
    }
    setPrepared(null);
  }
  function touch() {
    setDirty(true);
    setError("");
    forgetDownload();
  }
  function discardable() {
    return (
      !dirty || window.confirm("Discard the unsaved changes to this name list?")
    );
  }
  function emptyEditor() {
    setRows([]);
    setTitle("Studio name list");
    setEditing(null);
    setDirty(false);
    setPhoto(null);
    setRaw("");
    setStatus("");
    setError("");
    forgetDownload();
  }
  async function readPhoto(file) {
    if (!file || job.current) return;
    setError("");
    setStatus("");
    if (file.size > 25 * 1024 * 1024) {
      setError(
        "Choose a photo smaller than 25 MB or take a screenshot of the list.",
      );
      return;
    }
    if (
      !/\.(jpe?g|png|webp|heic|heif|avif|bmp)$/i.test(file.name) &&
      !/^image\/(jpeg|png|webp|hei[cf]|avif|bmp)$/i.test(file.type)
    ) {
      setError(
        "Choose a JPG, PNG, WebP or a camera photo supported by your browser.",
      );
      return;
    }
    const controller = new AbortController();
    const url = URL.createObjectURL(file);
    job.current = controller;
    setPhoto({ url, name: file.name });
    setRaw("");
    setScanning(true);
    setProgress(null);
    setDragging(false);
    forgetDownload();
    try {
      const { scanRoster } = await import("./rosterOcr");
      controller.signal.throwIfAborted();
      const result = await scanRoster(url, controller.signal, setProgress);
      if (!active.current || controller.signal.aborted) return;
      setRaw(result.text);
      if (!result.rows.length) {
        setStatus(
          "No names were detected. Try a clearer photo, or add names below.",
        );
        return;
      }
      const incoming = result.rows.map((row) => ({ ...row, id: id() }));
      setRows((old) => [
        ...old.filter((r) => r.name.trim() || r.group.trim()),
        ...incoming,
      ]);
      setDirty(true);
      setStatus(
        "Read " +
          incoming.length +
          " " +
          (incoming.length === 1 ? "row" : "rows") +
          ". Check the spelling and row order against the photo.",
      );
    } catch (e) {
      if (active.current) {
        if (controller.signal.aborted)
          setStatus("Scan cancelled. Your existing rows are still here.");
        else
          setError(
            e?.message?.includes("photo format")
              ? e.message
              : "The photo could not be read. Try a clearer JPG or PNG, or add names manually.",
          );
      }
    } finally {
      job.current = null;
      if (active.current) setScanning(false);
    }
  }
  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    void readPhoto(file);
  }
  function addRow() {
    touch();
    const key = id();
    setRows((old) => [...old, { id: key, name: "", group: "" }]);
    requestAnimationFrame(() =>
      document.getElementById("name-" + key)?.focus(),
    );
  }
  function editRow(key, field, value) {
    touch();
    setRows((old) =>
      old.map((r) =>
        r.id === key ? { ...r, [field]: value, check: false } : r,
      ),
    );
  }
  function validated() {
    if (!title.trim()) throw new Error("Give the list a title.");
    return exportRows(rows);
  }
  function save() {
    try {
      const clean = validated(),
        stamp = new Date().toISOString(),
        key = editing?.id || id(),
        copyId = id();
      const item = {
        id: key,
        title: title.trim(),
        rows: clean,
        revision: id(),
        updatedAt: stamp,
      };
      change((p) => {
        const existing = p.rosters.find((r) => r.id === key);
        if (editing && existing?.revision !== editing.revision) {
          return {
            ...p,
            rosters: [
              { ...item, id: copyId, title: item.title + " (edited copy)" },
              ...p.rosters,
            ],
          };
        }
        return {
          ...p,
          rosters: [item, ...p.rosters.filter((r) => r.id !== key)],
        };
      });
      emptyEditor();
      setTab("saved");
      toast("Name list added to saved lists.");
    } catch (e) {
      setError(e.message);
    }
  }
  function open(item) {
    if (!discardable()) return;
    emptyEditor();
    setTitle(item.title);
    setRows(item.rows.map((r) => ({ ...r, id: id() })));
    setEditing({ id: item.id, revision: item.revision });
    setTab("create");
  }
  function remove(item) {
    if (!window.confirm("Delete the saved list “" + item.title + "”?")) return;
    change((p) => ({
      ...p,
      rosters: p.rosters.filter((r) => r.id !== item.id),
    }));
    if (editing?.id === item.id) emptyEditor();
    forgetDownload();
    toast("Name list deleted.");
  }
  async function download(listTitle, listRows) {
    if (exporting) return;
    setError("");
    setExporting(true);
    forgetDownload();
    try {
      if (!listTitle.trim())
        throw new Error("Give the list a title before exporting.");
      const blob = await createWorkbook(listRows);
      if (!active.current) return;
      const file = new File([blob], excelFilename(listTitle), {
        type: xlsxType,
      });
      const url = URL.createObjectURL(file);
      downloadUrl.current = url;
      setPrepared({ file, url });
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      if (active.current)
        setError(
          e.message || "The workbook could not be created. Please try again.",
        );
    } finally {
      if (active.current) setExporting(false);
    }
  }
  async function share() {
    try {
      await navigator.share({
        files: [prepared.file],
        title: prepared.file.name,
      });
    } catch (e) {
      if (e.name !== "AbortError")
        setError(
          "Sharing is unavailable here. Use the download link to save the workbook.",
        );
    }
  }
  const buttonText = rows.length ? "Add another photo" : "Choose photo";
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Photo to Excel</h1>
          <p>Turn a photographed name list into an editable Excel workbook.</p>
        </div>
      </div>
      <div className="tabs">
        <button
          className={tab === "create" ? "selected" : ""}
          onClick={() => setTab("create")}
        >
          <ScanLine /> Create list
        </button>
        <button
          className={tab === "saved" ? "selected" : ""}
          onClick={() => {
            setTab("saved");
            if (signedIn) refresh();
          }}
          disabled={scanning}
        >
          <FolderOpen /> Saved lists <span>{data.rosters.length}</span>
        </button>
      </div>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {prepared && (
        <div className="file-ready" role="status">
          <span>
            <Check /> {prepared.file.name} is ready.
          </span>
          <a
            className="text-btn"
            download={prepared.file.name}
            href={prepared.url}
          >
            <Download /> Download again
          </a>
          {navigator.canShare?.({ files: [prepared.file] }) && (
            <button className="text-btn" onClick={share}>
              <Share2 /> Share file
            </button>
          )}
        </div>
      )}
      {tab === "saved" ? (
        <section className="panel">
          <div className="section-head">
            <h2>Saved name lists</h2>
            <div className="actions">
              {signedIn && (
                <button
                  className="icon-btn"
                  aria-label="Refresh saved lists"
                  title="Refresh saved lists"
                  onClick={refresh}
                >
                  <RefreshCw />
                </button>
              )}
              <button
                className="text-btn"
                onClick={() => {
                  if (discardable()) {
                    emptyEditor();
                    setTab("create");
                  }
                }}
              >
                <Plus /> New list
              </button>
            </div>
          </div>
          {!data.rosters.length ? (
            <div className="empty">
              <span className="icon-tile sage">
                <FileSpreadsheet />
              </span>
              <h3>No saved name lists yet</h3>
              <p>Review the names from a photo and save the list here.</p>
              <button
                className="btn secondary"
                onClick={() => setTab("create")}
              >
                Create a list
              </button>
            </div>
          ) : (
            data.rosters.map((item) => (
              <article className="draft-row roster-saved" key={item.id}>
                <div>
                  <span className="meta">{formatDay(item.updatedAt)}</span>
                  <h3>{item.title}</h3>
                  <p>
                    {item.rows.length}{" "}
                    {item.rows.length === 1 ? "name" : "names"}
                  </p>
                </div>
                <div className="actions">
                  <button
                    className="btn secondary"
                    onClick={() => download(item.title, item.rows)}
                    disabled={exporting}
                  >
                    <Download /> Excel
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={"Edit " + item.title}
                    onClick={() => open(item)}
                  >
                    <PencilLine />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={"Delete " + item.title}
                    onClick={() => remove(item)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      ) : (
        <div className="roster-grid">
          <section className="panel roster-source">
            <div className="section-head">
              <h2>Source photo</h2>
              <span className="icon-tile peach small">
                <ScanLine />
              </span>
            </div>
            <div
              className={"photo-drop " + (dragging ? "dragging" : "")}
              onDragOver={(e) => {
                e.preventDefault();
                if (!scanning) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void readPhoto(e.dataTransfer.files?.[0]);
              }}
            >
              {photo ? (
                <>
                  <button
                    className="photo-thumbnail"
                    onClick={() => preview.current.showModal()}
                    aria-label="Open full-size roster photo"
                  >
                    <img src={photo.url} alt="Selected roster photo" />
                  </button>
                  <span className="photo-caption">{photo.name}</span>
                </>
              ) : (
                <>
                  <span className="icon-tile peach">
                    <ImagePlus />
                  </span>
                  <h3>Choose a roster photo</h3>
                  <p>
                    Use a clear photo of printed names in the Latin alphabet,
                    one per line. You can also drop a picture here.
                  </p>
                </>
              )}
              <div className="actions">
                <button
                  className="btn secondary"
                  disabled={scanning}
                  onClick={() => picker.current.click()}
                >
                  <Upload />
                  {buttonText}
                </button>
                <button
                  className="btn secondary camera-btn"
                  disabled={scanning}
                  onClick={() => camera.current.click()}
                >
                  <Camera /> Take photo
                </button>
              </div>
              <input
                ref={picker}
                type="file"
                accept="image/*"
                aria-label="Upload roster photo"
                onChange={upload}
                hidden
              />
              <input
                ref={camera}
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="Capture roster photo"
                onChange={upload}
                hidden
              />
            </div>
            {photo && (
              <dialog
                className="roster-preview"
                ref={preview}
                aria-label="Roster photo"
              >
                <div className="section-head">
                  <h2>Roster photo</h2>
                  <button
                    className="icon-btn"
                    aria-label="Close photo"
                    onClick={() => preview.current.close()}
                  >
                    <X />
                  </button>
                </div>
                <img
                  src={photo.url}
                  alt="Original roster for checking names and groups"
                />
              </dialog>
            )}
            {scanning && (
              <div className="scan-status" role="status">
                <div>
                  <span>
                    {progress === null
                      ? "Preparing text reader…"
                      : "Reading names… " + progress + "%"}
                  </span>
                  <button
                    className="text-btn"
                    onClick={() => job.current?.abort()}
                  >
                    Cancel
                  </button>
                </div>
                <progress max="100" value={progress ?? undefined} />
              </div>
            )}
            {status && (
              <p className="scan-note" role="status">
                {status}
              </p>
            )}
            <p className="privacy-note">
              Text recognition runs on this device. Only the names and groups
              you save go into your workspace.
            </p>
            {raw && (
              <details>
                <summary>Recognised text</summary>
                <pre className="raw-text">{raw}</pre>
              </details>
            )}
          </section>
          <section className="panel roster-review">
            <div className="section-head">
              <h2>Review name list</h2>
              <span className="meta">
                {rows.length} {rows.length === 1 ? "row" : "rows"}
              </span>
            </div>
            <label>
              List title
              <input
                value={title}
                maxLength={120}
                onChange={(e) => {
                  touch();
                  setTitle(e.target.value);
                }}
              />
            </label>
            {rows.length > 0 ? (
              <div className="roster-table">
                <div className="roster-line roster-head">
                  <span>No.</span>
                  <span>Name</span>
                  <span>Class / group</span>
                  <span />
                </div>
                {rows.map((row, index) => (
                  <div
                    className={"roster-line " + (row.check ? "check-row" : "")}
                    key={row.id}
                  >
                    <span className="row-number">{index + 1}</span>
                    <label>
                      <span className="roster-field-caption" aria-hidden="true">
                        Name
                      </span>
                      <input
                        id={"name-" + row.id}
                        aria-label={"Name " + (index + 1)}
                        aria-describedby={
                          row.check ? "check-" + row.id : undefined
                        }
                        value={row.name}
                        maxLength={200}
                        placeholder="Name"
                        onChange={(e) =>
                          editRow(row.id, "name", e.target.value)
                        }
                      />
                      {row.check && (
                        <small id={"check-" + row.id}>Check spelling</small>
                      )}
                    </label>
                    <label>
                      <span className="roster-field-caption" aria-hidden="true">
                        Class / group
                      </span>
                      <input
                        aria-label={"Class or group " + (index + 1)}
                        value={row.group}
                        maxLength={150}
                        placeholder="Class / group (optional)"
                        onChange={(e) =>
                          editRow(row.id, "group", e.target.value)
                        }
                      />
                    </label>
                    <button
                      className="icon-btn"
                      aria-label={"Remove row " + (index + 1)}
                      onClick={() => {
                        touch();
                        setRows((old) => old.filter((r) => r.id !== row.id));
                      }}
                    >
                      <X />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="roster-empty">
                <FileSpreadsheet />
                <p>
                  Names will appear here after the scan. You can also enter them
                  manually.
                </p>
              </div>
            )}
            <button className="text-btn" onClick={addRow}>
              <Plus /> Add row
            </button>
            <div className="roster-footer">
              <div className="actions">
                <button
                  className="btn"
                  disabled={!rows.length || scanning || exporting}
                  onClick={() => download(title, rows)}
                >
                  <Download />
                  {exporting ? "Preparing…" : "Export Excel"}
                </button>
                <button
                  className="btn secondary"
                  disabled={!rows.length || scanning}
                  onClick={save}
                >
                  <Save /> Save list
                </button>
              </div>
              <p className="privacy-note">
                {signedIn
                  ? "Saved lists are available on your phone and laptop with this account."
                  : supabase
                    ? "Device lists stay in this browser. Sign in on both devices before saving lists you want to sync."
                    : "Saved lists stay in this browser. You can take the Excel workbook to another device."}
              </p>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
