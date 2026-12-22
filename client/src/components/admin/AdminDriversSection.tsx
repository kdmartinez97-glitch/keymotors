import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  UserCheck,
  Users,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  RefreshCw,
  Download,
  Plus,
  Edit3,
  Trash2,
  Eye,
  X,
  AlertTriangle,
  Award,
  Clock,
  FileText,
  LayoutGrid,
  List,
  Lock,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { Driver, DriverStatus } from '../../types';
import { buildGroupedPdfRows, generateCorporatePdfReport } from '../../utils/corporatePdfReport';

const FORM_INPUT_CLS =
  'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs sm:text-[13px] placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all';

interface DriverAssignment {
  id: number;
  codigoReservacion: string;
  fechaInicio: string;
  fechaFin: string;
  numDias: number;
  costoChofer: number;
  total: number;
  estado: string;
  clienteNombre: string;
  vehiculoNombre: string;
  vehiculoPlacas: string;
}

export interface RegisteredDriver extends Driver {
  asignacionesRegistradas?: number;
  ingresosChofer?: number;
  comisionEstimada?: number;
  reservaciones?: DriverAssignment[];
}

interface DriverFormState {
  nombre: string;
  apellidos: string;
  telefono: string;
  email: string;
  numeroLicencia: string;
  tipoLicencia: string;
  vigenciaLicencia: string;
  fechaContratacion: string;
  estado: DriverStatus;
  tarifaPorDia: number;
  comisionPorcentaje: number;
  totalServicios: number;
  observaciones: string;
}

interface AdminDriversSectionProps {
  onDriversChange?: (drivers: Driver[]) => void;
}

const getDefaultForm = (): DriverFormState => ({
  nombre: '',
  apellidos: '',
  telefono: '',
  email: '',
  numeroLicencia: '',
  tipoLicencia: 'Tipo E (Servicio de Transporte Ejecutivo)',
  vigenciaLicencia: '2028-12-31',
  fechaContratacion: new Date().toISOString().split('T')[0],
  estado: 'DISPONIBLE',
  tarifaPorDia: 650,
  comisionPorcentaje: 15,
  totalServicios: 0,
  observaciones: '',
});

const STATUS_META: Record<
  DriverStatus,
  { label: string; badge: string; dot: string }
> = {
  DISPONIBLE: {
    label: 'Disponible',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  ASIGNADO: {
    label: 'En Servicio',
    badge: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
    dot: 'bg-blue-400',
  },
  DESCANSO: {
    label: 'En Descanso',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  INACTIVO: {
    label: 'Inactivo',
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    dot: 'bg-rose-400',
  },
};

const AVATAR_TONES = [
  'from-blue-600/80 to-indigo-700/80 text-blue-100 border-blue-400/30',
  'from-emerald-600/80 to-teal-700/80 text-emerald-100 border-emerald-400/30',
  'from-cyan-600/80 to-blue-700/80 text-cyan-100 border-cyan-400/30',
  'from-violet-600/80 to-purple-700/80 text-violet-100 border-violet-400/30',
  'from-amber-600/80 to-orange-700/80 text-amber-100 border-amber-400/30',
];

const formatDate = (value?: string) => {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatMoney = (value: number) =>
  `$${(value || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MXN`;

const initials = (d: Pick<RegisteredDriver, 'nombre' | 'apellidos'>) =>
  `${(d.nombre || '?').charAt(0)}${(d.apellidos || '').charAt(0)}`.toUpperCase();

const formatDriverCode = (id: number) => `CH-${String(id).padStart(4, '0')}`;

const getLicenseValidity = (vigencia: string): { status: 'ok' | 'soon' | 'expired'; label: string; style: string } => {
  if (!vigencia) {
    return {
      status: 'soon',
      label: 'Sin fecha',
      style: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
    };
  }
  const exp = new Date(vigencia.length === 10 ? `${vigencia}T23:59:59` : vigencia);
  if (isNaN(exp.getTime())) {
    return {
      status: 'ok',
      label: vigencia,
      style: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    };
  }
  const diffDays = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      status: 'expired',
      label: `Vencida (${formatDate(vigencia)})`,
      style: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
    };
  }
  if (diffDays <= 60) {
    return {
      status: 'soon',
      label: `Vence en ${diffDays}d`,
      style: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    };
  }
  return {
    status: 'ok',
    label: `Vigente al ${formatDate(vigencia)}`,
    style: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  };
};

export const AdminDriversSection: React.FC<AdminDriversSectionProps> = ({ onDriversChange }) => {
  const { user, login } = useAuthStore();
  const [drivers, setDrivers] = useState<RegisteredDriver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const hasLoadedRef = useRef(false);
  const onDriversChangeRef = useRef(onDriversChange);
  onDriversChangeRef.current = onDriversChange;

  // Filtros y vista
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | DriverStatus>('TODOS');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

  // Modales
  const [selected, setSelected] = useState<RegisteredDriver | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<RegisteredDriver | null>(null);
  const [form, setForm] = useState<DriverFormState>(getDefaultForm());
  const [isSaving, setIsSaving] = useState(false);

  const loadDrivers = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);
    try {
      const res: any = await api.get('/choferes');
      if (res?.success && Array.isArray(res.data)) {
        hasLoadedRef.current = true;
        setDrivers(res.data);
        setLastUpdated(new Date());
        onDriversChangeRef.current?.(res.data);
      } else {
        setError('No fue posible obtener la plantilla de choferes.');
      }
    } catch {
      setError('No se pudo conectar con el servidor backend (puerto 5000).');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  // Si la sesión del administrador es un token demo local antiguo, solicita contraseña para obtener JWT real antes de escribir en BD
  const ensureAdminJwt = async (): Promise<boolean> => {
    try {
      const raw = localStorage.getItem('keymotors_auth');
      const parsed = raw ? JSON.parse(raw) : null;
      const tk = parsed?.token || parsed?.state?.token;
      if (tk && tk !== 'demo-admin-token-keymotors') return true;
    } catch {
      // continuar
    }

    const { value: password } = await Swal.fire({
      title: 'Confirmar sesión de Administrador',
      text: `Ingresa la contraseña de ${user?.email || 'admin@keymotors.mx'} para guardar cambios reales en la base de datos.`,
      input: 'password',
      inputPlaceholder: 'Contraseña de administrador',
      showCancelButton: true,
      confirmButtonText: 'Autenticar y continuar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1D4ED8',
      background: '#FFFFFF',
      color: '#0F172A',
    });

    if (!password) return false;
    const res = await login(user?.email || 'admin@keymotors.mx', password);
    if (!res.success) {
      Swal.fire({
        icon: 'error',
        title: 'Credenciales inválidas',
        text: res.message || 'No se pudo autenticar la sesión.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return false;
    }
    return true;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (statusFilter !== 'TODOS' && d.estado !== statusFilter) return false;
      if (!q) return true;
      return [
        `${d.nombre} ${d.apellidos}`,
        formatDriverCode(d.id),
        d.telefono,
        d.email,
        d.numeroLicencia,
        d.tipoLicencia,
        d.observaciones,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [drivers, search, statusFilter]);

  const stats = useMemo(() => {
    const disponibles = drivers.filter((d) => d.estado === 'DISPONIBLE').length;
    const asignados = drivers.filter((d) => d.estado === 'ASIGNADO').length;
    const descanso = drivers.filter((d) => d.estado === 'DESCANSO').length;
    const inactivos = drivers.filter((d) => d.estado === 'INACTIVO').length;
    const licenciasVigentes = drivers.filter((d) => getLicenseValidity(d.vigenciaLicencia).status === 'ok').length;
    const licenciasAlerta = drivers.length - licenciasVigentes;
    const serviciosAcumulados = drivers.reduce(
      (acc, d) => acc + (d.totalServicios || 0) + (d.asignacionesRegistradas || 0),
      0
    );
    const tarifaPromedio =
      drivers.length > 0
        ? Math.round(drivers.reduce((acc, d) => acc + (d.tarifaPorDia || 0), 0) / drivers.length)
        : 650;

    return {
      total: drivers.length,
      disponibles,
      asignados,
      descanso,
      inactivos,
      licenciasVigentes,
      licenciasAlerta,
      serviciosAcumulados,
      tarifaPromedio,
    };
  }, [drivers]);

  const maxServices = useMemo(() => {
    return drivers.reduce(
      (max, d) => Math.max(max, (d.totalServicios || 0) + (d.asignacionesRegistradas || 0)),
      0
    );
  }, [drivers]);

  const openCreateModal = () => {
    setEditingDriver(null);
    setForm(getDefaultForm());
    setEditorOpen(true);
  };

  const openEditModal = (driver: RegisteredDriver) => {
    setEditingDriver(driver);
    setForm({
      nombre: driver.nombre || '',
      apellidos: driver.apellidos || '',
      telefono: driver.telefono || '',
      email: driver.email || '',
      numeroLicencia: driver.numeroLicencia || '',
      tipoLicencia: driver.tipoLicencia || 'Tipo E (Servicio de Transporte Ejecutivo)',
      vigenciaLicencia: driver.vigenciaLicencia || '2028-12-31',
      fechaContratacion: driver.fechaContratacion || new Date().toISOString().split('T')[0],
      estado: driver.estado || 'DISPONIBLE',
      tarifaPorDia: driver.tarifaPorDia ?? 650,
      comisionPorcentaje: driver.comisionPorcentaje ?? 15,
      totalServicios: driver.totalServicios ?? 0,
      observaciones: driver.observaciones || '',
    });
    setEditorOpen(true);
  };

  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    const okAuth = await ensureAdminJwt();
    if (!okAuth) return;

    setIsSaving(true);
    try {
      if (editingDriver) {
        const res: any = await api.put(`/choferes/${editingDriver.id}`, {
          ...form,
          tarifaPorDia: Number(form.tarifaPorDia) || 650,
          comisionPorcentaje: Number(form.comisionPorcentaje) || 15,
          totalServicios: Number(form.totalServicios) || 0,
        });
        if (res?.success) {
          await loadDrivers();
          setSelected((prev) =>
            prev && prev.id === editingDriver.id
              ? { ...prev, ...res.data, reservaciones: prev.reservaciones }
              : prev
          );
          setEditorOpen(false);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Expediente del chofer actualizado',
            showConfirmButton: false,
            timer: 2200,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      } else {
        const res: any = await api.post('/choferes', {
          ...form,
          tarifaPorDia: Number(form.tarifaPorDia) || 650,
          comisionPorcentaje: Number(form.comisionPorcentaje) || 15,
          totalServicios: Number(form.totalServicios) || 0,
        });
        if (res?.success) {
          await loadDrivers();
          setEditorOpen(false);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Chofer registrado en la base de datos',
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
        text: err?.message || 'Verifica los datos capturados.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeStatus = async (driver: RegisteredDriver, nextStatus: DriverStatus) => {
    if (driver.estado === nextStatus) return;
    const okAuth = await ensureAdminJwt();
    if (!okAuth) return;

    try {
      const res: any = await api.patch(`/choferes/${driver.id}/estado`, { estado: nextStatus });
      if (res?.success) {
        const updatedList = drivers.map((d) => (d.id === driver.id ? { ...d, estado: nextStatus } : d));
        setDrivers(updatedList);
        onDriversChange?.(updatedList);
        setSelected((prev) => (prev && prev.id === driver.id ? { ...prev, estado: nextStatus } : prev));
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `${driver.nombre}: ${STATUS_META[nextStatus].label}`,
          showConfirmButton: false,
          timer: 1800,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error al cambiar estado',
        text: err?.message || 'Intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleDeleteDriver = async (driver: RegisteredDriver) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar registro de chofer?',
      text: `Se eliminará permanentemente a ${driver.nombre} ${driver.apellidos} de la base de datos si no tiene contratos asociados.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#E11D48',
      background: '#FFFFFF',
      color: '#0F172A',
    });
    if (!confirm.isConfirmed) return;

    const okAuth = await ensureAdminJwt();
    if (!okAuth) return;

    try {
      const res: any = await api.delete(`/choferes/${driver.id}`);
      if (res?.success) {
        if (selected?.id === driver.id) setSelected(null);
        await loadDrivers();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Registro eliminado',
          showConfirmButton: false,
          timer: 2000,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No es posible eliminar',
        text: err?.message || 'Intenta cambiar su estado a INACTIVO.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleExportPDF = async () => {
    const serviciosTotal = filtered.reduce(
      (acc, d) => acc + (d.totalServicios || 0) + (d.asignacionesRegistradas || 0),
      0
    );
    const licenciasVigentes = filtered.filter((d) => getLicenseValidity(d.vigenciaLicencia).status === 'ok').length;
    const disponiblesCount = filtered.filter((d) => d.estado === 'DISPONIBLE').length;

    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'CHF',
      title: 'Plantilla Oficial de Choferes',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Conductores registrados, licencias vigentes, esquema de honorarios y disponibilidad operativa.`,
      kpis: [
        { label: 'Plantilla Registrada', value: String(filtered.length), hint: 'Operadores en reporte', tone: 'navy' },
        { label: 'Disponibles', value: String(disponiblesCount), hint: 'Listos para asignación', tone: 'emerald' },
        { label: 'Licencias Vigentes', value: `${licenciasVigentes} / ${filtered.length}`, hint: 'Documentación al día', tone: 'blue' },
        { label: 'Servicios Acumulados', value: String(serviciosTotal), hint: 'Historial total', tone: 'amber' },
      ],
      sections: [
        {
          title: 'Directorio de Choferes por Estado Operativo',
          head: ['Código', 'Operador', 'Teléfono', 'No. Licencia', 'Vigencia', 'Tarifa / Día', 'Comisión', 'Servicios', 'Estado'],
          body: (() => {
            const statusOrder: Record<string, number> = {
              DISPONIBLE: 1,
              ASIGNADO: 2,
              DESCANSO: 3,
              INACTIVO: 4,
            };
            const statusTitle: Record<string, string> = {
              DISPONIBLE: 'Choferes Disponibles',
              ASIGNADO: 'Choferes en Servicio',
              DESCANSO: 'Choferes en Descanso',
              INACTIVO: 'Choferes Inactivos',
            };
            return buildGroupedPdfRows({
              items: filtered,
              totalColumns: 9,
              amountColumnIndex: 7,
              tone: 'neutral',
              getGroupKey: (d) => d.estado,
              getGroupTitle: (d) => statusTitle[d.estado] || d.estado,
              getGroupOrder: (d) => statusOrder[d.estado] ?? 99,
              getAmount: (d) => (d.totalServicios || 0) + (d.asignacionesRegistradas || 0),
              getSortKey: (d) => `${d.nombre} ${d.apellidos}`,
              itemSingular: 'chofer',
              itemPlural: 'choferes',
              formatSubtotalValue: (sum) => `${sum} serv.`,
              mapRow: (d) => [
                formatDriverCode(d.id),
                `${d.nombre} ${d.apellidos}`,
                d.telefono,
                d.numeroLicencia,
                formatDate(d.vigenciaLicencia),
                formatMoney(d.tarifaPorDia),
                `${d.comisionPorcentaje}%`,
                String((d.totalServicios || 0) + (d.asignacionesRegistradas || 0)),
                STATUS_META[d.estado]?.label || d.estado,
              ],
            });
          })(),
          foot: filtered.length > 0
            ? ['TOTALES', `${filtered.length} chofer(es)`, '', '', '', '', '', String(serviciosTotal), '']
            : undefined,
          columnStyles: {
            5: { halign: 'right' },
            6: { halign: 'center' },
            7: { halign: 'center' },
            8: { halign: 'center' },
          },
          emptyMessage: 'No hay choferes registrados en este corte.',
        },
      ],
      filename: `KEYMOTORS_Plantilla_Choferes_${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado Ejecutivo */}
      <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Plantilla de Choferes Ejecutivos
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Prisma ORM • Datos reales
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 border border-white/10">
              <Lock className="w-3 h-3 text-amber-400" />
              Registros internos sin cuenta de acceso
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Control operativo de conductores certificados, vigencia de licencias Tipo E, esquema de honorarios, disponibilidad en tiempo real y servicios asignados.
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
            onClick={loadDrivers}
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
            <span>Registrar Chofer</span>
          </button>
        </div>
      </div>

      {/* KPIs Operativos Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Plantilla Registrada</p>
            <p className="text-2xl font-extrabold text-white font-mono">{isLoading ? '—' : stats.total}</p>
            <p className="text-[11px] text-slate-400">
              {stats.total - stats.inactivos} activos • {stats.inactivos} inactivos
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Disponibles para Renta</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">
              {isLoading ? '—' : `${stats.disponibles} / ${stats.total}`}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.asignados} en servicio • {stats.descanso} en descanso
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Licencias Tipo E Vigentes</p>
            <p className="text-2xl font-extrabold text-cyan-400 font-mono">
              {isLoading ? '—' : stats.licenciasVigentes}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.licenciasAlerta > 0 ? (
                <span className="text-amber-400 font-semibold">{stats.licenciasAlerta} requieren renovación</span>
              ) : (
                '100% documentación en regla'
              )}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Servicios Ejecutivos</p>
            <p className="text-2xl font-extrabold text-amber-400 font-mono">
              {isLoading ? '—' : stats.serviciosAcumulados.toLocaleString('es-MX')}
            </p>
            <p className="text-[11px] text-slate-400">
              Tarifa media: <strong className="text-slate-200">{formatMoney(stats.tarifaPromedio)}/día</strong>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda, Filtro Operativo y Selector de Vista */}
      <div className="glass-panel p-4 rounded-2xl border border-white/10 flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, código CH, teléfono o número de licencia..."
            className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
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
            {(
              [
                { id: 'TODOS', label: `Todos (${stats.total})` },
                { id: 'DISPONIBLE', label: `Disponibles (${stats.disponibles})` },
                { id: 'ASIGNADO', label: `En Servicio (${stats.asignados})` },
                { id: 'DESCANSO', label: `Descanso (${stats.descanso})` },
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

          <div className="flex items-center p-1 bg-navy-950 border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Vista de tabla ejecutiva"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table' ? 'bg-electric text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Vista de tarjetas operativas"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'cards' ? 'bg-electric text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Contenido Principal */}
      {error ? (
        <div className="glass-panel rounded-3xl border border-white/10 p-10 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="space-y-1">
            <p className="text-white font-bold text-base">No se pudo cargar la plantilla de choferes</p>
            <p className="text-xs text-slate-400">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadDrivers}
            className="px-5 py-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : isLoading ? (
        <div className="glass-panel rounded-3xl border border-white/10 divide-y divide-white/5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white/10" />
                <div className="space-y-2">
                  <div className="h-3.5 w-44 bg-white/10 rounded" />
                  <div className="h-2.5 w-28 bg-white/5 rounded" />
                </div>
              </div>
              <div className="h-6 w-24 bg-white/10 rounded-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl border border-white/10 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-500">
            <UserCheck className="w-6 h-6" />
          </div>
          <p className="text-white font-bold text-base">
            {drivers.length === 0 ? 'No hay choferes registrados en la base de datos' : 'Sin coincidencias para este filtro'}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {drivers.length === 0
              ? 'Registra el primer chofer para llevar el control interno de licencias, disponibilidad y honorarios.'
              : 'Prueba limpiando la búsqueda o cambiando el estado seleccionado.'}
          </p>
          {drivers.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar primer chofer</span>
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 font-semibold">Operador</th>
                  <th className="px-5 py-4 font-semibold">Contacto</th>
                  <th className="px-5 py-4 font-semibold">Licencia & Vigencia</th>
                  <th className="px-5 py-4 font-semibold">Honorarios</th>
                  <th className="px-5 py-4 font-semibold">Servicios</th>
                  <th className="px-5 py-4 font-semibold text-center">Estado Operativo</th>
                  <th className="px-6 py-4 font-semibold text-right">Gestión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((d) => {
                  const avatarTone = AVATAR_TONES[d.id % AVATAR_TONES.length];
                  const validity = getLicenseValidity(d.vigenciaLicencia);
                  const statusInfo = STATUS_META[d.estado] || STATUS_META.DISPONIBLE;
                  const totalSrv = (d.totalServicios || 0) + (d.asignacionesRegistradas || 0);
                  const pct = maxServices > 0 ? Math.round((totalSrv / maxServices) * 100) : 0;

                  return (
                    <tr
                      key={d.id}
                      onClick={() => setSelected(d)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-full bg-gradient-to-br border flex items-center justify-center font-bold text-xs shrink-0 ${avatarTone}`}
                          >
                            {initials(d)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-white group-hover:text-blue-300 transition-colors truncate">
                              {d.nombre} {d.apellidos}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              <span className="font-mono text-slate-500">{formatDriverCode(d.id)}</span>
                              {' • '}Ingreso: {formatDate(d.fechaContratacion)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-slate-200 flex items-center gap-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{d.telefono}</span>
                        </p>
                        <p className="text-slate-400 flex items-center gap-1.5 mt-1 truncate max-w-[210px]">
                          <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{d.email}</span>
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-mono font-bold text-white">{d.numeroLicencia}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{d.tipoLicencia}</p>
                        <span
                          className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${validity.style}`}
                        >
                          <Clock className="w-3 h-3" />
                          {validity.label}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-white">{formatMoney(d.tarifaPorDia)} / día</p>
                        <p className="text-[11px] text-amber-400 font-semibold mt-0.5">
                          {d.comisionPorcentaje}% comisión por servicio
                        </p>
                      </td>

                      <td className="px-5 py-4 min-w-[140px]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-extrabold text-white">{totalSrv} servicios</span>
                        </div>
                        <div className="w-full h-1.5 bg-navy-950 rounded-full overflow-hidden mt-1.5 border border-white/5">
                          <div
                            className="h-full bg-gradient-to-r from-electric to-cyan-400 rounded-full"
                            style={{ width: `${totalSrv > 0 ? Math.max(10, pct) : 0}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-5 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Estado de ${d.nombre}`}
                          value={d.estado}
                          onChange={(e) => handleChangeStatus(d, e.target.value as DriverStatus)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none ${statusInfo.badge} bg-navy-950`}
                        >
                          <option value="DISPONIBLE" className="bg-navy-900 text-emerald-400">
                            ● Disponible
                          </option>
                          <option value="ASIGNADO" className="bg-navy-900 text-blue-300">
                            ● En Servicio
                          </option>
                          <option value="DESCANSO" className="bg-navy-900 text-amber-300">
                            ● En Descanso
                          </option>
                          <option value="INACTIVO" className="bg-navy-900 text-rose-300">
                            ● Inactivo
                          </option>
                        </select>
                      </td>

                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(d)}
                            title="Ver expediente del operador"
                            className="px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-400" />
                            <span>Expediente</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(d)}
                            title="Editar chofer"
                            className="p-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-300 hover:text-white transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDriver(d)}
                            title="Eliminar registro"
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3.5 bg-navy-950/60 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Mostrando <strong className="text-white">{filtered.length}</strong> de{' '}
              <strong className="text-white">{drivers.length}</strong> operadores en base de datos
            </span>
            <span>
              Disponibilidad inmediata:{' '}
              <strong className="text-emerald-400">{stats.disponibles} chofer(es) listos para ruta</strong>
            </span>
          </div>
        </div>
      ) : (
        /* Vista alternativa en Tarjetas Ejecutivas */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((d) => {
            const avatarTone = AVATAR_TONES[d.id % AVATAR_TONES.length];
            const validity = getLicenseValidity(d.vigenciaLicencia);
            const statusInfo = STATUS_META[d.estado] || STATUS_META.DISPONIBLE;
            const totalSrv = (d.totalServicios || 0) + (d.asignacionesRegistradas || 0);

            return (
              <div
                key={d.id}
                className="glass-card rounded-3xl p-6 border border-white/10 flex flex-col justify-between gap-4 hover:border-white/20 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl bg-gradient-to-br border flex items-center justify-center font-bold text-sm ${avatarTone}`}
                      >
                        {initials(d)}
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white">
                          {d.nombre} {d.apellidos}
                        </h4>
                        <p className="text-[11px] font-mono text-slate-400">{formatDriverCode(d.id)}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusInfo.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{d.telefono}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                      <span className="font-mono text-white">{d.numeroLicencia}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] border ${validity.style}`}>
                        {validity.label}
                      </span>
                    </p>
                  </div>

                  <div className="p-3.5 bg-navy-950/80 border border-white/5 rounded-2xl grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] text-slate-500">Tarifa / Día</p>
                      <p className="font-mono font-bold text-white text-xs mt-0.5">${d.tarifaPorDia}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Comisión</p>
                      <p className="font-mono font-bold text-amber-400 text-xs mt-0.5">{d.comisionPorcentaje}%</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Servicios</p>
                      <p className="font-mono font-bold text-cyan-400 text-xs mt-0.5">{totalSrv}</p>
                    </div>
                  </div>

                  {d.observaciones && (
                    <p className="text-[11px] text-slate-400 line-clamp-2 italic">“{d.observaciones}”</p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <select
                    value={d.estado}
                    onChange={(e) => handleChangeStatus(d, e.target.value as DriverStatus)}
                    className="flex-1 bg-navy-950 border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none"
                  >
                    <option value="DISPONIBLE">Disponible</option>
                    <option value="ASIGNADO">En Servicio</option>
                    <option value="DESCANSO">En Descanso</option>
                    <option value="INACTIVO">Inactivo</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSelected(d)}
                    className="px-3 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 border border-white/10 text-white text-xs font-semibold"
                  >
                    Expediente
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(d)}
                    className="p-2 rounded-xl bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-300 hover:text-white"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Expediente Detallado del Chofer */}
      {selected &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
            onClick={() => setSelected(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[88vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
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
                      {formatDriverCode(selected.id)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        (STATUS_META[selected.estado] || STATUS_META.DISPONIBLE).badge
                      }`}
                    >
                      {(STATUS_META[selected.estado] || STATUS_META.DISPONIBLE).label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Operador interno desde {formatDate(selected.fechaContratacion)}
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

            <div className="p-6 flex-1 min-h-0 overflow-y-auto space-y-6 text-xs">
              {/* Tarjetas de resumen del operador */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Tarifa Diaria</p>
                  <p className="text-base font-extrabold text-white font-mono mt-0.5">
                    {formatMoney(selected.tarifaPorDia)}
                  </p>
                  <p className="text-[10px] text-slate-500">Servicio con chofer</p>
                </div>
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Comisión Pactada</p>
                  <p className="text-base font-extrabold text-amber-400 font-mono mt-0.5">
                    {selected.comisionPorcentaje}%
                  </p>
                  <p className="text-[10px] text-slate-500">Sobre tarifa de conducción</p>
                </div>
                <div className="bg-navy-950 border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[11px] text-slate-400">Servicios Realizados</p>
                  <p className="text-base font-extrabold text-cyan-400 font-mono mt-0.5">
                    {(selected.totalServicios || 0) + (selected.asignacionesRegistradas || 0)}
                  </p>
                  <p className="text-[10px] text-slate-500">Traslados ejecutivos</p>
                </div>
              </div>

              {/* Ficha documental */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Teléfono directo', value: selected.telefono, icon: Phone },
                  { label: 'Identificador interno', value: selected.email, icon: Mail },
                  { label: 'Número de licencia', value: selected.numeroLicencia, icon: ShieldCheck },
                  { label: 'Categoría de licencia', value: selected.tipoLicencia, icon: Award },
                  {
                    label: 'Vigencia de licencia',
                    value: getLicenseValidity(selected.vigenciaLicencia).label,
                    icon: Clock,
                  },
                  { label: 'Fecha de contratación', value: formatDate(selected.fechaContratacion), icon: Calendar },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="bg-navy-950/80 border border-white/10 rounded-2xl p-3.5 flex items-start gap-3"
                    >
                      <Icon className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                          {item.label}
                        </p>
                        <p className="text-slate-100 mt-0.5 break-words font-medium">{item.value || '—'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cambio rápido de estado operativo */}
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Cambiar Estado Operativo en Tiempo Real
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['DISPONIBLE', 'ASIGNADO', 'DESCANSO', 'INACTIVO'] as DriverStatus[]).map((st) => {
                    const active = selected.estado === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleChangeStatus(selected, st)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                          active
                            ? STATUS_META[st].badge + ' ring-1 ring-white/20'
                            : 'bg-navy-950 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {STATUS_META[st].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Historial de Reservaciones con este Chofer */}
              <div className="space-y-2.5">
                <p className="font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  Contratos Asignados en Sistema ({selected.reservaciones?.length || 0})
                </p>

                {!selected.reservaciones || selected.reservaciones.length === 0 ? (
                  <div className="py-6 px-4 text-center text-slate-400 bg-navy-950/50 border border-dashed border-white/10 rounded-2xl">
                    No hay contratos recientes vinculados a este operador en la tabla de reservaciones.
                  </div>
                ) : (
                  <div className="border border-white/10 rounded-2xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-navy-950 text-slate-400 text-[10px] uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5">Folio</th>
                          <th className="px-4 py-2.5">Cliente / Unidad</th>
                          <th className="px-4 py-2.5">Fechas</th>
                          <th className="px-4 py-2.5 text-right">Honorarios</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 bg-navy-950/40">
                        {selected.reservaciones.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-2.5 font-mono text-blue-300 font-semibold">
                              {r.codigoReservacion}
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="text-white font-medium">{r.clienteNombre}</p>
                              <p className="text-[10px] text-slate-400">{r.vehiculoNombre}</p>
                            </td>
                            <td className="px-4 py-2.5 text-slate-300 whitespace-nowrap">
                              {formatDate(r.fechaInicio)} → {formatDate(r.fechaFin)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-emerald-400 font-semibold">
                              {formatMoney(r.costoChofer)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleDeleteDriver(selected)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar registro</span>
              </button>

              <button
                type="button"
                onClick={() => openEditModal(selected)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar expediente</span>
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* Modal Registrar / Editar Chofer */}
      {editorOpen &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
            onClick={() => !isSaving && setEditorOpen(false)}
          >
            <div
              className="w-full max-w-3xl max-h-[88vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera Ejecutiva */}
              <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                      {editingDriver ? 'Editar Expediente de Chofer' : 'Registrar Nuevo Chofer'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Registro operativo interno en base de datos (sin credenciales de acceso al portal).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Cerrar modal"
                  className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Cuerpo formal */}
              <form
                id="driver-editor-form"
                onSubmit={handleSaveDriver}
                className="flex-1 min-h-0 overflow-y-auto bg-slate-50/70 p-5 sm:p-6 space-y-4 text-xs"
              >
                {/* Bloque 1: Datos Personales y Licencia */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                        Datos Personales y Licencia
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Información de identificación, contacto y vigencia documental.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Nombre(s) *</label>
                      <input
                        type="text"
                        required
                        value={form.nombre}
                        onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                        placeholder="Ej. Fernando"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Apellidos *</label>
                      <input
                        type="text"
                        required
                        value={form.apellidos}
                        onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                        placeholder="Ej. Mendoza Ríos"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Teléfono móvil *</label>
                      <input
                        type="text"
                        required
                        value={form.telefono}
                        onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                        placeholder="+52 773 123 4567"
                        className={`${FORM_INPUT_CLS} font-mono`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Correo / ID Interno</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="operador@keymotors-driver.internal"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Número de Licencia *</label>
                      <input
                        type="text"
                        required
                        value={form.numeroLicencia}
                        onChange={(e) => setForm({ ...form, numeroLicencia: e.target.value.toUpperCase() })}
                        placeholder="Ej. HGO-E-884920"
                        className={`${FORM_INPUT_CLS} font-mono uppercase`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Categoría de Licencia *</label>
                      <input
                        type="text"
                        required
                        value={form.tipoLicencia}
                        onChange={(e) => setForm({ ...form, tipoLicencia: e.target.value })}
                        placeholder="Tipo E (Servicio de Transporte Ejecutivo)"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Vigencia de Licencia *</label>
                      <input
                        type="date"
                        required
                        value={form.vigenciaLicencia}
                        onChange={(e) => setForm({ ...form, vigenciaLicencia: e.target.value })}
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Fecha de Contratación *</label>
                      <input
                        type="date"
                        required
                        value={form.fechaContratacion}
                        onChange={(e) => setForm({ ...form, fechaContratacion: e.target.value })}
                        className={FORM_INPUT_CLS}
                      />
                    </div>
                  </div>
                </section>

                {/* Bloque 2: Esquema Operativo y Honorarios */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                        Esquema Operativo y Honorarios
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Condiciones de pago y disponibilidad operativa.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Tarifa por Día (MXN) *</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">$</span>
                        <input
                          type="number"
                          min={0}
                          step="10"
                          required
                          value={form.tarifaPorDia}
                          onChange={(e) => setForm({ ...form, tarifaPorDia: Number(e.target.value) })}
                          className={`${FORM_INPUT_CLS} font-mono pl-7 pr-12`}
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 pointer-events-none">MXN</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Comisión Pactada (%) *</label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          required
                          value={form.comisionPorcentaje}
                          onChange={(e) => setForm({ ...form, comisionPorcentaje: Number(e.target.value) })}
                          className={`${FORM_INPUT_CLS} font-mono pr-8`}
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">%</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Estado Operativo</label>
                      <select
                        value={form.estado}
                        onChange={(e) => setForm({ ...form, estado: e.target.value as DriverStatus })}
                        className={FORM_INPUT_CLS}
                      >
                        <option value="DISPONIBLE">Disponible</option>
                        <option value="ASIGNADO">En Servicio (Asignado)</option>
                        <option value="DESCANSO">En Descanso</option>
                        <option value="INACTIVO">Inactivo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Servicios Históricos Previos</label>
                      <input
                        type="number"
                        min={0}
                        value={form.totalServicios}
                        onChange={(e) => setForm({ ...form, totalServicios: Number(e.target.value) })}
                        className={`${FORM_INPUT_CLS} font-mono`}
                      />
                    </div>
                  </div>
                </section>
              </form>

              {/* Pie fijo */}
              <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="driver-editor-form"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-colors"
                >
                  {isSaving ? 'Guardando...' : editingDriver ? 'Guardar cambios' : 'Registrar chofer'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
