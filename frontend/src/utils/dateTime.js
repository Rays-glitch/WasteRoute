const APP_TIME_ZONE = "Asia/Manila";
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{1,2})-(\d{1,2})/;

function parseTimestamp(value) {
  const normalized = String(value).replace(
    /(\.\d{3})\d+(?=Z|[+-]\d{2}:\d{2}$)/i,
    "$1",
  );
  return new Date(normalized);
}

function dateParts(value) {
  const match = String(value ?? "").trim().match(DATE_ONLY_PATTERN);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) return null;

  return { year, month, day, date };
}

export function dateKey(value) {
  const parts = dateParts(value);
  if (parts) {
    return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
  }
  return "";
}

export function todayDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatDate(value, options = {}, fallback = "Date not set") {
  if (!value) return fallback;
  const parts = dateParts(value);
  const text = String(value).trim();
  const dateOnlyValue = parts && (
    text.length === 10
    || /^\d{4}-\d{1,2}-\d{1,2}T00:00:00(?:\.0+)?(?:Z|[+-]00:00)?$/i.test(text)
  );
  const date = dateOnlyValue ? parts.date : parseTimestamp(value);
  if (Number.isNaN(date.getTime())) return fallback;

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: APP_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateParts(value) {
  const parts = dateParts(value);
  if (!parts) return { day: "-", month: "-", year: "" };

  const formatted = new Intl.DateTimeFormat("en-PH", {
    timeZone: APP_TIME_ZONE,
    month: "short",
  }).format(parts.date);

  return {
    day: String(parts.day).padStart(2, "0"),
    month: formatted.toUpperCase(),
    year: String(parts.year),
  };
}

export function formatTime(value, fallback = "Time to be announced") {
  if (!value) return fallback;
  const match = String(value).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return fallback;

  const displayHour = hours % 12 || 12;
  const period = hours >= 12 ? "PM" : "AM";
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatTimestamp(value, fallback = "Time unavailable") {
  if (!value) return fallback;
  const timestamp = parseTimestamp(value);
  if (Number.isNaN(timestamp.getTime())) return fallback;

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: APP_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp);
}
