import { Link } from 'react-router-dom';
import { Calendar, ClipboardList, MapIcon } from 'lucide-react';
import useAuth from '../hooks/useAuth';

const FEATURES = [
  { icon: MapIcon, title: 'Explorá actividades', desc: 'Navegá por aventuras, gastronomía, cultura, deportes y más.' },
  { icon: Calendar, title: 'Reservá en segundos', desc: 'Encontrá el cupo disponible y reservá al instante.' },
  { icon: ClipboardList, title: 'Gestioná tus reservas', desc: 'Revisá y cancelá tus reservas activas cuando quieras.' },
];

const Home = () => {
  const { user } = useAuth();

  return (
    <div>
      <section className="hero">
        <div className="container">
          <h1 className="hero-title">Descubrí experiencias únicas</h1>
          <p className="hero-subtitle">
            ReservApp es tu plataforma para encontrar y reservar actividades increíbles cerca tuyo.
          </p>
          <div className="hero-actions">
            <Link to="/activities" className="btn btn-white btn-lg">
              Ver actividades
            </Link>
            {!user && (
              <Link to="/register" className="btn btn-outline-white btn-lg">
                Crear cuenta
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '2rem' }}>
            ¿Por qué ReservApp?
          </h2>
          <div className="grid grid-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card">
                <div className="card-body" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                    <f.icon size="1em" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{f.title}</h3>
                  <p className="text-muted text-sm">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 className="section-title">¿Listo para tu próxima aventura?</h2>
          <p className="text-muted mb-2">Explorá actividades disponibles y reservá tu lugar hoy.</p>
          <Link to="/activities" className="btn btn-primary btn-lg">
            Explorar actividades
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
