import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from './app'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Falta el contenedor de la aplicación.')

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { networkMode: 'always' } } })}>
      <HashRouter><App /></HashRouter>
    </QueryClientProvider>
  </StrictMode>,
)
