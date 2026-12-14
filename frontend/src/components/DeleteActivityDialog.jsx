import ConfirmDialog from './ConfirmDialog';

// Confirmación de borrado compartida por "Mis actividades", el detalle y el panel admin.
// Si hay reservas activas, advierte cuántos lugares reservados se pierden.
const DeleteActivityDialog = ({ activity, loading, onConfirm, onCancel }) => {
  const reserved = activity?.reservedCount || 0;

  return (
    <ConfirmDialog
      open={Boolean(activity)}
      title="¿Eliminar actividad?"
      message={activity && (
        <>
          <p>
            Se eliminará <strong>{activity.title}</strong> y se quitará de los favoritos de los usuarios.
            Esta acción no se puede deshacer.
          </p>
          {reserved > 0 ? (
            <p className="alert alert-error m-0">
              Atención: tiene {reserved} {reserved === 1 ? 'lugar reservado' : 'lugares reservados'} en reservas
              activas. Esas reservas se eliminarán junto con la actividad.
            </p>
          ) : (
            <p className="text-sm text-muted m-0">No tiene reservas activas.</p>
          )}
        </>
      )}
      confirmLabel="Eliminar actividad"
      danger
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
};

export default DeleteActivityDialog;
