import { useState } from 'react'
import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState, type OnChangeFn } from '@tanstack/react-table'

export function InventoryTable<Row>({ data, columns, page = 0, pageSize = 30, rowKey, label, serverSort, onRowSelect, columnWidths }: {
  data: Row[]; columns: ColumnDef<Row>[]; page?: number; pageSize?: number; rowKey: (row: Row) => string; label: string
  serverSort?: { state: SortingState; change: OnChangeFn<SortingState> }
  onRowSelect?: (row: Row, element: HTMLTableRowElement) => void
  columnWidths?: string[]
}) {
  'use no memo'
  const [sorting, setSorting] = useState<SortingState>([])
  const table = useReactTable({
    data, columns, getRowId: rowKey, state: { sorting: serverSort?.state ?? sorting },
    onSortingChange: serverSort?.change ?? setSorting, manualSorting: Boolean(serverSort), enableMultiSort: false,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
  })
  return <div className="access-table-wrap"><table className="inventory-table" aria-label={label}>
    {columnWidths && <colgroup>{columnWidths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>}
    <thead>{table.getHeaderGroups().map(group => <tr key={group.id}>{group.headers.map(header => {
      const sorted = header.column.getIsSorted()
      const title = flexRender(header.column.columnDef.header, header.getContext())
      return <th key={header.id} scope="col" aria-sort={sorted ? sorted === 'asc' ? 'ascending' : 'descending' : undefined}>
        {header.column.getCanSort() ? <button type="button" className="inventory-sort" onClick={header.column.getToggleSortingHandler()}>
          {title}{sorted && <span aria-hidden="true">{sorted === 'asc' ? ' ↑' : ' ↓'}</span>}
        </button> : title}
      </th>
    })}</tr>)}</thead>
    <tbody>{table.getRowModel().rows.slice(page * pageSize, (page + 1) * pageSize).map(row => <tr key={row.id}
      className={onRowSelect ? 'selectable-row' : undefined} tabIndex={onRowSelect ? 0 : undefined}
      onClick={onRowSelect ? event => { if (!(event.target as HTMLElement).closest('button, a, input, select')) onRowSelect(row.original, event.currentTarget) } : undefined}
      onKeyDown={onRowSelect ? event => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault(); onRowSelect(row.original, event.currentTarget)
        }
      } : undefined}>
      {row.getVisibleCells().map(cell => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
    </tr>)}</tbody>
  </table></div>
}
