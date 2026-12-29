import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentProps } from 'react'

// Base UI primitive styled with the application's shadcn/ui tokens.
export function Button({ className, ...props }: ComponentProps<typeof BaseButton>) {
  return <BaseButton className={['button', className].filter(Boolean).join(' ')} {...props} />
}
