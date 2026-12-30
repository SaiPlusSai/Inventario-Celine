import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { ArrowRight } from 'lucide-react'
import { Button } from '../../components/button'
import { editorialPhoto } from './access-artwork'

const mark = new URL('./assets/login-mark.svg?no-inline', import.meta.url).href

export function AccessLayout({ children }: { children: ReactNode }) {
  const [photoState, setPhotoState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  return (
    <div className="access-layout">
      <main className="access-main">
        <div className="access-brand">
          <span className="access-mark"><img src={mark} alt="" width="24" height="24" /></span>
          <div><div className="brand-name">Seline<span aria-hidden="true">.</span></div><p>Colección de Melvi Franco</p></div>
        </div>
        <div className="access-content">{children}</div>
      </main>
      <div className="access-photo" data-photo={photoState} aria-hidden="true">
        {photoState !== 'ready' && <div className="access-photo-fallback">
          <span className="brand-name">Seline<span>.</span></span>
          <span>Colección de Melvi Franco</span>
        </div>}
        {photoState !== 'unavailable' && <img src={editorialPhoto} alt="" width={1024} height={1280}
          decoding="async" onLoad={() => setPhotoState('ready')} onError={() => setPhotoState('unavailable')} />}
      </div>
    </div>
  )
}

type CredentialsFields = { username: string; password: string; branchOne: string; branchTwo: string }
export function CredentialsForm({ setupCount, submit }: {
  setupCount?: number
  submit: (username: string, password: string, branches: string[]) => Promise<void>
}) {
  const setup = setupCount !== undefined
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<CredentialsFields>()
  const title = setup ? 'Configurar acceso' : 'Iniciar sesión'
  const onSubmit = handleSubmit(async values => {
    const branches = [values.branchOne, values.branchTwo].filter(Boolean)
    try { await submit(values.username, values.password, branches) } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'No se pudo completar la operación.' })
    }
  })
  return (
    <AccessLayout>
      <h1>{title}</h1>
      <p className="intro">{setup
        ? 'Crea la cuenta del administrador general de esta instalación.'
        : 'Ingresa con tu cuenta para acceder al inventario.'}</p>
      <form className="access-form" onSubmit={onSubmit} noValidate>
        <label>Usuario
          <input {...register('username', { required: 'Escribe tu usuario.', pattern: {
            value: /^[a-z0-9][a-z0-9._-]{2,63}$/i, message: 'Usa de 3 a 64 letras, números, puntos, guiones o guiones bajos.',
          } })} autoComplete="username" spellCheck={false} aria-invalid={Boolean(errors.username)}
          aria-describedby={errors.username ? 'username-error' : undefined} />
        </label>
        {errors.username && <p id="username-error" className="access-error">{errors.username.message}</p>}
        <label>Contraseña
          <input {...register('password', { required: 'Escribe tu contraseña.', minLength: setup ? {
            value: 12, message: 'Usa al menos 12 caracteres.',
          } : undefined, maxLength: { value: 128, message: 'Usa como máximo 128 caracteres.' } })}
            type="password" autoComplete={setup ? 'new-password' : 'current-password'}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined} />
        </label>
        {errors.password && <p id="password-error" className="access-error">{errors.password.message}</p>}
        {setupCount !== undefined && setupCount < 2 && (
          <label>{setupCount === 0 ? 'Primera sucursal' : 'Sucursal restante'}
            <input {...register('branchOne', { required: 'Escribe el nombre de la sucursal.', maxLength: 80 })}
              aria-invalid={Boolean(errors.branchOne)} aria-describedby={errors.branchOne ? 'branch-one-error' : undefined} />
          </label>
        )}
        {errors.branchOne && <p id="branch-one-error" className="access-error">{errors.branchOne.message || 'Usa hasta 80 caracteres.'}</p>}
        {setupCount === 0 && <label>Segunda sucursal
          <input {...register('branchTwo', { required: 'Escribe el nombre de la sucursal.', maxLength: 80 })}
            aria-invalid={Boolean(errors.branchTwo)} aria-describedby={errors.branchTwo ? 'branch-two-error' : undefined} />
        </label>}
        {errors.branchTwo && <p id="branch-two-error" className="access-error">{errors.branchTwo.message || 'Usa hasta 80 caracteres.'}</p>}
        {errors.root && <p role="alert" className="access-error">{errors.root.message}</p>}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (setup ? 'Guardando…' : 'Comprobando…') : (setup ? 'Crear administrador' : title)}
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </form>
    </AccessLayout>
  )
}
