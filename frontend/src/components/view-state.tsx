import { CircleAlert, LoaderCircle, PackageOpen } from 'lucide-react'
import type { ReactNode } from 'react'

const icons = { empty: PackageOpen, loading: LoaderCircle, error: CircleAlert }

export function ViewState({ kind, children }: { kind: keyof typeof icons; children: ReactNode }) {
  const Icon = icons[kind]
  return <div className={'view-state view-state-' + kind} role={kind === 'error' ? 'alert' : 'status'}>
    <Icon size={24} aria-hidden="true" />
    <p>{children}</p>
  </div>
}
