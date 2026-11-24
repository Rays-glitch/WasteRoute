export default function Pagination({ page, totalItems, pageSize, onPageChange, label = "items" }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);

  return (
    <nav className="wr-pagination" aria-label={`${label} pages`}>
      <span>{first}–{last} of {totalItems}</span>
      <div>
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page"><i className="fa-solid fa-chevron-left" /></button>
        <b>Page {page} / {totalPages}</b>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} aria-label="Next page"><i className="fa-solid fa-chevron-right" /></button>
      </div>
    </nav>
  );
}
