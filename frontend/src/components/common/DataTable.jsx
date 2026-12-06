/**
 * DataTable — reusable, configurable table component.
 *
 * @param {Array<{ key: string, label: string, render?: function }>} columns
 * @param {Array<object>} data
 * @param {string}  emptyMessage
 * @param {boolean} loading
 * @param {string}  className
 *
 * Column render signature: render(cellValue, rowObject) => ReactNode
 */
const DataTable = ({
  columns = [],
  data = [],
  emptyMessage = "No data found.",
  loading = false,
  className = "",
}) => {
  if (loading) {
    return (
      <div
        className={`bg-white rounded-xl border border-slate-200 overflow-hidden ${className}`}
      >
        <div className="animate-pulse">
          <div className="h-11 bg-slate-50 border-b border-slate-200" />
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-14 border-t border-slate-100 flex items-center px-4 gap-6"
            >
              <div className="h-3 bg-slate-200 rounded w-1/4" />
              <div className="h-3 bg-slate-200 rounded w-1/3" />
              <div className="h-3 bg-slate-200 rounded w-1/5 ml-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[600px]">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center py-14 text-slate-400 text-sm"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr
                  key={row.id ?? rowIdx}
                  className="hover:bg-slate-50 transition-colors duration-100"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-3 text-slate-700 align-middle"
                    >
                      {col.render
                        ? col.render(row[col.key], row)
                        : (row[col.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
