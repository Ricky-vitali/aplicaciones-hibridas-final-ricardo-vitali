// Navegación entre páginas de un listado cargado con usePaginatedList.
// targetRef: título del listado. Al cambiar de página recibe la vista y el foco,
// porque los botones quedan debajo de los resultados.
const Pagination = ({ list, label, targetRef }) => {
  const { page, pageSize, total, setPage } = list;
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const goTo = (nextPage) => {
    setPage(nextPage);
    targetRef.current?.focus({ preventScroll: true });
    targetRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <nav className="pagination" aria-label={label}>
      <button type="button" className="btn btn-secondary" onClick={() => goTo(page - 1)} disabled={page <= 1}>
        Anterior
      </button>
      <span className="pagination-status">Página {page} de {totalPages}</span>
      <button type="button" className="btn btn-secondary" onClick={() => goTo(page + 1)} disabled={page >= totalPages}>
        Siguiente
      </button>
    </nav>
  );
};

export default Pagination;
