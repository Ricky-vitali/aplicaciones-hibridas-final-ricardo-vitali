// Ejecuta una consulta de Mongoose ya filtrada y ordenada, y devuelve solo la página pedida.
// El total se cuenta con el mismo filtro. El orden debe terminar en _id para que sea estable
// entre páginas cuando dos registros empatan en el campo principal.
export const paginate = async (query, { page = 1, limit = 20 } = {}) => {
  const [items, total] = await Promise.all([
    query.clone().skip((page - 1) * limit).limit(limit),
    query.model.countDocuments(query.getFilter()),
  ]);
  return { items, total, page, limit };
};
