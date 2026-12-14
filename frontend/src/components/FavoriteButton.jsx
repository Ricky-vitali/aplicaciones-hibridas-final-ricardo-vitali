import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heart } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useFavorites from '../hooks/useFavorites';

// variant "overlay": botón redondo sobre la imagen de la tarjeta.
// variant "inline": botón con texto, usado en el detalle.
const FavoriteButton = ({ activityId, activityTitle, variant = 'overlay', onChange }) => {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const saved = isFavorite(activityId);

  const handleClick = async () => {
    if (!user) {
      navigate('/login', {
        state: { from: location, message: 'Iniciá sesión para guardar actividades en tus favoritos.' },
      });
      return;
    }
    setPending(true);
    setError('');
    try {
      await toggleFavorite(activityId);
      onChange?.();
    } catch {
      setError('No se pudo actualizar favoritos');
    } finally {
      setPending(false);
    }
  };

  // El mismo corazón en los dos estados: contorno (no guardada) o relleno (.is-saved en global.css).
  // El texto, visible o accesible, describe la acción y cambia con el estado. Por eso no se usa
  // aria-pressed, que anunciaría el estado dos veces.
  const isOverlay = variant === 'overlay';
  const actionText = saved ? 'Quitar de favoritos' : 'Agregar a favoritos';

  return (
    <span className={`fav-wrapper fav-wrapper-${variant}`}>
      <button
        type="button"
        className={`fav-btn fav-btn-${variant}${saved ? ' is-saved' : ''}`}
        aria-label={isOverlay ? `${actionText}: ${activityTitle}` : undefined}
        title={actionText}
        onClick={handleClick}
        disabled={pending}
      >
        <Heart size={20} aria-hidden="true" />
        {!isOverlay && <span>{actionText}</span>}
      </button>
      {error && <span className="fav-error" role="alert">{error}</span>}
    </span>
  );
};

export default FavoriteButton;
