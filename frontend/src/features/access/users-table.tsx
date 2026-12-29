import { useMemo, useState } from 'react'
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel,
  useReactTable, type ColumnDef, type SortingState } from '@tanstack/react-table'
import type { AdminData } from '@seline/desktop/contract'

type User = AdminData['users'][number]

export function UsersTable({ data, edit, currentUsername }: { data: AdminData; edit: (id: string) => void; currentUsername: string }) {
  'use no memo' // TanStack Table manages the table instance across renders.
  const [search, setSearch] = useState('')
  const [roleId, setRoleId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [enabled, setEnabled] = useState('')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'username', desc: false }])
  const users = useMemo(() => data.users.filter(user =>
    user.username.toLowerCase().includes(search.toLowerCase().trim())
    && (!roleId || user.roleId === roleId)
    && (!branchId || user.branchId === branchId)
    && (!enabled || String(user.enabled) === enabled),
  ), [data.users, search, roleId, branchId, enabled])
  const columns = useMemo<ColumnDef<User>[]>(() => [
    { accessorKey: 'username', header: 'Usuario' },
    { accessorFn: user => data.roles.find(role => role.id === user.roleId)?.name ?? 'Rol sin nombre', id: 'role', header: 'Rol' },
    { accessorFn: user => user.branchId ? data.branches.find(branch => branch.id === user.branchId)?.name ?? 'Sucursal asignada' : 'Ambas sucursales', id: 'branch', header: 'Sucursal' },
    { accessorFn: user => user.enabled ? 'Activo' : 'Inactivo', id: 'status', header: 'Estado',
      cell: ({ row }) => <span className={row.original.enabled ? 'access-badge' : 'access-badge access-badge-inactive'}>
        {row.original.enabled ? 'Activo' : 'Inactivo'}</span> },
    { id: 'actions', header: 'Acciones', enableSorting: false, cell: ({ row }) =>
      row.original.roleId !== 'general-administrator' && row.original.username !== currentUsername
        ? <button type="button" className="access-link" aria-label={`Editar a ${row.original.username}`}
            onClick={() => edit(row.original.id)}>Editar</button> : '—' },
  ], [data.roles, data.branches, edit, currentUsername])
  const table = useReactTable({
    data: users, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(), getRowId: row => row.id,
    initialState: { pagination: { pageSize: 8 } },
  })
  const rows = table.getRowModel().rows
  return <section className="access-card users-table" aria-label="Usuarios">
    <div className="access-filters">
      <label>Buscar usuario<input type="search" value={search} onChange={event => {
        setSearch(event.target.value)
        table.setPageIndex(0)
      }} /></label>
      <label>Rol<select value={roleId} onChange={event => { setRoleId(event.target.value); table.setPageIndex(0) }}>
        <option value="">Todos</option>{data.roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select></label>
      <label>Sucursal<select value={branchId} onChange={event => { setBranchId(event.target.value); table.setPageIndex(0) }}>
        <option value="">Todas</option>{data.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
      </select></label>
      <label>Estado<select value={enabled} onChange={event => { setEnabled(event.target.value); table.setPageIndex(0) }}>
        <option value="">Todos</option><option value="true">Activo</option><option value="false">Inactivo</option>
      </select></label>
    </div>
    <div className="access-table-wrap"><table aria-label="Cuentas locales">
      <thead>{table.getHeaderGroups().map(group => <tr key={group.id}>{group.headers.map(header => {
        const sorted = header.column.getIsSorted()
        return <th key={header.id} scope="col" aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}>
          {header.column.getCanSort() ? <button className="access-sort" type="button" onClick={header.column.getToggleSortingHandler()}>
            {flexRender(header.column.columnDef.header, header.getContext())}
            {sorted && <span aria-hidden="true">{sorted === 'asc' ? ' ↑' : ' ↓'}</span>}
          </button> : flexRender(header.column.columnDef.header, header.getContext())}
        </th>
      })}</tr>)}</thead>
      <tbody>{rows.length ? rows.map(row => <tr key={row.id}>
        {row.getVisibleCells().map(cell => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
      </tr>) : <tr><td colSpan={columns.length}>No hay usuarios que coincidan con los filtros.</td></tr>}</tbody>
    </table></div>
    <div className="access-pagination">
      <button type="button" className="access-link" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>Anterior</button>
      <span aria-live="polite">Página {table.getState().pagination.pageIndex + 1} de {Math.max(1, table.getPageCount())}</span>
      <button type="button" className="access-link" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>Siguiente</button>
    </div>
  </section>
}
