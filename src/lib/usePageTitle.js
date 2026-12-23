import { useEffect } from 'react'

/** Browser tab title for the current page, e.g. "Progress · FortyHours". */
export function usePageTitle(title) {
  useEffect(() => { document.title = `${title} · FortyHours` }, [title])
}
