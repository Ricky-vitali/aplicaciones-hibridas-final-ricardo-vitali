// ATENCIÓN: este script BORRA todas las colecciones de la base indicada en MONGO_URI.
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Activity from './models/Activity.js';
import Reservation from './models/Reservation.js';
import connectDB from './config/db.js';

// Protección: si la base no es local se exige SEED_FORCE=true (p. ej. la carga inicial en Atlas).
const isLocalDatabase = /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(process.env.MONGO_URI || '');
if (!isLocalDatabase && process.env.SEED_FORCE !== 'true') {
  console.error('Seed cancelado: MONGO_URI no apunta a una base local.');
  console.error('Si realmente querés BORRAR y recargar esa base, ejecutá con SEED_FORCE=true.');
  process.exit(1);
}

// Fechas relativas a hoy para que las actividades de ejemplo siempre sean futuras.
// La hora se expresa en la zona de las actividades (America/Argentina/Buenos_Aires, UTC-3,
// sin horario de verano desde 2009), sin depender de la zona horaria del servidor.
const ARGENTINA_OFFSET = '-03:00';
const daysFromNow = (days, hours, minutes = 0) => {
  const day = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    .toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }); // YYYY-MM-DD
  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return new Date(`${day}T${time}:00${ARGENTINA_OFFSET}`);
};

const seed = async () => {
  await connectDB();

  await Reservation.deleteMany({});
  await Activity.deleteMany({});
  await User.deleteMany({});

  console.log('Cleared existing data');

  const admin = await User.create({
    name: 'Admin ReservApp',
    email: 'admin@reservapp.com',
    password: 'admin123',
    role: 'admin',
  });

  const user = await User.create({
    name: 'Juan Perez',
    email: 'juan@example.com',
    password: 'user123',
    role: 'user',
  });

  // Segunda usuaria para probar el flujo organizador / participante.
  const lucia = await User.create({
    name: 'Lucia Gomez',
    email: 'lucia@example.com',
    password: 'user123',
    role: 'user',
  });

  console.log('Users created');

  const activities = await Activity.create([
    {
      title: 'Senderismo en la Montaña',
      description: 'Recorrido guiado por senderos de montaña con vistas panorámicas. Incluye guía experto y merienda al aire libre.',
      category: 'Aventura',
      date: daysFromNow(30, 9),
      location: 'Parque Nacional, Bariloche',
      capacity: 20,
      price: 2500,
      imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Taller de Fotografía Urbana',
      description: 'Aprende técnicas de fotografía callejera y composición urbana con un fotógrafo profesional.',
      category: 'Arte y Cultura',
      date: daysFromNow(12, 14),
      location: 'Centro Cultural Recoleta, Buenos Aires',
      capacity: 15,
      price: 1800,
      imageUrl: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Tour Gastronómico por el Mercado',
      description: 'Degustación de productos regionales y platos típicos en los mejores puestos del mercado local.',
      category: 'Gastronomía',
      date: daysFromNow(18, 11),
      location: 'Mercado Central, Mendoza',
      capacity: 25,
      price: 3200,
      imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Kayak en el Río',
      description: 'Experiencia de kayak para principiantes y nivel intermedio. Incluye equipo completo e instructor certificado.',
      category: 'Aventura',
      date: daysFromNow(25, 8, 30),
      location: 'Río Iguazú, Misiones',
      capacity: 12,
      price: 4000,
      imageUrl: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Clase de Tango',
      description: 'Clase grupal de tango argentino para todos los niveles. Sin pareja necesaria. Instructor profesional.',
      category: 'Danza',
      date: daysFromNow(8, 19),
      location: 'Milonga El Beso, Buenos Aires',
      capacity: 30,
      price: 1200,
      imageUrl: 'https://images.unsplash.com/photo-1547153760-18fc86324498?w=600',
      createdBy: user._id, // organizada por un usuario común
    },
    {
      title: 'Observación de Estrellas',
      description: 'Noche de astronomía con telescopios profesionales y guía astrólogo. Incluye cena campestre.',
      category: 'Ciencia',
      date: daysFromNow(40, 21),
      location: 'Observatorio, San Juan',
      capacity: 18,
      price: 2800,
      imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Surf para Principiantes',
      description: 'Clases de surf para quienes nunca lo practicaron. Incluye tabla, traje y 2 horas de instrucción.',
      category: 'Deportes',
      date: daysFromNow(27, 8),
      location: 'Playa Las Canteras, Mar del Plata',
      capacity: 10,
      price: 3500,
      imageUrl: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=600',
      createdBy: admin._id,
    },
    {
      title: 'Visita Guiada por Bodegas',
      description: 'Recorrido por tres bodegas premium con degustación de vinos seleccionados y maridaje.',
      category: 'Gastronomía',
      date: daysFromNow(21, 10),
      location: 'Valle de Uco, Mendoza',
      capacity: 20,
      price: 5500,
      imageUrl: 'https://images.unsplash.com/photo-1474722883778-792e7990302f?w=600',
      createdBy: admin._id,
    },
  ]);

  console.log(`Created ${activities.length} activities`);

  // Una reserva de ejemplo: Lucía reserva la clase que organiza Juan.
  const tango = activities.find((a) => a.title === 'Clase de Tango');
  await Reservation.create({ user: lucia._id, activity: tango._id, quantity: 2 });
  console.log('Created 1 reservation');
  console.log('\n--- Seed completed successfully ---');
  console.log('\nTest credentials:');
  console.log('  Admin -> email: admin@reservapp.com | password: admin123');
  console.log('  User  -> email: juan@example.com   | password: user123 (organiza "Clase de Tango")');
  console.log('  User  -> email: lucia@example.com  | password: user123');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  mongoose.disconnect();
  process.exit(1);
});
