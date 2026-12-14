import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUsers, deleteUser } from '../services/userService';
import useAuth from '../hooks/useAuth';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import AdminNav from '../components/AdminNav';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../utils/format';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getUsers();
        setUsers(data.users);
      } catch {
        setError('Error al cargar los usuarios');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteUser(toDelete._id);
      setUsers((prev) => prev.filter((u) => u._id !== toDelete._id));
    } catch (err) {
      setError(err.response?.data?.message === 'The application must keep at least one admin'
        ? 'No se puede eliminar al último administrador.'
        : err.response?.data?.message || 'Error al eliminar el usuario');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="page">
      <div className="container">
        <AdminNav />
        <div className="page-header">
          <h1 className="page-title">Gestión de usuarios</h1>
          <p className="page-subtitle">{users.length} usuario{users.length !== 1 ? 's' : ''} · {adminCount} administrador{adminCount !== 1 ? 'es' : ''}</p>
        </div>

        <ErrorMessage message={error} />

        {loading ? (
          <Loader />
        ) : users.length === 0 ? (
          !error && <div className="empty-state"><h2 className="empty-state-title">No hay usuarios</h2></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <caption className="sr-only">Usuarios registrados</caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Email</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Alta</th>
                  <th scope="col"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u._id === currentUser._id;
                  return (
                    <tr key={u._id}>
                      <td className="cell-strong">{u.name}{isSelf && <span className="text-muted text-sm"> (vos)</span>}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>
                          {u.role === 'admin' ? 'Admin' : 'Usuario'}
                        </span>
                      </td>
                      <td className="nowrap">{formatDate(u.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/users/${u._id}/edit`} className="btn btn-secondary btn-sm"
                            aria-label={`Editar a ${u.name}`}>
                            Editar
                          </Link>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            aria-label={`Eliminar a ${u.name}`}
                            onClick={() => setToDelete(u)}
                            disabled={isSelf}
                            title={isSelf ? 'No podés eliminar tu propia cuenta desde el panel' : undefined}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="¿Eliminar usuario?"
        message={toDelete && (
          <p>
            Se eliminará la cuenta de <strong>{toDelete.name}</strong> ({toDelete.email}) junto con todas sus
            reservas y favoritos. Las actividades que haya creado pasarán a tu cuenta. Esta acción no se puede deshacer.
          </p>
        )}
        confirmLabel="Eliminar usuario"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default AdminUsers;
