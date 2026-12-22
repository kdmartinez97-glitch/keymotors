import React from 'react';
import {
  CalendarRange,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  CalendarDays,
  Briefcase
} from 'lucide-react';

export const ServicesSection: React.FC = () => {
  const handleServiceQuote = () => {
    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const advantages = [
    'Precios fijos sin letras chiquitas',
    'Descuentos por rentas semanales',
    'Atención directa y rápida',
  ];

  const rentalPeriods = [
    {
      icon: Clock,
      label: 'Por Día',
      detail: 'Ideal para viajes cortos y traslados puntuales',
    },
    {
      icon: CalendarDays,
      label: 'Por Semana',
      detail: 'Perfecto para estancias de trabajo o turismo',
    },
    {
      icon: Briefcase,
      label: 'Por Mes',
      detail: 'Uso prolongado con facturación disponible',
    },
  ];

  return (
    <section id="servicios" className="py-20 bg-slate-50 border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Encabezado */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Modalidades y Respaldo</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Servicios Pensados para tu Comodidad
          </h2>
          <p className="text-sm text-slate-600">
            Transparencia en cada tarifa, mantenimiento preventivo constante y atención personalizada en todo momento.
          </p>
        </div>

        {/* Tarjeta ejecutiva destacada */}
        <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/60 overflow-hidden grid grid-cols-1 lg:grid-cols-12">

          {/* Columna izquierda: información principal */}
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
                  <CalendarRange className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
                  Tarifas Flexibles
                </span>
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                  Renta por Día, Semana o Mes
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Planes claros adaptados a viajes cortos, estancias de trabajo o uso prolongado con facturación disponible.
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {advantages.map((adv) => (
                <div key={adv} className="flex items-center gap-2.5 text-sm text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{adv}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Columna derecha: modalidades y CTA */}
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-[#0B1736] to-blue-950 p-8 sm:p-10 text-white flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                Elige el plazo ideal
              </p>

              <div className="space-y-2.5">
                {rentalPeriods.map((period) => {
                  const PeriodIcon = period.icon;
                  return (
                    <div
                      key={period.label}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <PeriodIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{period.label}</p>
                        <p className="text-xs text-slate-300">{period.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleServiceQuote}
              className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-colors"
            >
              <span>Cotizar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
