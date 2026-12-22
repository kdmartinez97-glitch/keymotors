import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Car,
  Search,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { useBookingStore } from '../../store/useBookingStore';
import { useVehicleStore } from '../../store/useVehicleStore';

export const Hero: React.FC = () => {
  const { setBookingDates, setBookingLocations } = useBookingStore();
  const { setFilter } = useVehicleStore();

  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });

  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().split('T')[0];
  });

  const [location, setLocation] = useState('Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)');
  const [transmission, setTransmission] = useState('ALL');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingDates(pickupDate, returnDate);
    setBookingLocations(location, location);

    setFilter('categoriaId', null);
    setFilter('transmision', transmission !== 'ALL' ? transmission : '');

    // Desplazar suavemente a la flotilla
    const flotillaSection = document.getElementById('flotilla');
    if (flotillaSection) {
      flotillaSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="inicio" className="relative pt-28 pb-16 bg-slate-900 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-10">
          {/* Columna Izquierda: Propuesta de Valor Formal */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Renta Formal de Automóviles · Tarifas Claras</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.15]">
                Renta de automóviles confiable y{' '}
                <span className="text-blue-400">tarifas claras</span> desde el inicio.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Unidades Nissan verificadas mecánicamente, cobertura amplia incluida y entrega en oficina Grupo Keysistem o{' '}
                <span className="text-white font-extrabold">
                  en el domicilio del cliente
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="#flotilla"
                className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition-colors"
              >
                <Car className="w-4 h-4" />
                <span>Ver Flotilla</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#cotizador"
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors"
              >
                Cotizar en Línea
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 pt-1">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Sin cargos ocultos</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Seguro amplio incluido</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Entrega puntual con tanque lleno</span>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Vista limpia de la flotilla */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-3.5 shadow-xl border border-slate-200 space-y-2.5">
              <div className="rounded-xl overflow-hidden bg-white aspect-[16/10] relative border border-slate-100">
                <img
                  src="/cars/versa-negro.jpg"
                  alt="Nissan Versa 2019 Negro KEYMOTORS"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-3.5 py-2 rounded-lg bg-slate-900/90 text-white">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">Flotilla Disponible</p>
                    <p className="text-xs font-bold">Unidades Nissan · 12 hrs $900 · 24 hrs $1,200 MXN</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-semibold">
                    4 Unidades
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg overflow-hidden bg-white aspect-[16/10] border border-slate-200">
                  <img src="/cars/versa-2015-rojo.jpg" alt="Nissan Versa 2015 Rojo" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-lg overflow-hidden bg-white aspect-[16/10] border border-slate-200">
                  <img src="/cars/vdrive-gris.jpg" alt="Nissan V-Drive 2025 Gris" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-lg overflow-hidden bg-white aspect-[16/10] border border-slate-200">
                  <img src="/cars/sentra-2009-rojo.jpg" alt="Nissan Sentra 2009 Rojo" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Buscador Rápido de Disponibilidad */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 px-1">
            <Search className="w-3.5 h-3.5 text-blue-400" />
            <span>Consulta fechas y disponibilidad</span>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="bg-slate-800/75 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2.5 sm:p-3 shadow-2xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_185px] gap-2.5 items-stretch"
          >
            <div className="bg-slate-900/85 hover:bg-slate-900 focus-within:border-blue-500 border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all flex flex-col justify-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 mb-1">
                <MapPin className="w-3 h-3" />
                Lugar de Entrega
              </label>
              <div className="relative flex items-center">
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full appearance-none bg-transparent pr-6 text-xs sm:text-sm font-semibold text-white focus:outline-none cursor-pointer"
                >
                  <option value="Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)" className="bg-slate-900 text-white">
                    Oficina Grupo Keysistem
                  </option>
                  <option value="Domicilio del Cliente" className="bg-slate-900 text-white">
                    Domicilio del Cliente
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-0" />
              </div>
            </div>

            <div className="bg-slate-900/85 hover:bg-slate-900 focus-within:border-blue-500 border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all flex flex-col justify-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 mb-1">
                <Calendar className="w-3 h-3" />
                Fecha de Entrega
              </label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-transparent text-xs sm:text-sm font-semibold text-white focus:outline-none cursor-pointer [color-scheme:dark]"
              />
            </div>

            <div className="bg-slate-900/85 hover:bg-slate-900 focus-within:border-blue-500 border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all flex flex-col justify-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 mb-1">
                <Calendar className="w-3 h-3" />
                Fecha de Devolución
              </label>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                min={pickupDate}
                className="w-full bg-transparent text-xs sm:text-sm font-semibold text-white focus:outline-none cursor-pointer [color-scheme:dark]"
              />
            </div>

            <div className="bg-slate-900/85 hover:bg-slate-900 focus-within:border-blue-500 border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all flex flex-col justify-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 mb-1">
                <Car className="w-3 h-3" />
                Transmisión
              </label>
              <div className="relative flex items-center">
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  className="w-full appearance-none bg-transparent pr-6 text-xs sm:text-sm font-semibold text-white focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-slate-900 text-white">Todas las Unidades</option>
                  <option value="AUTOMATICA" className="bg-slate-900 text-white">Automática</option>
                  <option value="MANUAL" className="bg-slate-900 text-white">Manual</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-0" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[56px] px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all md:col-span-2 lg:col-span-1"
            >
              <Search className="w-4 h-4" />
              <span>Buscar Autos</span>
            </button>
          </form>
        </div>

      </div>
    </section>
  );
};

