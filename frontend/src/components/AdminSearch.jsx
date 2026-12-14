// Buscador de los listados del panel admin. La búsqueda la resuelve la API sobre todas las páginas.
const AdminSearch = ({ id, label, placeholder, value, onChange }) => (
  <div className="filters-bar" role="search">
    <div className="filter-field filter-field-grow">
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="search" className="form-input" placeholder={placeholder}
        value={value} maxLength={100} onChange={(e) => onChange(e.target.value)} />
    </div>
    {value && (
      <button type="button" className="btn btn-ghost" onClick={() => onChange('')}>Limpiar búsqueda</button>
    )}
  </div>
);

export default AdminSearch;
