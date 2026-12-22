import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, CircleAlert } from 'lucide-react'

const ToastContext = createContext(() => {})
const isWide = () => window.matchMedia('(min-width: 48rem)').matches

/** toast('Saved') · toast('Oops', 'error') · toast('Logged', 'success', { label: 'Undo', onClick }) */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const close = useCallback(() => {
    clearTimeout(timer.current)
    setToast(null)
  }, [])
  const show = useCallback((message, tone = 'success', action = null) => {
    clearTimeout(timer.current)
    // Phones: rises from the tab bar. Wider screens: drops from the header.
    setToast({ message, tone, action, id: Date.now(), y: isWide() ? -16 : 24 })
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 6000 : action ? 5000 : 3200)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-auto md:top-[4.75rem]">
        <AnimatePresence>
          {toast && (
            <motion.div key={toast.id}
              initial={{ opacity: 0, y: toast.y, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: toast.y, scale: 0.97 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
              className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-[1.375rem] bg-ink py-2 pl-3.5 text-[0.9375rem] font-medium text-white shadow-[var(--shadow-lift)] ${toast.action ? 'pr-2' : 'pr-4.5'}`}
              role={toast.tone === 'error' ? 'alert' : undefined}>
              {toast.tone === 'error'
                ? <CircleAlert className="size-5 shrink-0 text-[#ff9b8f]" />
                : <CircleCheck className="size-5 shrink-0 text-mint" />}
              <span className="py-1">{toast.message}</span>
              {toast.action && (
                <button type="button" onClick={() => { close(); toast.action.onClick() }}
                  className="btn btn-sm on-dark ml-1 shrink-0 bg-white/15 text-white hover:bg-white/25">{toast.action.label}</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
