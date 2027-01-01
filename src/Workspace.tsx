import { useHindi, hindi } from "./language";
import { track } from "./consent";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  UploadCloud,
  X,
  ArrowUp,
  Download,
  Trash2,
  Timer,
  RotateCcw,
  Check,
  FileText,
  Image as ImageIcon,
  Lock,
  LockOpen,
  ShieldCheck,
  Info,
  Eraser,
} from "lucide-react";
import { tools } from "./tools";
import type { Options } from "./process";
import { DownloadAd } from "./Ads";
const lifetime = 120_000;
function Preview({
  file,
  pdf,
  page,
}: {
  file: File;
  pdf: boolean;
  page: number;
}) {
  const [src, S] = useState(""),
    [msg, M] = useState("");
  useEffect(() => {
    let live = true,
      url = "";
    (async () => {
      try {
        if (pdf) {
          const { reader, render } = await import("./process"),
            d = await reader(file);
          try {
            const c = await render(d, page);
            if (live) {
              S(c.toDataURL());
              M(d.numPages + " pages · " + c.width + " × " + c.height + " pt");
            }
          } finally {
            await d.loadingTask.destroy();
          }
        } else {
          url = URL.createObjectURL(file);
          S(url);
        }
      } catch {
        if (live) {
          S("");
          M("Preview unavailable. Check the page and file format.");
        }
      }
    })();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, page, pdf]);
  return (
    <div>
      {src && <img className="preview" alt="File preview" src={src} />}
      <small>{msg}</small>
    </div>
  );
}
export default function Workspace({ id }: { id: string }) {
  const t = tools.find((t) => t.id === id)!,
    [files, F] = useState<File[]>([]),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [progress, P] = useState(0),
    [res, R] = useState<{
      url: string;
      ext: string;
      size: number;
      image: boolean;
      note: string;
      expires: number;
    }>(),
    [remaining, setRemaining] = useState(lifetime / 1000),
    [notice, setNotice] = useState(""),
    [mode, M] = useState(id === "sign-pdf" ? "Signature" : "Text"),
    [page, A] = useState(1),
    [adUnlocked, setAdUnlocked] = useState(false),
    [dragOver, setDragOver] = useState(false);
  const hi = useHindi();
  const unlockDownload = useCallback(() => {
    sessionStorage.setItem("hellopdf-ad-unlocked", "true");
    setAdUnlocked(true);
  }, []);
  useEffect(() => {
    if (
      id === "jpg-to-pdf" &&
      sessionStorage.getItem("hellopdf-ad-unlocked") === "true"
    )
      setAdUnlocked(true);
  }, [id]);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const job = useRef(0),
    [preview, setPreview] = useState(0);
  const ink = useRef<HTMLCanvasElement>(null),
    drawn = useRef(false),
    extra = useRef<HTMLInputElement>(null);
  useEffect(() => {
    localStorage.recent = JSON.stringify(
      [
        id,
        ...JSON.parse(localStorage.recent || "[]").filter(
          (s: string) => s !== id,
        ),
      ].slice(0, 12),
    );
  }, []);
  function clearResult(message: string) {
    R(undefined);
    setNotice(message);
    A(1);
    E("");
    P(0);
    drawn.current = false;
    M(id === "sign-pdf" ? "Signature" : "Text");
  }
  useEffect(() => {
    if (!res) return;
    function update() {
      const seconds = Math.ceil((res!.expires - Date.now()) / 1000);
      if (seconds <= 0)
        clearResult(
          "Time expired. Files were automatically deleted from this tab.",
        );
      else setRemaining(seconds);
    }
    update();
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
      URL.revokeObjectURL(res.url);
    };
  }, [res]);
  const is = (...ids: string[]) => ids.includes(id),
    image = t.originalGroup === 5 && !is("base64-to-image"),
    inputImage =
      image ||
      (id.endsWith("-to-pdf") &&
        !is("text-to-pdf", "html-to-pdf", "markdown-to-pdf")),
    pdf =
      !inputImage &&
      !id.endsWith("-to-pdf") &&
      !is(
        "word-counter",
        "file-size-calculator",
        "base64-to-image",
        "qr-code-generator",
      ),
    multi = is("merge-pdf", "compare-pdf-text") || (inputImage && !image),
    none = is("signature-creator", "qr-code-generator"),
    edit = is("sign-pdf", "edit-pdf"),
    draw =
      is("signature-creator") || (edit && ["Draw", "Signature"].includes(mode));
  function add(incoming: FileList | null) {
    if (!incoming?.length) return;
    if (Array.from(incoming).some((file) => file.size === 0))
      return E("This file is empty. Choose a file with content.");
    if (
      inputImage &&
      Array.from(incoming).some((f) =>
        f.type
          ? !/^image\/(jpeg|png|webp|bmp)$/.test(f.type)
          : !/\.(jpe?g|png|webp|bmp)$/i.test(f.name),
      )
    )
      return E("Select a JPG, PNG, WebP or BMP picture.");
    const next = multi ? [...files, ...incoming] : [incoming[0]];
    if (next.reduce((n, f) => n + f.size, 0) > 50e6 || next.length > 60)
      return E("Choose up to 60 files totaling 50 MB or less.");
    setNotice("");
    setPreview(0);
    F(next);
    A(1);
    E("");
  }
  const field = (
    key: string,
    label: string,
    value: string | number = "",
    required = true,
    min = 1,
    max = 16384,
  ) => (
    <label>
      {label}
      <input
        name={key}
        defaultValue={value}
        type={typeof value === "number" ? "number" : "text"}
        required={required}
        min={min}
        max={max}
      />
    </label>
  );
  const select = (key: string, label: string, values: string[]) => (
    <label>
      {label}
      <select name={key}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  async function process(e: any) {
    e.preventDefault();
    E("");
    if (!none && !files.length) return E("Select a file first.");
    if (
      (is("merge-pdf") && files.length < 2) ||
      (is("compare-pdf-text") && files.length !== 2)
    )
      return E(
        is("merge-pdf")
          ? "Choose at least two PDFs."
          : "Choose exactly two PDFs.",
      );
    if (draw && !drawn.current) return E("Draw in the box first.");
    const o = Object.fromEntries(new FormData(e.currentTarget)) as Options;
    if (image) o.image = "yes";
    if (edit) o.mode = mode;
    if (image && id.includes("-to-") && /-(jpg|png|webp)$/.test(id))
      o.format = id.split("-").pop()!;
    if (is("image-compressor", "passport-photo-maker", "signature-resizer"))
      o.format = "jpg";
    if (is("passport-photo-maker")) {
      o.width = "413";
      o.height = "531";
    }
    const token = ++job.current;
    setAdUnlocked(false);
    sessionStorage.removeItem("hellopdf-ad-unlocked");
    B(true);
    P(0);
    try {
      if (pdf)
        for (const file of files)
          if (!(await file.slice(0, 1024).text()).includes("%PDF-"))
            throw Error("Choose a valid PDF file.");
      const { run } = await import("./process"),
        r = await run(
          id,
          files,
          o,
          (value) => {
            if (token !== job.current) throw Error("Cancelled");
            P(value);
          },
          ink.current || undefined,
          mode === "Image" ? extra.current?.files?.[0] : undefined,
        );
      if (token !== job.current) return;
      F([]);
      setRemaining(lifetime / 1000);
      R({
        ext: r.ext,
        note: r.note,
        size: r.blob.size,
        image: r.blob.type.startsWith("image/"),
        url: URL.createObjectURL(r.blob),
        expires: Date.now() + lifetime,
      });
      track("success", id);
      const counts = JSON.parse(localStorage.usage || "{}");
      counts[id] = (counts[id] || 0) + 1;
      localStorage.usage = JSON.stringify(counts);
    } catch (err: any) {
      if (token !== job.current) return;
      track("failure");
      E(
        err.message?.slice(0, 180) ||
          "Unable to process this file. Try a smaller, unlocked copy.",
      );
    } finally {
      if (token === job.current) B(false);
    }
  }
  if (res) {
    const isGated = id === "jpg-to-pdf";
    const isLocked = isGated && !adUnlocked;
    const totalSeconds = lifetime / 1000;
    const pct = Math.max(0, Math.min(100, (remaining / totalSeconds) * 100));
    const timerState =
      remaining <= 15 ? "critical" : remaining <= 30 ? "warning" : "safe";
    const fileName = "HelloPDF-" + id + "." + res.ext;
    return (
      <div
        className="box result-card"
        data-locked={isLocked ? "true" : "false"}
      >
        <div className="result-hero result-anim result-anim-1">
          <div className="result-badge" aria-hidden="true">
            <span className="result-badge-ring" />
            <Check size={28} strokeWidth={2.75} />
          </div>
          <h2>Result ready</h2>
          <p className="result-subtitle">
            {isLocked
              ? "Complete the step below to unlock your download."
              : "Your file is ready and processed locally on your device."}
          </p>
        </div>

        <div className="result-file result-anim result-anim-2">
          <div className="result-file-icon" aria-hidden="true">
            {res.image ? <ImageIcon size={22} /> : <FileText size={22} />}
          </div>
          <div className="result-file-meta">
            <span className="result-file-name" title={fileName}>
              {fileName}
            </span>
            <span className="result-file-details">
              <span className="result-ext">{res.ext.toUpperCase()}</span>
              <span className="result-dot" aria-hidden="true" />
              <span>{(res.size / 1000).toFixed(1)} KB</span>
              <span className="result-dot" aria-hidden="true" />
              <span className="result-local">
                <ShieldCheck size={13} aria-hidden="true" /> Local only
              </span>
            </span>
          </div>
        </div>

        {res.note && (
          <div className="result-note result-anim result-anim-3">
            <span className="result-section-label">Output summary</span>
            <pre>{res.note}</pre>
          </div>
        )}

        {res.image && (
          <div className="result-preview result-anim result-anim-3">
            <img className="preview" src={res.url} alt="Output" />
          </div>
        )}

        {isGated && (
          <div
            className={
              "result-ad-gate result-anim result-anim-3" +
              (adUnlocked ? " unlocked" : "")
            }
          >
            <div className="result-ad-status">
              {adUnlocked ? (
                <LockOpen size={14} aria-hidden="true" />
              ) : (
                <Lock size={14} aria-hidden="true" />
              )}
              <span>
                {adUnlocked ? "Download unlocked" : "Ad unlock required"}
              </span>
            </div>
            <p className="download-ad-note">
              Click the advertisement once to enable Download. Until then,
              Download stays disabled.
            </p>
            <DownloadAd active onAdClick={unlockDownload} />
          </div>
        )}

        <div className="result-cta result-anim result-anim-4">
          <a
            className={
              "primary result-download" + (isLocked ? " disabled" : "")
            }
            href={res.url}
            download={fileName}
            aria-disabled={isLocked}
            tabIndex={isLocked ? -1 : undefined}
            onClick={(e) => {
              if (isLocked) e.preventDefault();
            }}
          >
            {isLocked ? (
              <Lock size={18} aria-hidden="true" />
            ) : (
              <Download size={18} aria-hidden="true" />
            )}
            <span>
              {hi ? "डाउनलोड करें" : "Download"} {res.ext.toUpperCase()}
            </span>
          </a>
        </div>

        <div
          className={
            "expiry result-expiry result-anim result-anim-5 " + timerState
          }
        >
          <div className="result-expiry-top">
            <p className="result-expiry-label">
              <Timer size={16} aria-hidden="true" />
              Auto-delete in{" "}
              <strong role="timer">
                {Math.floor(remaining / 60)}:
                {String(remaining % 60).padStart(2, "0")}
              </strong>
            </p>
            <span className="result-expiry-chip" aria-hidden="true">
              {remaining <= 15
                ? "Expiring soon"
                : remaining <= 30
                  ? "Almost gone"
                  : "Active"}
            </span>
          </div>
          <div className="result-progress" aria-hidden="true">
            <div
              className="result-progress-fill"
              style={{ width: pct + "%" }}
            />
          </div>
          <p className="result-expiry-note">
            Download before the timer ends. Deletion clears this tab only. Your
            originals and saved downloads stay on your device.
          </p>
        </div>

        <div className="result-actions result-anim result-anim-6">
          <button
            type="button"
            className="result-btn-secondary"
            onClick={() => clearResult("")}
          >
            <RotateCcw size={16} aria-hidden="true" /> Start over
          </button>
          <button
            type="button"
            className="delete-files"
            onClick={() =>
              clearResult(
                "Files deleted from this tab. Your originals and saved downloads are unchanged.",
              )
            }
          >
            <Trash2 size={16} aria-hidden="true" /> Delete files
          </button>
        </div>
      </div>
    );
  }
  return (
    <form
      hidden={!ready}
      className={"box workspace-card" + (busy ? " is-busy" : "")}
      onSubmit={process}
      onChange={() => setNotice("")}
    >
      {notice && (
        <p role="status" className="cleared">
          {notice}
        </p>
      )}
      <fieldset disabled={busy}>
        {!none && (
          <label
            className={"drop" + (dragOver ? " drag-over" : "")}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                setDragOver(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              add(e.dataTransfer.files);
            }}
          >
            <span className="drop-icon" aria-hidden="true">
              <UploadCloud size={34} strokeWidth={1.85} />
            </span>
            <span className="primary drop-btn">
              {hi ? "चुनें" : "Select"}{" "}
              {pdf ? "PDF" : inputImage ? "image" : "file"}
              {multi ? "s" : ""}
            </span>
            <span className="drop-hint">or drop here · 50 MB total</span>
            <span className="drop-formats">
              {pdf
                ? "PDF files"
                : inputImage
                  ? "JPG · PNG · WebP · BMP"
                  : "Any supported file"}
            </span>
            <input
              className="sr-only"
              type="file"
              multiple={multi}
              accept={
                pdf
                  ? ".pdf"
                  : inputImage
                    ? ".jpg,.jpeg,.png,.webp,.bmp"
                    : undefined
              }
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
        {files.length > 0 && (
          <div className="ws-file-list">
            <div className="ws-list-header">
              <span>
                {files.length} file{files.length > 1 ? "s" : ""} selected
              </span>
              <span>
                {(
                  files.reduce((sum, f) => sum + f.size, 0) / 1000
                ).toFixed(1)}{" "}
                KB total
              </span>
            </div>
            {files.map((file, i) => (
              <div className="row" key={i}>
                <span className="ws-row-icon" aria-hidden="true">
                  {inputImage ? (
                    <ImageIcon size={17} />
                  ) : (
                    <FileText size={17} />
                  )}
                </span>
                <span className="ws-row-name">
                  {file.name} · {(file.size / 1000).toFixed(1)} KB
                </span>
                {i > 0 && (
                  <button
                    className="ws-row-btn"
                    aria-label="Move up"
                    type="button"
                    onClick={() => {
                      let a = [...files];
                      a.splice(i, 1);
                      a.splice(i - 1, 0, file);
                      F(a);
                    }}
                  >
                    <ArrowUp size={16} />
                  </button>
                )}
                <button
                  className="ws-row-btn ws-row-remove"
                  aria-label="Remove"
                  type="button"
                  onClick={() => F(files.filter((_, j) => i !== j))}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
        {files.length > 0 && (pdf || inputImage) && (
          <div className="ws-preview">
            {files.length > 1 && (
              <label>
                Preview file
                <select
                  value={preview < files.length ? preview : 0}
                  onChange={(e) => {
                    setPreview(+e.target.value);
                    A(1);
                  }}
                >
                  {files.map((file, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {file.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Preview file={files[preview] ?? files[0]} pdf={pdf} page={page} />
            {pdf && (
              <label>
                Preview page
                <input
                  type="number"
                  min="1"
                  value={page}
                  onChange={(e) => A(+e.target.value)}
                />
              </label>
            )}
          </div>
        )}
        {is("text-to-pdf") && (
          <p>
            Accepts plain text and DOCX body text. Formatting and images are
            omitted.
          </p>
        )}
        {is("compress-pdf") &&
          select("compression", "Compression", [
            "Rasterize pages",
            "Preserve text",
          ])}
        {is(
          "ocr-pdf",
          "pdf-to-text",
          "pdf-to-jpg",
          "pdf-to-png",
          "pdf-to-webp",
          "grayscale-pdf",
          "optimize-scanned-pdf",
        ) && (
          <label>
            PDF password (optional, for processing only)
            <input name="password" autoComplete="off" type="password" />
          </label>
        )}
        {is("ocr-pdf", "image-to-text") &&
          select("language", "Recognition language", [
            "English",
            "Hindi",
            "Spanish",
            "French",
            "German",
          ])}
        {is("ocr-pdf", "image-to-text") &&
          select("ocrOutput", "Output", ["Plain text", "Searchable PDF"])}
        {is(
          "split-pdf",
          "extract-pdf-pages",
          "rearrange-pdf-pages",
          "remove-pdf-pages",
          "duplicate-pdf-pages",
          "insert-blank-pages",
          "rotate-pdf",
        ) &&
          field(
            "pages",
            is("split-pdf")
              ? "Pages to save together (leave empty for individual PDFs in a ZIP)"
              : is("rotate-pdf")
                ? "Pages (empty for all)"
                : "Page numbers in order, e.g. 2, 1, 3-5",
            "",
            !is("split-pdf", "rotate-pdf"),
          )}
        {is("rotate-pdf") &&
          select("angle", "Clockwise degrees", ["90", "180", "270"])}
        {is("crop-pdf") && field("margin", "Trim each edge (points)", 24)}
        {is("resize-pdf-pages") && select("paper", "Paper", ["A4", "Letter"])}
        {is("compress-pdf", "image-compressor", "optimize-scanned-pdf") && (
          <>
            {field("quality", "JPEG quality, 10–100", 75, true, 10, 100)}
            {select(
              "target",
              "Target KB (0 uses quality above, targets adjust resolution automatically)",
              image
                ? ["0", "10", "20", "50", "100", "200"]
                : ["0", "100", "200", "500", "1000"],
            )}
          </>
        )}
        {is("image-format-converter") &&
          select("format", "Output", ["jpg", "png", "webp"])}
        {edit && (
          <>
            {field("page", "Page to edit", 1)}
            {is("edit-pdf") && (
              <label>
                Action
                <select
                  aria-label="Action"
                  value={mode}
                  onChange={(e) => M(e.target.value)}
                >
                  {["Text", "Image", "Highlight", "Draw", "Redact"].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            {field("x", "Left offset (pt)", 40, true, 0)}
            {field("y", "Bottom offset (pt)", 60, true, 0)}
            {mode === "Text"
              ? field("size", "Font size", 18)
              : field("width", "Width (pt)", 160)}
            {mode === "Redact" && (
              <>
                {field("height", "Height (pt)", 40)}
                <p>
                  Black out one rectangle on the rendered page. All pages become
                  images. Inspect the saved file before sharing.
                </p>
              </>
            )}
            {mode === "Image" && (
              <label>
                Picture
                <input type="file" accept="image/*" required ref={extra} />
              </label>
            )}
          </>
        )}
        {(is("image-watermark", "add-watermark", "qr-code-generator") ||
          (edit && mode === "Text")) &&
          field("text", "Text")}
        {is("add-header-and-footer") && (
          <>
            {field("header", "Header")}
            {field("footer", "Footer")}
          </>
        )}
        {is("edit-pdf-metadata") &&
          ["title", "author", "subject"].map((k) => (
            <div key={k}>{field(k, k, "", false)}</div>
          ))}
        {is("image-cropper", "image-resizer", "signature-resizer") && (
          <>
            {field("width", "Width (px)", is("signature-resizer") ? 300 : 500)}
            {field(
              "height",
              "Height (px)",
              is("signature-resizer") ? 100 : 500,
            )}
            {is("image-cropper") && (
              <>
                {field("x", "Left (px)", 0, true, 0)}
                {field("y", "Top (px)", 0, true, 0)}
              </>
            )}
          </>
        )}
        {draw && (
          <div className="ws-canvas-wrap">
            <canvas
              width="720"
              height="240"
              ref={ink}
              onPointerDown={(e) => {
                const c = e.currentTarget;
                c.setPointerCapture(e.pointerId);
                const ctx = c.getContext("2d")!;
                ctx.beginPath();
                ctx.moveTo(
                  (e.nativeEvent.offsetX * 720) / c.clientWidth,
                  (e.nativeEvent.offsetY * 240) / c.clientHeight,
                );
              }}
              onPointerMove={(e) => {
                const c = e.currentTarget;
                if (!c.hasPointerCapture(e.pointerId)) return;
                const ctx = c.getContext("2d")!;
                ctx.lineWidth = 4;
                ctx.lineTo(
                  (e.nativeEvent.offsetX * 720) / c.clientWidth,
                  (e.nativeEvent.offsetY * 240) / c.clientHeight,
                );
                ctx.stroke();
                drawn.current = true;
              }}
            />
            <button
              type="button"
              className="ws-clear-btn"
              onClick={() => {
                ink.current!.width = 720;
                drawn.current = false;
              }}
            >
              <Eraser size={15} aria-hidden="true" /> Clear drawing
            </button>
          </div>
        )}
        {!busy && !is("pdf-viewer") && (
          <div className="ws-submit">
            <button className="primary">{hi ? hindi[id] : t.name}</button>
            <p className="ws-submit-note">
              Download your result within 2 minutes before it clears
              automatically.
            </p>
          </div>
        )}
      </fieldset>
      {busy && (
        <div className="ws-busy">
          <p className="ws-busy-label">
            <span className="ws-pulse-dot" aria-hidden="true" />
            {progress > 0
              ? `Processing… ${Math.round(progress * 100)}%`
              : "Processing locally…"}
          </p>
          <progress value={progress || undefined} max="1" />
          <button
            type="button"
            className="ws-cancel-btn"
            onClick={() => {
              job.current++;
              B(false);
              P(0);
              F([]);
              clearResult("Processing cancelled. Files removed from this tab.");
            }}
          >
            {hi ? "रद्द करें" : "Cancel"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="ws-error">
          <Info size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </form>
  );
}
