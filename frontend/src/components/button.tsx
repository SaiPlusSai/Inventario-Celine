import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentProps } from 'react'

// Base UI primitive styled with the application's shadcn/ui tokens.
export function Button({ className, tone = 'primary', ...props }: Omit<ComponentProps<typeof BaseButton>, 'className'> & {
  className?: string
  tone?: 'primary' | 'secondary' | 'danger' | 'quiet'
}) {
  return <BaseButton className={['button', 'button-' + tone, className].filter(Boolean).join(' ')} {...props} />
}
