import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import activityRoutes from './routes/activity.routes.js';
import reservationRoutes from './routes/reservation.routes.js';
import userRoutes from './routes/user.routes.js';
import { errorHandler } from './middlewares/error.middleware.js';

// CLIENT_URL admite uno o varios orígenes separados por coma (ej. local + deploy).
const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

const app = express();

app.use(cors({
  origin: (origin, callback) => {
    // Peticiones sin Origin (curl, Postman, health checks) se permiten.
    if (!origin || getAllowedOrigins().includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'ReservApp API is running' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use(errorHandler);

export default app;
