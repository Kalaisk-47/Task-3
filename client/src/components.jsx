import { NavLink, useNavigate } from 'react-router-dom';
import { Clock3, LogOut, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useAuth } from './context/AuthContext';

export function Logo({ light = false }) {
  return <NavLink to="/" className={`logo ${light ? 'logo-light' : ''}`}><span className="logo-mark"><UtensilsCrossed size={20} /></span><span>Campus<span>Bite</span></span></NavLink>;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function signOut() { logout(); navigate('/'); }
  return <nav className="navbar">
    <Logo />
    <div className="nav-links">
      <a href="/#how">How it works</a>      <a href="/#shops">Cafeterias</a>
      <NavLink to="/worker-login" className="btn btn-ghost worker-login-link">Worker login</NavLink>
      {user ? <>
        <NavLink to={user.role === 'student' ? '/student' : user.role === 'owner' ? '/owner' : '/admin'}>Dashboard</NavLink>
        {user.role === 'student' && <NavLink to="/cart" className="icon-link"><ShoppingBag size={19} /></NavLink>}
        <button className="nav-profile" onClick={signOut}><span>{user.name?.charAt(0)}</span><LogOut size={17} /></button>
      </> : <><NavLink to="/login" className="btn btn-ghost">Log in</NavLink><NavLink to="/register" className="btn btn-primary">Get started</NavLink></>}
    </div>
  </nav>;
}

export function DashboardLayout({ title, children, role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = role === 'student'
    ? [['/student','Overview'], ['/shops','Browse shops'], ['/cart','My cart'], ['/student/orders','My orders']]
    : role === 'owner'
    ? [['/owner','Overview'], ['/owner/orders','Incoming orders'], ['/owner/menu','Menu']]
    : [['/admin','Overview'], ['/admin/orders','Orders'], ['/admin/users','Users'], ['/admin/shops','Shops']];
  function signOut() { logout(); navigate('/'); }
  return <div className="dashboard-shell">
    <aside className="sidebar">
      <Logo light />
      <div className="side-links">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === `/${role}`}><span>{label}</span></NavLink>)}</div>
      <button className="side-user" onClick={signOut}><span className="avatar">{user?.name?.charAt(0)}</span><span><b>{user?.name}</b><small>{role}</small></span><LogOut size={16} /></button>
    </aside>
    <main className="dashboard-main"><header className="dashboard-header"><div><small>CampusBite workspace</small><h1>{title}</h1></div><div className="header-clock"><Clock3 size={18}/><span>{new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></div></header>{children}</main>
  </div>;
}

export function PageLoader() { return <div className="page-loader"><span /><span /><span /></div>; }
