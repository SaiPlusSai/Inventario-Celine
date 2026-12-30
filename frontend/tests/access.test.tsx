// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CredentialsForm } from '../src/features/access/credentials-form'

afterEach(cleanup)

it('muestra la identidad de Seline si la fotografía no carga', () => {
  const { container } = render(<CredentialsForm submit={vi.fn()} />)
  const panel = container.querySelector('.access-photo')!
  fireEvent.error(panel.querySelector('img')!)
  expect(panel.querySelector('img')).toBeNull()
  expect(panel).toHaveProperty('textContent', 'Seline.Colección de Melvi Franco')
  expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeTruthy()
})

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
