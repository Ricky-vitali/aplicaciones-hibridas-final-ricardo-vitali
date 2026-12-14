import { useState } from 'react';
import useAuth from '../hooks/useAuth';
import { updateProfile } from '../services/userService';
import ErrorMessage from '../components/ErrorMessage';

const Profile = () => {
  const { user, updateUser, isAdmin } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'El nombre debe tener al menos 2 caracteres';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Email inválido';
    if (form.newPassword || form.currentPassword || form.confirmPassword) {
      if (!form.currentPassword) errs.currentPassword = 'Ingresá tu contraseña actual';
      if (form.newPassword.length < 6) errs.newPassword = 'La nueva contraseña debe tener al menos 6 caracteres';
      if (form.confirmPassword !== form.newPassword) errs.confirmPassword = 'Las contraseñas no coinciden';
    }
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSuccess('');
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccess('');
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    const payload = { name: form.name.trim(), email: form.email.trim() };
    if (form.newPassword) {
      payload.currentPassword = form.currentPassword;
      payload.newPassword = form.newPassword;
    }

    setSaving(true);
    try {
      const data = await updateProfile(payload);
      updateUser(data.user);
      setForm((prev) => ({ ...prev, name: data.user.name, email: data.user.email, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setSuccess(form.newPassword ? 'Perfil y contraseña actualizados.' : 'Perfil actualizado.');
    } catch (error) {
      const message = error.response?.data?.message;
      if (message === 'Current password is incorrect') setErrors({ currentPassword: 'La contraseña actual es incorrecta' });
      else if (error.response?.status === 409) setErrors({ email: 'Ese email ya está registrado' });
      else setServerError(message || 'No se pudo actualizar el perfil');
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, type = 'text', autoComplete) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`profile-${name}`}>{label}</label>
      <input
        id={`profile-${name}`}
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        autoComplete={autoComplete}
        className={`form-input${errors[name] ? ' error' : ''}`}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `profile-${name}-error` : undefined}
      />
      {errors[name] && <span id={`profile-${name}-error`} className="form-error">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="page">
      <div className="container container-form">
        <div className="page-header">
          <h1 className="page-title">Mi perfil</h1>
          <p className="page-subtitle">
            Rol: <span className={`badge ${isAdmin ? 'badge-primary' : 'badge-secondary'}`}>{isAdmin ? 'Administrador' : 'Usuario'}</span>
          </p>
        </div>

        <div className="card">
          <div className="card-body card-body-lg">
            <ErrorMessage message={serverError} />
            {success && <div className="alert alert-success" role="status">{success}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Datos personales</legend>
                {field('name', 'Nombre', 'text', 'name')}
                {field('email', 'Email', 'email', 'email')}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">Cambiar contraseña</legend>
                <p className="form-hint mb-1">Completá estos campos solo si querés cambiarla.</p>
                {field('currentPassword', 'Contraseña actual', 'password', 'current-password')}
                {field('newPassword', 'Nueva contraseña', 'password', 'new-password')}
                {field('confirmPassword', 'Repetir nueva contraseña', 'password', 'new-password')}
              </fieldset>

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

export default Profile;
