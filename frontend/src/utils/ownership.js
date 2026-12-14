// ¿El usuario autenticado organiza esta actividad? (createdBy llega como { _id, name }).
// Solo sirve para decidir qué mostrar: los permisos reales los verifica el backend.
export const isOwnActivity = (activity, user) => {
  const ownerId = activity?.createdBy?._id ?? activity?.createdBy;
  return Boolean(user && ownerId && String(ownerId) === String(user._id));
};
