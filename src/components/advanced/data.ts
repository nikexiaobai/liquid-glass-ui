import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import type { GlassTableFilters, GlassTableSort } from '../display/GlassTable'

export interface GlassQuery {
  keyword: string
  page: number
  pageSize: number
  sort: GlassTableSort
  filters: GlassTableFilters
}
export interface GlassQueryResult<T> {
  data: readonly T[]
  total: number
}
export type GlassRequest<T> = (query: GlassQuery, signal: AbortSignal) => Promise<GlassQueryResult<T>>

export function useRequest<T, P>(
  request: ((params: P, signal: AbortSignal) => Promise<T>) | undefined,
  params: P,
  requestKey?: string | number,
) {
  const latest = useRef(request)
  latest.current = request
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ result?: T; loading: boolean; error: Error | null }>({
    loading: !!request,
    error: null,
  })
  const enabled = !!request
  useEffect(() => {
    if (!enabled) {
      setState({ loading: false, error: null })
      return
    }
    const controller = new AbortController()
    const load = latest.current!
    setState((old) => ({ ...old, loading: true, error: null }))
    Promise.resolve()
      .then(() => (controller.signal.aborted ? undefined : load(params, controller.signal)))
      .then(
        (result) => {
          if (!controller.signal.aborted) setState({ result, loading: false, error: null })
        },
        (reason) => {
          if (!controller.signal.aborted)
            setState({ error: reason instanceof Error ? reason : new Error(String(reason)), loading: false })
        },
      )
    return () => controller.abort()
  }, [params, enabled, revision, requestKey])
  const reload = useCallback(() => setRevision((n) => n + 1), [])
  return { ...state, reload }
}

export function useCollection<T>({
  data,
  request,
  requestKey,
  pageSize,
  searchText,
}: {
  data?: readonly T[]
  request?: GlassRequest<T>
  requestKey?: string | number
  pageSize: number
  searchText?: (record: T) => string
}) {
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  const [query, setQuery] = useState<GlassQuery>({ keyword: '', page: 1, pageSize: size, sort: null, filters: {} })
  useEffect(() => {
    setQuery((prev) => (prev.pageSize === size ? prev : { ...prev, page: 1, pageSize: size }))
  }, [size])
  const { result, loading, reload, error } = useRequest(request, query, requestKey)
  // A deletion may remove the last page while a request is in flight. Fetch
  // the last existing page, instead of displaying an empty, mislabelled one.
  useEffect(() => {
    if (!request || loading || error || !result) return
    const last = Math.max(1, Math.ceil(result.total / query.pageSize))
    if (Number.isFinite(last) && query.page > last) {
      setQuery((prev) => (prev === query ? { ...prev, page: last } : prev))
    }
  }, [request, result, loading, error, query])
  const records = useMemo(() => {
    if (request) return result?.data ?? []
    const term = query.keyword.trim().toLocaleLowerCase()
    if (!term) return data ?? []
    return (
      data?.filter((item) =>
        (searchText ? searchText(item) : Object.values(item as object).join(' '))
          .toLocaleLowerCase()
          .includes(term),
      ) ?? []
    )
  }, [request, result, data, query.keyword, searchText])
  return {
    query,
    setQuery,
    loading,
    error,
    reload,
    records,
    total: request ? (result?.total ?? 0) : records.length,
  }
}
