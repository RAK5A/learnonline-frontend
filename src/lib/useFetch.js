import { useCallback, useEffect, useState } from 'react'
import api, { getErrorMessage } from './api'

/**
 * Load data from the API when a page opens.
 *   const { data, loading, error, reload } = useFetch('/courses/')
 * Pass null as the url to wait (load nothing yet).
 */
export default function useFetch(url) {
  const [attempt, setAttempt] = useState(0)
  const key = url ? `${url}#${attempt}` : null // changes when the url changes or on reload()
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (!key) return
    let ignore = false // if the page changes before the answer arrives, drop the old answer
    api.get(url)
      .then((res) => { if (!ignore) setResult({ key, data: res.data, error: null }) })
      .catch((err) => { if (!ignore) setResult({ key, data: null, error: getErrorMessage(err) }) })
    return () => { ignore = true }
  }, [key, url])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const current = result.key === key // is the stored answer for the request we want?
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    loading: Boolean(key) && !current,
    reload,
  }
}
