import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/admin/activities', label: 'Actividades' },
  { to: '/admin/reservations', label: 'Reservas' },
  { to: '/admin/users', label: 'Usuarios' },
];

// Pestañas del BackOffice, compartidas por todas las páginas de administración.
const AdminNav = () => (
  <nav className="admin-nav" aria-label="Secciones de administración">
    <span className="admin-nav-label">Panel admin</span>
    <div className="admin-nav-links">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}
        >
          {link.label}
        </NavLink>
      ))}
    </div>
  </nav>
);

export default AdminNav;
