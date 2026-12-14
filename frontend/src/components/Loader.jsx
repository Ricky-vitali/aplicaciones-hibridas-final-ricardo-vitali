const Loader = ({ text = 'Cargando...' }) => (
  <div className="loader-container" role="status" aria-live="polite">
    <div style={{ textAlign: 'center' }}>
      <div className="loader" aria-hidden="true" />
      {text && <p className="text-muted text-sm mt-1">{text}</p>}
    </div>
  </div>
);

export default Loader;
