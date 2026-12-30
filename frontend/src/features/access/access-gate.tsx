import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import type { Session } from '@seline/desktop/contract'
import { Button } from '../../components/button'
import { ViewState } from '../../components/view-state'
import { AccessLayout, CredentialsForm } from './credentials-form'
import { requestAccess } from './access-service'

export type AccessContext = {
  session: Session
  selectBranch: (branchId: string) => Promise<void>
  logout: () => Promise<void>
}
const queryKey = ['local-access'] as const

export function AccessGate({ children }: { children: (context?: AccessContext) => ReactNode }) {
  const queryClient = useQueryClient()
  const state = useQuery({
    queryKey, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
    queryFn: async () => {
      const info = await requestAccess('state', undefined)
      const session = info.configured && !info.needsSetup ? await requestAccess('session', undefined) : null
      return { info, session }
    },
  })
  const expiresAt = state.data?.session?.expiresAt
  const refetch = state.refetch
  useEffect(() => {
    if (!expiresAt) return
    const timer = window.setTimeout(() => {
      void refetch().then(result => {
        if (!result.data?.session) {
          queryClient.removeQueries({ queryKey: ['access-admin'] })
          queryClient.removeQueries({ queryKey: ['inventory'] })
        }
      })
    }, Math.max(0, Date.parse(expiresAt) - Date.now()) + 500)
    return () => window.clearTimeout(timer)
  }, [expiresAt, queryClient, refetch])

  if (state.isPending) return <AccessLayout><ViewState kind="loading">Comprobando acceso…</ViewState></AccessLayout>

  if (state.error) return <AccessLayout>
    <h1>Acceso local</h1>
    <ViewState kind="error">{state.error.message}</ViewState>
    <div className="access-form"><Button onClick={() => void state.refetch()} disabled={state.isFetching}>
      {state.isFetching ? 'Comprobando…' : 'Volver a intentar'}
    </Button></div>
  </AccessLayout>

  const { info, session } = state.data
  if (!info.configured) return children()
  if (info.needsSetup) return <CredentialsForm key="setup" setupCount={info.branchCount} submit={async (username, password, branches) => {
    await requestAccess('setup', { username, password, branches })
    await state.refetch({ throwOnError: true })
  }} />

  function setSession(next: Session | null) {
    queryClient.setQueryData(queryKey, { info, session: next })
  }

  if (!session) return <CredentialsForm key="login" submit={async (username, password) => {
    setSession(await requestAccess('login', { username, password }))
  }} />

  return children({
    session,
    selectBranch: async branchId => {
      try { setSession(await requestAccess('branch', { branchId })) } catch (error) {
        if (await requestAccess('session', undefined) === null) setSession(null)
        throw error
      }
    },
    logout: async () => {
      await queryClient.cancelQueries({ queryKey: ['access-admin'] })
      queryClient.removeQueries({ queryKey: ['access-admin'] })
      await queryClient.cancelQueries({ queryKey: ['inventory'] })
      queryClient.removeQueries({ queryKey: ['inventory'] })
      try { await requestAccess('logout', undefined) } finally { setSession(null) }
    },
  })
}
