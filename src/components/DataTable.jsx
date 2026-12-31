import Spinner from './Spinner'

/**
 * columns: [{ key, header, render?, align?, width? }]
 * Wide tables scroll inside their own container so the page never scrolls
 * sideways.
 */
export default function DataTable({ columns, rows, loading, empty = 'Nothing to show yet.', rowKey = (row) => row.id }) {
  if (loading) return <Spinner label="Loading records" />

  if (!rows?.length) {
    return <p className="empty-state">{empty}</p>
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} style={{ textAlign: column.align ?? 'left', width: column.width }}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} style={{ textAlign: column.align ?? 'left' }}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
