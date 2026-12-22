import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import {
  Car,
  User,
  Calendar,
  Award,
  Heart,
  LogOut,
  ShieldCheck,
  Clock,
  CheckCircle2,
  FileText,
  Printer,
  ArrowLeft,
  RefreshCw,
  MapPin,
  Ban,
  Sparkles,
  ExternalLink,
  UploadCloud,
  Trash2,
  AlertTriangle,
  Lock,
  CreditCard,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useVehicleStore } from '../store/useVehicleStore';
import { useBookingStore } from '../store/useBookingStore';
import { api } from '../services/api';
import { getVehicleAvailability } from '../utils/vehicleStatus';
import { Reservation, ReservationStatus, Vehicle } from '../types';
import { ContractPrintModal, PrintableReservationInput } from '../components/admin/ContractPrintModal';
import { VehicleDetailModal } from '../components/vehicles/VehicleDetailModal';
import Swal from 'sweetalert2';

interface ExtendedReservation extends Omit<Reservation, 'motivoCancelacion'> {
  puntosGenerados?: number;
  motivoCancelacion?: string | null;
  serviciosAdicionalesObj?: Record<string, any>;
}

const STATUS_META: Record<
  ReservationStatus,
  { label: string; hint: string; badge: string; dot: string; step: number }
> = {
  PENDIENTE: {
    label: 'Esperando Confirmación',
    hint: 'Tu solicitud fue recibida y está siendo revisada por el equipo de KEYMOTORS.',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    step: 1,
  },
  EN_REVISION: {
    label: 'En Revisión',
    hint: 'Estamos validando tu solicitud y la disponibilidad de la unidad.',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    step: 1,
  },
  CONFIRMADA: {
    label: 'Confirmada',
    hint: '¡Tu reservación fue aprobada! La unidad está apartada para tu fecha de entrega.',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-400',
    step: 2,
  },
  PREPARACION: {
    label: 'En Preparación',
    hint: 'Estamos alistando e inspeccionando tu vehículo para la entrega.',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dot: 'bg-indigo-400',
    step: 2,
  },
  EN_CURSO: {
    label: 'Renta En Curso',
    hint: 'Tu contrato está activo. ¡Disfruta tu viaje con KEYMOTORS!',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    dot: 'bg-cyan-400',
    step: 3,
  },
  FINALIZADA: {
    label: 'Finalizada',
    hint: 'Renta concluida satisfactoriamente. ¡Gracias por elegir KEYMOTORS!',
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    dot: 'bg-blue-400',
    step: 4,
  },
  CANCELADA: {
    label: 'Cancelada',
    hint: 'Esta solicitud o contrato fue cancelado.',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
    step: 0,
  },
};

const formatDate = (value?: string) => {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatMoney = (value: number) =>
  `$${(value || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MXN`;

const FORM_INPUT_CLS =
  'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs sm:text-[13px] placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all';

const compressImageToDataUrl = (file: File, maxWidth = 1000, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona una imagen válida (JPG, PNG o WEBP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('La fotografía no debe pesar más de 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la fotografía.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export const ClientPortalPage: React.FC = () => {
  const { user, logout, setUser, checkAuth } = useAuthStore();
  const { vehicles, fetchVehicles } = useVehicleStore();
  const { selectVehicle } = useBookingStore();
  const navigate = useNavigate();
  const location = useLocation();

  const resolveInitialTab = (): 'dashboard' | 'reservaciones' | 'favoritos' | 'perfil' | 'club' => {
    const t = new URLSearchParams(location.search).get('tab');
    if (t === 'reservaciones' || t === 'favoritos' || t === 'perfil' || t === 'club') return t;
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState<'dashboard' | 'reservaciones' | 'favoritos' | 'perfil' | 'club'>(resolveInitialTab);

  useEffect(() => {
    const t = new URLSearchParams(location.search).get('tab');
    if (t === 'dashboard' || t === 'reservaciones' || t === 'favoritos' || t === 'perfil' || t === 'club') {
      setActiveTab(t);
    }
  }, [location.search]);
  const [resFilter, setResFilter] = useState<'TODAS' | 'POR_CONFIRMAR' | 'ACTIVAS' | 'FINALIZADAS' | 'CANCELADAS'>('TODAS');

  const [clientReservations, setClientReservations] = useState<ExtendedReservation[]>([]);
  const [printReservation, setPrintReservation] = useState<PrintableReservationInput | null>(null);
  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);
  const [isLoadingRes, setIsLoadingRes] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasLoadedRef = useRef(false);

  // Favoritos persistidos por usuario
  const favStorageKey = `keymotors_favs_${user?.id || 'guest'}`;
  const [favoriteVehicleIds, setFavoriteVehicleIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(favStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Formulario de perfil sincronizado con usuario real
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [perfilForm, setPerfilForm] = useState({
    nombre: user?.cliente?.nombre || '',
    apellidos: user?.cliente?.apellidos || '',
    telefono: user?.cliente?.telefono || '',
    email: user?.email || '',
    ciudad: user?.cliente?.ciudad || '',
    documentoIdentidad: user?.cliente?.documentoIdentidad || '',
    direccion: user?.cliente?.direccion || '',
    licenciaConducir: user?.cliente?.licenciaConducir || '',
    fotoCredencial: user?.cliente?.fotoCredencial || '',
    fotoLicencia: user?.cliente?.fotoLicencia || '',
    newPassword: '',
  });

  useEffect(() => {
    if (user) {
      setPerfilForm((prev) => ({
        ...prev,
        nombre: prev.nombre || user.cliente?.nombre || '',
        apellidos: prev.apellidos || user.cliente?.apellidos || '',
        telefono: prev.telefono || user.cliente?.telefono || '',
        email: user.email || prev.email,
        ciudad: prev.ciudad || user.cliente?.ciudad || '',
        documentoIdentidad: prev.documentoIdentidad || user.cliente?.documentoIdentidad || '',
        direccion: prev.direccion || user.cliente?.direccion || '',
        licenciaConducir: prev.licenciaConducir || user.cliente?.licenciaConducir || '',
        fotoCredencial: prev.fotoCredencial || user.cliente?.fotoCredencial || '',
        fotoLicencia: prev.fotoLicencia || user.cliente?.fotoLicencia || '',
      }));
    }
  }, [user]);

  const missingProfileFields = useMemo(() => {
    const missing: string[] = [];
    if (!perfilForm.nombre.trim()) missing.push('Nombre');
    if (!perfilForm.apellidos.trim()) missing.push('Apellidos');
    if (!perfilForm.telefono.trim()) missing.push('Teléfono Móvil');
    if (!perfilForm.ciudad.trim()) missing.push('Ciudad / Municipio');
    if (!perfilForm.direccion.trim()) missing.push('Dirección Completa');
    if (!perfilForm.documentoIdentidad.trim()) missing.push('Número de Credencial (INE / Pasaporte)');
    if (!perfilForm.fotoCredencial) missing.push('Foto de Credencial (INE / Pasaporte)');
    if (!perfilForm.licenciaConducir.trim()) missing.push('Número de Licencia de Conducir');
    if (!perfilForm.fotoLicencia) missing.push('Foto de Licencia de Conducir');
    return missing;
  }, [perfilForm]);

  const isProfileComplete = missingProfileFields.length === 0;
  const profileProgressPct = Math.round(((9 - missingProfileFields.length) / 9) * 100);

  const handleDocumentFileChange = async (
    field: 'fotoCredencial' | 'fotoLicencia',
    file?: File | null
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPerfilForm((prev) => ({ ...prev, [field]: dataUrl }));
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: field === 'fotoCredencial' ? 'Foto de credencial lista' : 'Foto de licencia lista',
        text: 'Presiona "Guardar Expediente Completo" para almacenarla.',
        showConfirmButton: false,
        timer: 2600,
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'warning',
        title: 'Imagen no válida',
        text: err?.message || 'Selecciona una fotografía JPG, PNG o WEBP.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const loadReservations = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoadingRes(true);
    } else {
      setIsRefreshing(true);
    }
    try {
      const res: any = await api.get('/reservaciones');
      if (res?.success && Array.isArray(res.data)) {
        hasLoadedRef.current = true;
        setClientReservations(res.data);
        setLastUpdated(new Date());
      }
    } catch {
      // Ignorar errores transitorios en polling
    } finally {
      setIsLoadingRes(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
    loadReservations();
    checkAuth();

    // Actualización silenciosa cada 15s para reflejar confirmaciones del administrador en vivo
    const interval = setInterval(() => {
      loadReservations();
      checkAuth();
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchVehicles, loadReservations, checkAuth]);

  const handleCancelReservation = (r: ExtendedReservation) => {
    Swal.fire({
      title: `¿Cancelar solicitud ${r.codigoReservacion}?`,
      text: 'Puedes cancelar sin penalización mientras no esté en curso o finalizada.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#E11D48',
      cancelButtonColor: '#1D4ED8',
      confirmButtonText: 'Sí, cancelar reservación',
      cancelButtonText: 'Mantener',
      background: '#FFFFFF',
      color: '#0F172A',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.patch(`/reservaciones/${r.id}/estado`, {
            nuevoEstado: 'CANCELADA',
            motivo: 'Cancelada por el cliente desde su portal',
          });
          await Promise.all([loadReservations(), checkAuth(), fetchVehicles()]);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Reservación cancelada',
            showConfirmButton: false,
            timer: 2200,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        } catch (err: any) {
          Swal.fire({
            icon: 'error',
            title: 'No se pudo cancelar',
            text: err?.message || 'Intenta nuevamente.',
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      }
    });
  };

  const openClientContract = (r: ExtendedReservation) => {
    setPrintReservation({
      ...r,
      cliente: {
        ...(user?.cliente || {}),
        ...(r.cliente || {}),
        nombre: r.cliente?.nombre || perfilForm.nombre,
        apellidos: r.cliente?.apellidos || perfilForm.apellidos,
        telefono: r.cliente?.telefono || perfilForm.telefono,
        direccion: (r.cliente as any)?.direccion || perfilForm.direccion || user?.cliente?.direccion,
        ciudad: (r.cliente as any)?.ciudad || perfilForm.ciudad || user?.cliente?.ciudad,
        licenciaConducir:
          (r.cliente as any)?.licenciaConducir || perfilForm.licenciaConducir || user?.cliente?.licenciaConducir,
        fotoCredencial:
          (r.cliente as any)?.fotoCredencial || perfilForm.fotoCredencial || user?.cliente?.fotoCredencial || null,
        fotoLicencia:
          (r.cliente as any)?.fotoLicencia || perfilForm.fotoLicencia || user?.cliente?.fotoLicencia || null,
        usuario: (r.cliente as any)?.usuario || { email: perfilForm.email || user?.email || '' },
      },
    });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missingProfileFields.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Faltan datos obligatorios',
        html: `<div style="text-align:left;font-size:12px;color:#334155;line-height:1.7;">Para completar tu expediente formal y poder reservar necesitas:<ul style="margin:6px 0 0 18px;list-style:disc;">${missingProfileFields
          .map((m) => `<li><strong>${m}</strong></li>`)
          .join('')}</ul></div>`,
        confirmButtonColor: '#1D4ED8',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const res: any = await api.put('/auth/perfil', {
        nombre: perfilForm.nombre.trim(),
        apellidos: perfilForm.apellidos.trim(),
        telefono: perfilForm.telefono.trim(),
        ciudad: perfilForm.ciudad.trim(),
        documentoIdentidad: perfilForm.documentoIdentidad.trim(),
        direccion: perfilForm.direccion.trim(),
        licenciaConducir: perfilForm.licenciaConducir.trim(),
        fotoCredencial: perfilForm.fotoCredencial,
        fotoLicencia: perfilForm.fotoLicencia,
        newPassword: perfilForm.newPassword || undefined,
      });

      if (res?.success && res.user) {
        setUser(res.user);
        setPerfilForm((prev) => ({
          ...prev,
          fotoCredencial: res.user.cliente?.fotoCredencial || prev.fotoCredencial,
          fotoLicencia: res.user.cliente?.fotoLicencia || prev.fotoLicencia,
          newPassword: '',
        }));
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Expediente formal guardado correctamente',
          showConfirmButton: false,
          timer: 2600,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: err?.message || 'Revisa tus datos e intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleToggleFavorite = (vId: number) => {
    const next = favoriteVehicleIds.includes(vId)
      ? favoriteVehicleIds.filter((id) => id !== vId)
      : [...favoriteVehicleIds, vId];
    setFavoriteVehicleIds(next);
    try {
      localStorage.setItem(favStorageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const rentasEfectivasCliente = useMemo(
    () => clientReservations.filter((r) => r.estado !== 'CANCELADA'),
    [clientReservations]
  );

  const pendientesConfirmar = useMemo(
    () => clientReservations.filter((r) => r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION'),
    [clientReservations]
  );

  const activasConfirmadas = useMemo(
    () =>
      clientReservations.filter((r) =>
        ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado)
      ),
    [clientReservations]
  );

  const proximaReserva = useMemo(
    () =>
      clientReservations.find((r) =>
        ['PENDIENTE', 'EN_REVISION', 'CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado)
      ) || null,
    [clientReservations]
  );

  const puntosCalculadosRentas = useMemo(
    () =>
      rentasEfectivasCliente.reduce(
        (acc, r) => acc + (r.puntosGenerados ?? Math.max(0, Math.floor((r.total || 0) / 10))),
        0
      ),
    [rentasEfectivasCliente]
  );

  const clientPuntos = user?.cliente?.puntosFidelidad ?? puntosCalculadosRentas;

  const filteredReservations = useMemo(() => {
    return clientReservations.filter((r) => {
      if (resFilter === 'POR_CONFIRMAR') return r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION';
      if (resFilter === 'ACTIVAS') return ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado);
      if (resFilter === 'FINALIZADAS') return r.estado === 'FINALIZADA';
      if (resFilter === 'CANCELADAS') return r.estado === 'CANCELADA';
      return true;
    });
  }, [clientReservations, resFilter]);

  return (
    <div className="portal-light min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar del Portal */}
      <header className="glass-nav border-b border-white/10 py-3 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link to="/" aria-label="Inicio KEYMOTORS">
            <BrandLogo subtitle="Portal Cliente" size="sm" surface="light" />
          </Link>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              loadReservations();
              checkAuth();
            }}
            disabled={isRefreshing}
            title="Actualizar estado de mis reservaciones"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-slate-300">Puntos:</span>
            <span className="font-mono font-bold text-amber-400">{clientPuntos.toLocaleString('es-MX')} pts</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-electric/20 text-blue-300 border border-electric/40 flex items-center justify-center text-xs font-bold uppercase">
              {(perfilForm.nombre || 'U').charAt(0)}{(perfilForm.apellidos || '').trim().charAt(0)}
            </div>
            <div className="hidden md:block text-left text-xs">
              <p className="font-bold text-white leading-tight">
                {perfilForm.nombre} {perfilForm.apellidos}
              </p>
              <p className="text-[10px] text-slate-400">Cliente Verificado</p>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            title="Cerrar Sesión"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Contenedor con Sidebar y Contenido */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        {/* Sidebar de Navegación del Cliente */}
        <aside className="w-full md:w-64 glass-panel rounded-3xl p-4 border border-white/10 space-y-2 h-fit flex-shrink-0">
          {[
            { id: 'dashboard', label: 'Resumen General', icon: Calendar },
            {
              id: 'reservaciones',
              label: 'Mis Reservaciones',
              icon: Car,
              badge: clientReservations.length,
            },
            { id: 'favoritos', label: 'Flotilla y Favoritos', icon: Heart, badge: favoriteVehicleIds.length },
            { id: 'club', label: 'Mis Puntos por Rentas', icon: Award },
            { id: 'perfil', label: 'Mi Perfil', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-electric text-white shadow-glow'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-navy-950 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 border-t border-white/10">
            <Link
              to="/"
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a la Página Pública</span>
            </Link>
          </div>
        </aside>

        {/* Área de Contenido Principal */}
        <main className="flex-1 space-y-6 min-w-0">
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              {/* Bienvenida personalizada */}
              <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 space-y-1.5">
                <span className="text-[11px] text-blue-400 font-bold uppercase tracking-wider">
                  Portal Personal KEYMOTORS
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  Hola, {perfilForm.nombre || 'Cliente'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                  Sigue el estado de tus solicitudes en tiempo real, descarga tus comprobantes en PDF y acumula puntos con cada renta.
                </p>
                {lastUpdated && (
                  <p className="text-[11px] text-slate-500">
                    Sincronizado a las {lastUpdated.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>

              {!isProfileComplete && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900">
                        Completa tu expediente antes de reservar ({profileProgressPct}%)
                      </p>
                      <p className="text-xs text-slate-600">
                        Te falta completar: <strong>{missingProfileFields.slice(0, 4).join(', ')}</strong>
                        {missingProfileFields.length > 4 ? ` y ${missingProfileFields.length - 4} más` : ''}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('perfil')}
                    className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 transition-colors"
                  >
                    Completar Expediente
                  </button>
                </div>
              )}

              {/* Tarjetas de Resumen */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-1.5">
                  <p className="text-[11px] text-slate-400 font-medium">Estado de Solicitudes</p>
                  <p className="text-xl font-bold text-white">
                    {isLoadingRes
                      ? '—'
                      : proximaReserva
                      ? STATUS_META[proximaReserva.estado]?.label || proximaReserva.estado
                      : 'Sin reservaciones'}
                  </p>
                  {proximaReserva ? (
                    <p className="text-xs text-slate-300 flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          (STATUS_META[proximaReserva.estado] || STATUS_META.PENDIENTE).dot
                        }`}
                      />
                      <span className="font-mono text-blue-300">{proximaReserva.codigoReservacion}</span>
                      <span>• {formatDate(proximaReserva.fechaInicio)}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400">Reserva una unidad en segundos</p>
                  )}
                </div>

                <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-1.5">
                  <p className="text-[11px] text-slate-400 font-medium">Puntos Acumulados</p>
                  <p className="text-xl font-bold text-amber-400 font-mono">
                    {clientPuntos.toLocaleString('es-MX')} pts
                  </p>
                  <p className="text-xs text-slate-400">+1 punto automático por cada $10 MXN en rentas</p>
                </div>

                <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-1.5">
                  <p className="text-[11px] text-slate-400 font-medium">Historial de Rentas</p>
                  <p className="text-xl font-bold text-white">{clientReservations.length} Contrato(s)</p>
                  <p className="text-xs text-slate-400">
                    {pendientesConfirmar.length} por confirmar • {activasConfirmadas.length} activa(s)
                  </p>
                </div>
              </div>

              {/* Tarjeta de seguimiento de reserva activa / pendiente */}
              {proximaReserva ? (
                <div className="glass-panel p-6 rounded-3xl border border-white/10 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-blue-400" />
                      <h3 className="text-sm font-bold text-white">
                        Seguimiento de tu Reservación ({proximaReserva.codigoReservacion})
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                        (STATUS_META[proximaReserva.estado] || STATUS_META.PENDIENTE).badge
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          (STATUS_META[proximaReserva.estado] || STATUS_META.PENDIENTE).dot
                        }`}
                      />
                      {(STATUS_META[proximaReserva.estado] || STATUS_META.PENDIENTE).label}
                    </span>
                  </div>

                  {/* Línea de progreso de 4 etapas */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { step: 1, label: '1. Solicitud Enviada' },
                      { step: 2, label: '2. Confirmada' },
                      { step: 3, label: '3. En Curso' },
                      { step: 4, label: '4. Finalizada' },
                    ].map((s) => {
                      const currentStep = STATUS_META[proximaReserva.estado]?.step || 1;
                      const reached = currentStep >= s.step;
                      return (
                        <div
                          key={s.step}
                          className={`p-2.5 rounded-xl border text-center text-[11px] font-bold ${
                            reached
                              ? 'bg-electric/15 border-electric/40 text-blue-200'
                              : 'bg-navy-950 border-white/5 text-slate-500'
                          }`}
                        >
                          {s.label}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-300 bg-navy-950/70 border border-white/5 rounded-xl px-4 py-2.5">
                    {(STATUS_META[proximaReserva.estado] || STATUS_META.PENDIENTE).hint}
                  </p>

                  <div className="flex flex-col sm:flex-row gap-5 items-center">
                    <div className="w-full sm:w-48 aspect-[16/10] rounded-2xl overflow-hidden bg-white p-2 flex items-center justify-center shrink-0">
                      <img
                        src={proximaReserva.vehiculo?.imagenPrincipal || '/cars/versa-2015-rojo.jpg'}
                        alt={proximaReserva.vehiculo?.modelo || 'Vehículo'}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="flex-1 space-y-1.5 text-xs w-full">
                      <h4 className="text-base font-bold text-white">
                        {proximaReserva.vehiculo?.marca} {proximaReserva.vehiculo?.modelo}
                      </h4>
                      <p className="text-slate-300">
                        Periodo:{' '}
                        <strong>
                          {formatDate(proximaReserva.fechaInicio)} al {formatDate(proximaReserva.fechaFin)}
                        </strong>{' '}
                        ({proximaReserva.numDias} días)
                      </p>
                      <p className="text-slate-400">Recogida: {proximaReserva.lugarRecogida}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-slate-200 font-mono font-bold text-sm">
                          Total: {formatMoney(proximaReserva.total)}
                        </span>
                        <span className="text-amber-400 font-mono text-[11px] font-bold">
                          +{proximaReserva.puntosGenerados ?? Math.floor((proximaReserva.total || 0) / 10)} pts
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => openClientContract(proximaReserva)}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir Contrato</span>
                      </button>
                      <button
                        onClick={() => setActiveTab('reservaciones')}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-electric hover:bg-electric-glow text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-glow transition-all"
                      >
                        <span>Ver Historial</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass-panel p-8 rounded-3xl border border-white/10 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-electric/15 border border-electric/30 flex items-center justify-center mx-auto text-blue-400">
                    <Car className="w-7 h-7" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="text-lg font-bold text-white">Aún no tienes solicitudes activas</h3>
                    <p className="text-xs text-slate-400">
                      Cuando realices una reservación desde la página principal de KEYMOTORS, aquí aparecerá el seguimiento en vivo y el estado de confirmación.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MIS RESERVACIONES */}
          {activeTab === 'reservaciones' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">Mis Reservaciones y Solicitudes</h3>
                  <p className="text-xs text-slate-400">
                    Consulta en tiempo real si tu reserva espera confirmación, está aprobada o en curso.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadReservations}
                    disabled={isRefreshing}
                    className="px-3.5 py-2 bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                  </button>
                </div>
              </div>

              {/* Filtros rápidos */}
              <div className="flex flex-wrap items-center p-1 bg-navy-900 border border-white/10 rounded-xl text-xs font-semibold w-fit">
                {[
                  { id: 'TODAS', label: `Todas (${clientReservations.length})` },
                  { id: 'POR_CONFIRMAR', label: `Por Confirmar (${pendientesConfirmar.length})` },
                  { id: 'ACTIVAS', label: `Confirmadas / En Curso (${activasConfirmadas.length})` },
                  {
                    id: 'FINALIZADAS',
                    label: `Finalizadas (${clientReservations.filter((r) => r.estado === 'FINALIZADA').length})`,
                  },
                  {
                    id: 'CANCELADAS',
                    label: `Canceladas (${clientReservations.filter((r) => r.estado === 'CANCELADA').length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setResFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg transition-colors ${
                      resFilter === tab.id ? 'bg-electric text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {isLoadingRes ? (
                <div className="glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
                  Cargando tus reservaciones...
                </div>
              ) : filteredReservations.length === 0 ? (
                <div className="glass-panel rounded-3xl p-10 text-center border border-white/10 space-y-3">
                  <FileText className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-white font-bold text-base">
                    {clientReservations.length === 0
                      ? 'Aún no tienes reservaciones registradas'
                      : 'No hay reservaciones en esta categoría'}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {clientReservations.length === 0
                      ? 'Cuando envíes una reservación desde el cotizador de la página principal, podrás darle seguimiento aquí.'
                      : 'Selecciona otra pestaña para ver tus demás solicitudes.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReservations.map((r) => {
                    const st = STATUS_META[r.estado] || STATUS_META.PENDIENTE;
                    const pts = r.puntosGenerados ?? (r.estado === 'CANCELADA' ? 0 : Math.floor((r.total || 0) / 10));
                    const canCancel = ['PENDIENTE', 'EN_REVISION', 'CONFIRMADA', 'PREPARACION'].includes(r.estado);

                    return (
                      <div
                        key={r.id}
                        className="glass-card rounded-3xl p-6 border border-white/10 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 text-xs">
                          <div className="flex items-center gap-3">
                            <span className="text-[11px] text-slate-400">Folio:</span>
                            <strong className="text-blue-300 font-mono font-bold text-sm">
                              {r.codigoReservacion}
                            </strong>
                            {pts > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[10px] font-bold">
                                +{pts} pts
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${st.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-300 bg-navy-950/70 border border-white/5 rounded-xl px-3.5 py-2">
                          {st.hint}
                          {r.estado === 'CANCELADA' && r.motivoCancelacion
                            ? ` Motivo: ${r.motivoCancelacion}`
                            : ''}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                          <div className="md:col-span-3 aspect-[16/10] rounded-xl overflow-hidden bg-white p-2 flex items-center justify-center">
                            <img
                              src={r.vehiculo?.imagenPrincipal || '/cars/versa-2015-rojo.jpg'}
                              alt={r.vehiculo?.modelo || 'Auto'}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="md:col-span-6 space-y-1.5 text-xs">
                            <h4 className="text-base font-bold text-white">
                              {r.vehiculo?.marca} {r.vehiculo?.modelo}{' '}
                              {r.vehiculo?.anio ? `(${r.vehiculo.anio})` : ''}
                            </h4>
                            <p className="text-slate-300">
                              Periodo: <strong>{formatDate(r.fechaInicio)}</strong> al{' '}
                              <strong>{formatDate(r.fechaFin)}</strong> ({r.numDias} días)
                            </p>
                            <p className="text-slate-400 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>{r.lugarRecogida}</span>
                            </p>
                            {(() => {
                              const dom = r.serviciosAdicionalesObj?.ubicacionDomicilio;
                              const hasCoords = dom?.lat !== null && dom?.lat !== undefined && dom?.lng !== null && dom?.lng !== undefined;
                              const mapsHref = dom?.mapsUrl || (hasCoords ? `https://www.google.com/maps?q=${dom.lat},${dom.lng}` : '');
                              if (!mapsHref) return null;
                              return (
                                <a
                                  href={mapsHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Ver ubicación en Google Maps</span>
                                </a>
                              );
                            })()}
                            <p className="text-slate-300">
                              Depósito en Garantía:{' '}
                              <strong className="text-amber-300 font-mono">
                                {formatMoney(r.depositoRequerido)}
                              </strong>
                            </p>
                          </div>

                          <div className="md:col-span-3 text-right space-y-3">
                            <div>
                              <p className="text-[10px] text-slate-400 uppercase">Total del Contrato</p>
                              <p className="text-2xl font-black text-white font-mono">
                                {formatMoney(r.total)}
                              </p>
                            </div>

                            <div className="flex flex-col gap-2">
                              <button
                                onClick={() => openClientContract(r)}
                                className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Imprimir Contrato</span>
                              </button>

                              {canCancel && (
                                <button
                                  onClick={() => handleCancelReservation(r)}
                                  className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Cancelar Solicitud</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FLOTILLA Y FAVORITOS */}
          {activeTab === 'favoritos' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">Flotilla Disponible y Mis Favoritos</h3>
                  <p className="text-xs text-slate-400">
                    Guarda tus autos preferidos con el corazón o reserva directamente desde aquí.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {vehicles.map((v) => {
                  const isFav = favoriteVehicleIds.includes(v.id);
                  const avail = getVehicleAvailability(v.estado);
                  return (
                    <div
                      key={v.id}
                      onClick={() => setDetailVehicle(v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailVehicle(v);
                        }
                      }}
                      className={`glass-card rounded-3xl p-5 border space-y-3 flex flex-col justify-between cursor-pointer transition-all hover:border-blue-400 hover:shadow-md ${
                        !avail.isAvailable
                          ? 'border-white/10 opacity-85'
                          : isFav
                          ? 'border-rose-500/40'
                          : 'border-white/10'
                      }`}
                    >
                      <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-white p-2 flex items-center justify-center group">
                        <img
                          src={v.imagenPrincipal}
                          alt={v.modelo}
                          className={`w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03] ${!avail.isAvailable ? 'grayscale-[40%] opacity-75' : ''}`}
                        />
                        <span
                          className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full border text-[10px] font-bold inline-flex items-center gap-1.5 ${avail.lightBadge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
                          {avail.label}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(v.id);
                          }}
                          className="absolute top-3 right-3 p-2 rounded-xl bg-slate-900/80 text-slate-300 hover:text-rose-400 transition-colors"
                          title={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                        </button>
                      </div>

                      <div className="text-xs space-y-1">
                        <span className="text-[10px] text-blue-400 font-semibold uppercase">{v.marca}</span>
                        <h4 className="text-base font-bold text-white">
                          {v.modelo} ({v.anio})
                        </h4>
                        <p className="text-slate-400">
                          {v.capacidadPasajeros} Pasajeros •{' '}
                          {v.transmision === 'AUTOMATICA' ? 'Automática' : 'Estándar'} • {v.combustible}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-white">
                            12h ${(v.precio12Horas ?? 900).toLocaleString()} · 24h ${(v.precioPorDia ?? 1200).toLocaleString()}{' '}
                            <span className="text-[11px] text-slate-400 font-normal">MXN</span>
                          </span>
                          <p className="text-[10px] text-amber-400 font-semibold">
                            Hora extra: +${(v.precioHoraExtra ?? 100).toLocaleString()} MXN
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailVehicle(v);
                            }}
                            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors"
                          >
                            Ver detalles
                          </button>
                          <button
                            type="button"
                            disabled={!avail.isAvailable}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectVehicle(v);
                              navigate('/');
                              setTimeout(() => {
                                const el = document.getElementById('cotizador');
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                              }, 300);
                            }}
                            className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors ${
                              avail.isAvailable
                                ? 'bg-electric hover:bg-electric-glow text-white shadow-glow'
                                : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            {avail.isAvailable ? 'Cotizar' : avail.shortLabel}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: MIS PUNTOS POR RENTAS */}
          {activeTab === 'club' && (
            <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
              <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-blue-50 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Award className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
                      Recompensas por Uso
                    </span>
                    <h3 className="text-2xl font-black text-white">Puntos Acumulados por Rentas</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <p className="text-slate-400 text-xs">Puntos Acumulados</p>
                    <p className="text-3xl font-black text-amber-400 font-mono">
                      {clientPuntos.toLocaleString('es-MX')} pts
                    </p>
                    <p className="text-[10px] text-slate-400">Sumados automáticamente por tus rentas</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <p className="text-slate-400 text-xs">Rentas Contabilizadas</p>
                    <p className="text-2xl font-black text-white font-mono">{rentasEfectivasCliente.length}</p>
                    <p className="text-[10px] text-emerald-400 font-semibold">
                      +1 punto por cada $10 MXN rentados
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <p className="text-slate-400 text-xs">Cómo seguir sumando</p>
                    <p className="text-sm font-bold text-white">Cada renta suma más puntos</p>
                    <p className="text-[10px] text-slate-400">
                      Mientras más utilizas el servicio, más puntos acumulas
                    </p>
                  </div>
                </div>
              </div>

              {/* Desglose de puntos por renta */}
              <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-3">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Desglose de Puntos por Contrato
                </h4>
                {rentasEfectivasCliente.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">
                    Tus puntos aparecerán desglosados aquí en cuanto realices tu primera reservación.
                  </p>
                ) : (
                  <div className="divide-y divide-white/5">
                    {rentasEfectivasCliente.map((r) => (
                      <div key={r.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-mono font-bold text-blue-300">{r.codigoReservacion}</p>
                          <p className="text-slate-400">
                            {r.vehiculo?.marca} {r.vehiculo?.modelo} • {formatDate(r.fechaInicio)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-extrabold text-amber-400">
                            +{r.puntosGenerados ?? Math.floor((r.total || 0) / 10)} pts
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">{formatMoney(r.total)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: MI PERFIL (EXPEDIENTE FORMAL DEL CLIENTE) */}
          {activeTab === 'perfil' && (
            <div className="space-y-5 animate-fade-in text-xs sm:text-sm">
              {/* Cabecera Ejecutiva */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                        Expediente y Datos Personales del Cliente
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Completa tus datos oficiales y adjunta las fotografías de tu credencial y licencia. Son obligatorios para formalizar tus contratos de renta.
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 w-fit ${
                      isProfileComplete
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {isProfileComplete ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Expediente Completo (100%)</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4" />
                        <span>Pendiente ({profileProgressPct}%)</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Barra de progreso */}
                <div className="space-y-1.5">
                  <div className="w-full h-2 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isProfileComplete ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${profileProgressPct}%` }}
                    />
                  </div>
                  {!isProfileComplete && (
                    <p className="text-[11px] text-slate-500">
                      Campos pendientes:{' '}
                      <span className="font-semibold text-amber-700">
                        {missingProfileFields.join(' · ')}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-5">
                {/* Bloque 1: Información Personal y Domicilio */}
                <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                    <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Información Personal y Domicilio
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Datos que aparecerán automáticamente en tus contratos de arrendamiento.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Nombre(s) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={perfilForm.nombre}
                        onChange={(e) => setPerfilForm({ ...perfilForm, nombre: e.target.value })}
                        placeholder="Ej. Kevin Daniel"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Apellidos <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={perfilForm.apellidos}
                        onChange={(e) => setPerfilForm({ ...perfilForm, apellidos: e.target.value })}
                        placeholder="Ej. Martínez Hernández"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                          Correo Electrónico
                        </label>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Verificado
                        </span>
                      </div>
                      <input
                        type="email"
                        disabled
                        value={perfilForm.email}
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-500 text-xs sm:text-[13px] cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Teléfono Móvil <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={perfilForm.telefono}
                        onChange={(e) => setPerfilForm({ ...perfilForm, telefono: e.target.value })}
                        placeholder="Ej. 773 101 8762"
                        className={`${FORM_INPUT_CLS} font-mono`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Ciudad / Municipio <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Tlaxcoapan, Hidalgo"
                        value={perfilForm.ciudad}
                        onChange={(e) => setPerfilForm({ ...perfilForm, ciudad: e.target.value })}
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Dirección Completa <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Calle, número, colonia y código postal"
                        value={perfilForm.direccion}
                        onChange={(e) => setPerfilForm({ ...perfilForm, direccion: e.target.value })}
                        className={FORM_INPUT_CLS}
                      />
                    </div>
                  </div>
                </section>

                {/* Bloque 2: Documentación Oficial Obligatoria */}
                <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                    <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Documentación Oficial Obligatoria
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Ingresa el número y sube una fotografía legible de ambos documentos vigentes.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Tarjeta A: Credencial / INE */}
                    <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-blue-700" />
                          <h5 className="text-xs sm:text-sm font-bold text-slate-900">
                            Credencial Oficial (INE / Pasaporte) <span className="text-rose-600">*</span>
                          </h5>
                        </div>
                        {perfilForm.fotoCredencial && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            Cargada
                          </span>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Número / Clave de Elector <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. INE-982174610"
                          value={perfilForm.documentoIdentidad}
                          onChange={(e) =>
                            setPerfilForm({ ...perfilForm, documentoIdentidad: e.target.value })
                          }
                          className={`${FORM_INPUT_CLS} font-mono`}
                        />
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-slate-700">
                          Fotografía del frente de la credencial <span className="text-rose-600">*</span>
                        </p>
                        {perfilForm.fotoCredencial ? (
                          <div className="space-y-2">
                            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-white border border-slate-300 shadow-sm">
                              <img
                                src={perfilForm.fotoCredencial}
                                alt="Credencial del cliente"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="flex-1 cursor-pointer px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold text-center transition-colors">
                                Cambiar foto
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleDocumentFileChange('fotoCredencial', e.target.files?.[0]);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setPerfilForm((prev) => ({ ...prev, fotoCredencial: '' }))}
                                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Quitar</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center gap-2 aspect-[16/10] w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/40 cursor-pointer p-4 text-center transition-all">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
                              <UploadCloud className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                Subir foto de tu credencial
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                JPG, PNG o WEBP · Imagen nítida del frente de tu INE o pasaporte
                              </p>
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handleDocumentFileChange('fotoCredencial', e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Tarjeta B: Licencia de Conducir */}
                    <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-blue-700" />
                          <h5 className="text-xs sm:text-sm font-bold text-slate-900">
                            Licencia de Conducir Vigente <span className="text-rose-600">*</span>
                          </h5>
                        </div>
                        {perfilForm.fotoLicencia && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            Cargada
                          </span>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Número de Licencia <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. HGO-B-881920"
                          value={perfilForm.licenciaConducir}
                          onChange={(e) =>
                            setPerfilForm({ ...perfilForm, licenciaConducir: e.target.value })
                          }
                          className={`${FORM_INPUT_CLS} font-mono`}
                        />
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-slate-700">
                          Fotografía de tu licencia <span className="text-rose-600">*</span>
                        </p>
                        {perfilForm.fotoLicencia ? (
                          <div className="space-y-2">
                            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-white border border-slate-300 shadow-sm">
                              <img
                                src={perfilForm.fotoLicencia}
                                alt="Licencia de conducir del cliente"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="flex-1 cursor-pointer px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold text-center transition-colors">
                                Cambiar foto
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleDocumentFileChange('fotoLicencia', e.target.files?.[0]);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setPerfilForm((prev) => ({ ...prev, fotoLicencia: '' }))}
                                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Quitar</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center gap-2 aspect-[16/10] w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/40 cursor-pointer p-4 text-center transition-all">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
                              <UploadCloud className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                Subir foto de tu licencia
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                JPG, PNG o WEBP · Frente legible con nombre y vigencia
                              </p>
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handleDocumentFileChange('fotoLicencia', e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}

                        <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 font-medium">
                          Esta fotografía aparecerá en tamaño reducido dentro de tu Contrato de Arrendamiento impreso.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Bloque 3: Seguridad (Opcional) */}
                <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                    <span className="w-7 h-7 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Seguridad de la Cuenta <span className="font-normal text-slate-400">(Opcional)</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Deja este campo en blanco si no deseas modificar tu contraseña actual.
                      </p>
                    </div>
                  </div>

                  <div className="max-w-sm">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={perfilForm.newPassword}
                      onChange={(e) => setPerfilForm({ ...perfilForm, newPassword: e.target.value })}
                      className={FORM_INPUT_CLS}
                    />
                  </div>
                </section>

                {/* Barra de guardado */}
                <div className="bg-white rounded-2xl p-4 sm:px-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600">
                    {isProfileComplete
                      ? 'Tu expediente está completo y listo para generar contratos.'
                      : `Faltan ${missingProfileFields.length} dato(s) obligatorio(s) por completar.`}
                  </p>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="px-7 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-all disabled:opacity-50"
                  >
                    {isSavingProfile ? 'Guardando expediente...' : 'Guardar Expediente Completo'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      <ContractPrintModal
        reservation={printReservation}
        defaultDeliveredBy="Keytel Martinez Sanicolas"
        mode="client"
        onClose={() => setPrintReservation(null)}
      />

      <VehicleDetailModal
        vehicle={detailVehicle}
        onClose={() => setDetailVehicle(null)}
        onBookVehicle={(v) => {
          selectVehicle(v);
          navigate('/');
          setTimeout(() => {
            const el = document.getElementById('cotizador');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 300);
        }}
      />
    </div>
  );
};
