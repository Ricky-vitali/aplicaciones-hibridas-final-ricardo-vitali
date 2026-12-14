import { useState, useEffect, useRef, useCallback } from 'react';

// Carga una página de un listado de la API ({ ..., total, page, limit }).
// - fetchPage: función de services que recibe { ...filters, page, limit }. Debe ser estable.
// - filters: al cambiar vuelve a la página 1. debounce evita un pedido por tecla al escribir.
// - reload(): vuelve a pedir la página actual después de una modificación, sin ocultar la lista.
const usePaginatedList = (fetchPage, { pageSize, filters = {}, debounce = 0 }) => {
  const filtersKey = JSON.stringify(filters);
  const [currentKey, setCurrentKey] = useState(filtersKey);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const loadedKey = useRef(filtersKey);
  const silent = useRef(false);

  // Filtros y página 1 se aplican en el mismo render: así se hace un solo pedido.
  if (currentKey !== filtersKey) {
    setCurrentKey(filtersKey);
    setPage(1);
  }

  useEffect(() => {
    // Al cambiar filtros o página, la limpieza del efecto marca este pedido como viejo:
    // aunque su respuesta llegue después, se descarta.
    let isCurrent = true;
    if (!silent.current) setLoading(true);
    silent.current = false;
    setError(null);

    const load = async () => {
      loadedKey.current = filtersKey;
      try {
        const result = await fetchPage({ ...JSON.parse(filtersKey), page, limit: pageSize });
        if (!isCurrent) return;

        // La página pudo dejar de existir (ej. se eliminó su último elemento): se muestra la última.
        const lastPage = Math.max(Math.ceil(result.total / pageSize), 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setData(result);
      } catch (err) {
        if (!isCurrent) return;
        setData(null);
        setError(err);
      }
      setLoading(false);
    };

    const timer = setTimeout(load, loadedKey.current === filtersKey ? 0 : debounce);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [fetchPage, filtersKey, page, pageSize, debounce, reloadCount]);

  const hasData = data !== null;
  const reload = useCallback(() => {
    silent.current = hasData;
    setReloadCount((count) => count + 1);
  }, [hasData]);

  return { data, total: data?.total ?? 0, page, pageSize, setPage, loading, error, reload };
};

export default usePaginatedList;
