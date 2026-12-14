import { Link } from 'react-router-dom';
import { MapIcon } from 'lucide-react';

const NotFound = () => (
  <div className="page">
    <div className="container">
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true"><MapIcon size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
        <h1 className="empty-state-title" style={{ fontSize: '1.5rem' }}>Página no encontrada</h1>
        <p className="empty-state-text">La página que buscás no existe o fue movida.</p>
        <Link to="/" className="btn btn-primary">Volver al inicio</Link>
      </div>
    </div>
  </div>
);

export default NotFound;
