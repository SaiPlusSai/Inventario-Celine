import { Menu } from '@base-ui/react/menu'
import { ChevronUp, LogOut } from 'lucide-react'

export function UserProfileMenu({ username, role, onLogout }: {
  username: string
  role: string
  onLogout: () => Promise<void>
}) {
  return <div className="sidebar-session">
    <Menu.Root>
      <Menu.Trigger className="profile-trigger" aria-label={`Menú de perfil de ${username}`}>
        <span className="profile-avatar" aria-hidden="true">{username.trim().charAt(0).toLocaleUpperCase()}</span>
        <span className="profile-name">{username}</span>
        <ChevronUp className="profile-chevron" size={16} aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="profile-positioner" side="top" align="start" sideOffset={8}>
          <Menu.Popup className="profile-popup">
            <div className="profile-role"><span>Rol</span><strong>{role}</strong></div>
            <Menu.Separator className="profile-separator" />
            <Menu.Item className="profile-item" onClick={() => void onLogout().catch(() => undefined)}>
              <LogOut size={17} aria-hidden="true" /> Cerrar sesión
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
}
