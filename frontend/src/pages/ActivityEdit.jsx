import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getActivityById, updateActivity } from '../services/activityService';
import useAuth from '../hooks/useAuth';
import ActivityForm from '../components/ActivityForm';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { isOwnActivity } from '../utils/ownership';

// Edición compartida: "Mis actividades" (organizador) y panel admin.
// El backend vuelve a verificar la propiedad; acá solo se evita mostrar un formulario inútil.
const ActivityEdit = ({ backTo = '/my-activities' }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await getActivityById(id);
        setActivity(data.activity);
      } catch {
        setError('No se pudo cargar la actividad');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  const handleSubmit = async (data) => {
    setSaving(true);
    try {
      await updateActivity(id, data);
      navigate(backTo, { state: { message: 'Cambios guardados.' } });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  const canEdit = activity && (isAdmin || isOwnActivity(activity, user));

  return (
    <div className="page">
      <div className="container container-form">
        <Link to={backTo} className="btn btn-ghost btn-sm back-link">
          ← Volver
        </Link>
        <div className="page-header">
          <h1 className="page-title">Editar actividad</h1>
          {activity && <p className="page-subtitle">{activity.title}</p>}
        </div>
        <ErrorMessage message={error || (activity && !canEdit ? 'Solo el organizador o un administrador pueden editar esta actividad.' : '')} />
        {canEdit && (
          <div className="card">
            <div className="card-body card-body-lg">
              <ActivityForm
                initialData={activity}
                onSubmit={handleSubmit}
                loading={saving}
                submitLabel="Guardar cambios"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityEdit;
