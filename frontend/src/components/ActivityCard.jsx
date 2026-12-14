import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import FavoriteButton from './FavoriteButton';
import useAuth from '../hooks/useAuth';
import { isOwnActivity } from '../utils/ownership';
import { formatDate, formatPrice, isPastDate } from '../utils/format';

const AvailabilityBadge = ({ activity }) => {
  if (isPastDate(activity.date)) return <span className="badge badge-secondary">Finalizada</span>;
  if (activity.availableCapacity === undefined) return null;
  if (activity.availableCapacity <= 0) return <span className="badge badge-danger">Sin cupos</span>;
  if (activity.availableCapacity <= 5) return <span className="badge badge-warning">Pocos lugares</span>;
  return null;
};

const ActivityCard = ({ activity, onFavoriteChange }) => {
  const { user } = useAuth();
  const isMine = isOwnActivity(activity, user);

  return (
    <article className="card activity-card">
      <div className="activity-card-media">
        {activity.imageUrl ? (
          <img src={activity.imageUrl} alt="" className="activity-card-img" loading="lazy" />
        ) : (
          <div className="activity-card-img-placeholder" aria-hidden="true"><CategoryIcon category={activity.category} /></div>
        )}
        <FavoriteButton activityId={activity._id} activityTitle={activity.title} onChange={onFavoriteChange} />
      </div>

      <div className="activity-card-body">
        <div className="tags-row">
          <span className="badge badge-primary">{activity.category}</span>
          <AvailabilityBadge activity={activity} />
          {isMine && <span className="badge badge-success">Tu actividad</span>}
        </div>

        <h3 className="activity-card-title">{activity.title}</h3>

        <div className="activity-card-meta">
          <span className="meta-item"><Calendar size={16} aria-hidden="true" /> {formatDate(activity.date)}</span>
          <span className="meta-item"><MapPin size={16} aria-hidden="true" /> {activity.location}</span>
          {activity.availableCapacity !== undefined && !isPastDate(activity.date) && (
            <span className="meta-item">
              <Users size={16} aria-hidden="true" /> {Math.max(activity.availableCapacity, 0)} de {activity.capacity} cupos libres
            </span>
          )}
        </div>
      </div>

      <div className="activity-card-footer">
        <span className="price-display price-display-sm">{formatPrice(activity.price)}</span>
        <Link
          to={`/activities/${activity._id}`}
          className="btn btn-primary btn-sm"
          aria-label={`Ver detalles de ${activity.title}`}
        >
          Ver detalles
        </Link>
      </div>
    </article>
  );
};

export default ActivityCard;
