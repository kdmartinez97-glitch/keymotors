import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Calendar,
  Car,
  DollarSign,
  RefreshCw,
  Plus,
  Eye,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  Flag,
  Ban,
  FileText,
  MapPin,
  Award,
  LogIn,
  Download,
  ShieldCheck,
  ExternalLink,
  Navigation,
  Printer,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { buildGroupedPdfRows, generateCorporatePdfReport } from '../../utils/corporatePdfReport';
import { useAuthStore } from '../../store/useAuthStore';
import { useVehicleStore } from '../../store/useVehicleStore';
import { ReservationStatus } from '../../types';
import { ContractPrintModal } from './ContractPrintModal';

export interface AdminReservationRecord {
  id: number;
  codigoReservacion: string;
  clienteId: number;
  vehiculoId: number;
  choferId?: number | null;
  fechaInicio: string;
  fechaFin: string;
  lugarRecogida: string;
  lugarDevolucion: string;
  conChofer: boolean;
  numDias: number;
  precioDia: number;
  costoChofer: number;
  serviciosAdicionalesObj?: Record<string, any>;
  subtotal: number;
  descuento: number;
  total: number;
  depositoRequerido: number;
  estado: ReservationStatus;
  notasCliente?: string | null;
  motivoCancelacion?: string | null;
  puntosGenerados?: number;
  createdAt: string;
  cliente?: {
    id: number;
    nombre: string;
    apellidos: string;
    telefono: string;
    direccion?: string | null;
    ciudad?: string | null;
    documentoIdentidad?: string | null;
    licenciaConducir?: string;
    fotoCredencial?: string | null;
    fotoLicencia?: string | null;
    puntosFidelidad?: number;
    usuario?: { email: string };
  };
  vehiculo?: {
    id: number;
    marca: string;
    modelo: string;
    anio: number;
    placas: string;
    kilometraje?: number;
    polizaSeguro?: string | null;
    vin?: string | null;
    precioPorDia: number;
    precio12Horas?: number;
    precioHoraExtra?: number;
    depositoGarantia: number;
    imagenPrincipal?: string;
  };
  chofer?: {
    id: number;
    nombre: string;
    apellidos: string;
    telefono: string;
    tarifaPorDia: number;
  } | null;
}

interface AdminReservationsSectionProps {
  mode?: 'todas' | 'rentas';
  onReservationsChange?: (reservations: AdminReservationRecord[]) => void;
}

const STATUS_CONFIG: Record<
  ReservationStatus,
  { label: string; badge: string; dot: string; step: number }
> = {
  PENDIENTE: {
    label: 'Pendiente',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
    step: 1,
  },
  EN_REVISION: {
    label: 'En Revisión',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
    step: 1,
  },
  CONFIRMADA: {
    label: 'Confirmada',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    dot: 'bg-emerald-400',
    step: 2,
  },
  PREPARACION: {
    label: 'En Preparación',
    badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
    dot: 'bg-indigo-400',
    step: 2,
  },
  EN_CURSO: {
    label: 'En Curso',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    dot: 'bg-cyan-400',
    step: 3,
  },
  FINALIZADA: {
    label: 'Finalizada',
    badge: 'bg-blue-500/10 text-blue-300 border-blue-500/25',
    dot: 'bg-blue-400',
    step: 4,
  },
  CANCELADA: {
    label: 'Cancelada',
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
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

const getTodayStr = () => new Date().toISOString().split('T')[0];
const getPlusDaysStr = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const AdminReservationsSection: React.FC<AdminReservationsSectionProps> = ({
  mode = 'todas',
  onReservationsChange,
}) => {
  const { user, login } = useAuthStore();
  const [reservations, setReservations] = useState<AdminReservationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const hasLoadedRef = useRef(false);
  const onReservationsChangeRef = useRef(onReservationsChange);
  onReservationsChangeRef.current = onReservationsChange;

  // Catálogos reales para crear contratos
  const [clientsCatalog, setClientsCatalog] = useState<any[]>([]);
  const [vehiclesCatalog, setVehiclesCatalog] = useState<any[]>([]);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(mode === 'rentas' ? 'ACTIVAS' : 'TODAS');

  // Detalle, impresión y creación
  const [selected, setSelected] = useState<AdminReservationRecord | null>(null);
  const [printTarget, setPrintTarget] = useState<AdminReservationRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const defaultDeliveredBy = useMemo(() => {
    if (user?.cliente?.nombre) {
      return `${user.cliente.nombre} ${user.cliente.apellidos || ''}`.trim();
    }
    if (user?.role === 'ADMIN') return 'Keytel Martinez Sanicolas';
    return user?.email || 'Administración KEYMOTORS';
  }, [user]);

  const getNowHHMM = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const addHoursHHMM = (hhmm: string, hoursToAdd: number) => {
    const [h, m] = (hhmm || '10:00').split(':').map(Number);
    const d = new Date();
    d.setHours((h || 0) + hoursToAdd, m || 0, 0, 0);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  // Reconexión de sesión
  const [reauthEmail, setReauthEmail] = useState(user?.email || 'admin@keymotors.mx');
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthLoading, setReauthLoading] = useState(false);

  // Formulario Nuevo Contrato
  const [form, setForm] = useState({
    clienteId: '',
    vehiculoId: '',
    tipoTarifa: '24H' as '12H' | '24H',
    horasExtra: 0,
    fechaInicio: getTodayStr(),
    fechaFin: getPlusDaysStr(3),
    horaSalida: '10:00',
    horaRegreso: '10:00',
    entregadoPor: 'Keytel Martinez Sanicolas',
    lugarRecogida: 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
    lugarDevolucion: 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
    seguroPremium: false,
    gps: false,
    kilometrajeIlimitado: false,
    estadoInicial: 'CONFIRMADA' as ReservationStatus,
    notasCliente: '',
  });

  useEffect(() => {
    setStatusFilter(mode === 'rentas' ? 'ACTIVAS' : 'TODAS');
  }, [mode]);

  const loadData = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);
    setIsAuthError(false);
    try {
      const [resReservations, resVehicles, resClients]: any[] = await Promise.all([
        api.get('/reservaciones'),
        api.get('/vehiculos').catch(() => ({ data: [] })),
        api.get('/clientes').catch(() => ({ data: [] })),
      ]);

      if (resReservations?.success && Array.isArray(resReservations.data)) {
        hasLoadedRef.current = true;
        setReservations(resReservations.data);
        setLastUpdated(new Date());
        onReservationsChangeRef.current?.(resReservations.data);
      } else {
        setError('No fue posible obtener los contratos de reservación.');
      }

      if (Array.isArray(resVehicles?.data)) setVehiclesCatalog(resVehicles.data);
      if (Array.isArray(resClients?.data)) setClientsCatalog(resClients.data);
    } catch (err: any) {
      const msg = String(err?.message || '');
      const tokenIssue = /token|sesión|acceso|autorizado|expirado|inválido/i.test(msg);
      setIsAuthError(tokenIssue);
      setError(
        tokenIssue
          ? 'Tu sesión actual se inició en modo local antes de encender el servidor. Confirma tu contraseña de administrador para consultar y gestionar contratos reales.'
          : 'No se pudo conectar con el servidor backend (puerto 5000).'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reauthEmail || !reauthPassword) return;
    setReauthLoading(true);
    const res = await login(reauthEmail, reauthPassword);
    setReauthLoading(false);
    if (res.success) {
      setReauthPassword('');
      await loadData();
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Credenciales inválidas',
        text: res.message || 'Verifica el correo y contraseña de administrador.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const stats = useMemo(() => {
    const pendientes = reservations.filter(
      (r) => r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION'
    ).length;
    const confirmadas = reservations.filter(
      (r) => r.estado === 'CONFIRMADA' || r.estado === 'PREPARACION'
    ).length;
    const enCurso = reservations.filter((r) => r.estado === 'EN_CURSO').length;
    const finalizadas = reservations.filter((r) => r.estado === 'FINALIZADA').length;
    const canceladas = reservations.filter((r) => r.estado === 'CANCELADA').length;
    const montoTotal = reservations
      .filter((r) => r.estado !== 'CANCELADA')
      .reduce((acc, r) => acc + (r.total || 0), 0);
    const puntosEmitidos = reservations.reduce((acc, r) => acc + (r.puntosGenerados || 0), 0);

    return {
      total: reservations.length,
      pendientes,
      confirmadas,
      enCurso,
      finalizadas,
      canceladas,
      montoTotal,
      puntosEmitidos,
    };
  }, [reservations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter === 'ACTIVAS') {
        if (!['CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado)) return false;
      } else if (statusFilter === 'PENDIENTE') {
        if (!['PENDIENTE', 'EN_REVISION'].includes(r.estado)) return false;
      } else if (statusFilter === 'CONFIRMADA') {
        if (!['CONFIRMADA', 'PREPARACION'].includes(r.estado)) return false;
      } else if (statusFilter !== 'TODAS' && r.estado !== statusFilter) {
        return false;
      }

      if (!q) return true;
      return [
        r.codigoReservacion,
        r.cliente ? `${r.cliente.nombre} ${r.cliente.apellidos}` : '',
        r.cliente?.telefono,
        r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : '',
        r.vehiculo?.placas,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [reservations, search, statusFilter]);

  // Cotización en vivo para el modal de Nuevo Contrato
  const quotePreview = useMemo(() => {
    const veh = vehiclesCatalog.find((v) => v.id === Number(form.vehiculoId));
    const is12H = form.tipoTarifa === '12H';
    const d1 = new Date(form.fechaInicio);
    const d2 = new Date(form.fechaFin);
    const days = is12H ? 1 : Math.max(1, Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) || 1);
    const tarifa12 = Number(veh?.precio12Horas ?? 900);
    const tarifa24 = Number(veh?.precioPorDia ?? 1200);
    const tarifaHoraEx = Number(veh?.precioHoraExtra ?? 100);
    const base = is12H ? tarifa12 : tarifa24 * days;
    const extraHoursCost = Math.max(0, Number(form.horasExtra) || 0) * tarifaHoraEx;
    let extras = 0;
    if (form.seguroPremium) extras += 250 * days;
    if (form.gps) extras += 80 * days;
    if (form.kilometrajeIlimitado) extras += 300 * days;
    const total = base + extraHoursCost + extras;
    const pts = Math.floor(total / 10);
    return {
      is12H,
      days,
      tarifa12,
      tarifa24,
      tarifaHoraEx,
      base,
      extraHoursCost,
      extras,
      total,
      pts,
      deposito: veh?.depositoGarantia || 0,
    };
  }, [form, vehiclesCatalog]);

  const openCreateContract = () => {
    const nowTime = getNowHHMM();
    setForm({
      clienteId: clientsCatalog[0]?.id ? String(clientsCatalog[0].id) : '',
      vehiculoId: vehiclesCatalog[0]?.id ? String(vehiclesCatalog[0].id) : '',
      tipoTarifa: '24H',
      horasExtra: 0,
      fechaInicio: getTodayStr(),
      fechaFin: getPlusDaysStr(3),
      horaSalida: nowTime,
      horaRegreso: nowTime,
      entregadoPor: defaultDeliveredBy,
      lugarRecogida: 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
      lugarDevolucion: 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
      seguroPremium: false,
      gps: false,
      kilometrajeIlimitado: false,
      estadoInicial: mode === 'rentas' ? 'EN_CURSO' : 'CONFIRMADA',
      notasCliente: '',
    });
    setCreateOpen(true);
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clienteId || !form.vehiculoId) {
      Swal.fire({
        icon: 'warning',
        title: 'Faltan datos',
        text: 'Selecciona un cliente registrado y un vehículo de la flotilla.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    setIsSaving(true);
    try {
      const horaRegresoFinal =
        form.tipoTarifa === '12H'
          ? addHoursHHMM(form.horaSalida, 12 + Math.max(0, Number(form.horasExtra) || 0))
          : form.horaRegreso || form.horaSalida;

      const res: any = await api.post('/reservaciones', {
        clienteId: Number(form.clienteId),
        vehiculoId: Number(form.vehiculoId),
        choferId: null,
        tipoTarifa: form.tipoTarifa,
        horasExtra: Math.max(0, Number(form.horasExtra) || 0),
        fechaInicio: form.fechaInicio,
        fechaFin: form.tipoTarifa === '12H' ? form.fechaInicio : form.fechaFin,
        lugarRecogida: form.lugarRecogida,
        lugarDevolucion: form.lugarDevolucion,
        conChofer: false,
        serviciosAdicionales: {
          seguroPremium: form.seguroPremium,
          gps: form.gps,
          kilometrajeIlimitado: form.kilometrajeIlimitado,
          horaSalida: form.horaSalida || '10:00',
          horaRegreso: horaRegresoFinal,
          entregadoPor: form.entregadoPor.trim() || defaultDeliveredBy,
        },
        estadoInicial: form.estadoInicial,
        notasCliente: form.notasCliente,
      });

      if (res?.success) {
        const createdRaw = res.data;
        let parsedExtras: Record<string, any> = {};
        try {
          parsedExtras =
            typeof createdRaw?.serviciosAdicionales === 'string'
              ? JSON.parse(createdRaw.serviciosAdicionales || '{}')
              : createdRaw?.serviciosAdicionales || {};
        } catch {
          parsedExtras = {};
        }
        const matchedClient = clientsCatalog.find((c) => c.id === createdRaw?.clienteId);
        const createdRecord: AdminReservationRecord = {
          ...createdRaw,
          serviciosAdicionalesObj: parsedExtras,
          cliente: createdRaw?.cliente
            ? {
              ...createdRaw.cliente,
              usuario: createdRaw.cliente.usuario || (matchedClient?.email ? { email: matchedClient.email } : undefined),
            }
            : createdRaw?.cliente,
        };

        setCreateOpen(false);
        await Promise.all([loadData(), useVehicleStore.getState().fetchVehicles()]);
        const prompt = await Swal.fire({
          icon: 'success',
          title: `Contrato ${createdRaw?.codigoReservacion || ''} creado`,
          html: `<span style="font-size:13px;color:#334155;">El contrato y la hoja de inspección ya están listos con todos los datos del cliente y del vehículo (+${quotePreview.pts} pts).</span>`,
          showCancelButton: true,
          confirmButtonText: 'Imprimir Contrato',
          cancelButtonText: 'Más tarde',
          confirmButtonColor: '#1D4ED8',
          background: '#FFFFFF',
          color: '#0F172A',
        });
        if (prompt.isConfirmed && createdRaw) {
          setPrintTarget(createdRecord);
        }
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo generar el contrato',
        text: err?.message || 'Revisa disponibilidad de fechas.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransitionStatus = async (
    record: AdminReservationRecord,
    nuevoEstado: ReservationStatus
  ) => {
    let motivo: string | undefined;

    if (nuevoEstado === 'CANCELADA') {
      const prompt = await Swal.fire({
        icon: 'warning',
        title: `Cancelar contrato ${record.codigoReservacion}`,
        text: 'Se liberará el vehículo y se descontarán los puntos de esta renta.',
        input: 'text',
        inputPlaceholder: 'Motivo de cancelación (opcional)',
        showCancelButton: true,
        confirmButtonText: 'Confirmar cancelación',
        cancelButtonText: 'Volver',
        confirmButtonColor: '#E11D48',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      if (!prompt.isConfirmed) return;
      motivo = prompt.value || 'Cancelada por administración';
    } else {
      const actionLabels: Partial<Record<ReservationStatus, string>> = {
        CONFIRMADA: 'aprobar y reservar la unidad para',
        EN_CURSO: 'registrar entrega (Check-in) e iniciar la renta',
        FINALIZADA: 'registrar devolución (Check-out) y liberar la unidad de',
      };
      const confirm = await Swal.fire({
        icon: 'question',
        title: `Actualizar a ${STATUS_CONFIG[nuevoEstado].label}`,
        text: `¿Confirmas ${actionLabels[nuevoEstado] || 'cambiar el estado de'} ${record.codigoReservacion}?`,
        showCancelButton: true,
        confirmButtonText: 'Confirmar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#1D4ED8',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      if (!confirm.isConfirmed) return;
    }

    try {
      const res: any = await api.patch(`/reservaciones/${record.id}/estado`, {
        nuevoEstado,
        motivo,
      });
      if (res?.success) {
        await Promise.all([loadData(), useVehicleStore.getState().fetchVehicles()]);
        setSelected((prev) =>
          prev && prev.id === record.id
            ? {
              ...prev,
              estado: nuevoEstado,
              motivoCancelacion: motivo || prev.motivoCancelacion,
              puntosGenerados: nuevoEstado === 'CANCELADA' ? 0 : Math.floor((prev.total || 0) / 10),
            }
            : prev
        );
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `${record.codigoReservacion}: ${STATUS_CONFIG[nuevoEstado].label}`,
          showConfirmButton: false,
          timer: 2000,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error al actualizar contrato',
        text: err?.message || 'Intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleExportPDF = async () => {
    const totalImporte = filtered.reduce((acc, r) => acc + (r.estado === 'CANCELADA' ? 0 : r.total || 0), 0);
    const totalPts = filtered.reduce((acc, r) => acc + (r.puntosGenerados ?? 0), 0);
    const confirmadasActivas = filtered.filter((r) =>
      ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado)
    ).length;

    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'RES',
      title: mode === 'rentas' ? 'Informe de Rentas Activas' : 'Reporte Oficial de Contratos y Reservaciones',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Listado de contratos filtrados, tarifas aplicadas, puntos y estatus operativo.`,
      issuedBy: defaultDeliveredBy,
      kpis: [
        { label: 'Contratos Listados', value: String(filtered.length), hint: 'Registros en vista', tone: 'navy' },
        { label: 'Confirmados / En Curso', value: String(confirmadasActivas), hint: 'Operación vigente', tone: 'blue' },
        { label: 'Importe Contratado', value: formatMoney(totalImporte), hint: 'Excluye cancelaciones', tone: 'emerald' },
        { label: 'Puntos Emitidos', value: `+${totalPts.toLocaleString('es-MX')} pts`, hint: 'Programa KEYMOTORS', tone: 'amber' },
      ],
      sections: [
        {
          title: 'Detalle de Contratos y Reservaciones por Vehículo',
          tone: 'income',
          incomeColumns: [5],
          head: ['Folio', 'Cliente', 'Periodo', 'Días', 'Estado', 'Total (MXN)', 'Anticipo 50%', 'Puntos'],
          body: buildGroupedPdfRows({
            items: filtered,
            totalColumns: 8,
            amountColumnIndex: 5,
            tone: 'income',
            getGroupKey: (r) => (r.vehiculo ? String(r.vehiculo.id) : `unidad-${r.vehiculoId}`),
            getGroupTitle: (r) =>
              r.vehiculo
                ? `${r.vehiculo.marca} ${r.vehiculo.modelo} (${r.vehiculo.placas})`
                : `Vehículo #${r.vehiculoId}`,
            getAmount: (r) => (r.estado === 'CANCELADA' ? 0 : r.total || 0),
            getSortKey: (r) => r.fechaInicio,
            itemSingular: 'contrato',
            itemPlural: 'contratos',
            formatMoney,
            extraSubtotalCells: (items) => {
              const anticipoSum = items.reduce(
                (s, r) => s + (r.estado === 'CANCELADA' ? 0 : Math.round((r.total || 0) * 0.5)),
                0
              );
              const ptsSum = items.reduce((s, r) => s + (r.puntosGenerados ?? 0), 0);
              return {
                6: formatMoney(anticipoSum),
                7: `+${ptsSum} pts`,
              };
            },
            mapRow: (r) => [
              r.codigoReservacion,
              r.cliente ? `${r.cliente.nombre} ${r.cliente.apellidos}` : '—',
              `${r.fechaInicio} a ${r.fechaFin}`,
              String(r.numDias),
              STATUS_CONFIG[r.estado]?.label || r.estado,
              r.estado === 'CANCELADA' ? `${formatMoney(r.total)} (Cancelada)` : `+${formatMoney(r.total)}`,
              r.estado === 'CANCELADA' ? '$0 MXN' : formatMoney(Math.round((r.total || 0) * 0.5)),
              `+${r.puntosGenerados ?? 0} pts`,
            ],
          }),
          foot: filtered.length > 0
            ? [
              'TOTALES',
              `${filtered.length} contrato(s)`,
              '',
              String(filtered.reduce((s, r) => s + (r.estado === 'CANCELADA' ? 0 : r.numDias || 0), 0)),
              '',
              `+${formatMoney(totalImporte)}`,
              formatMoney(Math.round(totalImporte * 0.5)),
              `+${totalPts} pts`,
            ]
            : undefined,
          columnStyles: {
            0: { cellWidth: 28, halign: 'center' },
            2: { cellWidth: 40, halign: 'center' },
            3: { cellWidth: 16, halign: 'center' },
            4: { cellWidth: 24, halign: 'center' },
            5: { halign: 'right', fontStyle: 'bold' },
            6: { halign: 'right' },
            7: { halign: 'center' },
          },
          didParseCell: (data) => {
            if (data.section === 'body') {
              const rawRow = data.row.raw as any[] | undefined;
              if (rawRow && rawRow[4] === 'Cancelada') {
                data.cell.styles.textColor = [148, 163, 184];
                if (data.column.index === 4) {
                  data.cell.styles.textColor = [190, 18, 60];
                  data.cell.styles.fontStyle = 'bold';
                }
              }
            }
          },
          emptyMessage: 'No hay contratos que coincidan con los filtros actuales.',
        },
      ],
      filename: `KEYMOTORS_Reservaciones_${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado Ejecutivo */}
      <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              {mode === 'rentas' ? 'Monitor de Rentas Activas' : 'Control de Reservaciones'}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Prisma ORM • Contratos en vivo
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            {mode === 'rentas'
              ? 'Seguimiento operativo de unidades entregadas en ruta, contratos próximos a iniciar y retorno (Check-out).'
              : 'Gestión integral de contratos reales de renta: aprobación, entrega de unidad (Check-in), cierre (Check-out) y puntos del cliente.'}
          </p>
          {lastUpdated && (
            <p className="text-[11px] text-slate-500">
              Última sincronización: {lastUpdated.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading || isRefreshing}
            className="px-3.5 py-2.5 bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${isLoading || isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Sincronizando...' : 'Sincronizar'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            disabled={filtered.length === 0 || isLoading}
            className="px-3.5 py-2.5 bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Reporte PDF</span>
          </button>

          <button
            type="button"
            onClick={openCreateContract}
            className="px-4 py-2.5 bg-electric hover:bg-electric-glow text-white font-semibold text-xs rounded-xl flex items-center gap-2 shadow-glow transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Reservación</span>
          </button>
        </div>
      </div>

      {/* KPIs Operativos Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Contratos Registrados</p>
            <p className="text-2xl font-extrabold text-white font-mono">{isLoading ? '—' : stats.total}</p>
            <p className="text-[11px] text-slate-400">
              {stats.finalizadas} concluidos • {stats.canceladas} cancelados
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Por Entregar / Aprobar</p>
            <p className="text-2xl font-extrabold text-amber-400 font-mono">
              {isLoading ? '—' : stats.pendientes + stats.confirmadas}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.pendientes} pendientes • {stats.confirmadas} confirmadas
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Unidades en Curso</p>
            <p className="text-2xl font-extrabold text-cyan-400 font-mono">
              {isLoading ? '—' : stats.enCurso}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.confirmadas} confirmada(s) por entregar
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Car className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Importe Contratado</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">
              {isLoading ? '—' : formatMoney(stats.montoTotal)}
            </p>
            <p className="text-[11px] text-amber-400 font-mono">
              +{stats.puntosEmitidos.toLocaleString('es-MX')} pts acumulados a clientes
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda y Filtros por Etapa */}
      <div className="glass-panel p-4 rounded-2xl border border-white/10 flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por folio KM-2026, cliente, teléfono, vehículo o placas..."
            className="w-full bg-navy-950 border border-white/10 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-electric-400 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center p-1 bg-navy-950 border border-white/10 rounded-xl text-xs font-semibold">
            {[
              { id: 'TODAS', label: `Todas (${stats.total})` },
              { id: 'ACTIVAS', label: `Activas (${stats.confirmadas + stats.enCurso})` },
              { id: 'PENDIENTE', label: `Pendientes (${stats.pendientes})` },
              { id: 'CONFIRMADA', label: `Confirmadas (${stats.confirmadas})` },
              { id: 'EN_CURSO', label: `En Curso (${stats.enCurso})` },
              { id: 'FINALIZADA', label: `Finalizadas (${stats.finalizadas})` },
              { id: 'CANCELADA', label: `Canceladas (${stats.canceladas})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${statusFilter === tab.id
                  ? 'bg-electric text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabla Ejecutiva de Contratos */}
      <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden">
        {error ? (
          <div className="p-10 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">
                {isAuthError ? 'Sincronización de sesión requerida' : 'Conexión pendiente con el servidor'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
            </div>

            {isAuthError ? (
              <form
                onSubmit={handleQuickReauth}
                className="bg-navy-950 border border-white/10 rounded-2xl p-4 space-y-3 text-left"
              >
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 font-semibold">
                    Correo de Administrador
                  </label>
                  <input
                    type="email"
                    required
                    value={reauthEmail}
                    onChange={(e) => setReauthEmail(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-electric-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 font-semibold">Contraseña</label>
                  <input
                    type="password"
                    required
                    placeholder="Ingresa tu contraseña de administrador"
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-electric-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={reauthLoading}
                  className="w-full py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{reauthLoading ? 'Autenticando...' : 'Conectar sesión y cargar reservaciones'}</span>
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={loadData}
                className="px-5 py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reintentar conexión</span>
              </button>
            )}
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-white/5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2">
                  <div className="h-3.5 w-32 bg-white/10 rounded" />
                  <div className="h-2.5 w-48 bg-white/5 rounded" />
                </div>
                <div className="h-6 w-24 bg-white/10 rounded-full" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-500">
              <Calendar className="w-6 h-6" />
            </div>
            <p className="text-white font-bold text-base">
              {reservations.length === 0
                ? 'Aún no hay contratos de reservación registrados en la base de datos'
                : 'No hay contratos que coincidan con el filtro seleccionado'}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {reservations.length === 0
                ? 'Cuando un cliente reserve desde la web pública o generes una nueva reservación aquí, se sincronizará la unidad y los puntos del cliente automáticamente.'
                : 'Cambia la pestaña de estatus o limpia el buscador para ver todos los registros.'}
            </p>
            <button
              type="button"
              onClick={openCreateContract}
              className="mt-2 px-4 py-2.5 bg-electric hover:bg-electric-glow text-white font-semibold text-xs rounded-xl inline-flex items-center gap-2 shadow-glow"
            >
              <Plus className="w-4 h-4" />
              <span>Crear contrato de reservación</span>
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-5 bg-slate-100/80 space-y-4">
            {filtered.map((r) => {
              const st = STATUS_CONFIG[r.estado] || STATUS_CONFIG.PENDIENTE;
              const pts = r.puntosGenerados ?? (r.estado === 'CANCELADA' ? 0 : Math.floor((r.total || 0) / 10));
              const anticipo = Math.round((r.total || 0) * 0.5);
              const esDomicilio = r.lugarRecogida?.startsWith('Domicilio');
              const accentBorder =
                r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION'
                  ? 'border-l-amber-500'
                  : r.estado === 'CONFIRMADA' || r.estado === 'PREPARACION'
                    ? 'border-l-blue-600'
                    : r.estado === 'EN_CURSO'
                      ? 'border-l-cyan-600'
                      : r.estado === 'FINALIZADA'
                        ? 'border-l-emerald-600'
                        : 'border-l-rose-500';

              return (
                <div
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`rounded-2xl bg-white border border-slate-200 border-l-4 ${accentBorder} shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group overflow-hidden`}
                >
                  {/* Fila superior: Banda formal con Folio, Estado, Fecha y Acciones */}
                  <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white border border-slate-200 shadow-2xs">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Folio
                        </span>
                        <span className="font-mono font-extrabold text-blue-700 group-hover:text-blue-600 text-xs sm:text-sm">
                          {r.codigoReservacion}
                        </span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Creada: {formatDate(r.createdAt)}
                      </span>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {(r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION') && (
                        <button
                          type="button"
                          onClick={() => handleTransitionStatus(r, 'CONFIRMADA')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aprobar</span>
                        </button>
                      )}

                      {(r.estado === 'CONFIRMADA' || r.estado === 'PREPARACION') && (
                        <button
                          type="button"
                          onClick={() => handleTransitionStatus(r, 'EN_CURSO')}
                          className="px-3 py-1.5 rounded-lg bg-electric hover:bg-electric-glow text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Iniciar Renta</span>
                        </button>
                      )}

                      {r.estado === 'EN_CURSO' && (
                        <button
                          type="button"
                          onClick={() => handleTransitionStatus(r, 'FINALIZADA')}
                          className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Check-out</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setPrintTarget(r)}
                        title="Imprimir contrato y hoja de inspección"
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        title="Abrir expediente del contrato"
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>Contrato</span>
                      </button>
                    </div>
                  </div>

                  {/* Cuadrícula de 4 columnas con divisores verticales */}
                  <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-0 xl:divide-x xl:divide-slate-200/70 text-xs">
                    {/* Cliente */}
                    <div className="space-y-1 min-w-0 xl:pr-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Cliente
                      </p>
                      <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug break-words">
                        {r.cliente ? `${r.cliente.nombre} ${r.cliente.apellidos}` : 'Cliente KEYMOTORS'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono">{r.cliente?.telefono || '—'}</span>
                        {pts > 0 && (
                          <span className="font-mono text-[10px] font-bold text-amber-700 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded">
                            +{pts} pts
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Unidad Asignada */}
                    <div className="space-y-1 min-w-0 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Unidad Asignada
                      </p>
                      <p className="font-semibold text-slate-800 text-xs sm:text-sm leading-snug break-words">
                        {r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : `Vehículo #${r.vehiculoId}`}
                      </p>
                      <span className="inline-block font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600">
                        Placas: {r.vehiculo?.placas || 'N/A'}
                      </span>
                    </div>

                    {/* Periodo y Entrega */}
                    <div className="space-y-1 min-w-0 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Periodo
                      </p>
                      <p className="font-semibold text-slate-800 leading-snug">
                        {formatDate(r.fechaInicio)} → {formatDate(r.fechaFin)}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="text-cyan-700 font-semibold">
                          {r.numDias} {r.numDias === 1 ? 'día' : 'días'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500">
                          {esDomicilio ? 'Entrega a domicilio' : 'Entrega en oficina'}
                        </span>
                      </div>
                    </div>

                    {/* Importe y Garantía */}
                    <div className="space-y-0.5 xl:pl-4 xl:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Importe Total
                      </p>
                      <p className="font-mono font-extrabold text-slate-900 text-base">
                        {formatMoney(r.total)}
                      </p>
                      <p className="text-[11px] text-blue-700 font-mono font-semibold">
                        Anticipo 50%: {formatMoney(anticipo)}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Garantía: {formatMoney(r.depositoRequerido)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <div className="px-6 py-3.5 bg-navy-950/60 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Mostrando <strong className="text-white">{filtered.length}</strong> de{' '}
              <strong className="text-white">{reservations.length}</strong> contratos en base de datos
            </span>
            <span className="font-mono">
              Total en vista:{' '}
              <strong className="text-emerald-400">
                {formatMoney(
                  filtered
                    .filter((item) => item.estado !== 'CANCELADA')
                    .reduce((acc, item) => acc + (item.total || 0), 0)
                )}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Modal de Expediente del Contrato */}
      {selected &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => setSelected(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[85vh] bg-navy-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera */}
              <div className="px-6 py-4 bg-navy-950/90 border-b border-white/10 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-lg font-extrabold text-blue-300">
                      {selected.codigoReservacion}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${(STATUS_CONFIG[selected.estado] || STATUS_CONFIG.PENDIENTE).badge
                        }`}
                    >
                      {(STATUS_CONFIG[selected.estado] || STATUS_CONFIG.PENDIENTE).label}
                    </span>
                    {(selected.puntosGenerados ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25">
                        <Award className="w-3.5 h-3.5" />
                        +{selected.puntosGenerados} pts al cliente
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Registrado el {formatDate(selected.createdAt)} • Duración: {selected.numDias}{' '}
                    {selected.numDias === 1 ? 'día' : 'días'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintTarget(selected)}
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Contrato</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Cuerpo */}
              <div className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto space-y-5 text-xs">
                {/* Línea de progreso del contrato */}
                {selected.estado !== 'CANCELADA' ? (
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { step: 1, title: '1. Solicitud' },
                      { step: 2, title: '2. Confirmada' },
                      { step: 3, title: '3. En Curso' },
                      { step: 4, title: '4. Finalizada' },
                    ].map((s) => {
                      const currentStep = STATUS_CONFIG[selected.estado]?.step || 1;
                      const done = currentStep >= s.step;
                      return (
                        <div
                          key={s.step}
                          className={`p-2.5 rounded-xl border text-center font-bold text-[11px] ${done
                            ? 'bg-electric/15 border-electric/40 text-blue-200'
                            : 'bg-navy-950 border-white/5 text-slate-500'
                            }`}
                        >
                          {s.title}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-200 flex items-center gap-2.5">
                    <Ban className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      Contrato cancelado.{' '}
                      {selected.motivoCancelacion ? `Motivo: ${selected.motivoCancelacion}` : ''}
                    </span>
                  </div>
                )}

                {/* Cliente y Vehículo */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-navy-950/90 border border-white/10 rounded-2xl p-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                      Titular del Contrato
                    </p>
                    <p className="text-sm font-extrabold text-white">
                      {selected.cliente
                        ? `${selected.cliente.nombre} ${selected.cliente.apellidos}`
                        : `Cliente #${selected.clienteId}`}
                    </p>
                    <p className="text-slate-300">{selected.cliente?.telefono || 'Sin teléfono'}</p>
                    <p className="text-slate-400">{selected.cliente?.usuario?.email || ''}</p>
                    {selected.cliente?.licenciaConducir && (
                      <p className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Licencia: {selected.cliente.licenciaConducir}
                      </p>
                    )}
                  </div>

                  <div className="bg-navy-950/90 border border-white/10 rounded-2xl p-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                      Unidad y Operación
                    </p>
                    <p className="text-sm font-extrabold text-white">
                      {selected.vehiculo
                        ? `${selected.vehiculo.marca} ${selected.vehiculo.modelo} (${selected.vehiculo.anio})`
                        : `Unidad #${selected.vehiculoId}`}
                    </p>
                    <p className="font-mono text-blue-300">
                      Placas: {selected.vehiculo?.placas || 'N/A'}
                    </p>
                    <p className="text-slate-300">
                      {formatDate(selected.fechaInicio)} → {formatDate(selected.fechaFin)} ({selected.numDias}{' '}
                      {selected.numDias === 1 ? 'día' : 'días'})
                    </p>
                  </div>
                </div>

                {/* Logística de entrega y tarifa */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-navy-950/70 border border-white/10 rounded-2xl p-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                      Puntos de Entrega y Devolución
                    </p>
                    <p className="text-slate-200 flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                      <span>
                        <strong>Entrega:</strong> {selected.lugarRecogida}
                      </span>
                    </p>
                    <p className="text-slate-200 flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
                      <span>
                        <strong>Devolución:</strong> {selected.lugarDevolucion}
                      </span>
                    </p>
                    {(() => {
                      const dom = selected.serviciosAdicionalesObj?.ubicacionDomicilio;
                      if (!dom) return null;
                      const hasCoords = dom.lat !== null && dom.lat !== undefined && dom.lng !== null && dom.lng !== undefined;
                      const mapsHref = dom.mapsUrl || (hasCoords ? `https://www.google.com/maps?q=${dom.lat},${dom.lng}` : '');
                      return (
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 mt-2 space-y-1.5">
                          <p className="text-[11px] font-bold text-blue-300 flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Ubicación Registrada del Cliente</span>
                          </p>
                          {dom.referencias && (
                            <p className="text-[11px] text-slate-200">
                              <strong>Referencias:</strong> {dom.referencias}
                            </p>
                          )}
                          {hasCoords && (
                            <p className="text-[10px] font-mono text-blue-200/80">
                              GPS: {Number(dom.lat).toFixed(5)}, {Number(dom.lng).toFixed(5)}
                            </p>
                          )}
                          {mapsHref && (
                            <a
                              href={mapsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 mt-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Abrir ubicación en Google Maps</span>
                            </a>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="bg-navy-950/70 border border-white/10 rounded-2xl p-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                      Tarifa y Garantía
                    </p>
                    <p className="text-slate-200">
                      <strong>Tarifa aplicada:</strong>{' '}
                      <span className="font-mono">{formatMoney(selected.precioDia)}</span>
                    </p>
                    <p className="text-slate-200">
                      <strong>Depósito en garantía:</strong>{' '}
                      <span className="font-mono text-amber-300">{formatMoney(selected.depositoRequerido)}</span>
                    </p>
                    <p className="text-slate-200">
                      <strong>Anticipo presencial (50%):</strong>{' '}
                      <span className="font-mono text-blue-700 font-semibold">
                        {formatMoney(Math.round((selected.total || 0) * 0.5))}
                      </span>
                    </p>
                    <p className="text-slate-200">
                      <strong>Combustible:</strong>{' '}
                      <span className="text-emerald-700 font-semibold">Tanque lleno (Lleno → Lleno)</span>
                    </p>
                  </div>
                </div>

                {/* Desglose Financiero */}
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-4 space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">
                    Desglose Económico del Contrato
                  </p>
                  <div className="flex justify-between text-slate-300">
                    <span>
                      Renta vehicular ({selected.numDias} {selected.numDias === 1 ? 'día' : 'días'} × {formatMoney(selected.precioDia)})
                    </span>
                    <span className="font-mono">{formatMoney(selected.precioDia * selected.numDias)}</span>
                  </div>
                  {selected.subtotal - selected.precioDia * selected.numDias > 0 && (
                    <div className="flex justify-between text-slate-300">
                      <span>Servicios y coberturas adicionales</span>
                      <span className="font-mono">
                        {formatMoney(selected.subtotal - selected.precioDia * selected.numDias)}
                      </span>
                    </div>
                  )}
                  {selected.descuento > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Descuento promocional aplicado</span>
                      <span className="font-mono">-{formatMoney(selected.descuento)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-white/10 flex justify-between items-center text-sm font-extrabold text-white">
                    <span>TOTAL FACTURADO</span>
                    <span className="font-mono text-emerald-400 text-base">{formatMoney(selected.total)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Depósito en garantía reembolsable</span>
                    <span className="font-mono">{formatMoney(selected.depositoRequerido)}</span>
                  </div>
                </div>
              </div>

              {/* Acciones Operativas del Contrato */}
              <div className="px-6 py-4 bg-navy-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                {selected.estado !== 'FINALIZADA' && selected.estado !== 'CANCELADA' ? (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(selected, 'CANCELADA')}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancelar contrato</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">Contrato cerrado</span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {(selected.estado === 'PENDIENTE' || selected.estado === 'EN_REVISION') && (
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(selected, 'CONFIRMADA')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Aprobar Reservación</span>
                    </button>
                  )}

                  {(selected.estado === 'CONFIRMADA' || selected.estado === 'PREPARACION') && (
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(selected, 'EN_CURSO')}
                      className="px-4 py-2 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-glow"
                    >
                      <Play className="w-4 h-4" />
                      <span>Entregar Unidad (Iniciar Renta)</span>
                    </button>
                  )}

                  {selected.estado === 'EN_CURSO' && (
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(selected, 'FINALIZADA')}
                      className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Flag className="w-4 h-4" />
                      <span>Recibir Unidad (Finalizar Check-out)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Nueva Reservación Real */}
      {createOpen &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => !isSaving && setCreateOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] bg-navy-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-navy-950 border-b border-white/10 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-lg font-extrabold text-white">Nuevo Contrato de Reservación</h3>
                  <p className="text-xs text-slate-400">
                    Vincula un cliente real con una unidad de la flotilla y acumula sus puntos automáticamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateContract} className="p-6 flex-1 min-h-0 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Cliente Registrado *</label>
                    <select
                      required
                      value={form.clienteId}
                      onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    >
                      <option value="">-- Seleccionar cliente --</option>
                      {clientsCatalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} {c.apellidos} ({c.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Vehículo de la Flotilla *</label>
                    <select
                      required
                      value={form.vehiculoId}
                      onChange={(e) => setForm({ ...form, vehiculoId: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    >
                      <option value="">-- Seleccionar unidad --</option>
                      {vehiclesCatalog.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.marca} {v.modelo} — 12h ${(v.precio12Horas ?? 900).toLocaleString()} / 24h ${(v.precioPorDia ?? 1200).toLocaleString()} ({v.placas})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Plan de Tarifa *</label>
                    <select
                      value={form.tipoTarifa}
                      onChange={(e) => setForm({ ...form, tipoTarifa: e.target.value as '12H' | '24H' })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    >
                      <option value="12H">12 Horas — ${quotePreview.tarifa12.toLocaleString()} MXN</option>
                      <option value="24H">24 Horas — ${quotePreview.tarifa24.toLocaleString()} MXN/día</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Horas Extra (+${quotePreview.tarifaHoraEx.toLocaleString()} MXN/h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={form.horasExtra}
                      onChange={(e) => setForm({ ...form, horasExtra: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-electric-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Fecha de Entrega *</label>
                    <input
                      type="date"
                      required
                      value={form.fechaInicio}
                      onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {form.tipoTarifa === '12H' ? 'Fecha de Devolución (Automática 12h)' : 'Fecha de Devolución *'}
                    </label>
                    {form.tipoTarifa === '12H' ? (
                      <input
                        type="date"
                        value={form.fechaInicio}
                        readOnly
                        tabIndex={-1}
                        className="w-full bg-slate-900/90 border border-blue-500/35 rounded-xl px-3.5 py-2.5 text-blue-200 cursor-not-allowed [color-scheme:dark]"
                      />
                    ) : (
                      <input
                        type="date"
                        required
                        min={form.fechaInicio}
                        value={form.fechaFin}
                        onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
                        className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Hora de Entrega *</label>
                    <input
                      type="time"
                      required
                      value={form.horaSalida}
                      onChange={(e) => setForm({ ...form, horaSalida: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {form.tipoTarifa === '12H' ? 'Hora de Devolución (Auto)' : 'Hora de Devolución *'}
                    </label>
                    {form.tipoTarifa === '12H' ? (
                      <input
                        type="time"
                        value={addHoursHHMM(form.horaSalida, 12 + Math.max(0, Number(form.horasExtra) || 0))}
                        readOnly
                        tabIndex={-1}
                        className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-600 cursor-not-allowed"
                      />
                    ) : (
                      <input
                        type="time"
                        required
                        value={form.horaRegreso}
                        onChange={(e) => setForm({ ...form, horaRegreso: e.target.value })}
                        className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Lugar de Entrega</label>
                    <input
                      type="text"
                      value={form.lugarRecogida}
                      onChange={(e) => setForm({ ...form, lugarRecogida: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Entregado por</label>
                    <input
                      type="text"
                      value={form.entregadoPor}
                      onChange={(e) => setForm({ ...form, entregadoPor: e.target.value })}
                      placeholder="Nombre de quien entrega el vehículo"
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Estado Inicial del Contrato</label>
                    <select
                      value={form.estadoInicial}
                      onChange={(e) => setForm({ ...form, estadoInicial: e.target.value as ReservationStatus })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    >
                      <option value="CONFIRMADA">Confirmada (Apartar unidad)</option>
                      <option value="EN_CURSO">En Curso (Entrega inmediata Check-in)</option>
                      <option value="PENDIENTE">Pendiente de aprobación</option>
                    </select>
                  </div>
                </div>

                {/* Servicios y Coberturas Extras */}
                <div className="p-4 rounded-2xl bg-navy-950 border border-white/10 space-y-3">
                  <p className="text-xs font-bold text-white">Servicios y coberturas opcionales</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.seguroPremium}
                        onChange={(e) => setForm({ ...form, seguroPremium: e.target.checked })}
                        className="accent-blue-600"
                      />
                      <span>Seguro Cobertura Total (+$250/día)</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.gps}
                        onChange={(e) => setForm({ ...form, gps: e.target.checked })}
                        className="accent-blue-600"
                      />
                      <span>GPS Satelital (+$80/día)</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.kilometrajeIlimitado}
                        onChange={(e) => setForm({ ...form, kilometrajeIlimitado: e.target.checked })}
                        className="accent-blue-600"
                      />
                      <span>Km Ilimitado (+$300/día)</span>
                    </label>
                  </div>
                </div>

                {/* Resumen de cotización */}
                <div className="p-4 rounded-2xl bg-electric/10 border border-electric/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-slate-300">
                      Duración:{' '}
                      <strong className="text-white">
                        {quotePreview.is12H
                          ? `12 horas ($${quotePreview.tarifa12.toLocaleString()})`
                          : `${quotePreview.days} día(s) × $${quotePreview.tarifa24.toLocaleString()}`}
                        {form.horasExtra > 0 ? ` + ${form.horasExtra}h extra` : ''}
                      </strong>{' '}
                      • Garantía:{' '}
                      <strong className="text-white">{formatMoney(quotePreview.deposito)}</strong>
                    </p>
                    <p className="text-[11px] text-amber-400 font-mono font-bold mt-0.5">
                      Sumará automáticamente +{quotePreview.pts} puntos al cliente
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-slate-400">Total del Contrato</p>
                    <p className="text-xl font-extrabold text-white font-mono">
                      {formatMoney(quotePreview.total)}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white font-semibold shadow-glow disabled:opacity-50"
                  >
                    {isSaving ? 'Registrando...' : 'Generar Contrato'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      <ContractPrintModal
        reservation={printTarget}
        defaultDeliveredBy={defaultDeliveredBy}
        onClose={() => setPrintTarget(null)}
      />
    </div>
  );
};
