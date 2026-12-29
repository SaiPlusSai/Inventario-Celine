import { useQuery } from '@tanstack/react-query'
import { getServiceStatus } from './service'

export function useServiceStatus() {
  return useQuery({
    queryKey: ['service-status'],
    queryFn: getServiceStatus,
    retry: false,
    refetchOnWindowFocus: false,
  })
}
