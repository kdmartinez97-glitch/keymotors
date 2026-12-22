import React from 'react';
import { 
  ShieldCheck, 
  DollarSign, 
  Car, 
  Zap, 
  UserCheck, 
  Clock, 
  Award, 
  CheckCircle2 
} from 'lucide-react';

export const WhyChooseUs: React.FC = () => {
  const advantages = [
    {
      icon: UserCheck,
      title: 'Atención 100% Personalizada',
      desc: 'Un asesor asignado te acompaña antes, durante y después de tu renta. Sin conmutadores interminables ni respuestas automatizadas genéricas.',
      color: 'from-blue-600 to-cyan-500',
    },
    {
      icon: DollarSign,
      title: 'Transparencia Total en Precios',
      desc: 'Cero sorpresas al momento de recoger la unidad. Tarifas reales con impuestos, coberturas claras y depósitos en garantía exactamente estipulados.',
      color: 'from-emerald-600 to-teal-500',
    },
    {
      icon: Car,
      title: 'Flotilla Reciente y Certificada',
      desc: 'Vehículos último modelo (2023 - 2024), con rigurosa inspección mecánica, estética impecable y seguro de cobertura integral.',
      color: 'from-indigo-600 to-electric',
    },
    {
      icon: Zap,
      title: 'Reservación Rápida e Inteligente',
      desc: 'Cotiza en 30 segundos, selecciona servicios adicionales a tu medida y recibe confirmación inmediata con tu código único de reservación.',
      color: 'from-amber-600 to-yellow-500',
    },
    {
      icon: Award,
      title: 'Unidades con Tanque Lleno',
      desc: 'Todos nuestros vehículos se entregan con combustible lleno y revisión mecánica completa para que salgas a ruta de inmediato sin contratiempos.',
      color: 'from-purple-600 to-pink-500',
    },
    {
      icon: Clock,
      title: 'Flexibilidad Absoluta',
      desc: 'Renta por día, semana o esquemas corporativos mensuales con entrega y devolución en aeropuertos, hoteles o la puerta de tu hogar.',
      color: 'from-rose-600 to-orange-500',
    },
  ];

  return (
    <section className="py-24 bg-navy-950/60 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electric/10 border border-electric/25 text-electric text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>La Diferencia KEYMOTORS</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            ¿Por qué elegir <span className="text-electric-400">KEYMOTORS</span>?
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Diseñamos un nuevo estándar de movilidad donde el servicio premium, la puntualidad y la transparencia no son opciones, sino nuestro compromiso diario.
          </p>
        </div>

        {/* Tarjetas de ventajas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {advantages.map((adv, idx) => {
            const Icon = adv.icon;
            return (
              <div
                key={idx}
                className="glass-card rounded-3xl p-8 hover:border-electric/40 transition-all duration-300 hover:-translate-y-1 group relative overflow-hidden"
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${adv.color} flex items-center justify-center text-white mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-6 h-6" />
                </div>
                
                <h3 className="text-lg font-bold text-white mb-3 group-hover:text-electric-400 transition-colors">
                  {adv.title}
                </h3>
                
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {adv.desc}
                </p>

                <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 text-xs text-electric font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Estándar garantizado</span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

