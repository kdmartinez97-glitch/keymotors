import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  Calendar,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Check,
  AlertTriangle,
  ShieldCheck,
  Navigation,
  ExternalLink,
  Loader2,
  Home,
  MessageCircle,
  Printer
} from 'lucide-react';
import { useBookingStore, formatDomicilioEntrega } from '../../store/useBookingStore';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useAuthStore } from '../../store/useAuthStore';
import { api } from '../../services/api';
import { getVehicleAvailability } from '../../utils/vehicleStatus';
import { FuelGaugeBadge } from '../vehicles/FuelGaugeBadge';
import { ContractPrintModal, PrintableReservationInput } from '../admin/ContractPrintModal';
import Swal from 'sweetalert2';

interface SmartQuoterProps {
  onOpenAuthModal?: (mode: 'login' | 'register') => void;
}

const formatTransmission = (val: string) =>
  val === 'AUTOMATICA' ? 'Automática' : val === 'MANUAL' ? 'Estándar' : val;

const formatFuel = (val: string) =>
  val === 'GASOLINA' ? 'Gasolina' : val;

const computeAutoReturn = (startDateStr: string, startTimeStr: string, addHours: number) => {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const [hh, mm] = (startTimeStr || '10:00').split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  dt.setHours(dt.getHours() + addHours);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
    time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
};

export const SmartQuoterSection: React.FC<SmartQuoterProps> = ({ onOpenAuthModal }) => {
  const {
    step,
    setStep,
    nextStep,
    prevStep,
    selectedVehicle,
    selectVehicle,
    tipoTarifa,
    horasExtra,
    setTipoTarifa,
    setHorasExtra,
    fechaInicio,
    fechaFin,
    horaInicio,
    horaFin,
    lugarRecogida,
    lugarDevolucion,
    domicilioEntrega,
    serviciosAdicionales,
    codigoCupon,
    setBookingDates,
    setBookingLocations,
    setDomicilioEntrega,
    calcularDias,
    calcularTotales,
    resetBooking
  } = useBookingStore();

  const { vehicles, fetchVehicles } = useVehicleStore();
  const { isAuthenticated, user, checkAuth } = useAuthStore();
  const navigate = useNavigate();

  const [confirmedReservationCode, setConfirmedReservationCode] = useState<string | null>(null);
  const [confirmedTotal, setConfirmedTotal] = useState<number | null>(null);
  const [confirmedReservation, setConfirmedReservation] = useState<PrintableReservationInput | null>(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [policyError, setPolicyError] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [domicilioError, setDomicilioError] = useState(false);

  // Fechas iniciales por defecto
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const endDefault = new Date(tomorrow);
  endDefault.setDate(endDefault.getDate() + 3);

  const initialDateStart = fechaInicio || tomorrow.toISOString().split('T')[0];
  const initialDateEnd = fechaFin || endDefault.toISOString().split('T')[0];
  const activeStartDate = fechaInicio || initialDateStart;
  const activeEndDate = fechaFin || initialDateEnd;
  const auto12HReturn = computeAutoReturn(activeStartDate, horaInicio, 12 + horasExtra);

  const totals = calcularTotales();
  const anticipoRequerido = Math.round(totals.total * 0.5);
  const saldoAlEntregar = totals.total - anticipoRequerido;

  const deliveryAtHome = lugarRecogida === 'Domicilio del Cliente';
  const returnAtHome = lugarDevolucion === 'Domicilio del Cliente';
  const requiresDomicilio = deliveryAtHome || returnAtHome;
  const resolvedLugarEntrega = deliveryAtHome ? formatDomicilioEntrega(domicilioEntrega) : lugarRecogida;
  const resolvedLugarDevolucion = returnAtHome ? formatDomicilioEntrega(domicilioEntrega) : lugarDevolucion;

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationFeedback({
        type: 'error',
        text: 'Tu navegador no permite geolocalización automática. Captura tu dirección manualmente o pega tu enlace de Google Maps.',
      });
      return;
    }

    setIsLocating(true);
    setLocationFeedback(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

        setDomicilioEntrega({ lat, lng, mapsUrl });
        setDomicilioError(false);

        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`
          );
          if (resp.ok) {
            const data = await resp.json();
            const addr = data?.address || {};
            const current = useBookingStore.getState().domicilioEntrega;
            const road = [addr.road, addr.house_number].filter(Boolean).join(' ');
            const colonia = addr.suburb || addr.neighbourhood || addr.residential || '';
            const cityParts = [addr.city || addr.town || addr.village || addr.municipality, addr.state].filter(Boolean);
            const ciudad = cityParts.join(', ');
            const cp = addr.postcode || '';

            setDomicilioEntrega({
              calleNumero: current.calleNumero || road,
              colonia: current.colonia || colonia,
              ciudad: current.ciudad || ciudad,
              codigoPostal: current.codigoPostal || cp,
            });
          }
        } catch {
          // Geocodificación inversa opcional; el enlace GPS ya quedó guardado
        }

        setLocationFeedback({
          type: 'success',
          text: 'Ubicación GPS capturada correctamente. Verifica los datos y agrega una referencia de fachada.',
        });
        setIsLocating(false);
      },
      () => {
        setLocationFeedback({
          type: 'error',
          text: 'No fue posible obtener tu ubicación GPS. Permite el acceso a ubicación o escribe tu dirección y enlace de Google Maps.',
        });
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleProceedToStep3 = () => {
    if (requiresDomicilio) {
      const hasAddress = Boolean(
        domicilioEntrega.calleNumero.trim() &&
        domicilioEntrega.colonia.trim() &&
        domicilioEntrega.ciudad.trim()
      );
      const hasGps = domicilioEntrega.lat !== null && domicilioEntrega.lng !== null;
      const hasMapsLink = domicilioEntrega.mapsUrl.trim().startsWith('http');

      if (!(hasAddress || hasGps || hasMapsLink)) {
        setDomicilioError(true);
        Swal.fire({
          icon: 'warning',
          title: 'Dirección de entrega requerida',
          text: 'Completa tu dirección (calle, colonia y municipio) o presiona "Usar mi ubicación actual (GPS)" para continuar.',
          background: '#0F172A',
          color: '#FFFFFF',
          confirmButtonColor: '#1D4ED8',
        });
        return;
      }
    }

    setDomicilioError(false);
    nextStep();
  };

  const handleFinalSubmit = async () => {
    if (!acceptedPolicy) {
      setPolicyError(true);
      Swal.fire({
        icon: 'warning',
        title: 'Acepta las condiciones de renta',
        text: 'Debes confirmar que conoces la política de tanque lleno, el anticipo del 50% de forma presencial y que en caso de cancelación se pierde el anticipo.',
        background: '#0F172A',
        color: '#FFFFFF',
        confirmButtonColor: '#1D4ED8'
      });
      return;
    }

    if (!isAuthenticated) {
      Swal.fire({
        icon: 'info',
        title: 'Inicia sesión para continuar',
        text: 'Para registrar tu reservación y generar tu folio de seguimiento, inicia sesión o crea una cuenta.',
        background: '#0F172A',
        color: '#FFFFFF',
        showCancelButton: true,
        confirmButtonText: 'Iniciar Sesión / Registro',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#1D4ED8'
      }).then((result) => {
        if (result.isConfirmed && onOpenAuthModal) {
          onOpenAuthModal('login');
        }
      });
      return;
    }

    if (user?.role === 'ADMIN') {
      Swal.fire({
        icon: 'info',
        title: 'Sesión de Administrador activa',
        text: 'Para probar como cliente, inicia sesión con una cuenta de cliente o registra la reservación desde el Panel Administrativo.',
        background: '#0F172A',
        color: '#FFFFFF',
        confirmButtonColor: '#1D4ED8'
      });
      return;
    }

    if (!selectedVehicle) {
      Swal.fire({
        icon: 'warning',
        title: 'Selecciona un vehículo',
        text: 'Elige una unidad antes de confirmar tu reservación.',
        background: '#0F172A',
        color: '#FFFFFF'
      });
      return;
    }

    // Exigir expediente completo del cliente antes de registrar la reservación
    const cl = user?.cliente;
    const faltantesExpediente: string[] = [];
    if (!cl?.telefono?.trim()) faltantesExpediente.push('Teléfono móvil');
    if (!cl?.ciudad?.trim()) faltantesExpediente.push('Ciudad / municipio');
    if (!cl?.direccion?.trim()) faltantesExpediente.push('Dirección completa');
    if (!cl?.documentoIdentidad?.trim()) faltantesExpediente.push('Número de credencial (INE / pasaporte)');
    if (!cl?.fotoCredencial) faltantesExpediente.push('Foto de credencial (INE / pasaporte)');
    if (!cl?.licenciaConducir?.trim()) faltantesExpediente.push('Número de licencia de conducir');
    if (!cl?.fotoLicencia) faltantesExpediente.push('Foto de licencia de conducir');

    if (faltantesExpediente.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Completa tu expediente para reservar',
        html: `<div style="text-align:left;font-size:12px;color:#cbd5e1;line-height:1.7;">Antes de confirmar tu reservación debes llenar tus datos y subir tus documentos en <strong>Mi Perfil</strong>:<ul style="margin:6px 0 0 18px;list-style:disc;">${faltantesExpediente
          .map((item) => `<li><strong>${item}</strong></li>`)
          .join('')}</ul></div>`,
        showCancelButton: true,
        confirmButtonText: 'Ir a Completar Mis Datos',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#1D4ED8',
        background: '#0F172A',
        color: '#FFFFFF',
      }).then((r) => {
        if (r.isConfirmed) {
          navigate('/portal?tab=perfil');
        }
      });
      return;
    }

    const matchedVehicle =
      vehicles.find((v) => v.id === selectedVehicle.id) ||
      vehicles.find((v) => v.placas === selectedVehicle.placas) ||
      selectedVehicle;

    setIsSubmitting(true);
    try {
      const res: any = await api.post('/reservaciones', {
        vehiculoId: matchedVehicle.id,
        tipoTarifa,
        horasExtra,
        fechaInicio: activeStartDate,
        fechaFin: tipoTarifa === '12H' ? auto12HReturn.date : activeEndDate,
        lugarRecogida: resolvedLugarEntrega,
        lugarDevolucion: resolvedLugarDevolucion,
        conChofer: false,
        serviciosAdicionales: {
          ...serviciosAdicionales,
          horaSalida: horaInicio || '10:00',
          horaRegreso: tipoTarifa === '12H' ? auto12HReturn.time : (horaFin || horaInicio || '10:00'),
          ...(requiresDomicilio ? { ubicacionDomicilio: { ...domicilioEntrega } } : {}),
        },
        codigoCupon,
        notasCliente: requiresDomicilio ? domicilioEntrega.referencias.trim() : ''
      });

      if (res?.success && res.data) {
        const raw = res.data;
        let parsedExtras: Record<string, any> = {};
        try {
          parsedExtras =
            typeof raw.serviciosAdicionales === 'string'
              ? JSON.parse(raw.serviciosAdicionales || '{}')
              : raw.serviciosAdicionales || {};
        } catch {
          parsedExtras = {};
        }
        const createdReservation: PrintableReservationInput = {
          ...raw,
          serviciosAdicionalesObj: parsedExtras,
          cliente: {
            ...(user?.cliente || {}),
            ...(raw.cliente || {}),
            fotoCredencial: raw.cliente?.fotoCredencial || user?.cliente?.fotoCredencial || null,
            fotoLicencia: raw.cliente?.fotoLicencia || user?.cliente?.fotoLicencia || null,
            usuario: raw.cliente?.usuario || { email: user?.email || '' },
          },
          vehiculo: {
            ...(matchedVehicle || {}),
            ...(raw.vehiculo || {}),
          },
        };

        setConfirmedReservationCode(raw.codigoReservacion);
        setConfirmedTotal(raw.total ?? totals.total);
        setConfirmedReservation(createdReservation);
        setAcceptedPolicy(false);
        setPolicyError(false);
        setLocationFeedback(null);
        setDomicilioError(false);
        setStep(4);
        await Promise.all([checkAuth(), fetchVehicles()]);

        const swalResult = await Swal.fire({
          icon: 'success',
          title: 'Solicitud enviada',
          html: `Folio asignado: <b>${raw.codigoReservacion}</b>.<br/>Estado: <b>Pendiente de confirmación</b>.<br/><span style="font-size:12px;color:#94a3b8;">Ya puedes ver e imprimir tu contrato (2 páginas) y darle seguimiento en tu Portal de Cliente.</span>`,
          showCancelButton: true,
          confirmButtonText: 'Ver e Imprimir Contrato',
          cancelButtonText: 'Continuar',
          background: '#0F172A',
          color: '#FFFFFF',
          confirmButtonColor: '#1D4ED8'
        });
        if (swalResult.isConfirmed) {
          setPrintModalOpen(true);
        }
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo registrar la reservación',
        text: err?.message || 'Verifica las fechas seleccionadas o intenta nuevamente.',
        background: '#0F172A',
        color: '#FFFFFF',
        confirmButtonColor: '#1D4ED8'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="cotizador" className="py-20 bg-slate-900 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Encabezado */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-800 border border-slate-700 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <Car className="w-3.5 h-3.5" />
            <span>Reservación en Línea</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Cotiza y Reserva tu Auto
          </h2>
          <p className="text-sm text-slate-300">
            Consulta el costo total de tu renta según el vehículo y las fechas que elijas.
          </p>
        </div>

        {/* Indicador de pasos */}
        <div className="max-w-3xl mx-auto mb-10">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-5 left-4 right-4 h-px bg-slate-700 z-0" />

            {[
              { num: 1, label: 'Vehículo' },
              { num: 2, label: 'Fechas y Entrega' },
              { num: 3, label: 'Resumen' },
              { num: 4, label: 'Confirmación' },
            ].map((s) => {
              const isPassed = step > s.num;
              const isCurrent = step === s.num;

              return (
                <div key={s.num} className="relative z-10 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num < step || (s.num === 2 && selectedVehicle)) {
                        setStep(s.num);
                      }
                    }}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm transition-colors ${isCurrent
                        ? 'bg-blue-600 text-white border border-blue-500 shadow-sm'
                        : isPassed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 border border-slate-700 text-slate-400'
                      }`}
                  >
                    {isPassed ? <Check className="w-4 h-4" /> : s.num}
                  </button>
                  <span className={`text-[11px] mt-2 font-semibold hidden md:block ${isCurrent ? 'text-white' : isPassed ? 'text-emerald-400' : 'text-slate-500'
                    }`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contenedor Principal */}
        <div className="max-w-6xl mx-auto bg-slate-800/70 rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-2xl">

          {/* PASO 1: SELECCIONAR VEHÍCULO */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-slate-700/80 pb-4">
                <h3 className="text-lg sm:text-xl font-bold text-white">Selecciona tu vehículo</h3>
                <p className="text-xs text-slate-400 mt-0.5">Elige una unidad disponible para calcular la tarifa de renta.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {vehicles.map((v) => {
                  const isSelected = selectedVehicle?.id === v.id;
                  const avail = getVehicleAvailability(v.estado);

                  return (
                    <div
                      key={v.id}
                      onClick={() => {
                        if (!avail.isAvailable) {
                          Swal.fire({
                            icon: 'info',
                            title: 'Unidad no disponible',
                            text: `${v.marca} ${v.modelo} está actualmente ${avail.shortLabel.toLowerCase()}. Selecciona una unidad disponible.`,
                            background: '#0F172A',
                            color: '#FFFFFF',
                            confirmButtonColor: '#1D4ED8'
                          });
                          return;
                        }
                        selectVehicle(v);
                      }}
                      className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${!avail.isAvailable
                          ? 'bg-slate-900/40 border-slate-800 opacity-70 cursor-not-allowed'
                          : isSelected
                            ? 'cursor-pointer bg-slate-900 border-blue-500 ring-2 ring-blue-500/30'
                            : 'cursor-pointer bg-slate-900/60 border-slate-700/80 hover:border-slate-500'
                        }`}
                    >
                      <div>
                        <div className="relative aspect-[16/10] rounded-xl overflow-hidden mb-3 bg-white p-2 border border-slate-200 flex items-center justify-center">
                          <img
                            src={v.imagenPrincipal}
                            alt={`${v.marca} ${v.modelo}`}
                            className={`w-full h-full object-contain ${!avail.isAvailable ? 'grayscale-[40%] opacity-75' : ''}`}
                          />
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full border text-[9px] font-bold inline-flex items-center gap-1 ${avail.lightBadge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
                            {avail.shortLabel}
                          </span>
                        </div>

                        <div className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">{v.marca}</span>
                            <span className="text-[11px] font-mono text-slate-400">{v.anio}</span>
                          </div>
                          <h4 className="text-sm font-bold text-white leading-snug">{v.modelo}</h4>
                          <p className="text-slate-400 text-[11px]">
                            {v.capacidadPasajeros} pasajeros · {formatTransmission(v.transmision)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-white leading-tight">
                            ${(v.precio12Horas ?? 900).toLocaleString()} <span className="text-[10px] font-normal text-slate-400">/ 12h</span> · ${(v.precioPorDia ?? 1200).toLocaleString()} <span className="text-[10px] font-normal text-slate-400">/ 24h</span>
                          </p>
                          <p className="text-[10px] text-amber-400 font-semibold mt-0.5">
                            Hora extra +${(v.precioHoraExtra ?? 100).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold ${!avail.isAvailable
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              : isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                        >
                          {!avail.isAvailable ? 'No disponible' : isSelected ? 'Elegido' : 'Elegir'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedVehicle && (
                <div className="flex justify-end pt-4 border-t border-slate-700/80">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <span>Continuar a fechas y entrega</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PASO 2: ELEGIR FECHAS Y LUGARES */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
              <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white">Fechas y puntos de entrega</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Indica el periodo de renta y dónde deseas recibir y devolver el auto.</p>
                </div>
                {selectedVehicle && (
                  <div className="hidden sm:flex items-center gap-3 bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl text-xs">
                    <div className="w-10 h-8 rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">
                      <img src={selectedVehicle.imagenPrincipal} alt={selectedVehicle.modelo} className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <p className="text-white font-bold">{selectedVehicle.marca} {selectedVehicle.modelo}</p>
                      <p className="text-slate-400">
                        12 hrs ${totals.tarifa12Horas.toLocaleString()} · 24 hrs ${totals.tarifa24Horas.toLocaleString()} MXN
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Fechas */}
                <div className="space-y-4 bg-slate-900/70 border border-slate-700/80 p-5 rounded-2xl">
                  <h4 className="font-bold flex items-center gap-2 text-xs uppercase tracking-wider text-blue-400">
                    <Calendar className="w-4 h-4" />
                    <span>Periodo y plan de renta</span>
                  </h4>

                  {/* Selector Plan 12h / 24h */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTipoTarifa('12H')}
                      className={`p-3 rounded-xl border text-left transition-colors ${tipoTarifa === '12H'
                          ? 'bg-blue-600/20 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-600'
                        }`}
                    >
                      <p className="font-bold text-xs">12 Horas</p>
                      <p className="text-[11px] font-mono text-blue-300">${totals.tarifa12Horas.toLocaleString()} MXN</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTipoTarifa('24H');
                        if (activeEndDate <= activeStartDate) {
                          setBookingDates(
                            activeStartDate,
                            computeAutoReturn(activeStartDate, '00:00', 24).date,
                            horaInicio,
                            horaFin
                          );
                        }
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${tipoTarifa === '24H'
                          ? 'bg-blue-600/20 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-600'
                        }`}
                    >
                      <p className="font-bold text-xs">24 Horas / Día</p>
                      <p className="text-[11px] font-mono text-blue-300">${totals.tarifa24Horas.toLocaleString()} MXN/día</p>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-300 font-medium block mb-1 text-xs">Fecha de entrega</label>
                      <input
                        type="date"
                        value={activeStartDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          const nextEnd =
                            tipoTarifa === '24H' && nextStart >= activeEndDate
                              ? computeAutoReturn(nextStart, '00:00', 24).date
                              : activeEndDate;
                          setBookingDates(nextStart, nextEnd, horaInicio, horaFin);
                        }}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 [color-scheme:dark]"
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-medium block mb-1 text-xs">Hora de entrega</label>
                      <input
                        type="time"
                        value={horaInicio}
                        onChange={(e) => setBookingDates(activeStartDate, activeEndDate, e.target.value, horaFin)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 [color-scheme:dark]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-300 font-medium flex items-center justify-between gap-1 mb-1 text-xs">
                          <span>Fecha de devolución</span>
                          {tipoTarifa === '12H' && (
                            <span className="text-[10px] font-semibold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded">
                              Automática
                            </span>
                          )}
                        </label>
                        {tipoTarifa === '12H' ? (
                          <input
                            type="date"
                            value={auto12HReturn.date}
                            readOnly
                            tabIndex={-1}
                            className="w-full bg-slate-900/90 border border-blue-500/35 rounded-xl px-3 py-2 text-blue-200 text-xs sm:text-sm cursor-not-allowed [color-scheme:dark]"
                          />
                        ) : (
                          <input
                            type="date"
                            value={activeEndDate}
                            min={activeStartDate}
                            onChange={(e) => setBookingDates(activeStartDate, e.target.value, horaInicio, horaFin)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 [color-scheme:dark]"
                          />
                        )}
                      </div>

                      <div>
                        <label className="text-slate-300 font-medium flex items-center justify-between gap-1 mb-1 text-xs">
                          <span>Hora de devolución</span>
                          {tipoTarifa === '12H' && (
                            <span className="text-[10px] font-semibold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded">
                              Automática
                            </span>
                          )}
                        </label>
                        {tipoTarifa === '12H' ? (
                          <input
                            type="time"
                            value={auto12HReturn.time}
                            readOnly
                            tabIndex={-1}
                            className="w-full bg-slate-900/90 border border-blue-500/35 rounded-xl px-3 py-2 text-blue-200 text-xs sm:text-sm cursor-not-allowed [color-scheme:dark]"
                          />
                        ) : (
                          <input
                            type="time"
                            value={horaFin}
                            onChange={(e) => setBookingDates(activeStartDate, activeEndDate, horaInicio, e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 [color-scheme:dark]"
                          />
                        )}
                      </div>
                    </div>

                    {tipoTarifa === '12H' && (
                      <p className="text-[11px] text-blue-300/90">
                        Calculada automáticamente: 12 horas{horasExtra > 0 ? ` + ${horasExtra} h extra` : ''} a partir de la entrega.
                      </p>
                    )}
                  </div>

                  {/* Stepper de Horas Extra */}
                  <div className="p-3 bg-slate-950 border border-slate-700/80 rounded-xl flex items-center justify-between text-xs gap-2">
                    <div>
                      <p className="text-white font-semibold">Horas extra</p>
                      <p className="text-[11px] text-amber-400">+${totals.tarifaHoraExtra.toLocaleString()} MXN por hora adicional</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHorasExtra(horasExtra - 1)}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold flex items-center justify-center"
                        aria-label="Restar hora extra"
                      >
                        -
                      </button>
                      <span className="font-mono font-bold text-white w-6 text-center">{horasExtra}</span>
                      <button
                        type="button"
                        onClick={() => setHorasExtra(horasExtra + 1)}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold flex items-center justify-center"
                        aria-label="Sumar hora extra"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-slate-400">Duración total:</span>
                    <span className="font-bold text-white font-mono text-sm">
                      {tipoTarifa === '12H' ? '12 horas' : `${calcularDias()} día(s) (24h c/u)`}
                      {horasExtra > 0 ? ` + ${horasExtra} h extra` : ''}
                    </span>
                  </div>
                </div>

                {/* Lugares */}
                <div className="space-y-4 bg-slate-900/70 border border-slate-700/80 p-5 rounded-2xl">
                  <h4 className="font-bold flex items-center gap-2 text-xs uppercase tracking-wider text-blue-400">
                    <MapPin className="w-4 h-4" />
                    <span>Puntos de entrega</span>
                  </h4>

                  <div>
                    <label className="text-slate-300 font-medium block mb-1 text-xs">Lugar de entrega</label>
                    <select
                      value={lugarRecogida}
                      onChange={(e) => setBookingLocations(e.target.value, lugarDevolucion)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)">Oficina Grupo Keysistem (Tlaxcoapan, Hgo.)</option>
                      <option value="Domicilio del Cliente">Domicilio del Cliente (aplica costo extra según ubicación)</option>
                    </select>
                  </div>

                  {deliveryAtHome && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5 text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-0.5 leading-relaxed">
                        <p className="font-bold text-amber-200">Entrega a domicilio con costo extra</p>
                        <p className="text-[11px] text-amber-100/90">
                          La entrega en tu domicilio tiene un costo adicional según la distancia y ubicación. El importe exacto se te confirmará al coordinar la entrega.
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-slate-300 font-medium block mb-1 text-xs">Lugar de devolución</label>
                    <select
                      value={lugarDevolucion}
                      onChange={(e) => setBookingLocations(lugarRecogida, e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)">Oficina Grupo Keysistem (Tlaxcoapan, Hgo.)</option>
                      <option value="Domicilio del Cliente">Domicilio del Cliente</option>
                    </select>
                  </div>

                  {requiresDomicilio && (
                    <div
                      className={`p-4 rounded-xl border space-y-3 transition-colors ${domicilioError
                          ? 'bg-rose-500/10 border-rose-500/50'
                          : 'bg-slate-950/90 border-blue-500/35'
                        }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Home className="w-4 h-4 text-blue-400" />
                          <span className="text-xs font-bold text-white">Datos del Domicilio</span>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-blue-300">
                          {deliveryAtHome && returnAtHome
                            ? 'Entrega y devolución'
                            : deliveryAtHome
                              ? 'Solo entrega'
                              : 'Solo devolución'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={isLocating}
                        className="w-full py-2.5 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/45 text-blue-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                      >
                        {isLocating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Obteniendo ubicación GPS...</span>
                          </>
                        ) : (
                          <>
                            <Navigation className="w-4 h-4" />
                            <span>Usar mi ubicación actual (GPS)</span>
                          </>
                        )}
                      </button>

                      {locationFeedback && (
                        <p
                          className={`text-[11px] px-3 py-2 rounded-lg border ${locationFeedback.type === 'success'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                            }`}
                        >
                          {locationFeedback.text}
                        </p>
                      )}

                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] text-slate-300 font-medium mb-1">
                            Calle y número exterior / interior *
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. Av. Reforma 124, Int. 2"
                            value={domicilioEntrega.calleNumero}
                            onChange={(e) => {
                              setDomicilioEntrega({ calleNumero: e.target.value });
                              setDomicilioError(false);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="block text-[11px] text-slate-300 font-medium mb-1">
                              Colonia / Fraccionamiento *
                            </label>
                            <input
                              type="text"
                              placeholder="Ej. Centro"
                              value={domicilioEntrega.colonia}
                              onChange={(e) => {
                                setDomicilioEntrega({ colonia: e.target.value });
                                setDomicilioError(false);
                              }}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-300 font-medium mb-1">
                              Código Postal
                            </label>
                            <input
                              type="text"
                              maxLength={5}
                              placeholder="42950"
                              value={domicilioEntrega.codigoPostal}
                              onChange={(e) => {
                                setDomicilioEntrega({ codigoPostal: e.target.value });
                                setDomicilioError(false);
                              }}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 font-mono focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-300 font-medium mb-1">
                            Municipio / Ciudad y Estado *
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. Tlaxcoapan, Hidalgo"
                            value={domicilioEntrega.ciudad}
                            onChange={(e) => {
                              setDomicilioEntrega({ ciudad: e.target.value });
                              setDomicilioError(false);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-300 font-medium mb-1">
                            Referencias de fachada o llegada
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Ej. Casa blanca con portón negro, frente a la plaza o indicaciones para llegar..."
                            value={domicilioEntrega.referencias}
                            onChange={(e) => setDomicilioEntrega({ referencias: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 resize-none focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-300 font-medium mb-1">
                            Enlace de Google Maps (opcional)
                          </label>
                          <input
                            type="url"
                            placeholder="https://maps.google.com/..."
                            value={domicilioEntrega.mapsUrl}
                            onChange={(e) => {
                              setDomicilioEntrega({ mapsUrl: e.target.value });
                              setDomicilioError(false);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-blue-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {domicilioEntrega.lat !== null && domicilioEntrega.lng !== null && (
                        <div className="pt-2 space-y-2 border-t border-slate-800">
                          <p className="text-[11px] font-semibold text-emerald-300">
                            Vista previa de ubicación confirmada
                          </p>
                          <iframe
                            src={`https://maps.google.com/maps?q=${domicilioEntrega.lat},${domicilioEntrega.lng}&z=16&output=embed`}
                            className="w-full h-36 rounded-lg border border-slate-700 bg-slate-900"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            title="Ubicación de entrega del cliente"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-slate-400">
                              GPS: {domicilioEntrega.lat.toFixed(5)}, {domicilioEntrega.lng.toFixed(5)}
                            </span>
                            <div className="flex items-center gap-3">
                              <a
                                href={domicilioEntrega.mapsUrl || `https://www.google.com/maps?q=${domicilioEntrega.lat},${domicilioEntrega.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-semibold"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Abrir en Google Maps</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => setDomicilioEntrega({ lat: null, lng: null })}
                                className="text-slate-400 hover:text-rose-400 font-medium"
                              >
                                Quitar GPS
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-700/80">
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-5 py-2.5 bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver</span>
                </button>

                <button
                  type="button"
                  onClick={handleProceedToStep3}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-2 transition-colors"
                >
                  <span>Ver resumen y total</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASO 3: RESUMEN Y COTIZACIÓN */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
              <div className="border-b border-slate-700/80 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[10px] font-bold uppercase tracking-wider mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Resumen Oficial de Cotización</span>
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                    Resumen Formal de tu Cotización
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Verifica el itinerario, política de combustible y esquema de anticipo antes de confirmar.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Resumen del Vehículo, Itinerario y Combustible */}
                <div className="lg:col-span-5 bg-slate-900/80 border border-slate-700/80 p-5 rounded-2xl space-y-4">
                  {selectedVehicle && (
                    <>
                      <div className="aspect-[16/10] rounded-xl overflow-hidden bg-white p-2 border border-slate-200 flex items-center justify-center">
                        <img src={selectedVehicle.imagenPrincipal} alt={selectedVehicle.modelo} className="w-full h-full object-contain" />
                      </div>
                      <div className="border-b border-slate-800 pb-3">
                        <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">{selectedVehicle.marca}</span>
                        <h4 className="text-lg font-bold text-white leading-tight mt-0.5">
                          {selectedVehicle.modelo} ({selectedVehicle.anio})
                        </h4>
                        <p className="text-slate-400 text-xs mt-0.5">
                          {formatTransmission(selectedVehicle.transmision)} · {formatFuel(selectedVehicle.combustible)}
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs divide-y divide-slate-800/70">
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-slate-400">Entrega:</span>
                          <span className="text-right text-white font-semibold font-mono">
                            {activeStartDate} · {horaInicio}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2.5">
                          <span className="text-slate-400">Devolución:</span>
                          <span className="text-right text-white font-semibold font-mono">
                            {tipoTarifa === '12H'
                              ? `${auto12HReturn.date} · ${auto12HReturn.time}`
                              : `${activeEndDate} · ${horaFin}`}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3 pt-2.5">
                          <span className="text-slate-400 shrink-0">Lugar de entrega:</span>
                          <span className="text-right text-slate-200 font-medium leading-snug">
                            {deliveryAtHome ? formatDomicilioEntrega(domicilioEntrega, false) : lugarRecogida}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3 pt-2.5">
                          <span className="text-slate-400 shrink-0">Lugar de devolución:</span>
                          <span className="text-right text-slate-200 font-medium leading-snug">
                            {returnAtHome ? formatDomicilioEntrega(domicilioEntrega, false) : lugarDevolucion}
                          </span>
                        </div>
                        {requiresDomicilio && domicilioEntrega.referencias.trim() && (
                          <div className="flex items-start justify-between gap-3 pt-2.5">
                            <span className="text-slate-400 shrink-0">Referencias:</span>
                            <span className="text-right text-slate-200 font-medium leading-snug">
                              {domicilioEntrega.referencias.trim()}
                            </span>
                          </div>
                        )}
                        {requiresDomicilio && (domicilioEntrega.mapsUrl || (domicilioEntrega.lat !== null && domicilioEntrega.lng !== null)) && (
                          <div className="pt-2.5 flex justify-end">
                            <a
                              href={
                                domicilioEntrega.mapsUrl ||
                                `https://www.google.com/maps?q=${domicilioEntrega.lat},${domicilioEntrega.lng}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Ver ubicación en Google Maps</span>
                            </a>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-2.5">
                          <span className="text-slate-400">Plan de tarifa:</span>
                          <span className="text-right font-semibold text-blue-300">
                            {tipoTarifa === '12H'
                              ? `12 horas ($${totals.tarifa12Horas.toLocaleString()} MXN)`
                              : `24 horas ($${totals.tarifa24Horas.toLocaleString()} MXN / día)`}
                          </span>
                        </div>
                      </div>

                      <FuelGaugeBadge variant="compact" theme="dark" />
                    </>
                  )}
                </div>

                {/* Desglose Económico y Condiciones de Pago */}
                <div className="lg:col-span-7 bg-slate-900 border border-slate-700/80 p-6 rounded-2xl space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h4 className="font-bold text-white text-sm tracking-wide">
                      Desglose Económico y Condiciones de Pago
                    </h4>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">MXN</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                      <span className="text-slate-300">
                        {totals.tipoTarifa === '12H'
                          ? 'Plan 12 horas'
                          : `Plan 24 horas (${totals.numDias} día${totals.numDias > 1 ? 's' : ''} × $${totals.tarifa24Horas.toLocaleString()} MXN)`}
                      </span>
                      <span className="font-mono text-white font-semibold">${totals.precioBase.toLocaleString()} MXN</span>
                    </div>

                    {totals.horasExtra > 0 && (
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-amber-300">
                          Horas extra ({totals.horasExtra} h × ${totals.tarifaHoraExtra.toLocaleString()} MXN)
                        </span>
                        <span className="font-mono text-amber-300 font-semibold">
                          ${totals.costoHorasExtra.toLocaleString()} MXN
                        </span>
                      </div>
                    )}

                    <p className="text-[11px] text-slate-400 py-0.5">
                      Tarifa por hora extra adicional: <strong className="text-slate-200">${totals.tarifaHoraExtra.toLocaleString()} MXN</strong>
                    </p>

                    {totals.desgloseServicios.map((srv, idx) => (
                      <div key={idx} className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">{srv.nombre}</span>
                        <span className="font-mono text-slate-200">${srv.costo.toLocaleString()} MXN</span>
                      </div>
                    ))}

                    {deliveryAtHome && (
                      <div className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-800/80">
                        <span className="text-amber-300 font-medium">Entrega en domicilio del cliente</span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-200 whitespace-nowrap">
                          Costo extra según ubicación
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between py-2 border-b border-slate-700/80 text-slate-300">
                      <span>Subtotal</span>
                      <span className="font-mono text-white font-semibold">${totals.subtotal.toLocaleString()} MXN</span>
                    </div>

                    {totals.descuento > 0 && (
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80 text-emerald-400">
                        <span>Descuento promocional</span>
                        <span className="font-mono font-semibold">-${totals.descuento.toLocaleString()} MXN</span>
                      </div>
                    )}

                    <div className="flex items-baseline justify-between pt-3 text-base">
                      <span className="font-bold text-white">Total del contrato</span>
                      <span className="font-mono text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                        ${totals.total.toLocaleString()}{' '}
                        <span className="text-xs font-semibold text-slate-400">MXN</span>
                      </span>
                    </div>
                    {deliveryAtHome && (
                      <p className="text-[11px] text-amber-300 text-right">
                        * Más costo extra de entrega a domicilio (por confirmar según distancia).
                      </p>
                    )}
                  </div>

                  {/* Esquema de Pago 50% / 50% */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-blue-600/15 border border-blue-500/40 space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                          Anticipo para proceder (50%)
                        </p>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/25 border border-blue-400/40 text-blue-100 whitespace-nowrap">
                          Pago presencial
                        </span>
                      </div>
                      <p className="text-2xl font-extrabold text-white font-mono">
                        ${anticipoRequerido.toLocaleString()}{' '}
                        <span className="text-xs font-semibold text-blue-200/80">MXN</span>
                      </p>
                      <p className="text-[11px] text-blue-100/80 leading-snug">
                        Se cubre de forma presencial en oficina para apartar la unidad y confirmar la renta.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-700/80 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Saldo al entregar (50%)
                      </p>
                      <p className="text-2xl font-extrabold text-slate-100 font-mono">
                        ${saldoAlEntregar.toLocaleString()}{' '}
                        <span className="text-xs font-semibold text-slate-400">MXN</span>
                      </p>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        Liquidación contra entrega del vehículo.
                      </p>
                    </div>
                  </div>

                  {/* Aviso formal de anticipo y cancelación */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 text-[11px] sm:text-xs leading-relaxed">
                      <p className="font-bold text-amber-200">Política de Anticipo y Cancelación</p>
                      <p className="text-amber-100/90">
                        Para proceder con tu reservación se requiere cubrir el <strong>50% de anticipo (${anticipoRequerido.toLocaleString()} MXN) de forma presencial</strong> en oficina. En caso de cancelar la renta, <strong>el anticipo no es reembolsable y se pierde en su totalidad</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Casilla obligatoria de aceptación */}
                  <label
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${policyError
                        ? 'bg-rose-500/10 border-rose-500/60'
                        : acceptedPolicy
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-slate-950/80 border-slate-700/80 hover:border-slate-600'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={acceptedPolicy}
                      onChange={(e) => {
                        setAcceptedPolicy(e.target.checked);
                        if (e.target.checked) setPolicyError(false);
                      }}
                      className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                    />
                    <span className="text-[11px] sm:text-xs text-slate-200 leading-relaxed">
                      He leído y acepto las condiciones: <strong>entrega y devolución con tanque lleno (100% F)</strong>, <strong>anticipo del 50% de forma presencial para proceder</strong> y <strong>pérdida del anticipo en caso de cancelación</strong>.
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-700/80">
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-5 py-2.5 bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl flex items-center gap-2 shadow-sm transition-colors disabled:opacity-60"
                >
                  <span>{isSubmitting ? 'Registrando solicitud...' : 'Confirmar Reservación'}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASO 4: CONFIRMACIÓN */}
          {step === 4 && (() => {
            const finalTotal = confirmedTotal ?? totals.total;
            const finalAnticipo = Math.round(finalTotal * 0.5);
            const finalSaldo = finalTotal - finalAnticipo;

            return (
              <div className="text-center py-6 space-y-6 animate-fade-in max-w-xl mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div>
                  <span className="px-3 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                    Solicitud Registrada
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
                    Reservación Registrada
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                    Guarda este folio para dar seguimiento a tu solicitud y coordinar tu anticipo.
                  </p>
                </div>

                <div className="p-6 bg-slate-900 rounded-2xl border border-slate-700 space-y-2">
                  <p className="text-xs text-slate-400 uppercase font-semibold">Folio de Reservación</p>
                  <p className="text-3xl font-extrabold text-blue-400 font-mono tracking-wider">
                    {confirmedReservationCode || 'KM-2026-8842'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Puedes consultar el estado desde tu cuenta de cliente.
                  </p>
                </div>

                <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-5 text-left text-xs space-y-2.5 divide-y divide-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Vehículo</span>
                    <strong className="text-white">{selectedVehicle?.marca} {selectedVehicle?.modelo}</strong>
                  </div>
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-slate-400">Total del contrato</span>
                    <strong className="text-white font-mono">${finalTotal.toLocaleString()} MXN</strong>
                  </div>
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-blue-300 font-semibold">Anticipo presencial requerido (50%)</span>
                    <strong className="text-blue-300 font-mono">${finalAnticipo.toLocaleString()} MXN</strong>
                  </div>
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-slate-400">Saldo al entregar (50%)</span>
                    <strong className="text-slate-200 font-mono">${finalSaldo.toLocaleString()} MXN</strong>
                  </div>
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-slate-400">Combustible</span>
                    <strong className="text-emerald-300">Tanque lleno · Lleno → Lleno</strong>
                  </div>
                  {deliveryAtHome && (
                    <div className="flex items-center justify-between gap-2 pt-2.5">
                      <span className="text-slate-400">Entrega a domicilio</span>
                      <strong className="text-amber-300 text-right">Aplica costo extra según ubicación</strong>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-slate-400">Estado</span>
                    <span className="text-amber-400 font-semibold">Pendiente de confirmación</span>
                  </div>
                </div>

                <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 leading-relaxed">
                  Para proceder con la entrega se requiere cubrir el <strong>50% de anticipo de forma presencial</strong> en oficina Grupo Keysistem. En caso de cancelar la renta, el anticipo no es reembolsable y se pierde.
                </p>

                <div className="pt-2 flex flex-col gap-3 justify-center">
                  {confirmedReservation && (
                    <button
                      type="button"
                      onClick={() => setPrintModalOpen(true)}
                      className="w-full px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Ver e Imprimir Contrato (2 páginas)</span>
                    </button>
                  )}

                  {(() => {
                    const folio = confirmedReservationCode || 'KM-2026';
                    const veh = selectedVehicle ? `${selectedVehicle.marca} ${selectedVehicle.modelo}` : 'Vehículo';
                    const mapsInfo =
                      requiresDomicilio &&
                        (domicilioEntrega.mapsUrl || (domicilioEntrega.lat !== null && domicilioEntrega.lng !== null))
                        ? `\nUbicación Maps: ${domicilioEntrega.mapsUrl ||
                        `https://www.google.com/maps?q=${domicilioEntrega.lat},${domicilioEntrega.lng}`
                        }`
                        : '';
                    const waText = [
                      'Hola KEYMOTORS, acabo de registrar una reservación en línea:',
                      `Folio: ${folio}`,
                      `Vehículo: ${veh}`,
                      `Entrega: ${activeStartDate} (${horaInicio})`,
                      `Devolución: ${tipoTarifa === '12H' ? `${auto12HReturn.date} (${auto12HReturn.time})` : `${activeEndDate} (${horaFin})`}`,
                      `Lugar: ${resolvedLugarEntrega}${mapsInfo}`,
                      ...(deliveryAtHome ? ['Entrega a domicilio: Aplica costo extra según ubicación'] : []),
                      `Total: $${finalTotal.toLocaleString()} MXN`,
                      `Anticipo presencial (50%): $${finalAnticipo.toLocaleString()} MXN`,
                    ].join('\n');
                    return (
                      <a
                        href={`https://wa.me/5217731018762?text=${encodeURIComponent(waText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Notificar al Admin por WhatsApp</span>
                      </a>
                    );
                  })()}

                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        resetBooking();
                        setConfirmedReservationCode(null);
                        setConfirmedTotal(null);
                        setConfirmedReservation(null);
                        setPrintModalOpen(false);
                        setAcceptedPolicy(false);
                        setPolicyError(false);
                        setLocationFeedback(null);
                        setDomicilioError(false);
                      }}
                      className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs transition-colors"
                    >
                      Nueva Cotización
                    </button>
                    <Link
                      to="/portal"
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors inline-flex items-center justify-center"
                    >
                      Ver Mis Reservaciones
                    </Link>
                  </div>
                </div>
              </div>
            );
          })()}

        </div>

      </div>

      <ContractPrintModal
        reservation={printModalOpen ? confirmedReservation : null}
        defaultDeliveredBy="Keytel Martinez Sanicolas"
        mode="client"
        onClose={() => setPrintModalOpen(false)}
      />
    </section>
  );
};
