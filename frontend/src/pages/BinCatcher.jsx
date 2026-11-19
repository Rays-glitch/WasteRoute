import { useEffect, useRef } from "react";

const CATCH_TIME_MS = 7000;
const binOrder = ["biodegradable", "recyclable", "residual", "special-waste"];
const binDetails = {
  biodegradable: { label: "Biodegradable", icon: "fa-seedling", color: "#2ea45b" },
  recyclable: { label: "Recyclable", icon: "fa-recycle", color: "#2585d4" },
  residual: { label: "Residual", icon: "fa-trash-can", color: "#66717d" },
  "special-waste": { label: "Special waste", icon: "fa-triangle-exclamation", color: "#db5050" },
};

function getWasteIcon(item = "") {
  const name = item.toLowerCase();
  if (/banana|eggshell|peel|food|leaf/.test(name)) return "fa-apple-whole";
  if (/bottle|container|plastic/.test(name)) return "fa-bottle-water";
  if (/can|aluminum|tin/.test(name)) return "fa-can-food";
  if (/paper|newspaper|cardboard|box/.test(name)) return "fa-box";
  if (/battery/.test(name)) return "fa-battery-half";
  if (/medicine|pill/.test(name)) return "fa-pills";
  if (/tissue|napkin/.test(name)) return "fa-toilet-paper";
  if (/oil/.test(name)) return "fa-oil-can";
  if (/ceramic|plate/.test(name)) return "fa-utensils";
  return "fa-recycle";
}

export default function BinCatcher({ question, onCatch, onMiss, disabled }) {
  const catchRef = useRef(onCatch);
  const missRef = useRef(onMiss);

  const categories = question.categories || [];
  const availableBins = binOrder.map((slug) => {
    const category = categories.find((item) => slug === "recyclable"
      ? ["plastic", "metal", "paper"].includes(item.slug)
      : item.slug === slug);
    return { slug, ...binDetails[slug], available: Boolean(category) };
  });

  useEffect(() => {
    catchRef.current = onCatch;
    missRef.current = onMiss;
  }, [onCatch, onMiss]);

  useEffect(() => {
    if (disabled) return undefined;
    const timer = window.setTimeout(() => missRef.current(), CATCH_TIME_MS);
    return () => window.clearTimeout(timer);
  }, [question.id, disabled]);

  function handleKeyDown(event) {
    const index = Number(event.key) - 1;
    const bin = availableBins[index];
    if (bin?.available && !disabled) {
      event.preventDefault();
      catchRef.current(bin.slug);
    }
  }

  return (
    <div className={`wr-catcher-game${disabled ? " is-disabled" : ""}`} onKeyDown={handleKeyDown}>
      <div className="wr-catcher-arena" key={question.id}>
        <div className="wr-catcher-prompt">
          <span><i className="fa-solid fa-bolt" /> CATCH THE RIGHT BIN</span>
          <small>Tap a bin before the waste drops!</small>
        </div>
        <div className="wr-falling-waste" aria-label={`Falling waste: ${question.waste_item}`}>
          {question.image
            ? <img src={question.image} alt="" />
            : <i className={`fa-solid ${getWasteIcon(question.waste_item)}`} aria-hidden="true" />}
          <b>{question.waste_item || "Waste item"}</b>
        </div>
        <div className="wr-catcher-floor" />
      </div>
      <div className="wr-catcher-bins" role="group" aria-label="Choose a bin to catch the falling waste">
        {availableBins.map((bin, index) => (
          <button
            key={bin.slug}
            type="button"
            className="wr-catcher-bin"
            style={{ "--wr-bin-color": bin.color }}
            disabled={disabled || !bin.available}
            onClick={() => catchRef.current(bin.slug)}
            aria-label={`Catch in ${bin.label}, key ${index + 1}`}
          >
            <i className={`fa-solid ${bin.icon}`} aria-hidden="true" />
            <b>{bin.label}</b>
            <small>KEY {index + 1}</small>
          </button>
        ))}
      </div>
      <div className="wr-catcher-timer" aria-label="Time remaining">
        <span key={question.id} />
      </div>
    </div>
  );
}
