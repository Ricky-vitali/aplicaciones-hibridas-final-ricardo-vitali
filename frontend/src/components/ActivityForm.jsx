import { useState } from 'react';
import { Lock } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import DateTimePicker from './DateTimePicker';
import { formatDateTime, isPastDate } from '../utils/format';
import { ACTIVITY_TIME_ZONE_LABEL, fromZonedInput, toZonedInput, todayInZone } from '../utils/timezone';

const CATEGORIES = [
  'Aventura', 'Arte y Cultura', 'Gastronomía', 'Danza',
  'Ciencia', 'Deportes', 'Turismo', 'Educación', 'Música', 'Bienestar',
];

// Props de accesibilidad para un campo con posible error.
const fieldProps = (name, errors) => ({
  id: `activity-${name}`,
  name,
  'aria-invalid': errors[name] ? true : undefined,
  'aria-describedby': errors[name] ? `activity-${name}-error` : undefined,
});

const FieldError = ({ name, errors }) =>
  errors[name] ? <span id={`activity-${name}-error`} className="form-error" role="alert">{errors[name]}</span> : null;

// Formulario único para crear y editar: lo usan "Mis actividades" y el panel admin.
const ActivityForm = ({ initialData = {}, onSubmit, loading, submitLabel = 'Guardar' }) => {
  const isEdit = Boolean(initialData._id);
  // Lugares ocupados por reservas activas (no cantidad de reservas).
  const reservedSeats = initialData.reservedCount || 0;
  // Con reservas activas, la fecha y el horario quedan bloqueados (regla también aplicada en el backend).
  const dateLocked = isEdit && reservedSeats > 0;
  const initialDateTime = toZonedInput(initialData.date);

  const [form, setForm] = useState({
    title: initialData.title || '',
    description: initialData.description || '',
    category: initialData.category || '',
    date: initialDateTime.date,
    time: initialDateTime.time,
    location: initialData.location || '',
    capacity: initialData.capacity ?? '',
    price: initialData.price ?? '',
    imageUrl: initialData.imageUrl || '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const dateUnchanged = isEdit && form.date === initialDateTime.date && form.time === initialDateTime.time;

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'El título es requerido';
    else if (form.title.trim().length < 3) errs.title = 'El título debe tener al menos 3 caracteres';
    if (!form.description.trim()) errs.description = 'La descripción es requerida';
    if (!form.category) errs.category = 'La categoría es requerida';
    if (!dateLocked && !dateUnchanged) {
      if (!form.date) errs.date = 'Elegí un día en el calendario';
      else if (!form.time) errs.date = 'Elegí la hora y los minutos';
      else if (new Date(fromZonedInput(form.date, form.time)) <= new Date()) {
        errs.date = 'La fecha y hora deben ser posteriores al momento actual (hora de Argentina)';
      }
    }
    if (!form.location.trim()) errs.location = 'La ubicación es requerida';
    if (form.capacity === '') errs.capacity = 'La capacidad es requerida';
    else if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1) {
      errs.capacity = 'La capacidad debe ser un número entero mayor a 0';
    } else if (Number(form.capacity) < reservedSeats) {
      errs.capacity = `La capacidad no puede ser menor a los ${reservedSeats} lugares ya reservados`;
    }
    if (form.price !== '' && Number(form.price) < 0) errs.price = 'El precio no puede ser negativo';
    if (form.imageUrl.trim() && !/^https?:\/\/\S+$/i.test(form.imageUrl.trim())) {
      errs.imageUrl = 'Ingresá una URL que empiece con http:// o https://';
    }
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleDateTimeChange = ({ date, time }) => {
    setForm((prev) => ({ ...prev, date, time }));
    if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const { time, ...fields } = form;
    try {
      await onSubmit({
        ...fields,
        // Sin cambios se reenvía el instante original exacto: editar no desplaza la fecha.
        date: dateLocked || dateUnchanged ? initialData.date : fromZonedInput(form.date, form.time),
        capacity: Number(form.capacity),
        price: form.price !== '' ? Number(form.price) : 0,
        imageUrl: form.imageUrl.trim() || null,
      });
    } catch (error) {
      const data = error.response?.data;
      const detail = data?.errors?.map((err) => err.message).join(', ');
      setServerError(detail || data?.message || 'Error al guardar la actividad');
    }
  };

  const inputClass = (name) => `form-input${errors[name] ? ' error' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={serverError} />

      <div className="form-group">
        <label className="form-label" htmlFor="activity-title">Título *</label>
        <input {...fieldProps('title', errors)} value={form.title} onChange={handleChange}
          className={inputClass('title')} placeholder="Ej: Senderismo en la Montaña" />
        <FieldError name="title" errors={errors} />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="activity-description">Descripción *</label>
        <textarea {...fieldProps('description', errors)} value={form.description} onChange={handleChange}
          className={inputClass('description')} rows={4} placeholder="Describí la actividad..." />
        <FieldError name="description" errors={errors} />
      </div>

      <fieldset className="form-group datetime-fieldset">
        <legend className="form-label field-legend">Fecha y hora *</legend>
        {dateLocked ? (
          <div className="locked-field">
            <p className="locked-value">
              <Lock size={16} aria-hidden="true" /> {formatDateTime(initialData.date)} h
            </p>
            <p className="form-hint m-0">
              {ACTIVITY_TIME_ZONE_LABEL}. La fecha y el horario no se pueden modificar porque hay {reservedSeats}{' '}
              {reservedSeats === 1 ? 'lugar reservado' : 'lugares reservados'} en reservas activas.
              Si esas reservas se cancelan, vas a poder cambiarlos.
            </p>
          </div>
        ) : (
          <>
            <DateTimePicker
              id="activity-date"
              date={form.date}
              time={form.time}
              onChange={handleDateTimeChange}
              // Para elegir una fecha nueva solo se habilitan días desde hoy (hora de Argentina).
              minDate={todayInZone()}
              error={errors.date}
              errorId="activity-date-error"
            />
            <FieldError name="date" errors={errors} />
            {isEdit && dateUnchanged && isPastDate(initialData.date) && (
              <span className="form-hint">
                Esta actividad ya finalizó. Podés editar los demás datos: si no elegís otra fecha, se conserva la original.
              </span>
            )}
          </>
        )}
      </fieldset>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="activity-category">Categoría *</label>
          <select {...fieldProps('category', errors)} value={form.category} onChange={handleChange}
            className={inputClass('category')}>
            <option value="">Seleccionar...</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <FieldError name="category" errors={errors} />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="activity-capacity">Capacidad *</label>
          <input type="number" {...fieldProps('capacity', errors)} value={form.capacity} onChange={handleChange}
            min={Math.max(reservedSeats, 1)} step="1" className={inputClass('capacity')} placeholder="Ej: 20" />
          {errors.capacity
            ? <FieldError name="capacity" errors={errors} />
            : reservedSeats > 0 && (
              <span className="form-hint">Hay {reservedSeats} lugar{reservedSeats !== 1 ? 'es' : ''} reservado{reservedSeats !== 1 ? 's' : ''}: la capacidad no puede ser menor.</span>
            )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="activity-price">Precio (ARS)</label>
          <input type="number" {...fieldProps('price', errors)} value={form.price} onChange={handleChange}
            min="0" step="0.01" className={inputClass('price')} placeholder="0 = Gratis" />
          <FieldError name="price" errors={errors} />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="activity-location">Ubicación *</label>
          <input {...fieldProps('location', errors)} value={form.location} onChange={handleChange}
            className={inputClass('location')} placeholder="Ej: Parque Nacional, Bariloche" />
          <FieldError name="location" errors={errors} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="activity-imageUrl">URL de imagen (opcional)</label>
        <input type="url" {...fieldProps('imageUrl', errors)} value={form.imageUrl} onChange={handleChange}
          className={inputClass('imageUrl')} placeholder="https://..." />
        {errors.imageUrl
          ? <FieldError name="imageUrl" errors={errors} />
          : <span className="form-hint">Imagen que se muestra en la tarjeta y el detalle.</span>}
      </div>

      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
        {loading ? 'Guardando...' : submitLabel}
      </button>
    </form>
  );
};

export default ActivityForm;
