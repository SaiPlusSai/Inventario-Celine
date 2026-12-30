// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { App } from '../src/app'

afterEach(() => {
  cleanup()
  delete window.seline
})

it('muestra la carga, permite recuperarse de un error y navegar', async () => {
  const getServiceStatus = vi.fn()
    .mockResolvedValueOnce({ state: 'unavailable' })
    .mockResolvedValue({ state: 'ready' })
  window.seline = { getServiceStatus }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><App /></MemoryRouter>
    </QueryClientProvider>,
  )
  expect(screen.queryByText('Estado del sistema')).toBeNull()
  await userEvent.click(screen.getByRole('link', { name: 'Configuración' }))
  expect(screen.getByRole('heading', { name: 'Configuración' })).toBeTruthy()
  await screen.findByText('Servicio local no disponible')
  await userEvent.click(screen.getByRole('button', { name: 'Verificar conexión' }))
  await screen.findByText('Servicio local disponible')
  await userEvent.click(screen.getByRole('link', { name: 'Acerca del sistema' }))
  expect(screen.getByRole('heading', { name: 'Acerca del sistema' })).toBeTruthy()
})
