import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Users,
  Briefcase,
  Cog,
  Fuel,
  CheckCircle2,
  ArrowRight,
  Scale,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Hash,
  ShieldCheck,
  MapPin,
  Clock
} from 'lucide-react';
import { Vehicle } from '../../types';
import { useBookingStore } from '../../store/useBookingStore';
import { useVehicleStore } from '../../store/useVehicleStore';
import { getVehicleAvailability } from '../../utils/vehicleStatus';
import { FuelGaugeBadge } from './FuelGaugeBadge';
import Swal from 'sweetalert2';

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onBookVehicle?: (vehicle: Vehicle) => void;
  hideBookingActions?: boolean;
  showAdminSpecs?: boolean;
}

const formatTransmission = (val: string) =>
  val === 'AUTOMATICA' ? 'Automática' : val === 'MANUAL' ? 'Estándar' : val;

const formatFuel = (val: string) =>
  val === 'GASOLINA' ? 'Gasolina' : val;

export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({
  vehicle,
  onClose,
  onBookVehicle,
  hideBookingActions = false,
  showAdminSpecs = false,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const { selectVehicle } = useBookingStore();
  const { addToComparison, comparisonList } = useVehicleStore();

  useEffect(() => {
    setActivePhotoIdx(0);
  }, [vehicle?.id]);

  useEffect(() => {
    if (!vehicle) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [vehicle, onClose]);

  if (!vehicle) return null;

  const allPhotos = vehicle.imagenes && vehicle.imagenes.length > 0
    ? vehicle.imagenes
    : [vehicle.imagenPrincipal];

  const isComparing = comparisonList.some((item) => item.id === vehicle.id);
  const avail = getVehicleAvailability(vehicle.estado);

  const handleBookNow = () => {
    if (!avail.isAvailable) return;
    if (onBookVehicle) {
      onBookVehicle(vehicle);
      onClose();
      return;
    }
    selectVehicle(vehicle);
    onClose();
    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCompare = () => {
    const success = addToComparison(vehicle);
    if (success) {
      Swal.fire({
        icon: 'success',
        title: 'Añadido al Comparador',
        text: `${vehicle.marca} ${vehicle.modelo} agregado exitosamente.`,
        timer: 1800,
        showConfirmButton: false
      });
    } else {
      Swal.fire({
        icon: 'info',
        title: 'Comparador',
        text: 'Este vehículo ya está en tu lista o alcanzaste el límite de 3 autos.'
      });
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior fija */}
        <div className="px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider">
              {vehicle.marca}
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
              {vehicle.anio}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 ${avail.lightBadge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
              {avail.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalles"
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="overflow-y-auto flex-1">
          {/* Cabecera visual: foto completa + resumen */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 bg-slate-50/70 border-b border-slate-100 items-center">
            {/* Galería Fotográfica limpia sin recortes */}
            <div className="md:col-span-6 space-y-2.5">
              <div className="relative aspect-[16/10] bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-center overflow-hidden shadow-sm">
                <img
                  src={allPhotos[activePhotoIdx]}
                  alt={`${vehicle.marca} ${vehicle.modelo}`}
                  className="w-full h-full object-contain"
                />

                {allPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActivePhotoIdx((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1))}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-slate-900/75 text-white hover:bg-blue-700 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhotoIdx((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-slate-900/75 text-white hover:bg-blue-700 transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {allPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={`h-2 rounded-full transition-all ${
                            activePhotoIdx === idx ? 'bg-blue-700 w-5' : 'bg-slate-300 w-2'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>

              {allPhotos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {allPhotos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`w-16 h-11 rounded-lg bg-white border p-1 shrink-0 overflow-hidden transition-all ${
                        activePhotoIdx === idx
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo}
                        alt={`Vista ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Título, precio y especificaciones */}
            <div className="md:col-span-6 space-y-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {vehicle.marca} {vehicle.modelo}
                </h2>
                {vehicle.observaciones && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {vehicle.observaciones}
                  </p>
                )}
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
                <div className="grid grid-cols-2 gap-4 divide-x divide-slate-200">
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">12 Horas</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-slate-900">
                        ${(vehicle.precio12Horas ?? 900).toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">MXN</span>
                    </div>
                  </div>
                  <div className="pl-4">
                    <p className="text-[11px] text-blue-700 uppercase font-semibold">24 Horas</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-slate-900">
                        ${(vehicle.precioPorDia ?? 1200).toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">MXN</span>
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                    Hora extra: +${(vehicle.precioHoraExtra ?? 100).toLocaleString()} MXN
                  </span>
                  <span className="text-slate-600">
                    Depósito en garantía:{' '}
                    <strong className="text-slate-900 font-mono">
                      ${vehicle.depositoGarantia.toLocaleString()} MXN
                    </strong>
                  </span>
                </div>
              </div>

              {/* Grid de Especificaciones Técnicas */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Capacidad</p>
                    <p className="font-bold text-slate-900">{vehicle.capacidadPasajeros} Pasajeros</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Cajuela</p>
                    <p className="font-bold text-slate-900">{vehicle.capacidadMaletas} Maletas</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Cog className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Transmisión</p>
                    <p className="font-bold text-slate-900">{formatTransmission(vehicle.transmision)}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Fuel className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Combustible</p>
                    <p className="font-bold text-slate-900">{formatFuel(vehicle.combustible)}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Gauge className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Kilometraje</p>
                    <p className="font-bold text-slate-900 font-mono">
                      {Number(vehicle.kilometraje || 0).toLocaleString('es-MX')} km
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
                  <Hash className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <div>
                    <p className="text-slate-500 text-[10px]">Placas</p>
                    <p className="font-bold text-slate-900 font-mono">{vehicle.placas}</p>
                  </div>
                </div>
              </div>

              {showAdminSpecs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                    <p className="text-[10px] font-semibold text-slate-500 uppercase">Número de Serie (VIN)</p>
                    <p className="font-mono font-bold text-slate-900 mt-0.5 break-all">{vehicle.vin || '—'}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                    <p className="text-[10px] font-semibold text-slate-500 uppercase">Póliza y Vigencia</p>
                    <p className="font-mono font-bold text-slate-900 mt-0.5">
                      {vehicle.polizaSeguro || 'Vigente'} · {vehicle.seguroVigencia || 'Activa'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Características de Rendimiento & Equipamiento */}
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs border-l-2 border-emerald-600 pl-2.5">
                  Rendimiento & Motorización
                </h4>
                <div className="space-y-2">
                  {vehicle.caracteristicas.map((caract, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <span>{caract}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs border-l-2 border-blue-700 pl-2.5">
                  Equipamiento de Confort y Seguridad
                </h4>
                <div className="space-y-2">
                  {vehicle.equipamiento.map((equip, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 mt-0.5 flex-shrink-0" />
                      <span>{equip}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Condiciones rápidas de renta */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">Anticipo 50% presencial</p>
                  <p className="text-[11px] text-slate-600">En oficina Grupo Keysistem. En cancelación se pierde el anticipo.</p>
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3 flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">Oficina o a domicilio</p>
                  <p className="text-[11px] text-slate-600">Entrega sin costo en oficina o a domicilio del cliente (con costo extra según ubicación).</p>
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">
                    Hora extra +${(vehicle.precioHoraExtra ?? 100).toLocaleString()} MXN
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Planes flexibles de 12 horas (${(vehicle.precio12Horas ?? 900).toLocaleString()}) o 24 horas (${(vehicle.precioPorDia ?? 1200).toLocaleString()}).
                  </p>
                </div>
              </div>
            </div>

            {/* Política de Combustible: Tanque Lleno */}
            <FuelGaugeBadge variant="detailed" />
          </div>
        </div>

        {/* Barra inferior fija con acciones */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          {hideBookingActions ? (
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Expediente de unidad • <strong className="font-mono text-slate-700">{vehicle.placas}</strong>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCompare}
                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  isComparing
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span>{isComparing ? 'En el comparador' : 'Añadir a Comparador'}</span>
              </button>

              <button
                type="button"
                disabled={!avail.isAvailable}
                onClick={handleBookNow}
                className={`w-full sm:w-auto px-7 py-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors ${
                  avail.isAvailable
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <span>{avail.isAvailable ? 'Continuar con la Cotización' : 'Unidad No Disponible Actualmente'}</span>
                {avail.isAvailable && <ArrowRight className="w-4 h-4" />}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
