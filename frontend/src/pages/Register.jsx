import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import ErrorMessage from '../components/ErrorMessage';

const FIELDS = [
  { name: 'name', label: 'Nombre', type: 'text', placeholder: 'Tu nombre', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'tu@email.com', autoComplete: 'email' },
  { name: 'password', label: 'Contraseña', type: 'password', placeholder: 'Mínimo 6 caracteres', autoComplete: 'new-password' },
];

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'El nombre es requerido';
    else if (form.name.trim().length < 2) errs.name = 'El nombre debe tener al menos 2 caracteres';
    if (!form.email.trim()) errs.email = 'El email es requerido';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Email inválido';
    if (!form.password) errs.password = 'La contraseña es requerida';
    else if (form.password.length < 6) errs.password = 'La contraseña debe tener al menos 6 caracteres';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register(form);
      navigate('/activities');
    } catch (error) {
      setServerError(error.response?.status === 409
        ? 'Ya existe una cuenta con ese email'
        : error.response?.data?.message || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Crear cuenta</h1>
        <p className="auth-subtitle">Unite a ReservApp y empezá a reservar</p>

        <ErrorMessage message={serverError} />

        <form onSubmit={handleSubmit} noValidate>
          {FIELDS.map((field) => (
            <div className="form-group" key={field.name}>
              <label className="form-label" htmlFor={`register-${field.name}`}>{field.label}</label>
              <input
                id={`register-${field.name}`}
                type={field.type}
                name={field.name}
                value={form[field.name]}
                onChange={handleChange}
                className={`form-input${errors[field.name] ? ' error' : ''}`}
                aria-invalid={errors[field.name] ? true : undefined}
                aria-describedby={errors[field.name] ? `register-${field.name}-error` : undefined}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
              />
              {errors[field.name] && (
                <span id={`register-${field.name}-error`} className="form-error">{errors[field.name]}</span>
              )}
            </div>
          ))}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <div className="auth-footer">
          ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
