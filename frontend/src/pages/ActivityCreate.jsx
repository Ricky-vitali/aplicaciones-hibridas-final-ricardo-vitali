import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createActivity } from '../services/activityService';
import ActivityForm from '../components/ActivityForm';

// Se usa desde "Mis actividades" (backTo="/my-activities") y desde el panel admin.
// En ambos casos el organizador es el usuario autenticado: lo asigna el backend.
const ActivityCreate = ({ backTo = '/my-activities' }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      await createActivity(data);
      navigate(backTo, { state: { message: 'Actividad publicada.' } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container container-form">
        <Link to={backTo} className="btn btn-ghost btn-sm back-link">
          ← Volver
        </Link>
        <div className="page-header">
          <h1 className="page-title">Nueva actividad</h1>
          <p className="page-subtitle">Completá los datos. La actividad se publica al guardarla y vos quedás como organizador.</p>
        </div>
        <div className="card">
          <div className="card-body card-body-lg">
            <ActivityForm onSubmit={handleSubmit} loading={loading} submitLabel="Publicar actividad" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityCreate;
