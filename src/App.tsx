import { categories, hindi, useHindi, chooseLanguage } from "./language";
import { HeaderAd, ToolGridAd, MobileAd } from "./Ads";
import { useState, useEffect } from "react";
import {
  Search,
  Star,
  History,
  Menu,
  X,
  ChevronDown,
  Moon,
  Sun,
  Globe,
  LayoutGrid,
  Files,
  Minimize2,
  ArrowRightLeft,
  PenLine,
  Image,
  Ellipsis,
  Download,
  ShieldCheck,
  Zap,
  MonitorSmartphone,
} from "lucide-react";
import { tools, groups } from "./tools";
const cats = [
  LayoutGrid,
  Files,
  Minimize2,
  ArrowRightLeft,
  PenLine,
  Image,
  Ellipsis,
  Star,
  History,
];
export function Header({
  translations = [],
}: {
  translations?: { label: string; url: string }[];
}) {
  const hi = useHindi();
  const [menu, M] = useState(""),
    [dark, D] = useState(false),
    [install, I] = useState<any>();
  useEffect(() => {
    D(document.documentElement.classList.contains("dark"));
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      I(e);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") M("");
    });
  }, []);
  const toggle = (s: string) => M(s === menu ? "" : s);
  return (
    <header>
      {menu && (
        <button
          aria-label="Close menu"
          className="veil"
          onClick={() => M("")}
        />
      )}
      <div className="bar">
        <a href="/" className="brand">
          <img src="/logo.svg" width="32" height="37" alt="" />
          Hello<b>PDF</b>
        </a>
        <nav className={menu === "mobile" ? "open" : ""}>
          <button aria-expanded={menu === "all"} onClick={() => toggle("all")}>
            {hi ? categories[0] : "All Tools"} <ChevronDown size={15} />
          </button>
          {[1, 3, 4, 5].map((i) => (
            <a
              key={i}
              onClick={() => M("")}
              href={i === 1 ? "/organize-pdf#tools" : "/?group=" + i + "#tools"}
            >
              {hi ? categories[i] : groups[i]}
              {i !== 5 && " PDF"}
            </a>
          ))}
          <a href="/pricing">{hi ? "कीमत" : "Pricing"}</a>
          <button
            className="mobile"
            onClick={() => (install ? install.prompt() : toggle("install"))}
          >
            <Download size={16} />
            Install App
          </button>
        </nav>
        <div className="actions">
          <button aria-label="Language" onClick={() => toggle("lang")}>
            <Globe size={18} /> {hi ? "HI" : "EN"} <ChevronDown size={13} />
          </button>
          <button
            aria-label="Switch theme"
            onClick={() => {
              document.documentElement.classList.toggle("dark");
              localStorage.theme = dark ? "light" : "dark";
              D(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon size={20} />}
          </button>
          <button
            className="primary"
            onClick={() => (install ? install.prompt() : toggle("install"))}
          >
            <Download size={17} />
            Install App
          </button>
          <button
            className="mobile"
            aria-label="Navigation"
            onClick={() => toggle("mobile")}
          >
            <Menu />
          </button>
        </div>
        {menu === "all" && (
          <div className="popover mega">
            {groups.map((g, i) => (
              <div key={g}>
                <a
                  onClick={() => M("")}
                  href={
                    i === 1 ? "/organize-pdf#tools" : "/?group=" + i + "#tools"
                  }
                >
                  <strong>{g}</strong>
                </a>
                {tools
                  .filter((t) => t.group === i)
                  .map((t) => (
                    <a key={t.id} href={"/" + t.id}>
                      {t.name}
                    </a>
                  ))}
              </div>
            ))}
          </div>
        )}
        {menu === "lang" && (
          <div className="popover">
            {[
              ["en", "English"],
              ["hi", "हिन्दी"],
            ].map(([code, label]) => (
              <button
                lang={code}
                key={code}
                aria-pressed={hi === (code === "hi")}
                onClick={() => {
                  chooseLanguage(code);
                  M("");
                }}
              >
                {label}
              </button>
            ))}
            {translations.map((t) => (
              <div key={t.url}>
                <a href={t.url}>{t.label}</a>
              </div>
            ))}
          </div>
        )}
        {menu === "install" && (
          <div className="popover">
            <strong>Install HelloPDF</strong>
            <p>
              Open your browser menu and choose Install app or Add to Home
              Screen. On iPhone, look in the Share menu. If neither option
              appears, bookmark this page.
            </p>
          </div>
        )}
      </div>
    </header>
  );
}
export function Home({ initialGroup = 0 }: { initialGroup?: number }) {
  const hi = useHindi();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [q, Q] = useState(""),
    [g, G] = useState(initialGroup),
    [fav, F] = useState<string[]>([]),
    [recent, R] = useState<string[]>([]),
    [usage, setUsage] = useState<Record<string, number>>({});
  useEffect(() => {
    F(JSON.parse(localStorage.favorites || "[]"));
    R(JSON.parse(localStorage.recent || "[]"));
    setUsage(JSON.parse(localStorage.usage || "{}"));
    const group = new URLSearchParams(location.search).get("group");
    G(group === null ? initialGroup : Number(group) || 0);
    window.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        document.querySelector("input")?.focus();
      }
    });
  }, [initialGroup]);
  let list = tools.filter(
    (t) =>
      (!g ||
        g === t.group ||
        (g === 7 && fav.includes(t.id)) ||
        (g === 8 && recent.includes(t.id))) &&
      (t.name + " " + t.desc + " " + (hi ? hindi[t.id] : ""))
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (g === 8) list.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  return (
    <>
      <section className="hero">
        <h1>
          {hi ? (
            "सभी PDF टूल एक ही जगह"
          ) : (
            <>
              Every PDF tool you need, <span>in one place.</span>
            </>
          )}
        </h1>
        <p>
          Merge, split, compress, convert and edit your documents with fast and
          easy online tools.
        </p>
        <div className="search">
          <Search />
          <input
            aria-label="Search tools"
            disabled={!ready}
            placeholder={hi ? "टूल खोजें..." : "Search for a tool..."}
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              G(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && list.length)
                location.href = "/" + list[0].id;
              if (e.key === "Escape") Q("");
            }}
          />
          {q ? (
            <button aria-label="Clear" onClick={() => Q("")}>
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="benefits">
          <span>
            <ShieldCheck />
            Private & secure
          </span>
          <span>
            <Zap />
            Fast processing
          </span>
          <span>
            <MonitorSmartphone />
            Works on any device
          </span>
        </div>
      </section>
      <HeaderAd slot="home-hero" />
      <MobileAd slot="mobile" />
      <section className="wrap" id="tools">
        <div className="filters">
          {[...groups, "Favorites", "Recent"].map((label, i) => {
            let Icon = cats[i];
            return (
              <button
                key={label}
                aria-pressed={g === i}
                onClick={() => {
                  G(i);
                  Q("");
                  history.replaceState(null, "", "/");
                }}
              >
                <Icon />
                {hi ? categories[i] : label}
              </button>
            );
          })}
        </div>
        <div className="gridbox">
          {list.map(({ id, name, desc, Icon, color }) => (
            <article key={id}>
              <a href={"/" + id}>
                <i className={"icon c" + color}>
                  <Icon />
                </i>
                <h2 lang={hi ? "hi" : "en"}>{hi ? hindi[id] : name}</h2>
                {g === 8 && usage[id] > 0 && (
                  <small>{usage[id]} completed on this device</small>
                )}
                <p>{desc}</p>
              </a>
              <button
                className="star"
                aria-label={"Favorite " + name}
                aria-pressed={fav.includes(id)}
                onClick={() => {
                  const next = fav.includes(id)
                    ? fav.filter((x) => x !== id)
                    : [...fav, id];
                  localStorage.favorites = JSON.stringify(next);
                  F(next);
                }}
              >
                <Star size={19} />
              </button>
            </article>
          ))}
        </div>
        <ToolGridAd slot="home-grid" />
        {!list.length && (
          <div className="empty">
            {g === 7
              ? "Select the star on a tool to save it here."
              : g === 8
                ? "Tools you open will appear here."
                : "No matching tools."}
            <button
              onClick={() => {
                G(0);
                Q("");
              }}
            >
              Show all tools
            </button>
          </div>
        )}
      </section>
    </>
  );
}
