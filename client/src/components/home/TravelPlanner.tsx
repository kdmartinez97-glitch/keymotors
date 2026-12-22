import React, { useState } from 'react';
import {
  Compass,
  MapPin,
  Users,
  Calendar,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Car,
  Briefcase
} from 'lucide-react';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useBookingStore } from '../../store/useBookingStore';
import { Vehicle } from '../../types';

export const TravelPlanner: React.FC = () => {
  const { vehicles } = useVehicleStore();
  const { selectVehicle, setBookingDates } = useBookingStore();

  const [destination, setDestination] = useState('Cancún y Riviera Maya (Playa y Carretera)');
  const [passengers, setPassengers] = useState(4);
  const [durationDays, setDurationDays] = useState(5);
  const [experienceType, setExperienceType] = useState<'EJECUTIVO' | 'FAMILIAR' | 'AVENTURA' | 'LUJO_DEPORTIVO'>('FAMILIAR');

  const [recommendedVehicles, setRecommendedVehicles] = useState<Vehicle[]>(() => {
    return vehicles.filter(v => v.capacidadPasajeros >= 4).slice(0, 2);
  });

  const handleCalculateRecommendations = (e: React.FormEvent) => {
    e.preventDefault();

    let matches = vehicles.filter(v => v.capacidadPasajeros >= passengers);

    if (experienceType === 'LUJO_DEPORTIVO') {
      matches = matches.filter(v => v.categoriaId === 4 || v.categoriaId === 1);
    } else if (experienceType === 'FAMILIAR') {
      matches = matches.filter(v => v.categoriaId === 2 || v.categoriaId === 3);
    } else if (experienceType === 'EJECUTIVO') {
      matches = matches.filter(v => v.categoriaId === 1 || v.categoriaId === 3);
    }

    if (matches.length === 0) {
      matches = vehicles.filter(v => v.capacidadPasajeros >= passengers);
    }

    setRecommendedVehicles(matches.slice(0, 3));
  };

  const handleSelectTripCar = (v: Vehicle) => {
    selectVehicle(v);
    const dIni = new Date();
    dIni.setDate(dIni.getDate() + 2);
    const dFin = new Date();
    dFin.setDate(dFin.getDate() + 2 + durationDays);
    setBookingDates(dIni.toISOString().split('T')[0], dFin.toISOString().split('T')[0]);

    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="travel" className="py-24 bg-dark-bg relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Encabezado */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>KEYMOTORS TRAVEL</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Planificador Inteligente de <span className="text-cyan-400">Viajes</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Cuéntanos tu destino, tripulación y estilo de viaje. Nuestro motor inteligente seleccionará el automóvil idóneo para que disfrutes cada kilómetro.
          </p>
        </div>

        {/* Layout: Formulario a la izquierda y Recomendaciones a la derecha */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Formulario Planificador */}
          <div className="lg:col-span-5 glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 space-y-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Configura tu Ruta</span>
            </h3>

            <form onSubmit={handleCalculateRecommendations} className="space-y-4 text-xs">

              <div>
                <label className="text-slate-300 font-medium block mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  Destino o Tipo de Terreno
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full bg-navy-950 border border-white/10 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="Cancún y Riviera Maya (Playa y Carretera)">Carretera costera y autopista rápida (Cancún / Riviera)</option>
                  <option value="Ruta de Negocios Metropolitana (CDMX / MTY / GDL)">Ciudad metropolitana y traslados ejecutivos</option>
                  <option value="Pueblos Mágicos y Zonas Montañosas">Carretera de montaña y curvas (Valle de Bravo / San Miguel)</option>
                  <option value="Recorrido Interestatal Extenso">Recorrido interestatal de larga distancia</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-medium block mb-1.5 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    Pasajeros
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={passengers}
                    onChange={(e) => setPassengers(parseInt(e.target.value) || 1)}
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    Duración (Días)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={durationDays}
                    onChange={(e) => setDurationDays(parseInt(e.target.value) || 1)}
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1.5">Estilo de Experiencia</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'FAMILIAR', label: '👨‍👩‍👧‍👦 Familiar & Espacioso' },
                    { id: 'EJECUTIVO', label: '💼 Ejecutivo VIP' },
                    { id: 'AVENTURA', label: '🌲 Confort & Carretera' },
                    { id: 'LUJO_DEPORTIVO', label: '🏎️ Potencia & Lujo' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setExperienceType(item.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${experienceType === item.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                          : 'bg-navy-950 border-white/10 text-slate-400 hover:text-white'
                        }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:opacity-95 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <span>Generar Recomendación de Autos</span>
                <ArrowRight className="w-4 h-4" />
              </button>

            </form>
          </div>

          {/* Vehículos Recomendados */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold text-white">Vehículos Recomendados para tu Itinerario:</span>
              <span>{recommendedVehicles.length} opciones sugeridas</span>
            </div>

            {recommendedVehicles.map((car) => (
              <div
                key={car.id}
                className="glass-card rounded-3xl p-5 border border-white/10 hover:border-cyan-400/50 transition-all flex flex-col sm:flex-row gap-5 items-center group"
              >
                <div className="w-full sm:w-48 aspect-[16/10] rounded-2xl overflow-hidden bg-navy-950 flex-shrink-0">
                  <img
                    src={car.imagenPrincipal}
                    alt={car.modelo}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="flex-1 space-y-2 text-xs w-full">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                      Recomendado por capacidad y confort
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Disponible</span>
                  </div>

                  <h4 className="text-base font-bold text-white">
                    {car.marca} {car.modelo} ({car.anio})
                  </h4>

                  <p className="text-slate-300 text-[11px] line-clamp-2">
                    {car.observaciones || 'Excelente equilibrio entre potencia de motor, espacio de cabina y seguridad.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-cyan-400" />
                      {car.capacidadPasajeros} Pasajeros
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                      {car.capacidadMaletas} Maletas
                    </span>
                    <span className="text-white font-bold">
                      12h $900 · 24h $1,200 MXN
                    </span>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Total aprox. por {durationDays} día(s) (24h): <strong className="text-white">${(1200 * durationDays).toLocaleString()} MXN</strong> · Hora extra +$100
                    </span>

                    <button
                      onClick={() => handleSelectTripCar(car)}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold flex items-center gap-1.5 transition-all text-xs"
                    >
                      <span>Cotizar con esta ruta</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
};
