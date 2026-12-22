import React, { useEffect, useState } from 'react';
import { Navbar } from '../components/common/Navbar';
import { Hero } from '../components/home/Hero';
import { FleetShowcase } from '../components/home/FleetShowcase';
import { ServicesSection } from '../components/home/ServicesSection';
import { SmartQuoterSection } from '../components/booking/SmartQuoterSection';
import { VehicleComparator } from '../components/home/VehicleComparator';
import { TestimonialsSection } from '../components/home/TestimonialsSection';
import { FaqSection } from '../components/home/FaqSection';
import { ContactSection } from '../components/home/ContactSection';
import { Footer } from '../components/common/Footer';
import { WhatsAppButton } from '../components/common/WhatsAppButton';
import { AssistantKEY } from '../components/common/AssistantKEY';
import { VehicleDetailModal } from '../components/vehicles/VehicleDetailModal';
import { AuthModal } from '../components/auth/AuthModal';
import { Vehicle } from '../types';
import { useVehicleStore } from '../store/useVehicleStore';

export const PublicHomePage: React.FC = () => {
  const { fetchVehicles } = useVehicleStore();
  const [selectedVehicleForModal, setSelectedVehicleForModal] = useState<Vehicle | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    fetchVehicles();
    const handleFocus = () => fetchVehicles();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchVehicles]);

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-dark-bg text-slate-100 flex flex-col relative selection:bg-electric selection:text-white">
      {/* Barra de Navegación */}
      <Navbar onOpenAuthModal={handleOpenAuth} />

      {/* Contenido Principal Estructurado y Formal */}
      <main className="flex-grow">
        {/* 1. Portada Ejecutiva + Buscador */}
        <Hero />

        {/* 2. Flotilla Disponible (4 Nissan Reales) */}
        <FleetShowcase onSelectVehicleForModal={(v) => setSelectedVehicleForModal(v)} />

        {/* 3. Cotizador Inteligente y Reservación */}
        <SmartQuoterSection onOpenAuthModal={handleOpenAuth} />

        {/* 4. Servicios, Modalidades y Cupones */}
        <ServicesSection />

        {/* 5. Reseñas Verificadas, Requisitos (FAQ) y Contacto */}
        <TestimonialsSection />
        <FaqSection />
        <ContactSection />
      </main>

      {/* Footer Corporativo */}
      <Footer />

      {/* Comparador flotante + modal bajo demanda */}
      <VehicleComparator />

      {/* Botón flotante de WhatsApp */}
      <WhatsAppButton />

      {/* Asistente Virtual KEY */}
      <AssistantKEY />

      {/* Modal Ficha Técnica del Vehículo */}
      <VehicleDetailModal
        vehicle={selectedVehicleForModal}
        onClose={() => setSelectedVehicleForModal(null)}
      />

      {/* Modal de Autenticación (Login / Registro de Clientes) */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
};

