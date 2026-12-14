import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // En celulares el menú se cierra al cambiar de página.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="ReservApp, ir al inicio">
          Reserv<span>App</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">{menuOpen ? 'Cerrar menú' : 'Abrir menú'}</span>
          <span className="nav-toggle-bar" aria-hidden="true" />
        </button>

        <nav id="main-menu" className={`navbar-links${menuOpen ? ' open' : ''}`} aria-label="Principal">
          <NavLink to="/activities" className={navClass}>Actividades</NavLink>

          {user ? (
            <>
              <NavLink to="/my-reservations" className={navClass}>Mis reservas</NavLink>
              <NavLink to="/my-activities" className={navClass}>Mis actividades</NavLink>
              <NavLink to="/favorites" className={navClass}>Favoritos</NavLink>
              {isAdmin && <NavLink to="/admin/activities" className={navClass}>Admin</NavLink>}

              <NavLink to="/profile" className={({ isActive }) => `nav-user${isActive ? ' active' : ''}`}>
                <span className="nav-avatar" aria-hidden="true">{user.name?.charAt(0).toUpperCase()}</span>
                <span>{user.name}</span>
                {isAdmin && <span className="nav-badge">admin</span>}
              </NavLink>

              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Salir
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>Ingresar</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">Registrarse</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
