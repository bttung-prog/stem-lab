"use client";

export default function MeasurementTable({
  title = "Bảng ghi nhận số liệu thực nghiệm",
  columns = [],
  rows = [],
  emptyMessage = "Chưa có số liệu nào được ghi nhận. Hãy điều chỉnh tham số và nhấn «Ghi số liệu».",
  onRemoveRow,
  onClear,
  maxHeightClass = "max-h-64",
  className = "",
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-xs ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-background/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold text-text-primary sm:text-sm">
            {title}
          </h3>
          <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-bold text-primary-dark">
            {rows.length} lần đo
          </span>
        </div>

        {onClear && rows.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-text-secondary transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          >
            Xóa bảng
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-xs text-text-muted">
          {emptyMessage}
        </p>
      ) : (
        <div className={`overflow-x-auto overflow-y-auto ${maxHeightClass}`}>
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-background text-[11px] font-bold uppercase tracking-wide text-text-muted">
              <tr className="border-b border-border/80">
                <th className="px-3 py-2 text-center">#</th>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-2 ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                          ? "text-center"
                          : "text-left"
                    }`}
                  >
                    {col.label}
                    {col.unit ? (
                      <span className="ml-1 font-normal normal-case opacity-80">
                        ({col.unit})
                      </span>
                    ) : null}
                  </th>
                ))}
                {onRemoveRow && <th className="w-10 px-2 py-2" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 font-mono text-text-primary">
              {rows.map((row, idx) => (
                <tr
                  key={row.id ?? idx}
                  className="transition-colors hover:bg-secondary-light/40"
                >
                  <td className="px-3 py-2 text-center font-sans font-semibold text-text-muted">
                    {idx + 1}
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2 ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                            ? "text-center"
                            : "text-left"
                      }`}
                    >
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </td>
                  ))}
                  {onRemoveRow && (
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onRemoveRow(row.id ?? idx)}
                        aria-label={`Xóa dòng đo số ${idx + 1}`}
                        className="cursor-pointer rounded-md px-1.5 py-0.5 font-sans text-xs text-text-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        ✕
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
