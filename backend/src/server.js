// dotenv/config debe ser el primer import: carga el .env antes de evaluar el resto de los módulos.
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`ReservApp API running on port ${PORT}`);
  });
});
