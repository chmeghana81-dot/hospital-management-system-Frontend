import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'

/**
 * Runs `fetcher` on mount and whenever `deps` change, exposing { data, error,
 * loading, reload }. Results that arrive after the inputs changed are dropped,
 * so a slow response cannot overwrite a newer one.
 */
export function useApi(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [nonce, setNonce] = useState(0)

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    let stale = false
    setState((prev) => ({ ...prev, loading: true }))

    Promise.resolve()
      .then(fetcher)
      .then((data) => {
        if (!stale) setState({ data, error: null, loading: false })
      })
      .catch((error) => {
        if (!stale) {
          setState({ data: null, error: errorMessage(error), loading: false })
        }
      })

    return () => {
      stale = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) }
}

/** Paginated list helper: owns the page number alongside the request. */
export function usePaginatedApi(fetcher, deps = []) {
  const [page, setPage] = useState(1)

  // Any filter change should return to page 1, otherwise a narrower result set
  // can leave the user stranded on a page that no longer exists.
  useEffect(() => {
    setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const result = useApi(() => fetcher(page), [...deps, page])

  return {
    ...result,
    page,
    setPage,
    rows: result.data?.results ?? [],
    count: result.data?.count ?? 0,
  }
}
