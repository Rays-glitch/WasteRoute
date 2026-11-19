import { useEffect, useState } from "react";
import "./AccessibilitySettings.css";
import "./AccessibilityTheme.css";

const STORAGE_KEY = "wasteroute_accessibility";
const defaults = { fontScale: 1, theme: "original", highContrast: false, reduceMotion: false };

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const savedFontScale = Number(saved.fontScale);
    return {
      settings: {
        fontScale: Number.isFinite(savedFontScale) && savedFontScale >= 0.85 && savedFontScale <= 1.3
          ? savedFontScale
          : defaults.fontScale,
        theme: saved.theme === "white" ? "white" : defaults.theme,
        highContrast: Boolean(saved.highContrast),
        reduceMotion: Boolean(saved.reduceMotion),
      },
      error: "",
    };
  } catch (storageError) {
    return { settings: defaults, error: storageError.message || "Saved display preferences could not be read." };
  }
}

export default function AccessibilitySettings() {
  const [initialPreferences] = useState(readSettings);
  const [settings, setSettings] = useState(initialPreferences.settings);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(initialPreferences.error);

  useEffect(() => {
    document.documentElement.style.setProperty("--wr-font-scale", String(settings.fontScale));
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.highContrast = String(settings.highContrast);
    document.documentElement.dataset.reduceMotion = String(settings.reduceMotion);
  }, [settings]);

  function update(key, value) {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setError("");
    } catch (storageError) {
      setError(storageError.message || "Your display preferences could not be saved.");
    }
  }

  return (
    <div className="wr-accessibility">
      <button
        className="wr-accessibility-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="wr-accessibility-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <i className="fa-solid fa-universal-access" aria-hidden="true" />
        <span>Display settings</span>
      </button>
      {open && (
        <section className="wr-accessibility-panel" id="wr-accessibility-panel" aria-label="Accessibility settings">
          <div className="wr-accessibility-heading">
            <div><b>Make it comfortable</b><small>Your choices are saved on this device.</small></div>
            <button type="button" aria-label="Close display settings" onClick={() => setOpen(false)}>×</button>
          </div>
          <div className="wr-accessibility-size">
            <label htmlFor="wr-font-size">Font size</label>
            <div className="wr-font-size-control">
              <button
                type="button"
                aria-label="Decrease font size"
                onClick={() => update("fontScale", Math.max(0.85, Number((settings.fontScale - 0.05).toFixed(2))))}
                disabled={settings.fontScale <= 0.85}
              >A−</button>
              <input
                id="wr-font-size"
                type="range"
                min="0.85"
                max="1.3"
                step="0.05"
                value={settings.fontScale}
                aria-label="Font size"
                aria-valuetext={`${Math.round(settings.fontScale * 100)} percent`}
                onChange={(event) => update("fontScale", Number(event.target.value))}
              />
              <button
                type="button"
                aria-label="Increase font size"
                onClick={() => update("fontScale", Math.min(1.3, Number((settings.fontScale + 0.05).toFixed(2))))}
                disabled={settings.fontScale >= 1.3}
              >A+</button>
            </div>
            <output htmlFor="wr-font-size">{Math.round(settings.fontScale * 100)}%</output>
          </div>
          <label className="wr-accessibility-toggle">
            <span><b>White theme</b><small>Switch between white and the original dark green design</small></span>
            <input
              type="checkbox"
              role="switch"
              aria-label="White theme"
              checked={settings.theme === "white"}
              onChange={(event) => update("theme", event.target.checked ? "white" : "original")}
            />
          </label>
          <label className="wr-accessibility-toggle">
            <span><b>High contrast</b><small>Stronger text and control outlines</small></span>
            <input type="checkbox" checked={settings.highContrast} onChange={(event) => update("highContrast", event.target.checked)} />
          </label>
          <label className="wr-accessibility-toggle">
            <span><b>Reduce motion</b><small>Minimize animations and transitions</small></span>
            <input type="checkbox" checked={settings.reduceMotion} onChange={(event) => update("reduceMotion", event.target.checked)} />
          </label>
          {error && <p className="wr-accessibility-error" role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
