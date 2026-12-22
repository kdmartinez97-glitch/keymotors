import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Users,
  UserCheck,
  UserX,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Award,
  DollarSign,
  RefreshCw,
  X,
  AlertTriangle,
  FileText,
  Download,
  Plus,
  Edit3,
  ShieldCheck,
  LogIn,
  Eye,
  TrendingUp,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { buildGroupedPdfRows, generateCorporatePdfReport } from '../../utils/corporatePdfReport';
import { useAuthStore } from '../../store/useAuthStore';

interface ClientReservation {
  id: number;
  codigoReservacion: string;
  fechaInicio: string;
  fechaFin: string;
  numDias?: number;
  total: number;
  estado: string;
  puntosGanados?: number;
  vehiculoNombre?: string;
  vehiculoPlacas?: string;
}

export interface RegisteredClient {
  id: number;
  usuarioId: number;
  nombre: string;
  apellidos: string;
  email: string;
  status: 'ACTIVO' | 'INACTIVO';
  telefono: string;
  direccion: string;
  ciudad: string;
  documentoIdentidad: string;
  licenciaConducir: string;
  puntosFidelidad: number;
  fechaRegistro: string;
  totalReservaciones: number;
  rentasEfectivas?: number;
  diasRentados?: number;
  totalGastado: number;
  reservaciones: ClientReservation[];
}

interface ClientFormState {
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  password: string;
  ciudad: string;
  direccion: string;
  documentoIdentidad: string;
  licenciaConducir: string;
}

const EMPTY_FORM: ClientFormState = {
  nombre: '',
  apellidos: '',
  email: '',
  telefono: '',
  password: '',
  ciudad: '',
  direccion: '',
  documentoIdentidad: '',
  licenciaConducir: '',
};

const RESERVATION_BADGES: Record<string, string> = {
  PENDIENTE: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  EN_REVISION: 'bg-blue-500/10 text-blue-300 border-blue-500/25',
  CONFIRMADA: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  PREPARACION: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
  EN_CURSO: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
  FINALIZADA: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
  CANCELADA: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
};

const AVATAR_TONES = [
  'from-blue-600/80 to-indigo-700/80 text-blue-100 border-blue-400/30',
  'from-cyan-600/80 to-blue-700/80 text-cyan-100 border-cyan-400/30',
  'from-emerald-600/80 to-teal-700/80 text-emerald-100 border-emerald-400/30',
  'from-amber-600/80 to-orange-700/80 text-amber-100 border-amber-400/30',
  'from-violet-600/80 to-purple-700/80 text-violet-100 border-violet-400/30',
];

const formatDate = (value: string) => {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatMoney = (value: number) =>
  `$${(value || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MXN`;

const calcPoints = (total: number, estado?: string) =>
  estado === 'CANCELADA' ? 0 : Math.max(0, Math.floor((total || 0) / 10));

const initials = (c: Pick<RegisteredClient, 'nombre' | 'apellidos'>) =>
  `${(c.nombre || '?').charAt(0)}${(c.apellidos || '').charAt(0)}`.toUpperCase();

const formatClientCode = (id: number) => `KM-${String(id).padStart(4, '0')}`;

export const AdminClientsSection: React.FC = () => {
  const { user, login } = useAuthStore();
  const [clients, setClients] = useState<RegisteredClient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasLoadedRef = useRef(false);

  // Filtros y ordenamiento por uso/puntos
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVO' | 'INACTIVO'>('TODOS');
  const [sortBy, setSortBy] = useState<'puntos' | 'rentas' | 'recientes'>('puntos');

  // Detalle y edición
  const [selected, setSelected] = useState<RegisteredClient | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<RegisteredClient | null>(null);
  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  // Reconexión rápida de sesión
  const [reauthEmail, setReauthEmail] = useState(user?.email || 'admin@keymotors.mx');
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthLoading, setReauthLoading] = useState(false);

  const loadClients = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);
    setIsAuthError(false);
    try {
      const res: any = await api.get('/clientes');
      if (res?.success && Array.isArray(res.data)) {
        hasLoadedRef.current = true;
        setClients(res.data);
        setLastUpdated(new Date());
      } else {
        setError('No fue posible obtener el padrón de clientes desde el servidor.');
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      const tokenIssue = /token|sesión|acceso|autorizado|expirado|inválido/i.test(msg);
      setIsAuthError(tokenIssue);
      setError(
        tokenIssue
          ? 'Tu sesión actual se inició en modo local antes de encender el servidor. Confirma tu contraseña de administrador para sincronizar con la base de datos real.'
          : 'No se pudo conectar con la API de KEYMOTORS. Verifica que el servidor backend (puerto 5000) esté activo.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const handleQuickReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reauthEmail || !reauthPassword) return;
    setReauthLoading(true);
    const res = await login(reauthEmail, reauthPassword);
    setReauthLoading(false);
    if (res.success) {
      setReauthPassword('');
      await loadClients();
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

  // Ranking global por puntos acumulados en rentas (para mostrar #1, #2, #3 a quienes más usan el servicio)
  const rankMap = useMemo(() => {
    const map = new Map<number, number>();
    const activeRenters = [...clients]
      .filter((c) => (c.puntosFidelidad || 0) > 0)
      .sort((a, b) => (b.puntosFidelidad || 0) - (a.puntosFidelidad || 0));
    activeRenters.forEach((c, idx) => map.set(c.id, idx + 1));
    return map;
  }, [clients]);

  const maxPoints = useMemo(() => {
    return clients.reduce((max, c) => Math.max(max, c.puntosFidelidad || 0), 0);
  }, [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = clients.filter((c) => {
      if (statusFilter !== 'TODOS' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [
        `${c.nombre} ${c.apellidos}`,
        formatClientCode(c.id),
        c.email,
        c.telefono,
        c.ciudad,
        c.documentoIdentidad,
        c.licenciaConducir,
      ]
        .filter(Boolean)
        .some((val) => val.toLowerCase().includes(q));
    });

    return matches.sort((a, b) => {
      const rentasA = a.rentasEfectivas ?? a.reservaciones.filter((r) => r.estado !== 'CANCELADA').length;
      const rentasB = b.rentasEfectivas ?? b.reservaciones.filter((r) => r.estado !== 'CANCELADA').length;

      if (sortBy === 'puntos') {
        if ((b.puntosFidelidad || 0) !== (a.puntosFidelidad || 0)) {
          return (b.puntosFidelidad || 0) - (a.puntosFidelidad || 0);
        }
        if (rentasB !== rentasA) return rentasB - rentasA;
      } else if (sortBy === 'rentas') {
        if (rentasB !== rentasA) return rentasB - rentasA;
        if ((b.puntosFidelidad || 0) !== (a.puntosFidelidad || 0)) {
          return (b.puntosFidelidad || 0) - (a.puntosFidelidad || 0);
        }
      }
      return new Date(b.fechaRegistro).getTime() - new Date(a.fechaRegistro).getTime();
    });
  }, [clients, search, statusFilter, sortBy]);

  const stats = useMemo(() => {
    const activos = clients.filter((c) => c.status === 'ACTIVO').length;
    const inactivos = clients.filter((c) => c.status === 'INACTIVO').length;
    const puntosTotales = clients.reduce((acc, c) => acc + (c.puntosFidelidad || 0), 0);
    const facturacionTotal = clients.reduce((acc, c) => acc + (c.totalGastado || 0), 0);
    const totalRentas = clients.reduce(
      (acc, c) => acc + (c.rentasEfectivas ?? c.reservaciones.filter((r) => r.estado !== 'CANCELADA').length),
      0
    );

    const topClient =
      [...clients].sort((a, b) => (b.puntosFidelidad || 0) - (a.puntosFidelidad || 0))[0] || null;

    return {
      total: clients.length,
      activos,
      inactivos,
      puntosTotales,
      facturacionTotal,
      totalRentas,
      topClient: topClient && (topClient.puntosFidelidad || 0) > 0 ? topClient : null,
    };
  }, [clients]);

  const openCreateModal = () => {
    setEditingClient(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  };

  const openEditModal = (client: RegisteredClient) => {
    setEditingClient(client);
    setForm({
      nombre: client.nombre || '',
      apellidos: client.apellidos || '',
      email: client.email || '',
      telefono: client.telefono || '',
      password: '',
      ciudad: client.ciudad || '',
      direccion: client.direccion || '',
      documentoIdentidad: client.documentoIdentidad || '',
      licenciaConducir: client.licenciaConducir || '',
    });
    setEditorOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingClient) {
        const res: any = await api.put(`/clientes/${editingClient.id}`, {
          nombre: form.nombre,
          apellidos: form.apellidos,
          telefono: form.telefono,
          ciudad: form.ciudad,
          direccion: form.direccion,
          documentoIdentidad: form.documentoIdentidad,
          licenciaConducir: form.licenciaConducir,
        });
        if (res?.success) {
          await loadClients();
          setSelected((prev) =>
            prev && prev.id === editingClient.id
              ? {
                  ...prev,
                  nombre: form.nombre.trim(),
                  apellidos: form.apellidos.trim(),
                  telefono: form.telefono.trim(),
                  ciudad: form.ciudad.trim(),
                  direccion: form.direccion.trim(),
                  documentoIdentidad: form.documentoIdentidad.trim(),
                  licenciaConducir: form.licenciaConducir.trim(),
                }
              : prev
          );
          setEditorOpen(false);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Expediente actualizado',
            showConfirmButton: false,
            timer: 2200,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      } else {
        const res: any = await api.post('/clientes', form);
        if (res?.success) {
          await loadClients();
          setEditorOpen(false);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Cliente registrado en base de datos',
            showConfirmButton: false,
            timer: 2400,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: err?.message || 'Revisa los datos e intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (client: RegisteredClient) => {
    const nextStatus = client.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const confirm = await Swal.fire({
      icon: 'question',
      title: nextStatus === 'INACTIVO' ? 'Suspender acceso del cliente' : 'Reactivar cuenta de cliente',
      text: `¿Confirmas cambiar el estado de ${client.nombre} ${client.apellidos} a ${nextStatus}?`,
      showCancelButton: true,
      confirmButtonText: nextStatus === 'INACTIVO' ? 'Suspender cuenta' : 'Reactivar cuenta',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: nextStatus === 'INACTIVO' ? '#E11D48' : '#2563EB',
      background: '#FFFFFF',
      color: '#0F172A',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res: any = await api.patch(`/clientes/${client.id}/estado`, { status: nextStatus });
      if (res?.success) {
        setClients((prev) => prev.map((c) => (c.id === client.id ? { ...c, status: nextStatus } : c)));
        setSelected((prev) => (prev && prev.id === client.id ? { ...prev, status: nextStatus } : prev));
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `Cuenta ${nextStatus === 'ACTIVO' ? 'reactivada' : 'suspendida'}`,
          showConfirmButton: false,
          timer: 2000,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: err?.message || 'Intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleExportPDF = async () => {
    const facturadoTotal = filtered.reduce((acc, c) => acc + (c.totalGastado || 0), 0);
    const puntosTotal = filtered.reduce((acc, c) => acc + (c.puntosFidelidad || 0), 0);
    const activosCount = filtered.filter((c) => c.status === 'ACTIVO').length;

    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'CLI',
      title: 'Padrón Oficial de Clientes y Puntos',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Directorio de clientes verificados, licencias, rentas efectivas y programa de puntos.`,
      kpis: [
        { label: 'Clientes en Padrón', value: String(filtered.length), hint: 'Registros filtrados', tone: 'navy' },
        { label: 'Cuentas Activas', value: String(activosCount), hint: 'Estatus activo', tone: 'emerald' },
        { label: 'Puntos Acumulados', value: `${puntosTotal.toLocaleString('es-MX')} pts`, hint: '+1 pt / $10 MXN', tone: 'amber' },
        { label: 'Facturación Total', value: formatMoney(facturadoTotal), hint: 'Suma acumulada', tone: 'blue' },
      ],
      sections: [
        {
          title: 'Listado General de Clientes por Estatus (Ordenado por Puntos y Facturación)',
          tone: 'income',
          incomeColumns: [7],
          head: ['Código', 'Cliente', 'Correo', 'Teléfono', 'Licencia', 'Rentas', 'Puntos', 'Facturado', 'Estado'],
          body: buildGroupedPdfRows({
            items: [...filtered].sort((a, b) => {
              const pDiff = (b.puntosFidelidad || 0) - (a.puntosFidelidad || 0);
              if (pDiff !== 0) return pDiff;
              return (b.totalGastado || 0) - (a.totalGastado || 0);
            }),
            totalColumns: 9,
            amountColumnIndex: 7,
            tone: 'income',
            getGroupKey: (c) => c.status || 'ACTIVO',
            getGroupTitle: (c) => (c.status === 'ACTIVO' ? 'Clientes Activos' : 'Cuentas Inactivas'),
            getGroupOrder: (c) => (c.status === 'ACTIVO' ? 1 : 2),
            getAmount: (c) => c.totalGastado || 0,
            itemSingular: 'cliente',
            itemPlural: 'clientes',
            formatMoney,
            extraSubtotalCells: (items) => ({
              5: String(
                items.reduce(
                  (s, c) => s + (c.rentasEfectivas ?? c.reservaciones.filter((r) => r.estado !== 'CANCELADA').length),
                  0
                )
              ),
              6: `${items.reduce((s, c) => s + (c.puntosFidelidad || 0), 0).toLocaleString('es-MX')} pts`,
            }),
            mapRow: (c) => {
              const rentasOk = c.rentasEfectivas ?? c.reservaciones.filter((r) => r.estado !== 'CANCELADA').length;
              return [
                formatClientCode(c.id),
                `${c.nombre} ${c.apellidos}`,
                c.email,
                c.telefono || '—',
                c.licenciaConducir || 'Pendiente',
                String(rentasOk),
                `${(c.puntosFidelidad || 0).toLocaleString('es-MX')} pts`,
                `+${formatMoney(c.totalGastado || 0)}`,
                c.status,
              ];
            },
          }),
          foot: filtered.length > 0
            ? [
                'TOTALES',
                `${filtered.length} cliente(s)`,
                '',
                '',
                '',
                String(
                  filtered.reduce(
                    (s, c) => s + (c.rentasEfectivas ?? c.reservaciones.filter((r) => r.estado !== 'CANCELADA').length),
                    0
                  )
                ),
                `${puntosTotal.toLocaleString('es-MX')} pts`,
                `+${formatMoney(facturadoTotal)}`,
                '',
              ]
            : undefined,
          columnStyles: {
            5: { halign: 'center' },
            6: { halign: 'right' },
            7: { halign: 'right', fontStyle: 'bold' },
            8: { halign: 'center' },
          },
          emptyMessage: 'No hay clientes registrados para mostrar en este corte.',
        },
      ],
      filename: `KEYMOTORS_Clientes_${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado Ejecutivo */}
      <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">Clientes Registrados</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Puntos automáticos por renta (+1 pt / $10 MXN)
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Padrón real de clientes con acumulación automática de puntos en cada renta efectiva, ordenando primero a quienes más utilizan el servicio.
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
            onClick={loadClients}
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
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-electric hover:bg-electric-glow text-white font-semibold text-xs rounded-xl flex items-center gap-2 shadow-glow transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Cliente</span>
          </button>
        </div>
      </div>

      {/* KPIs Ejecutivos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Clientes Registrados</p>
            <p className="text-2xl font-extrabold text-white font-mono">{isLoading ? '—' : stats.total}</p>
            <p className="text-[11px] text-slate-400">
              <span className="text-emerald-400 font-semibold">{stats.activos} activos</span>
              {stats.inactivos > 0 ? ` • ${stats.inactivos} suspendidos` : ' • 0 suspendidos'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-slate-400 font-medium">Cliente con Mayor Uso</p>
            <p className="text-base font-extrabold text-white truncate">
              {isLoading
                ? '—'
                : stats.topClient
                ? `${stats.topClient.nombre} ${stats.topClient.apellidos}`
                : 'Sin rentas registradas aún'}
            </p>
            <p className="text-[11px] text-amber-400 font-mono font-semibold">
              {stats.topClient
                ? `${stats.topClient.puntosFidelidad.toLocaleString('es-MX')} pts acumulados`
                : 'Suma puntos al registrar su 1ª renta'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Puntos Totales por Rentas</p>
            <p className="text-2xl font-extrabold text-cyan-400 font-mono">
              {isLoading ? '—' : `${stats.puntosTotales.toLocaleString('es-MX')} pts`}
            </p>
            <p className="text-[11px] text-slate-400">{stats.totalRentas} rentas efectivas acumuladas</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Facturación de Clientes</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">
              {isLoading ? '—' : formatMoney(stats.facturacionTotal)}
            </p>
            <p className="text-[11px] text-slate-400">Ingresos efectivos sin cancelaciones</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda, Estado y Ordenamiento por Uso */}
      <div className="glass-panel p-4 rounded-2xl border border-white/10 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, código KM, correo, teléfono, ciudad, INE o licencia..."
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

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center p-1 bg-navy-950 border border-white/10 rounded-xl text-xs font-semibold">
            {(
              [
                { id: 'TODOS', label: `Todos (${stats.total})` },
                { id: 'ACTIVO', label: `Activos (${stats.activos})` },
                { id: 'INACTIVO', label: `Inactivos (${stats.inactivos})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-electric text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'puntos' | 'rentas' | 'recientes')}
            className="bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-electric-400"
          >
            <option value="puntos">Ordenar: Más puntos acumulados</option>
            <option value="rentas">Ordenar: Más rentas realizadas</option>
            <option value="recientes">Ordenar: Registro más reciente</option>
          </select>
        </div>
      </div>

      {/* Tabla Principal */}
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
              <form onSubmit={handleQuickReauth} className="bg-navy-950 border border-white/10 rounded-2xl p-4 space-y-3 text-left">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 font-semibold">Correo de Administrador</label>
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
                  <span>{reauthLoading ? 'Autenticando...' : 'Conectar sesión y cargar clientes reales'}</span>
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={loadClients}
                className="px-5 py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reintentar conexión</span>
              </button>
            )}
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-white/5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-white/10" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-44 bg-white/10 rounded" />
                    <div className="h-2.5 w-28 bg-white/5 rounded" />
                  </div>
                </div>
                <div className="h-3 w-36 bg-white/5 rounded hidden md:block" />
                <div className="h-6 w-20 bg-white/10 rounded-full" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-500">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-white font-bold text-base">
              {clients.length === 0
                ? 'Aún no hay clientes registrados en la base de datos'
                : 'Ningún cliente coincide con los filtros actuales'}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {clients.length === 0
                ? 'Cuando un usuario cree su cuenta desde el portal público o lo registres manualmente aquí, aparecerá de inmediato.'
                : 'Prueba limpiando el término de búsqueda o cambiando el filtro de estado.'}
            </p>
            {clients.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-2 px-4 py-2.5 bg-electric hover:bg-electric-glow text-white font-semibold text-xs rounded-xl inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar primer cliente</span>
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-5 bg-slate-100/80 space-y-4">
            {filtered.map((c) => {
              const avatarTone = AVATAR_TONES[c.id % AVATAR_TONES.length];
              const rank = rankMap.get(c.id);
              const rentasOk =
                c.rentasEfectivas ?? c.reservaciones.filter((r) => r.estado !== 'CANCELADA').length;
              const diasOk =
                c.diasRentados ??
                c.reservaciones
                  .filter((r) => r.estado !== 'CANCELADA')
                  .reduce((acc, r) => acc + (r.numDias || 1), 0);
              const progressPct = maxPoints > 0 ? Math.round(((c.puntosFidelidad || 0) / maxPoints) * 100) : 0;
              const accentBorder =
                c.status !== 'ACTIVO'
                  ? 'border-l-rose-500'
                  : rank === 1
                    ? 'border-l-amber-500'
                    : 'border-l-blue-600';

              return (
                <div
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className={`rounded-2xl bg-white border border-slate-200 border-l-4 ${accentBorder} shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group overflow-hidden`}
                >
                  {/* Fila superior: Banda formal con Avatar, Nombre, Estado y Gestión */}
                  <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`w-10 h-10 rounded-full bg-gradient-to-br border flex items-center justify-center font-bold text-xs ${avatarTone}`}
                        >
                          {initials(c)}
                        </div>
                        {rank && rank <= 3 && (
                          <span
                            className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold border ${
                              rank === 1
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : rank === 2
                                ? 'bg-slate-200 text-slate-900 border-white'
                                : 'bg-amber-700 text-amber-100 border-amber-500'
                            }`}
                            title={`Top #${rank} en uso del servicio`}
                          >
                            #{rank}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors text-sm">
                            {c.nombre} {c.apellidos}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              c.status === 'ACTIVO'
                                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                                : 'bg-rose-500/10 text-rose-700 border-rose-500/25'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                c.status === 'ACTIVO' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {c.status === 'ACTIVO' ? 'Activo' : 'Suspendido'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-mono">{formatClientCode(c.id)}</span>
                          {c.ciudad && (
                            <>
                              <span>•</span>
                              <span>{c.ciudad}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        title="Ver expediente completo"
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>Expediente</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title="Editar datos del cliente"
                        className="p-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 hover:text-slate-900 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c)}
                        title={c.status === 'ACTIVO' ? 'Suspender cuenta' : 'Reactivar cuenta'}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          c.status === 'ACTIVO'
                            ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/25 text-rose-700'
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/25 text-emerald-700'
                        }`}
                      >
                        {c.status === 'ACTIVO' ? (
                          <UserX className="w-3.5 h-3.5" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cuadrícula de 4 columnas con divisores verticales */}
                  <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-0 xl:divide-x xl:divide-slate-200/70 text-xs">
                    {/* Contacto */}
                    <div className="space-y-1 min-w-0 xl:pr-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Contacto
                      </p>
                      <p className="text-slate-800 flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{c.email}</span>
                      </p>
                      <p className="text-slate-500 flex items-center gap-1.5 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{c.telefono || 'Sin teléfono'}</span>
                      </p>
                    </div>

                    {/* Documentación */}
                    <div className="space-y-1 min-w-0 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Documentación
                      </p>
                      {c.licenciaConducir ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Licencia registrada
                          </span>
                          <p className="font-mono text-[11px] text-slate-600 mt-0.5">{c.licenciaConducir}</p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/10 text-amber-700 border border-amber-500/25">
                          Pendiente de captura
                        </span>
                      )}
                      <p className="text-[10px] text-slate-500">Alta: {formatDate(c.fechaRegistro)}</p>
                    </div>

                    {/* Rentas y Puntos */}
                    <div className="space-y-1.5 min-w-0 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Rentas y Puntos
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">
                          {rentasOk} {rentasOk === 1 ? 'renta' : 'rentas'}
                          {rentasOk > 0 ? ` (${diasOk} días)` : ''}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-mono font-extrabold text-amber-700 text-xs">
                            <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            {(c.puntosFidelidad || 0).toLocaleString('es-MX')} pts
                          </span>
                          {rank === 1 && (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded">
                              Mayor uso
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all"
                          style={{ width: `${c.puntosFidelidad > 0 ? Math.max(8, progressPct) : 0}%` }}
                        />
                      </div>
                    </div>

                    {/* Total Facturado */}
                    <div className="space-y-0.5 xl:pl-4 xl:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Facturado
                      </p>
                      <p className="font-mono font-extrabold text-slate-900 text-base">
                        {formatMoney(c.totalGastado)}
                      </p>
                      <p className="text-[10px] text-slate-500">Importe acumulado</p>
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
              <strong className="text-white">{clients.length}</strong> clientes registrados
            </span>
            <span className="font-mono text-slate-400">
              Puntos en vista:{' '}
              <strong className="text-amber-400">
                {filtered.reduce((acc, item) => acc + (item.puntosFidelidad || 0), 0).toLocaleString('es-MX')} pts
              </strong>
              {' • '}Facturado:{' '}
              <strong className="text-emerald-400">
                {formatMoney(filtered.reduce((acc, item) => acc + (item.totalGastado || 0), 0))}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Modal de Expediente Detallado */}
      {selected &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => setSelected(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] bg-navy-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Cabecera del expediente */}
            <div className="px-6 py-4 bg-navy-950/90 border-b border-white/10 flex items-start justify-between gap-4 shrink-0">
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br border flex items-center justify-center font-extrabold text-base ${
                    AVATAR_TONES[selected.id % AVATAR_TONES.length]
                  }`}
                >
                  {initials(selected)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-white">
                      {selected.nombre} {selected.apellidos}
                    </h3>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                      {formatClientCode(selected.id)}
                    </span>
                    {rankMap.get(selected.id) && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Ranking #{rankMap.get(selected.id)} en uso
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Registrado el {formatDate(selected.fechaRegistro)} • Usuario #{selected.usuarioId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Cerrar expediente"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuerpo */}
            <div className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto space-y-5 text-xs">
              {/* Resumen numérico del cliente */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Puntos Acumulados</p>
                  <p className="text-lg font-extrabold text-amber-400 font-mono mt-0.5">
                    {(selected.puntosFidelidad || 0).toLocaleString('es-MX')} pts
                  </p>
                  <p className="text-[10px] text-slate-500">+1 pt por cada $10 MXN</p>
                </div>
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Rentas Efectivas</p>
                  <p className="text-lg font-extrabold text-white font-mono mt-0.5">
                    {selected.rentasEfectivas ??
                      selected.reservaciones.filter((r) => r.estado !== 'CANCELADA').length}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {selected.totalReservaciones} contratos registrados
                  </p>
                </div>
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Total Facturado</p>
                  <p className="text-lg font-extrabold text-emerald-400 font-mono mt-0.5">
                    {formatMoney(selected.totalGastado)}
                  </p>
                  <p className="text-[10px] text-slate-500">Sin cancelaciones</p>
                </div>
              </div>

              {/* Ficha de datos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Correo electrónico', value: selected.email, icon: Mail },
                  { label: 'Teléfono móvil', value: selected.telefono, icon: Phone },
                  { label: 'Ciudad / Estado', value: selected.ciudad, icon: MapPin },
                  { label: 'Domicilio registrado', value: selected.direccion, icon: MapPin },
                  { label: 'Identificación oficial (INE / Pasaporte)', value: selected.documentoIdentidad, icon: CreditCard },
                  { label: 'Licencia de conducir vigente', value: selected.licenciaConducir, icon: ShieldCheck },
                ].map((field) => {
                  const Icon = field.icon;
                  return (
                    <div key={field.label} className="bg-navy-950/80 border border-white/10 rounded-2xl p-3.5 flex items-start gap-3">
                      <Icon className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{field.label}</p>
                        <p className="text-slate-100 mt-0.5 break-words font-medium">{field.value || 'No registrado'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Historial de Reservaciones y Puntos Sumados */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-400" />
                    Historial de Rentas y Puntos Sumados ({selected.reservaciones.length})
                  </p>
                </div>

                {selected.reservaciones.length === 0 ? (
                  <div className="py-7 px-4 text-center text-slate-400 bg-navy-950/50 border border-dashed border-white/10 rounded-2xl">
                    Este cliente aún no registra rentas. Sus puntos comenzarán a sumarse automáticamente en cuanto realice su primera reservación.
                  </div>
                ) : (
                  <div className="border border-white/10 rounded-2xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-navy-950 text-slate-400 text-[10px] uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5">Folio</th>
                          <th className="px-4 py-2.5">Vehículo</th>
                          <th className="px-4 py-2.5">Periodo</th>
                          <th className="px-4 py-2.5 text-right">Importe</th>
                          <th className="px-4 py-2.5 text-right">Puntos</th>
                          <th className="px-4 py-2.5 text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 bg-navy-950/40">
                        {selected.reservaciones.map((r) => {
                          const pts = r.puntosGanados ?? calcPoints(r.total, r.estado);
                          return (
                            <tr key={r.id}>
                              <td className="px-4 py-2.5 font-mono font-semibold text-blue-300">{r.codigoReservacion}</td>
                              <td className="px-4 py-2.5 text-slate-200">
                                {r.vehiculoNombre || 'Unidad KEYMOTORS'}
                                {r.vehiculoPlacas && (
                                  <span className="block text-[10px] font-mono text-slate-500">{r.vehiculoPlacas}</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-slate-300 whitespace-nowrap">
                                {formatDate(r.fechaInicio)} → {formatDate(r.fechaFin)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-semibold text-white">
                                {formatMoney(r.total)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold">
                                {pts > 0 ? (
                                  <span className="text-amber-400">+{pts.toLocaleString('es-MX')} pts</span>
                                ) : (
                                  <span className="text-slate-500">0 pts</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    RESERVATION_BADGES[r.estado] || 'bg-white/10 text-slate-300 border-white/10'
                                  }`}
                                >
                                  {r.estado.replace('_', ' ')}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Acciones del Expediente */}
            <div className="px-6 py-4 bg-navy-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  selected.status === 'ACTIVO'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                }`}
              >
                Cuenta {selected.status === 'ACTIVO' ? 'Activa' : 'Suspendida'}
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openEditModal(selected)}
                  className="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-white/10 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar expediente</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(selected)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    selected.status === 'ACTIVO'
                      ? 'bg-rose-600/15 hover:bg-rose-600/25 text-rose-300 border border-rose-500/30'
                      : 'bg-electric hover:bg-electric-glow text-white'
                  }`}
                >
                  {selected.status === 'ACTIVO' ? 'Suspender cuenta' : 'Reactivar cuenta'}
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* Modal Crear / Editar Cliente */}
      {editorOpen &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => !isSaving && setEditorOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] bg-navy-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="px-6 py-4 bg-navy-950 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  {editingClient ? 'Editar Expediente de Cliente' : 'Registrar Nuevo Cliente'}
                </h3>
                <p className="text-xs text-slate-400">
                  {editingClient
                    ? `Actualizando registro ${formatClientCode(editingClient.id)} en la base de datos central.`
                    : 'Inicia con 0 puntos y acumulará automáticamente +1 punto por cada $10 MXN rentados.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="p-6 flex-1 min-h-0 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombre(s) *</label>
                  <input
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. Sofía"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    value={form.apellidos}
                    onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                    placeholder="Ej. Castellanos Vega"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Correo electrónico *</label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingClient)}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="cliente@correo.com"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Teléfono *</label>
                  <input
                    type="text"
                    required
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="+52 55 1234 5678"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                {!editingClient && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">
                      Contraseña inicial (opcional — por defecto <span className="font-mono text-blue-300">Cliente123!</span>)
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Mínimo 6 caracteres o dejar vacío para usar Cliente123!"
                      className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={form.ciudad}
                    onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                    placeholder="Ej. Ciudad de México"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Dirección</label>
                  <input
                    type="text"
                    value={form.direccion}
                    onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                    placeholder="Calle, número y colonia"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Identificación Oficial (INE / Pasaporte)</label>
                  <input
                    type="text"
                    value={form.documentoIdentidad}
                    onChange={(e) => setForm({ ...form, documentoIdentidad: e.target.value })}
                    placeholder="Ej. INE-948271625"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Licencia de Conducir</label>
                  <input
                    type="text"
                    value={form.licenciaConducir}
                    onChange={(e) => setForm({ ...form, licenciaConducir: e.target.value })}
                    placeholder="Ej. CDMX-A-482910"
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-electric-400"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-[11px] text-slate-300 flex items-center gap-2.5">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Los puntos de uso se suman de forma automática con cada renta activa o completada (<strong>+1 punto por cada $10 MXN</strong>).
                </span>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white font-semibold shadow-glow disabled:opacity-50"
                >
                  {isSaving ? 'Guardando...' : editingClient ? 'Guardar cambios' : 'Crear cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
