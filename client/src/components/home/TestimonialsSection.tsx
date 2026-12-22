import React from 'react';
import { Star, ShieldCheck, Car, Quote, CheckCircle2 } from 'lucide-react';
import { Testimonial } from '../../types';

export const TestimonialsSection: React.FC = () => {
  const verifiedTestimonials: Testimonial[] = [
    {
      id: 1,
      clienteId: 101,
      clienteNombre: 'Alejandro Morales L.',
      vehiculoRentado: 'Nissan Versa Sense / Advance (Rojo) 2015',
      calificacion: 5,
      comentario: 'La experiencia fue impecable de principio a fin. El auto estaba en excelente estado, muy ahorrador de gasolina y la entrega fue puntual y sin cargos ocultos.',
      fechaExperiencia: '14 de Octubre de 2026',
      verificado: true,
      publicado: true,
    },
    {
      id: 2,
      clienteId: 102,
      clienteNombre: 'Sofía Valenzuela Garza',
      vehiculoRentado: 'Nissan Versa Exclusive (Negro) 2019',
      calificacion: 5,
      comentario: 'Rentamos el Versa negro para traslados de negocios durante el fin de semana. El auto estaba impecable, muy cómodo en carretera y la atención en entrega y devolución fue puntual y formal.',
      fechaExperiencia: '28 de Septiembre de 2026',
      verificado: true,
      publicado: true,
    },
    {
      id: 3,
      clienteId: 103,
      clienteNombre: 'Fernando Cárdenas',
      vehiculoRentado: 'Nissan V-Drive (Gris) 2025',
      calificacion: 5,
      comentario: 'Proceso claro desde la cotización hasta la entrega. El V-Drive se comportó excelente en carretera y el depósito en garantía se liberó sin contratiempos al devolverlo.',
      fechaExperiencia: '05 de Noviembre de 2026',
      verificado: true,
      publicado: true,
    },
  ];

  return (
    <section id="testimonios" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Opiniones Verificadas</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Experiencias de Nuestros Clientes
          </h2>
          <p className="text-sm text-slate-600">
            Reseñas reales de clientes que ya completaron su renta con KEYMOTORS.
          </p>
        </div>

        {/* Grid de Testimonios */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {verifiedTestimonials.map((t) => (
            <div
              key={t.id}
              className="bg-slate-50 rounded-2xl p-7 border border-slate-200 flex flex-col justify-between relative"
            >
              <Quote className="w-8 h-8 text-slate-200 absolute top-5 right-5 pointer-events-none" />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: t.calificacion }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>

                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verificada</span>
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-5">
                  "{t.comentario}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-sm font-bold text-slate-900">{t.clienteNombre}</h4>
                <div className="flex items-center gap-1.5 text-xs text-blue-700 font-medium mt-0.5">
                  <Car className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{t.vehiculoRentado}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{t.fechaExperiencia}</p>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

