import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, CalendarDays, ChartNoAxesCombined, ChevronDown, CircleHelp, LayoutDashboard, LogOut, Menu, Plus, Sprout, Target, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/habits', label: 'My habits', icon: Target },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/insights', label: 'Insights', icon: ChartNoAxesCombined },
]

const titles = { '/': 'Overview', '/habits': 'My habits', '/calendar': 'Calendar', '/insights': 'Insights' }

export function AppLayout() {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><span className="brand-icon"><Sprout size={19} strokeWidth={2.4} /></span><span>dayflow</span><button className="mobile-close icon-button" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={20} /></button></div>
        <div className="workspace-label">WORKSPACE <ChevronDown size={13} /></div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === 'My habits' && <span className="nav-count">•</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span className="tip-icon"><Activity size={16} /></span><p>Small steps, big change.</p><span>Keep showing up for yourself.</span></div>
          <button className="nav-link help-link"><CircleHelp size={18} /><span>Help & support</span></button>
          <div className="profile-row"><div className="avatar">{user?.name?.charAt(0).toUpperCase()}</div><div className="profile-copy"><strong>{user?.name}</strong><span>{user?.email}</span></div><button className="icon-button signout-button" aria-label="Sign out" title="Sign out" onClick={handleSignOut}><LogOut size={17} /></button></div>
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-separator">/</span><strong>{titles[location.pathname] || 'Overview'}</strong></div><button className="topbar-add" onClick={() => navigate('/habits?new=1')}><Plus size={16} /> New habit</button></header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  )
}
