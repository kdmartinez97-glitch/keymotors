import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PublicHomePage } from './pages/PublicHomePage';
import { ClientPortalPage } from './pages/ClientPortalPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { useAuthStore } from './store/useAuthStore';
import { useVehicleStore } from './store/useVehicleStore';

// Guardia de ruta para Administrador
const AdminRoute = ({ children }: { children: JSX.Element }) => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
};

// Guardia de ruta para Cliente
const ClientRoute = ({ children }: { children: JSX.Element }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export const App: React.FC = () => {
  const { checkAuth } = useAuthStore();
  const { fetchVehicles } = useVehicleStore();

  useEffect(() => {
    checkAuth();
    fetchVehicles();
  }, [checkAuth, fetchVehicles]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Página Pública e Informativa */}
        <Route path="/" element={<PublicHomePage />} />

        {/* Portal del Cliente (Protegido) */}
        <Route
          path="/portal"
          element={
            <ClientRoute>
              <ClientPortalPage />
            </ClientRoute>
          }
        />

        {/* Panel Administrativo (Exclusivo ADMIN) */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPanelPage />
            </AdminRoute>
          }
        />

        {/* Redirección por defecto */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

