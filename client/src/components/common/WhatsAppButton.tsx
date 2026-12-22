import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

export const WhatsAppButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const phoneNumber = '5217731046414';
  const defaultMessage = '¡Hola KEYMOTORS! Quisiera recibir información y asesoría para rentar un automóvil.';

  const handleOpenWhatsApp = (customMsg?: string) => {
    const text = encodeURIComponent(customMsg || defaultMessage);
    window.open(`https://wa.me/${phoneNumber}?text=${text}`, '_blank');
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* Tooltip / Ventana emergente de WhatsApp */}
      {isOpen && (
        <div className="mb-3 w-80 glass-panel bg-navy-900/95 border border-emerald-500/30 rounded-2xl p-4 shadow-2xl animate-slide-up text-slate-100">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xs">
                KM
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Asesoría KEYMOTORS</h4>
                <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  En línea ahora
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 mb-3">
            ¿Tienes dudas sobre los vehículos disponibles, tarifas de 12 o 24 horas o requisitos? ¡Escríbenos directamente!
          </p>

          <div className="space-y-1.5 mb-3">
            <button
              onClick={() => handleOpenWhatsApp('Hola, deseo cotizar la renta de un vehículo (12 hrs o 24 hrs).')}
              className="w-full text-left text-xs bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 border border-white/10 px-3 py-2 rounded-xl transition-all text-slate-200"
            >
              🚗 Cotizar renta de vehículo
            </button>
            <button
              onClick={() => handleOpenWhatsApp('Hola, me interesa conocer los requisitos para rentar un auto.')}
              className="w-full text-left text-xs bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 border border-white/10 px-3 py-2 rounded-xl transition-all text-slate-200"
            >
              📋 Requisitos para rentar
            </button>
            <button
              onClick={() => handleOpenWhatsApp('Hola, busco cotización para transporte de bodas/evento empresarial.')}
              className="w-full text-left text-xs bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 border border-white/10 px-3 py-2 rounded-xl transition-all text-slate-200"
            >
              🎉 Eventos corporativos o sociales
            </button>
          </div>

          <button
            onClick={() => handleOpenWhatsApp()}
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            Iniciar Conversación en WhatsApp
          </button>
        </div>
      )}

      {/* Botón flotante principal */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Abrir chat de WhatsApp"
        className="relative group w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/40 hover:scale-110 transition-all duration-300"
      >
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-300 animate-ping"></span>
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-navy-950"></span>
        <MessageCircle className="w-7 h-7" />
      </button>
    </div>
  );
};

