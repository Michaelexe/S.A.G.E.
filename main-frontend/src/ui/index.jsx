import { useState } from "react";
import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import { useTheme, PALETTES } from "../contexts/ThemeContext";
import { toDate, eventState } from "../lib/events";

/* The mark: a calendar whose days get darker as campus gets busier. */
const CELLS = [1, 2, 4, 2, 3, 4, 1, 3, 2];
export function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="8" y="1" width="3" height="7" rx="1.5" fill="var(--accent)" />
      <rect x="21" y="1" width="3" height="7" rx="1.5" fill="var(--accent)" />
      <rect x="2" y="4" width="28" height="27" rx="6" fill="var(--accent)" />
      <rect x="4.5" y="11" width="23" height="17.5" rx="3.5" fill="var(--bg)" />
      {CELLS.map((heat, i) => (
        <rect
          key={i}
          x={6.8 + (i % 3) * 6.4}
          y={13 + Math.floor(i / 3) * 4.8}
          width="5.4"
          height="3.8"
          rx="1.1"
          fill={`var(--heat-${heat})`}
        />
      ))}
    </svg>
  );
}

export function Avatar({ name, src, size = 40, square = false }) {
  const [broken, setBroken] = useState(false);
  const initials = (name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={`avatar${square ? " square" : ""}`}
      style={{ "--size": `${size}px` }}
      aria-hidden="true"
    >
      {src && !broken ? (
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        initials
      )}
    </span>
  );
}

export function DateTile({ iso, quiet = false }) {
  const date = toDate(iso);
  if (!date) return <span className="date-tile quiet">TBD</span>;
  const part = (options) => date.toLocaleDateString("en-US", options);
  return (
    <time dateTime={iso} className={`date-tile${quiet ? " quiet" : ""}`}>
      <span>{part({ weekday: "short" })}</span>
      <b>{date.getDate()}</b>
      <span>{part({ month: "short" })}</span>
    </time>
  );
}

export function EventTag({ event }) {
  const state = eventState(event);
  if (state === "cancelled") return <span className="tag tag-bad">Cancelled</span>;
  if (state === "ongoing") return <span className="tag tag-good">On now</span>;
  if (state === "past") return <span className="tag">Finished</span>;
  return null;
}

export function Meter({ value, max, label }) {
  const share = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div
      className="meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <i style={{ width: `${share}%` }} />
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="state">
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

export function LoadError({ children, onRetry }) {
  return (
    <div className="state" role="alert">
      <h3>This didn't load</h3>
      <p className="muted">
        {children || "Check your connection, then try again."}
      </p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function SkeletonRows({ count = 4, height = 72 }) {
  return (
    <div className="skeleton-rows" role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height }} />
      ))}
    </div>
  );
}

export function Notice({ children }) {
  if (!children) return null;
  return (
    <div className="notice" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function Field({ id, label, hint, problem, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !problem && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {problem && (
        <span className="problem" id={`${id}-problem`}>
          {problem}
        </span>
      )}
    </div>
  );
}

export function PasswordInput(props) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="with-button">
      <input {...props} className="input" type={shown ? "text" : "password"} />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? "Hide password" : "Show password"}
      >
        <Icon size={19} aria-hidden="true" />
      </button>
    </div>
  );
}

const THEME_NAMES = {
  system: "Match device",
  light: "Light",
  dark: "Dark",
  ocean: "Ocean",
  sunset: "Sunset",
  "cherry-blossom": "Cherry blossom",
};

function ThemePreview({ palette, cells }) {
  return (
    <span className={`preview palette-${palette}`}>
      {cells.map((heat, i) => (
        <i
          key={i}
          style={{
            background: heat
              ? `color-mix(in srgb, var(--accent) ${heat}%, var(--bg))`
              : "var(--panel)",
          }}
        />
      ))}
    </span>
  );
}

export function ThemePicker() {
  const { palette, setPalette } = useTheme();
  const six = [0, 45, 100, 25, 70, 0, 70, 25, 0, 100, 45, 25];
  return (
    <div className="themes" role="group" aria-label="Colour theme">
      {PALETTES.map((p) => (
        <button
          key={p}
          type="button"
          className="theme"
          aria-pressed={palette === p}
          onClick={() => setPalette(p)}
        >
          {p === "system" ? (
            <span className="split">
              <ThemePreview palette="light" cells={[0, 45, 100, 70, 25, 0]} />
              <ThemePreview palette="dark" cells={[25, 70, 0, 100, 45, 25]} />
            </span>
          ) : (
            <ThemePreview palette={p} cells={six} />
          )}
          <span className="name">
            {THEME_NAMES[p]}
            {palette === p && <Check size={18} aria-hidden="true" />}
          </span>
        </button>
      ))}
    </div>
  );
}
