import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Activities from './pages/Activities';
import ActivityDetail from './pages/ActivityDetail';
import MyReservations from './pages/MyReservations';
import MyFavorites from './pages/MyFavorites';
import MyActivities from './pages/MyActivities';
import ActivityParticipants from './pages/ActivityParticipants';
import Profile from './pages/Profile';
import AdminActivities from './pages/AdminActivities';
import ActivityCreate from './pages/ActivityCreate';
import ActivityEdit from './pages/ActivityEdit';
import AdminReservations from './pages/AdminReservations';
import AdminUsers from './pages/AdminUsers';
import AdminUserEdit from './pages/AdminUserEdit';
import NotFound from './pages/NotFound';

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FavoritesProvider>
          <a href="#main-content" className="skip-link">Saltar al contenido</a>
          <Navbar />
          <main id="main-content">
            <Routes>
              {/* FrontOffice público */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/activities/:id" element={<ActivityDetail />} />

              {/* Páginas privadas (usuario autenticado) */}
              <Route path="/my-reservations" element={<ProtectedRoute><MyReservations /></ProtectedRoute>} />
              <Route path="/favorites" element={<ProtectedRoute><MyFavorites /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

              {/* Mis actividades: cualquier usuario autenticado organiza las suyas */}
              <Route path="/my-activities" element={<ProtectedRoute><MyActivities /></ProtectedRoute>} />
              <Route path="/my-activities/new" element={<ProtectedRoute><ActivityCreate backTo="/my-activities" /></ProtectedRoute>} />
              <Route path="/my-activities/:id/edit" element={<ProtectedRoute><ActivityEdit backTo="/my-activities" /></ProtectedRoute>} />
              <Route path="/my-activities/:id/participants" element={<ProtectedRoute><ActivityParticipants backTo="/my-activities" /></ProtectedRoute>} />

              {/* BackOffice (solo admin) */}
              <Route path="/admin/activities" element={<AdminRoute><AdminActivities /></AdminRoute>} />
              <Route path="/admin/activities/new" element={<AdminRoute><ActivityCreate backTo="/admin/activities" /></AdminRoute>} />
              <Route path="/admin/activities/:id/edit" element={<AdminRoute><ActivityEdit backTo="/admin/activities" /></AdminRoute>} />
              <Route path="/admin/activities/:id/participants" element={<AdminRoute><ActivityParticipants backTo="/admin/activities" /></AdminRoute>} />
              <Route path="/admin/reservations" element={<AdminRoute><AdminReservations /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
              <Route path="/admin/users/:id/edit" element={<AdminRoute><AdminUserEdit /></AdminRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
