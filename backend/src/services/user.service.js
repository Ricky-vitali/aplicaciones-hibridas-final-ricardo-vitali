import User from '../models/User.js';
import Reservation from '../models/Reservation.js';
import Activity from '../models/Activity.js';
import { createError } from '../utils/httpError.js';
import { paginate } from '../utils/pagination.js';
import { contains } from '../utils/search.js';

const findUserOr404 = async (id, select = '') => {
  const user = await User.findById(id).select(select);
  if (!user) throw createError(404, 'User not found');
  return user;
};

const ensureEmailAvailable = async (email, userId) => {
  const existing = await User.findOne({ email, _id: { $ne: userId } });
  if (existing) throw createError(409, 'Email already in use');
};

// Evita dejar la aplicación sin administradores.
const ensureAnotherAdminExists = async (userId) => {
  const otherAdmins = await User.countDocuments({ role: 'admin', _id: { $ne: userId } });
  if (otherAdmins === 0) {
    throw createError(400, 'The application must keep at least one admin');
  }
};

// total cuenta los resultados de la búsqueda; summary, todos los usuarios.
export const getAllUsers = async ({ search, ...query } = {}) => {
  const filter = search ? { $or: [{ name: contains(search) }, { email: contains(search) }] } : {};

  const [{ items, ...pagination }, total, admins] = await Promise.all([
    paginate(User.find(filter).select('-password -favorites').sort({ createdAt: -1, _id: -1 }), query),
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
  ]);
  return { users: items, ...pagination, summary: { total, admins } };
};

export const getUserById = async (id) => {
  return findUserOr404(id, '-password -favorites');
};

// El propio usuario edita nombre, email y/o contraseña. Nunca el rol.
export const updateProfile = async (userId, { name, email, currentPassword, newPassword }) => {
  const user = await findUserOr404(userId, '+password');

  if (name !== undefined) user.name = name;
  if (email !== undefined && email !== user.email) {
    await ensureEmailAvailable(email, userId);
    user.email = email;
  }
  if (newPassword) {
    const isMatch = await user.comparePassword(currentPassword || '');
    // 400 (no 401) para no confundirlo con una sesión inválida.
    if (!isMatch) throw createError(400, 'Current password is incorrect');
    user.password = newPassword; // el hook pre('save') la hashea
  }

  await user.save();
  return findUserOr404(userId, '-password -favorites');
};

// Un admin edita nombre, email y rol de cualquier usuario.
export const updateUserByAdmin = async (id, { name, email, role }) => {
  const user = await findUserOr404(id);

  if (role !== undefined && role !== user.role) {
    if (user.role === 'admin') await ensureAnotherAdminExists(user._id);
    user.role = role;
  }
  if (name !== undefined) user.name = name;
  if (email !== undefined && email !== user.email) {
    await ensureEmailAvailable(email, id);
    user.email = email;
  }

  await user.save();
  return findUserOr404(id, '-password -favorites');
};

// Al eliminar un usuario (admin o no):
// - se borran sus reservas (liberan cupos) y sus favoritos se van con el documento;
// - las actividades que organizaba pasan al admin que lo elimina, con sus reservas intactas;
// - si ese admin tenía reservas activas en esas actividades, se cancelan,
//   porque nadie puede tener reservas en una actividad que organiza.
// Así no quedan referencias huérfanas (createdBy siempre apunta a un usuario existente).
export const deleteUser = async (id, adminId) => {
  if (id === adminId.toString()) {
    throw createError(400, 'You cannot delete your own account from the admin panel');
  }

  const user = await findUserOr404(id);
  if (user.role === 'admin') await ensureAnotherAdminExists(user._id);

  const transferredIds = await Activity.find({ createdBy: user._id }).distinct('_id');

  await Promise.all([
    Reservation.deleteMany({ user: user._id }),
    Activity.updateMany({ _id: { $in: transferredIds } }, { createdBy: adminId }),
    Reservation.updateMany(
      { activity: { $in: transferredIds }, user: adminId, status: 'active' },
      { status: 'cancelled' }
    ),
  ]);
  await user.deleteOne();
  return user;
};
