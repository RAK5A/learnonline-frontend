import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import ConfirmDialog from './ConfirmDialog'

/**
 * Protects unsaved work on an editing page: <UnsavedWarning when={dirty} />
 * - Going to another page (a link, or the browser's Back button) asks first.
 * - Closing or refreshing the tab shows the browser's own warning.
 */
export default function UnsavedWarning({ when }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!when) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [when])

  if (blocker.state !== 'blocked') return null
  return (
    <ConfirmDialog
      title="Leave without saving?"
      confirmLabel="Leave"
      cancelLabel="Stay here"
      onConfirm={() => blocker.proceed()}
      onCancel={() => blocker.reset()}
    >
      You have unsaved changes on this page. If you leave now, they are lost.
    </ConfirmDialog>
  )
}
