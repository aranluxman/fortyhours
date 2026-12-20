import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, CircleAlert } from 'lucide-react'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current)
    setToast({ message, tone, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 6000 : 3200)
  }, [])
  const value = useMemo(() => show, [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-50 flex justify-center px-4" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.96, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -16, scale: 0.96, filter: 'blur(6px)' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              className="glass glass-bottom pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full py-2.5 pl-3 pr-4 text-[0.9375rem] font-medium"
              role={toast.tone === 'error' ? 'alert' : 'status'}
            >
              {toast.tone === 'error'
                ? <CircleAlert className="size-5 shrink-0 text-danger" />
                : <CircleCheck className="size-5 shrink-0 text-accent" />}
              <span>{toast.message}</span>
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
