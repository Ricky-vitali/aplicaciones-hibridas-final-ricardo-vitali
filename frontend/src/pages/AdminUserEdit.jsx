import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getUserById, updateUser } from '../services/userService';
import useAuth from '../hooks/useAuth';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const AdminUserEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, updateUser: updateSession } = useAuth();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const isSelf = id === currentUser._id;

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getUserById(id);
        setForm({ name: data.user.name, email: data.user.email, role: data.user.role });
      } catch {
        setLoadError('No se pudo cargar el usuario');
      }
    };
    fetchUser();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'El nombre debe tener al menos 2 caracteres';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Email inválido';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSaving(true);
    try {
      const data = await updateUser(id, { name: form.name.trim(), email: form.email.trim(), role: form.role });
      if (isSelf) {
        updateSession(data.user);
        // Si el admin se quitó su propio rol, ya no puede ver el panel.
        if (data.user.role !== 'admin') { navigate('/'); return; }
      }
      navigate('/admin/users');
    } catch (error) {
      const message = error.response?.data?.message;
      if (error.response?.status === 409) setErrors({ email: 'Ese email ya está registrado' });
      else if (message === 'The application must keep at least one admin') {
        setServerError('No se puede quitar el rol al último administrador.');
      } else setServerError(message || 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return (
    <div className="page"><div className="container container-form"><ErrorMessage message={loadError} />
      <Link to="/admin/users" className="btn btn-secondary">← Volver</Link></div></div>
  );
  if (!form) return <Loader />;

  return (
    <div className="page">
      <div className="container container-form">
        <Link to="/admin/users" className="btn btn-ghost btn-sm back-link">← Volver</Link>
        <div className="page-header">
          <h1 className="page-title">Editar usuario</h1>
          <p className="page-subtitle">La contraseña solo la puede cambiar cada usuario desde su perfil.</p>
        </div>
        <div className="card">
          <div className="card-body card-body-lg">
            <ErrorMessage message={serverError} />
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="user-name">Nombre</label>
                <input id="user-name" name="name" value={form.name} onChange={handleChange}
                  className={`form-input${errors.name ? ' error' : ''}`}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'user-name-error' : undefined} />
                {errors.name && <span id="user-name-error" className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-email">Email</label>
                <input id="user-email" type="email" name="email" value={form.email} onChange={handleChange}
                  className={`form-input${errors.email ? ' error' : ''}`}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? 'user-email-error' : undefined} />
                {errors.email && <span id="user-email-error" className="form-error">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-role">Rol</label>
                <select id="user-role" name="role" value={form.role} onChange={handleChange} className="form-input"
                  aria-describedby={isSelf ? 'user-role-hint' : undefined}>
                  <option value="user">Usuario</option>
                  <option value="admin">Administrador</option>
                </select>
                {isSelf && (
                  <span id="user-role-hint" className="form-hint">
                    Estás editando tu propia cuenta: si dejás de ser admin perderás acceso al panel.
                  </span>
                )}
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUserEdit;
