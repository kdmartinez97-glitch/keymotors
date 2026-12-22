import React, { useState } from 'react';
import {
  Users,
  Briefcase,
  Fuel,
  Cog,
  CheckCircle2,
  ArrowRight,
  Scale,
  Eye,
  Car,
  Filter,
  SlidersHorizontal
} from 'lucide-react';
import { Vehicle } from '../../types';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useBookingStore } from '../../store/useBookingStore';
import { getVehicleAvailability } from '../../utils/vehicleStatus';
import { FuelGaugeBadge } from '../vehicles/FuelGaugeBadge';
import Swal from 'sweetalert2';

interface FleetShowcaseProps {
  onSelectVehicleForModal: (vehicle: Vehicle) => void;
}

const formatTransmission = (val: string) =>
  val === 'AUTOMATICA' ? 'Automática' : val === 'MANUAL' ? 'Estándar' : val;

const formatFuel = (val: string) =>
  val === 'GASOLINA' ? 'Gasolina' : val;

export const FleetShowcase: React.FC<FleetShowcaseProps> = ({ onSelectVehicleForModal }) => {
  const {
    filters,
    setFilter,
    resetFilters,
    getFilteredVehicles,
    addToComparison,
    comparisonList
  } = useVehicleStore();

  const { selectVehicle } = useBookingStore();
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const filteredVehicles = getFilteredVehicles();
  const availableCount = filteredVehicles.filter((v) => v.estado === 'DISPONIBLE').length;

  const handleCompareClick = (v: Vehicle) => {
    const success = addToComparison(v);
    if (success) {
      Swal.fire({
        icon: 'success',
        title: 'Añadido al Comparador',
        text: `${v.marca} ${v.modelo} listo para comparar. (Máximo 3 vehículos)`,
        timer: 2000,
        showConfirmButton: false
      });
    } else {
      if (comparisonList.some(item => item.id === v.id)) {
        Swal.fire({
          icon: 'info',
          title: 'Ya está en el comparador',
          text: 'Este vehículo ya se encuentra en tu lista de comparación.'
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Límite alcanzado',
          text: 'Puedes comparar hasta un máximo de 3 vehículos simultáneamente.'
        });
      }
    }
  };

  const handleRentNow = (v: Vehicle) => {
    const avail = getVehicleAvailability(v.estado);
    if (!avail.isAvailable) {
      Swal.fire({
        icon: 'info',
        title: 'Unidad no disponible',
        text: `${v.marca} ${v.modelo} se encuentra actualmente ${avail.shortLabel.toLowerCase()}. Por favor elige otra unidad disponible.`,
        confirmButtonColor: '#1D4ED8'
      });
      return;
    }
    selectVehicle(v);
    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasActiveFilters = Boolean(
    filters.categoriaId ||
    filters.marca ||
    filters.precioMax ||
    filters.transmision ||
    filters.capacidadMin
  );

  return (
    <section id="flotilla" className="py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Encabezado */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <Car className="w-3.5 h-3.5" />
            <span>Flotilla Disponible</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Vehículos Listos para Entregar
          </h2>
          <p className="text-sm text-slate-600">
            Unidades inspeccionadas, con seguro amplio vigente y tarifas transparentes de 12 y 24 horas.
          </p>
        </div>

        {/* Barra compacta de disponibilidad y filtro */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <span className="text-xs font-semibold text-slate-500">
            {availableCount} de {filteredVehicles.length}{' '}
            {availableCount === 1 ? 'unidad disponible' : 'unidades disponibles'}
          </span>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Ver todos
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFiltersModal(!showFiltersModal)}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
                showFiltersModal
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" />
              <span>Filtrar</span>
            </button>
          </div>
        </div>

        {/* Panel Desplegable de Filtros */}
        {showFiltersModal && (
          <div className="bg-white p-5 rounded-2xl mb-8 border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="text-slate-700 font-semibold block mb-1">Buscar por Modelo</label>
              <input
                type="text"
                placeholder="Ej. Versa, Sentra, V-Drive..."
                value={filters.marca}
                onChange={(e) => setFilter('marca', e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Transmisión</label>
              <select
                value={filters.transmision}
                onChange={(e) => setFilter('transmision', e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-700"
              >
                <option value="">Cualquier Transmisión</option>
                <option value="AUTOMATICA">Automática</option>
                <option value="MANUAL">Estándar (Manual)</option>
              </select>
            </div>

            <div>
              <label className="text-slate-700 font-semibold block mb-1">Capacidad Pasajeros</label>
              <select
                value={filters.capacidadMin || ''}
                onChange={(e) => setFilter('capacidadMin', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-700"
              >
                <option value="">Cualquier capacidad</option>
                <option value="4">4 o más pasajeros</option>
                <option value="5">5 pasajeros</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors"
              >
                Restablecer Filtros
              </button>
            </div>
          </div>
        )}

        {/* Grid de Vehículos */}
        {filteredVehicles.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-4 max-w-lg mx-auto shadow-sm">
            <Filter className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">No se encontraron vehículos con estos criterios</h3>
            <p className="text-xs text-slate-600">Restablece los filtros para ver las unidades disponibles.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg"
            >
              Ver todos los vehículos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredVehicles.map((vehicle) => {
              const isComparing = comparisonList.some(item => item.id === vehicle.id);
              const avail = getVehicleAvailability(vehicle.estado);

              return (
                <div
                  key={vehicle.id}
                  onClick={() => onSelectVehicleForModal(vehicle)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectVehicleForModal(vehicle);
                    }
                  }}
                  className={`bg-white rounded-2xl overflow-hidden border shadow-sm transition-all duration-200 group flex flex-col justify-between cursor-pointer ${
                    avail.isAvailable
                      ? 'border-slate-200 hover:border-blue-300 hover:shadow-lg hover:-translate-y-0.5'
                      : 'border-slate-200/80 opacity-90 hover:border-slate-300'
                  }`}
                >
                  {/* Foto estudio limpia */}
                  <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-b from-slate-50/70 to-white p-3 border-b border-slate-100">
                    <img
                      src={vehicle.imagenPrincipal}
                      alt={`${vehicle.marca} ${vehicle.modelo}`}
                      className={`w-full h-full object-contain object-center transition-transform duration-300 ${
                        avail.isAvailable ? 'group-hover:scale-[1.04]' : 'grayscale-[35%] opacity-75'
                      }`}
                    />

                    <div
                      className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full border text-[10px] font-bold inline-flex items-center gap-1.5 ${avail.lightBadge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
                      {avail.label}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCompareClick(vehicle);
                      }}
                      title="Comparar vehículo"
                      className={`absolute top-3 right-3 p-2 rounded-xl border transition-colors shadow-sm ${
                        isComparing
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                    </button>

                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-[10px] font-semibold inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <Eye className="w-3 h-3" />
                      Ver más del auto
                    </span>
                  </div>

                  {/* Información Principal */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold uppercase tracking-wider text-[10px]">
                          {vehicle.marca}
                        </span>
                        <span className="font-mono font-semibold text-slate-500 text-xs">{vehicle.anio}</span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                        {vehicle.modelo}
                      </h3>

                      {/* Especificaciones Técnicas */}
                      <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{vehicle.capacidadPasajeros} Pasajeros</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{vehicle.capacidadMaletas} Maletas</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Cog className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{formatTransmission(vehicle.transmision)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Fuel className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{formatFuel(vehicle.combustible)}</span>
                        </div>
                      </div>

                      {/* Características destacadas */}
                      <div className="mt-3 space-y-1">
                        {vehicle.caracteristicas.slice(0, 2).map((feat, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span className="truncate">{feat}</span>
                          </div>
                        ))}
                      </div>

                      {/* Indicador de Combustible / Política Tanque Lleno */}
                      <FuelGaugeBadge variant="compact" />
                    </div>

                    {/* Precios y Botones de Acción */}
                    <div className="space-y-3 pt-1">
                      <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100 space-y-2">
                        <div className="grid grid-cols-2 gap-2 divide-x divide-slate-200">
                          <div>
                            <p className="text-[10px] text-slate-500 uppercase font-semibold">12 Horas</p>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-extrabold text-slate-900">
                                ${(vehicle.precio12Horas ?? 900).toLocaleString()}
                              </span>
                              <span className="text-[10px] text-slate-500 font-semibold">MXN</span>
                            </div>
                          </div>
                          <div className="pl-2.5">
                            <p className="text-[10px] text-blue-700 uppercase font-semibold">24 Horas</p>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-extrabold text-slate-900">
                                ${(vehicle.precioPorDia ?? 1200).toLocaleString()}
                              </span>
                              <span className="text-[10px] text-slate-500 font-semibold">MXN</span>
                            </div>
                          </div>
                        </div>
                        <div className="pt-1.5 border-t border-slate-200/80 flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-amber-700">
                            Hora extra: +${(vehicle.precioHoraExtra ?? 100).toLocaleString()} MXN
                          </span>
                          <span className="text-slate-500">
                            Depósito: <strong className="text-slate-700">${vehicle.depositoGarantia.toLocaleString()}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVehicleForModal(vehicle);
                          }}
                          className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-600" />
                          <span>Detalles</span>
                        </button>

                        <button
                          type="button"
                          disabled={!avail.isAvailable}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRentNow(vehicle);
                          }}
                          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                            avail.isAvailable
                              ? 'bg-blue-700 hover:bg-blue-800 text-white'
                              : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                          }`}
                        >
                          <span>{avail.isAvailable ? 'Reservar' : avail.shortLabel}</span>
                          {avail.isAvailable && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
