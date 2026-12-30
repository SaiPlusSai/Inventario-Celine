import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './button'

export function Pagination({ page, total, previous, next }: {
  page: number
  total?: number
  previous?: () => void
  next?: () => void
}) {
  return <div className="access-pagination" role="group" aria-label="Paginación">
    <span aria-live="polite">Página {page}{total !== undefined ? ` de ${total}` : ''}</span>
    <Button tone="secondary" type="button" disabled={!previous} onClick={previous}>
      <ChevronLeft size={16} aria-hidden="true" /> Anterior
    </Button>
    <Button tone="secondary" type="button" disabled={!next} onClick={next}>
      Siguiente <ChevronRight size={16} aria-hidden="true" />
    </Button>
  </div>
}
