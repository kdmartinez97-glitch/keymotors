import React, { useState } from 'react';
import { 
  Tag, 
  Calendar, 
  Copy, 
  Check, 
  Clock, 
  Sparkles, 
  Percent, 
  ArrowRight 
} from 'lucide-react';
import { useBookingStore } from '../../store/useBookingStore';
import Swal from 'sweetalert2';

export const PromotionsSection: React.FC = () => {
  const { setCodigoCupon, aplicarCupon } = useBookingStore();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const promos = [
    {
      id: 1,
      titulo: 'Especial Temporada de Viajes',
      descuento: '10% OFF',
      codigo: 'KEYPROMO10',
      vigencia: 'Válido hasta el 31 de Diciembre',
      condiciones: 'Aplica en rentas de 3 días o más en cualquier Sedán o SUV.',
      tipo: 'Descuento General',
      destacado: false,
    },
    {
      id: 2,
      titulo: 'Bono de Bienvenida Primer Viaje',
      descuento: '15% OFF',
      codigo: 'BIENVENIDO15',
      vigencia: 'Exclusivo para Nuevos Clientes',
      condiciones: 'Válido en tu primera reservación completada desde el portal web.',
      tipo: 'Bienvenida',
      destacado: true,
    },
    {
      id: 3,
      titulo: 'Tarifa Preferencial por Semana',
      descuento: '20% OFF',
      codigo: 'VIPKEY',
      vigencia: 'Vigencia Permanente',
      condiciones: 'Aplica en rentas de 7 días o más en cualquier unidad de nuestra flotilla Nissan.',
      tipo: 'Gama Alta',
      destacado: false,
    },
  ];

  const handleCopyCode = (codigo: string) => {
    navigator.clipboard.writeText(codigo);
    setCopiedCode(codigo);
    setCodigoCupon(codigo);

    Swal.fire({
      icon: 'success',
      title: '¡Cupón copiado!',
      text: `El código ${codigo} ha sido copiado y pre-cargado en tu cotizador.`,
      timer: 2000,
      showConfirmButton: false,
      background: '#0B1736',
      color: '#FFFFFF'
    });

    setTimeout(() => setCopiedCode(null), 3000);
  };

  const handleUsePromoNow = async (codigo: string) => {
    handleCopyCode(codigo);
    await aplicarCupon(codigo);
    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="promociones" className="py-24 bg-dark-bg relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Tag className="w-3.5 h-3.5" />
            <span>Tarifas Preferenciales</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Promociones y <span className="text-amber-400">Cupones Especiales</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Aprovecha nuestros beneficios vigentes y ahorra en tu próxima experiencia de movilidad ejecutiva o de placer.
          </p>
        </div>

        {/* Grid de Promociones */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className={`rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 relative overflow-hidden group ${
                promo.destacado
                  ? 'glass-panel border-2 border-amber-400/50 shadow-glow bg-navy-900/90'
                  : 'glass-card border border-white/10 hover:border-white/30'
              }`}
            >
              {promo.destacado && (
                <div className="absolute top-4 right-4 px-3 py-1 bg-gradient-to-r from-amber-500 to-amber-600 text-navy-950 font-black text-[10px] tracking-wider uppercase rounded-full shadow-md">
                  Más Popular
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  {promo.tipo}
                </span>

                <h3 className="text-xl font-bold text-white mb-3">
                  {promo.titulo}
                </h3>

                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">
                    {promo.descuento}
                  </span>
                  <span className="text-xs text-slate-400">en tu reserva</span>
                </div>

                <div className="space-y-2 mb-6 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span>{promo.vigencia}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-400">{promo.condiciones}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2.5">
                {/* Cuadro de Código de Cupón */}
                <div className="flex items-center justify-between p-2.5 bg-navy-950 rounded-xl border border-dashed border-white/20">
                  <div>
                    <p className="text-[10px] text-slate-400">Código de Descuento:</p>
                    <p className="font-mono font-bold text-sm text-amber-300 tracking-wider">
                      {promo.codigo}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyCode(promo.codigo)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-all"
                    title="Copiar código"
                  >
                    {copiedCode === promo.codigo ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <button
                  onClick={() => handleUsePromoNow(promo.codigo)}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    promo.destacado
                      ? 'bg-amber-400 hover:bg-amber-300 text-navy-950 shadow-md'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <span>Aplicar en el Cotizador</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

