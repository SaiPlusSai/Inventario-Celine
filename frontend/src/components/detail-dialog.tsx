import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import type { ReactNode, RefObject } from 'react'
import { Button } from './button'

export function DetailDialog({ open, title, closeLabel, onClose, returnFocus, children, className, closeDisabled }: {
  open: boolean
  title: string
  closeLabel: string
  onClose: () => void
  returnFocus: RefObject<HTMLButtonElement | null>
  children: ReactNode
  className?: string
  closeDisabled?: boolean
}) {
  return <Dialog.Root open={open} onOpenChange={next => { if (!next) onClose() }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="dialog-backdrop" />
      <Dialog.Popup className={['dialog-popup', className].filter(Boolean).join(' ')} finalFocus={returnFocus}>
        <header className="dialog-header">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close render={<Button tone="quiet" aria-label={closeLabel} disabled={closeDisabled} />}>
            <X size={20} aria-hidden="true" />
          </Dialog.Close>
        </header>
        <div className="dialog-body">{children}</div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
}
