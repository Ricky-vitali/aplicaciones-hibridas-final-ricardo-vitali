import {
  Flower2, GraduationCap, Guitar, Luggage, Mountain, Music, Palette, Pin, Telescope, Utensils, Volleyball,
} from 'lucide-react';

const CATEGORY_ICONS = {
  'Aventura': Mountain,
  'Arte y Cultura': Palette,
  'Gastronomía': Utensils,
  'Danza': Music,
  'Ciencia': Telescope,
  'Deportes': Volleyball,
  'Turismo': Luggage,
  'Educación': GraduationCap,
  'Música': Guitar,
  'Bienestar': Flower2,
};

// Ícono decorativo para las actividades sin imagen. Hereda el tamaño de texto del contenedor.
const CategoryIcon = ({ category }) => {
  const Icon = CATEGORY_ICONS[category] || Pin;
  return <Icon size="1em" strokeWidth={1.5} aria-hidden="true" />;
};

export default CategoryIcon;
