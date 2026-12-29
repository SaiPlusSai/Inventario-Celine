// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CredentialsForm } from '../src/features/access/credentials-form'

afterEach(cleanup)

it('valida campos, mantiene el foco y muestra el rechazo del inicio local', async () => {
  const user = userEvent.setup()
  const submit = vi.fn().mockRejectedValue(new Error('Usuario o contraseña incorrectos.'))
  render(<CredentialsForm submit={submit} />)
  const username = screen.getByRole('textbox', { name: 'Usuario' })
  const submitButton = screen.getByRole('button', { name: 'Iniciar sesión' })

  await user.click(submitButton)
  await screen.findByText('Escribe tu usuario.')
  expect(document.activeElement).toBe(username)
  expect(submit).not.toHaveBeenCalled()

  await user.type(username, 'empleada')
  await user.type(screen.getByLabelText('Contraseña'), 'clave de prueba')
  await user.click(submitButton)
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Usuario o contraseña incorrectos.')
  expect(submit).toHaveBeenCalledWith('empleada', 'clave de prueba', [])
})
