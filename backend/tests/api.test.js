// Pruebas de integración de la API (node:test, sin dependencias extra).
// Usan una base AISLADA: MONGO_URI_TEST o mongodb://127.0.0.1:27017/reservapp_test.
// La base de pruebas se vacía al empezar y al terminar; nunca se toca la base de desarrollo.
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const TEST_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/reservapp_test';
const dbName = new URL(TEST_URI).pathname.replace('/', '');
if (!dbName.endsWith('_test')) {
  throw new Error(`Por seguridad la base de pruebas debe terminar en "_test" (recibido: "${dbName}")`);
}

process.env.JWT_SECRET = 'test-secret-only-for-automated-tests';
process.env.JWT_EXPIRES_IN = '1h';

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Activity } = await import('../src/models/Activity.js');
const { default: Reservation } = await import('../src/models/Reservation.js');

let server;
let baseUrl;
const tokens = {};
const ids = {};

const api = async (method, path, { body, token } = {}) => {
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
};

const login = async (email, password) => {
  const res = await api('POST', '/auth/login', { body: { email, password } });
  assert.equal(res.status, 200, `login ${email}`);
  return res.body.token;
};

const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

before(async () => {
  await mongoose.connect(TEST_URI);
  await mongoose.connection.dropDatabase();

  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', password: 'admin123', role: 'admin' });
  const ana = await User.create({ name: 'Ana', email: 'ana@test.com', password: 'user123' });
  const beto = await User.create({ name: 'Beto', email: 'beto@test.com', password: 'user123' });
  ids.admin = admin._id.toString();
  ids.ana = ana._id.toString();
  ids.beto = beto._id.toString();
  // Organizadora y participante para las pruebas de "Mis actividades".
  const olga = await User.create({ name: 'Olga', email: 'olga@test.com', password: 'user123' });
  const pablo = await User.create({ name: 'Pablo', email: 'pablo@test.com', password: 'user123' });
  ids.olga = olga._id.toString();
  ids.pablo = pablo._id.toString();

  const small = await Activity.create({
    title: 'Taller (nivel 1)', description: 'Taller chico', category: 'Arte y Cultura',
    date: inDays(10), location: 'Buenos Aires', capacity: 3, price: 100, createdBy: admin._id,
  });
  const past = await Activity.create({
    title: 'Actividad pasada', description: 'Ya ocurrió', category: 'Aventura',
    date: inDays(-5), location: 'Mendoza', capacity: 10, price: 0, createdBy: admin._id,
  });
  ids.small = small._id.toString();
  ids.past = past._id.toString();

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  tokens.admin = await login('admin@test.com', 'admin123');
  tokens.ana = await login('ana@test.com', 'user123');
  tokens.beto = await login('beto@test.com', 'user123');
  tokens.olga = await login('olga@test.com', 'user123');
  tokens.pablo = await login('pablo@test.com', 'user123');
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

describe('Autenticación', () => {
  test('registro inválido devuelve 400 con el formato de errores', async () => {
    const res = await api('POST', '/auth/register', { body: { name: 'a', email: 'mal', password: '1' } });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation error');
    assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ['email', 'name', 'password']);
  });

  test('registro ignora un rol enviado y nunca devuelve la contraseña', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Carla', email: 'carla@test.com', password: 'secreto1', role: 'admin' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'user');
    assert.ok(res.body.token);
    assert.equal('password' in res.body.user, false);

    const stored = await User.findOne({ email: 'carla@test.com' }).select('+password');
    assert.notEqual(stored.password, 'secreto1');
    assert.match(stored.password, /^\$2[aby]\$/);
  });

  test('email duplicado devuelve 409', async () => {
    const res = await api('POST', '/auth/register', { body: { name: 'Otra', email: 'ana@test.com', password: 'user123' } });
    assert.equal(res.status, 409);
  });

  test('login con contraseña incorrecta devuelve 401', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'ana@test.com', password: 'incorrecta' } });
    assert.equal(res.status, 401);
  });

  test('login con contraseña que no es texto devuelve 400 y no llega a comparar el hash', async () => {
    for (const password of [123456, true, null, { $ne: '' }, ['user123'], '', undefined]) {
      const res = await api('POST', '/auth/login', { body: { email: 'ana@test.com', password } });
      const sent = JSON.stringify(password);
      assert.equal(res.status, 400, `password ${sent}`);
      assert.equal(res.body.message, 'Validation error');
      assert.deepEqual(res.body.errors.map((e) => e.field), ['password'], `password ${sent}`);
    }
  });

  test('una contraseña numérica enviada como texto es válida: 401 si no coincide, 200 si coincide', async () => {
    const wrong = await api('POST', '/auth/login', { body: { email: 'ana@test.com', password: '123456' } });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.message, 'Invalid credentials');

    await User.create({ name: 'Nora', email: 'nora@test.com', password: '123456' });
    const ok = await api('POST', '/auth/login', { body: { email: 'nora@test.com', password: '123456' } });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);
    assert.equal(ok.body.user.email, 'nora@test.com');
  });

  test('/auth/me exige un token válido', async () => {
    assert.equal((await api('GET', '/auth/me')).status, 401);
    assert.equal((await api('GET', '/auth/me', { token: 'token.invalido' })).status, 401);
    const me = await api('GET', '/auth/me', { token: tokens.ana });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'ana@test.com');
    assert.equal('password' in me.body.user, false);
  });
});

describe('Actividades', () => {
  test('un visitante no puede crear y un usuario no puede editar ni eliminar actividades ajenas', async () => {
    assert.equal((await api('POST', '/activities', { body: {} })).status, 401);
    const valid = {
      title: 'Taller editado', description: 'x', category: 'Arte y Cultura',
      date: inDays(10).toISOString(), location: 'x', capacity: 3, price: 0,
    };
    assert.equal((await api('PUT', `/activities/${ids.small}`, { token: tokens.ana, body: valid })).status, 403);
    assert.equal((await api('DELETE', `/activities/${ids.small}`, { token: tokens.ana })).status, 403);
    assert.equal((await Activity.findById(ids.small)).title, 'Taller (nivel 1)');
  });

  test('admin crea y edita sin desplazar la fecha', async () => {
    const date = inDays(20).toISOString();
    const payload = {
      title: 'Kayak', description: 'Remada', category: 'Aventura', date,
      location: 'Tigre', capacity: 5, price: 10, imageUrl: null,
    };
    const created = await api('POST', '/activities', { token: tokens.admin, body: payload });
    assert.equal(created.status, 201);
    ids.kayak = created.body.activity._id;

    const updated = await api('PUT', `/activities/${ids.kayak}`, {
      token: tokens.admin, body: { ...payload, title: 'Kayak editado' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.activity.title, 'Kayak editado');
    assert.equal(new Date(updated.body.activity.date).toISOString(), date);
  });

  test('validaciones del body de actividad', async () => {
    const res = await api('POST', '/activities', {
      token: tokens.admin,
      body: { title: 'ab', description: '', category: '', date: 'x', location: '', capacity: 0, imageUrl: 'no-es-url' },
    });
    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field);
    for (const f of ['title', 'description', 'category', 'date', 'location', 'capacity', 'imageUrl']) {
      assert.ok(fields.includes(f), `falta error para ${f}`);
    }
  });

  test('búsqueda con caracteres especiales se trata como texto literal', async () => {
    const res = await api('GET', `/activities?search=${encodeURIComponent('(')}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.activities.map((a) => a.title), ['Taller (nivel 1)']);

    const dot = await api('GET', `/activities?search=${encodeURIComponent('.*')}`);
    assert.equal(dot.status, 200);
    assert.equal(dot.body.total, 0);
  });

  test('paginación y filtros inválidos devuelven 400', async () => {
    assert.equal((await api('GET', '/activities?page=abc')).status, 400);
    assert.equal((await api('GET', '/activities?page=0')).status, 400);
    assert.equal((await api('GET', '/activities?limit=1000')).status, 400);
    const ok = await api('GET', '/activities?page=1&limit=2&category=aventura');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.limit, 2);
    assert.ok(ok.body.activities.every((a) => a.category === 'Aventura'));
  });

  test('id mal formado devuelve 400 y uno inexistente 404', async () => {
    assert.equal((await api('GET', '/activities/abc')).status, 400);
    assert.equal((await api('GET', `/activities/${new mongoose.Types.ObjectId()}`)).status, 404);
  });
});

describe('Reservas: cupos y permisos', () => {
  test('el listado incluye disponibilidad real', async () => {
    const res = await api('GET', '/activities');
    const small = res.body.activities.find((a) => a._id === ids.small);
    assert.equal(small.availableCapacity, 3);
    assert.equal(small.reservedCount, 0);
  });

  test('no se puede reservar más que los cupos disponibles', async () => {
    const res = await api('POST', '/reservations', { token: tokens.ana, body: { activityId: ids.small, quantity: 4 } });
    assert.equal(res.status, 400);
  });

  test('no se puede reservar una actividad pasada', async () => {
    const res = await api('POST', '/reservations', { token: tokens.ana, body: { activityId: ids.past } });
    assert.equal(res.status, 400);
  });

  test('crear reserva descuenta cupos y no permite duplicados activos', async () => {
    const res = await api('POST', '/reservations', { token: tokens.ana, body: { activityId: ids.small, quantity: 2 } });
    assert.equal(res.status, 201);
    ids.anaReservation = res.body.reservation._id;

    const detail = await api('GET', `/activities/${ids.small}`);
    assert.equal(detail.body.activity.availableCapacity, 1);

    const dup = await api('POST', '/reservations', { token: tokens.ana, body: { activityId: ids.small, quantity: 1 } });
    assert.equal(dup.status, 409);

    const tooMany = await api('POST', '/reservations', { token: tokens.beto, body: { activityId: ids.small, quantity: 2 } });
    assert.equal(tooMany.status, 400);
  });

  test('un usuario no puede ver, cancelar ni eliminar reservas ajenas', async () => {
    assert.equal((await api('GET', `/reservations/${ids.anaReservation}`, { token: tokens.beto })).status, 403);
    assert.equal((await api('PATCH', `/reservations/${ids.anaReservation}/cancel`, { token: tokens.beto })).status, 403);
    assert.equal((await api('DELETE', `/reservations/${ids.anaReservation}`, { token: tokens.beto })).status, 403);
    assert.equal((await api('GET', '/reservations', { token: tokens.beto })).status, 403);
  });

  test('cancelar libera cupos y no se puede cancelar dos veces', async () => {
    const res = await api('PATCH', `/reservations/${ids.anaReservation}/cancel`, { token: tokens.ana });
    assert.equal(res.status, 200);
    assert.equal(res.body.reservation.status, 'cancelled');

    const detail = await api('GET', `/activities/${ids.small}`);
    assert.equal(detail.body.activity.availableCapacity, 3);

    const again = await api('PATCH', `/reservations/${ids.anaReservation}/cancel`, { token: tokens.ana });
    assert.equal(again.status, 400);
  });

  test('admin lista, cancela y elimina reservas de otros', async () => {
    const created = await api('POST', '/reservations', { token: tokens.beto, body: { activityId: ids.small, quantity: 1 } });
    assert.equal(created.status, 201);
    const betoReservation = created.body.reservation._id;

    const all = await api('GET', '/reservations', { token: tokens.admin });
    assert.equal(all.status, 200);
    assert.ok(all.body.reservations.length >= 2);

    assert.equal((await api('PATCH', `/reservations/${betoReservation}/cancel`, { token: tokens.admin })).status, 200);
    assert.equal((await api('DELETE', `/reservations/${betoReservation}`, { token: tokens.admin })).status, 200);
    assert.equal((await api('GET', `/reservations/${betoReservation}`, { token: tokens.admin })).status, 404);
  });
});

describe('Favoritos', () => {
  test('agregar dos veces no duplica y la lista trae la actividad completa', async () => {
    await api('POST', `/users/me/favorites/${ids.small}`, { token: tokens.ana });
    const res = await api('POST', `/users/me/favorites/${ids.small}`, { token: tokens.ana });
    assert.equal(res.status, 200);
    assert.equal(res.body.favorites.length, 1);
    assert.equal(res.body.favorites[0].title, 'Taller (nivel 1)');
    assert.equal(typeof res.body.favorites[0].availableCapacity, 'number');

    const stored = await User.findById(ids.ana);
    assert.equal(stored.favorites.length, 1);
  });

  test('valida id y existencia de la actividad, y exige sesión', async () => {
    assert.equal((await api('POST', '/users/me/favorites/abc', { token: tokens.ana })).status, 400);
    assert.equal((await api('POST', `/users/me/favorites/${new mongoose.Types.ObjectId()}`, { token: tokens.ana })).status, 404);
    assert.equal((await api('GET', '/users/me/favorites')).status, 401);
  });

  test('quitar un favorito', async () => {
    const res = await api('DELETE', `/users/me/favorites/${ids.small}`, { token: tokens.ana });
    assert.equal(res.status, 200);
    assert.equal(res.body.favorites.length, 0);
  });

  test('al eliminar una actividad se quita de favoritos y se borran sus reservas', async () => {
    await api('POST', `/users/me/favorites/${ids.kayak}`, { token: tokens.beto });
    await api('POST', '/reservations', { token: tokens.beto, body: { activityId: ids.kayak } });

    assert.equal((await api('DELETE', `/activities/${ids.kayak}`, { token: tokens.admin })).status, 200);

    const favs = await api('GET', '/users/me/favorites', { token: tokens.beto });
    assert.equal(favs.body.favorites.length, 0);
    assert.equal((await User.findById(ids.beto)).favorites.length, 0);
    assert.equal(await Reservation.countDocuments({ activity: ids.kayak }), 0);
  });
});

describe('Organizadores: propiedad y permisos', () => {
  const base = () => ({
    title: 'Clase de cerámica', description: 'Torno para principiantes', category: 'Arte y Cultura',
    date: inDays(15).toISOString(), location: 'Palermo', capacity: 5, price: 500, imageUrl: null,
  });

  test('un usuario común crea una actividad y queda como organizador', async () => {
    const res = await api('POST', '/activities', { token: tokens.olga, body: base() });
    assert.equal(res.status, 201);
    ids.ceramica = res.body.activity._id;
    assert.equal(res.body.activity.createdBy._id, ids.olga);
    // Del organizador solo se exponen id y nombre.
    assert.deepEqual(Object.keys(res.body.activity.createdBy).sort(), ['_id', 'name']);
  });

  test('no se puede falsificar createdBy al crear ni transferir la propiedad al editar', async () => {
    const forged = await api('POST', '/activities', {
      token: tokens.olga, body: { ...base(), title: 'Falsificada', createdBy: ids.admin },
    });
    assert.equal(forged.status, 201);
    assert.equal(forged.body.activity.createdBy._id, ids.olga);
    await Activity.findByIdAndDelete(forged.body.activity._id);

    const transfer = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.olga, body: { ...base(), createdBy: ids.pablo },
    });
    assert.equal(transfer.status, 200);
    assert.equal((await Activity.findById(ids.ceramica)).createdBy.toString(), ids.olga);

    const byAdmin = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.admin, body: { ...base(), createdBy: ids.admin },
    });
    assert.equal(byAdmin.status, 200);
    assert.equal((await Activity.findById(ids.ceramica)).createdBy.toString(), ids.olga);
  });

  test('una actividad nueva debe ser futura', async () => {
    const res = await api('POST', '/activities', {
      token: tokens.olga, body: { ...base(), date: inDays(-1).toISOString() },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'date'));
  });

  test('el organizador edita su actividad y la ve en /activities/mine', async () => {
    const res = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.olga, body: { ...base(), title: 'Cerámica en torno' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.activity.title, 'Cerámica en torno');

    const mine = await api('GET', '/activities/mine', { token: tokens.olga });
    assert.equal(mine.status, 200);
    assert.deepEqual(mine.body.activities.map((a) => a._id), [ids.ceramica]);
    assert.equal(typeof mine.body.activities[0].availableCapacity, 'number');

    const pabloMine = await api('GET', '/activities/mine', { token: tokens.pablo });
    assert.equal(pabloMine.body.activities.length, 0);
    assert.equal((await api('GET', '/activities/mine')).status, 401);
  });

  test('otro usuario no puede editar, eliminar ni ver participantes de una actividad ajena', async () => {
    const body = { ...base(), title: 'Hackeada' };
    assert.equal((await api('PUT', `/activities/${ids.ceramica}`, { token: tokens.pablo, body })).status, 403);
    assert.equal((await api('DELETE', `/activities/${ids.ceramica}`, { token: tokens.pablo })).status, 403);
    assert.equal((await api('GET', `/activities/${ids.ceramica}/participants`, { token: tokens.pablo })).status, 403);
    assert.equal((await api('GET', `/activities/${ids.ceramica}/participants`)).status, 401);
    assert.equal((await Activity.findById(ids.ceramica)).title, 'Cerámica en torno');
  });

  test('el organizador no puede reservar su propia actividad', async () => {
    const res = await api('POST', '/reservations', { token: tokens.olga, body: { activityId: ids.ceramica } });
    assert.equal(res.status, 403);
    assert.equal(await Reservation.countDocuments({ activity: ids.ceramica }), 0);
  });

  test('participantes: lugares ocupados no es lo mismo que cantidad de reservas', async () => {
    const p = await api('POST', '/reservations', { token: tokens.pablo, body: { activityId: ids.ceramica, quantity: 2 } });
    assert.equal(p.status, 201);
    ids.pabloCeramica = p.body.reservation._id;
    const a = await api('POST', '/reservations', { token: tokens.ana, body: { activityId: ids.ceramica, quantity: 1 } });
    assert.equal(a.status, 201);
    ids.anaCeramica = a.body.reservation._id;

    const res = await api('GET', `/activities/${ids.ceramica}/participants`, { token: tokens.olga });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.totals, {
      capacity: 5, reservedSeats: 3, availableSeats: 2, activeReservations: 2, cancelledReservations: 0,
    });
    assert.equal(res.body.participants.length, 2);
    for (const participant of res.body.participants) {
      // Solo datos necesarios: nada de email, contraseña ni favoritos.
      assert.deepEqual(Object.keys(participant.user).sort(), ['_id', 'name']);
    }
    assert.ok(!JSON.stringify(res.body).includes('@test.com'));
  });

  test('la capacidad no puede quedar por debajo de los lugares ocupados', async () => {
    const low = await api('PUT', `/activities/${ids.ceramica}`, { token: tokens.olga, body: { ...base(), capacity: 2 } });
    assert.equal(low.status, 400);
    const lowAdmin = await api('PUT', `/activities/${ids.ceramica}`, { token: tokens.admin, body: { ...base(), capacity: 2 } });
    assert.equal(lowAdmin.status, 400);
    // Se reenvía la fecha guardada: con reservas activas, otra fecha sería un cambio de horario.
    const date = (await Activity.findById(ids.ceramica)).date.toISOString();
    const exact = await api('PUT', `/activities/${ids.ceramica}`, { token: tokens.olga, body: { ...base(), capacity: 3, date } });
    assert.equal(exact.status, 200);
    assert.equal(exact.body.activity.availableCapacity, 0);
  });

  test('con reservas activas no se puede cambiar fecha ni horario (tampoco el admin)', async () => {
    const stored = (await Activity.findById(ids.ceramica)).date.toISOString();
    const moved = new Date(new Date(stored).getTime() + 60 * 60 * 1000).toISOString();

    assert.equal((await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.olga, body: { ...base(), capacity: 3, date: moved },
    })).status, 400);
    assert.equal((await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.admin, body: { ...base(), capacity: 3, date: moved },
    })).status, 400);

    // Reenviar la misma fecha (como hace el formulario) sí se permite.
    const same = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.olga, body: { ...base(), capacity: 3, date: stored, title: 'Cerámica' },
    });
    assert.equal(same.status, 200);
    assert.equal(same.body.activity.date, stored);
  });

  test('una reserva cancelada deja de ocupar cupos y sin reservas activas se puede cambiar la fecha', async () => {
    assert.equal((await api('PATCH', `/reservations/${ids.pabloCeramica}/cancel`, { token: tokens.pablo })).status, 200);
    let res = await api('GET', `/activities/${ids.ceramica}/participants`, { token: tokens.olga });
    assert.equal(res.body.totals.reservedSeats, 1);
    assert.equal(res.body.totals.availableSeats, 2);
    assert.equal(res.body.totals.cancelledReservations, 1);

    assert.equal((await api('PATCH', `/reservations/${ids.anaCeramica}/cancel`, { token: tokens.ana })).status, 200);
    res = await api('GET', `/activities/${ids.ceramica}`);
    assert.equal(res.body.activity.reservedCount, 0);

    const newDate = inDays(30).toISOString();
    const moved = await api('PUT', `/activities/${ids.ceramica}`, { token: tokens.olga, body: { ...base(), date: newDate } });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.activity.date, newDate);

    const past = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.olga, body: { ...base(), date: inDays(-2).toISOString() },
    });
    assert.equal(past.status, 400);
  });

  test('una actividad pasada se puede editar sin forzar una fecha futura', async () => {
    const stored = (await Activity.findById(ids.past)).date.toISOString();
    const res = await api('PUT', `/activities/${ids.past}`, {
      token: tokens.admin,
      body: { title: 'Actividad pasada (editada)', description: 'Ya ocurrió', category: 'Aventura',
        date: stored, location: 'Mendoza', capacity: 10, price: 0 },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.activity.date, stored);
  });

  test('el admin conserva sus permisos sobre actividades ajenas', async () => {
    const participants = await api('GET', `/activities/${ids.ceramica}/participants`, { token: tokens.admin });
    assert.equal(participants.status, 200);
    const edited = await api('PUT', `/activities/${ids.ceramica}`, {
      token: tokens.admin, body: { ...base(), date: (await Activity.findById(ids.ceramica)).date.toISOString(), price: 0 },
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.activity.price, 0);
  });

  test('el organizador elimina su actividad y se limpian reservas y favoritos', async () => {
    await api('POST', `/users/me/favorites/${ids.ceramica}`, { token: tokens.pablo });
    assert.equal((await api('POST', '/reservations', { token: tokens.pablo, body: { activityId: ids.ceramica } })).status, 201);

    assert.equal((await api('DELETE', `/activities/${ids.ceramica}`, { token: tokens.olga })).status, 200);
    assert.equal(await Activity.countDocuments({ _id: ids.ceramica }), 0);
    assert.equal(await Reservation.countDocuments({ activity: ids.ceramica }), 0);
    assert.equal((await User.findById(ids.pablo)).favorites.length, 0);
  });

  test('el admin elimina una actividad ajena', async () => {
    const created = await api('POST', '/activities', { token: tokens.olga, body: base() });
    assert.equal((await api('DELETE', `/activities/${created.body.activity._id}`, { token: tokens.admin })).status, 200);
  });
});

describe('Fechas y zonas horarias', () => {
  const body = (date) => ({
    title: 'Peña folklórica', description: 'Música en vivo', category: 'Música',
    date, location: 'San Telmo', capacity: 40, price: 0,
  });

  test('el instante se guarda y se recupera igual con distintas zonas horarias del servidor', async () => {
    const originalTz = process.env.TZ;
    try {
      // 15/3/2027 18:30 en Buenos Aires = 21:30 UTC.
      process.env.TZ = 'Asia/Tokyo';
      const created = await api('POST', '/activities', { token: tokens.olga, body: body('2027-03-15T18:30:00-03:00') });
      assert.equal(created.status, 201);
      assert.equal(created.body.activity.date, '2027-03-15T21:30:00.000Z');
      ids.pena = created.body.activity._id;

      process.env.TZ = 'America/Los_Angeles';
      const read = await api('GET', `/activities/${ids.pena}`);
      assert.equal(read.body.activity.date, '2027-03-15T21:30:00.000Z');

      // Guardar sin tocar la fecha conserva exactamente el mismo instante.
      const saved = await api('PUT', `/activities/${ids.pena}`, {
        token: tokens.olga, body: { ...body(read.body.activity.date), title: 'Peña' },
      });
      assert.equal(saved.status, 200);
      assert.equal(saved.body.activity.date, '2027-03-15T21:30:00.000Z');

      process.env.TZ = 'UTC';
      const stored = await Activity.findById(ids.pena);
      assert.equal(stored.date.toISOString(), '2027-03-15T21:30:00.000Z');
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
      await Activity.findByIdAndDelete(ids.pena);
    }
  });
});

describe('Usuarios', () => {
  test('solo el admin lista usuarios y sin contraseñas', async () => {
    assert.equal((await api('GET', '/users', { token: tokens.ana })).status, 403);
    const res = await api('GET', '/users', { token: tokens.admin });
    assert.equal(res.status, 200);
    assert.ok(res.body.users.length >= 3);
    assert.ok(res.body.users.every((u) => !('password' in u)));
  });

  test('un usuario no puede editar ni eliminar a otros', async () => {
    assert.equal((await api('PATCH', `/users/${ids.beto}`, { token: tokens.ana, body: { name: 'X' } })).status, 403);
    assert.equal((await api('DELETE', `/users/${ids.beto}`, { token: tokens.ana })).status, 403);
  });

  test('un usuario no puede asignarse un rol desde su perfil', async () => {
    const res = await api('PATCH', '/users/me', { token: tokens.ana, body: { role: 'admin' } });
    assert.equal(res.status, 400);
    assert.equal((await User.findById(ids.ana)).role, 'user');
  });

  test('editar perfil y cambiar contraseña (queda hasheada)', async () => {
    const noCurrent = await api('PATCH', '/users/me', { token: tokens.ana, body: { newPassword: 'nueva123' } });
    assert.equal(noCurrent.status, 400);

    const notText = await api('PATCH', '/users/me', {
      token: tokens.ana, body: { currentPassword: 123456, newPassword: 'nueva123' },
    });
    assert.equal(notText.status, 400);
    assert.deepEqual(notText.body.errors.map((e) => e.field), ['currentPassword']);

    const wrong = await api('PATCH', '/users/me', {
      token: tokens.ana, body: { currentPassword: 'mal', newPassword: 'nueva123' },
    });
    assert.equal(wrong.status, 400);

    const ok = await api('PATCH', '/users/me', {
      token: tokens.ana, body: { name: 'Ana María', currentPassword: 'user123', newPassword: 'nueva123' },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.name, 'Ana María');
    assert.equal('password' in ok.body.user, false);

    const stored = await User.findById(ids.ana).select('+password');
    assert.match(stored.password, /^\$2[aby]\$/);
    assert.equal((await api('POST', '/auth/login', { body: { email: 'ana@test.com', password: 'user123' } })).status, 401);
    assert.equal((await api('POST', '/auth/login', { body: { email: 'ana@test.com', password: 'nueva123' } })).status, 200);
  });

  test('perfil: no se puede usar un email ya registrado', async () => {
    const res = await api('PATCH', '/users/me', { token: tokens.ana, body: { email: 'beto@test.com' } });
    assert.equal(res.status, 409);
  });

  test('no se puede quitar el rol al único admin', async () => {
    const res = await api('PATCH', `/users/${ids.admin}`, { token: tokens.admin, body: { role: 'user' } });
    assert.equal(res.status, 400);
    assert.equal((await User.findById(ids.admin)).role, 'admin');
  });

  test('admin no puede eliminarse a sí mismo ni cambiar contraseñas ajenas', async () => {
    assert.equal((await api('DELETE', `/users/${ids.admin}`, { token: tokens.admin })).status, 400);
    const pwd = await api('PATCH', `/users/${ids.beto}`, { token: tokens.admin, body: { password: 'hack123' } });
    assert.equal(pwd.status, 400);
  });

  test('admin edita rol: el cambio tiene efecto inmediato en los permisos', async () => {
    const promoted = await api('PATCH', `/users/${ids.beto}`, { token: tokens.admin, body: { role: 'admin' } });
    assert.equal(promoted.status, 200);
    assert.equal((await api('GET', '/users', { token: tokens.beto })).status, 200);

    const demoted = await api('PATCH', `/users/${ids.beto}`, { token: tokens.admin, body: { role: 'user' } });
    assert.equal(demoted.status, 200);
    assert.equal((await api('GET', '/users', { token: tokens.beto })).status, 403);
  });

  test('eliminar usuario borra sus reservas y el token deja de servir', async () => {
    const created = await api('POST', '/reservations', { token: tokens.beto, body: { activityId: ids.small, quantity: 1 } });
    assert.equal(created.status, 201);

    const res = await api('DELETE', `/users/${ids.beto}`, { token: tokens.admin });
    assert.equal(res.status, 200);
    assert.equal(await Reservation.countDocuments({ user: ids.beto }), 0);
    assert.equal((await api('GET', '/auth/me', { token: tokens.beto })).status, 401);

    const detail = await api('GET', `/activities/${ids.small}`);
    assert.equal(detail.body.activity.availableCapacity, 3);
  });

  test('eliminar a un organizador transfiere sus actividades sin dejar referencias huérfanas', async () => {
    const quique = await User.create({ name: 'Quique', email: 'quique@test.com', password: 'user123' });
    const act = await Activity.create({
      title: 'Taller de Quique', description: 'x', category: 'Educación', date: inDays(12),
      location: 'CABA', capacity: 10, price: 0, createdBy: quique._id,
    });
    const pabloRes = await Reservation.create({ user: ids.pablo, activity: act._id, quantity: 2 });
    const adminRes = await Reservation.create({ user: ids.admin, activity: act._id, quantity: 1 });

    assert.equal((await api('DELETE', `/users/${quique._id}`, { token: tokens.admin })).status, 200);

    // La actividad pasa al admin que elimina; las reservas de otros se conservan.
    assert.equal((await Activity.findById(act._id)).createdBy.toString(), ids.admin);
    assert.equal((await Reservation.findById(pabloRes._id)).status, 'active');
    // El admin no puede quedar con reservas activas en una actividad que ahora organiza.
    assert.equal((await Reservation.findById(adminRes._id)).status, 'cancelled');

    // Ninguna actividad ni reserva apunta a un usuario inexistente.
    const userIds = (await User.find().distinct('_id')).map(String);
    const owners = (await Activity.find().distinct('createdBy')).map(String);
    const reservationUsers = (await Reservation.find().distinct('user')).map(String);
    assert.ok(owners.every((id) => userIds.includes(id)));
    assert.ok(reservationUsers.every((id) => userIds.includes(id)));
  });

  test('eliminar un admin reasigna sus actividades al admin que elimina', async () => {
    const other = await User.create({ name: 'Admin 2', email: 'admin2@test.com', password: 'admin123', role: 'admin' });
    const act = await Activity.create({
      title: 'De admin 2', description: 'x', category: 'Danza', date: inDays(5),
      location: 'CABA', capacity: 5, price: 0, createdBy: other._id,
    });
    assert.equal((await api('DELETE', `/users/${other._id}`, { token: tokens.admin })).status, 200);
    assert.equal((await Activity.findById(act._id)).createdBy.toString(), ids.admin);
  });
});
