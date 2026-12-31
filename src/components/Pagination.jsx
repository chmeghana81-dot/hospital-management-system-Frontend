import { ChevronLeft, ChevronRight } from 'lucide-react'

const PAGE_SIZE = 20 // matches REST_FRAMEWORK PAGE_SIZE

export default function Pagination({ count, page, onChange }) {
  const pages = Math.ceil((count ?? 0) / PAGE_SIZE)
  if (pages <= 1) return null

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        <ChevronLeft size={15} /> Previous
      </button>
      <span className="pagination-status">
        Page {page} of {pages} · {count} records
      </span>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
      >
        Next <ChevronRight size={15} />
      </button>
    </nav>
  )
}
