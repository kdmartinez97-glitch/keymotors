import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Wrench,
  Plus,
  RefreshCw,
  Download,
  Search,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Calendar,
  Car,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { useVehicleStore } from '../../store/useVehicleStore';
import { buildGroupedExpenseRows, generateCorporatePdfReport } from '../../utils/corporatePdfReport';

interface AdminMaintenanceSectionProps {
  onVehiclesRefresh?: () => void;
}

interface MaintenanceRecord {
  id: number;
  vehiculoId: number;
  tipo: string;
  fecha: string;
  kilometraje: number;
  costo: number;
  taller: string;
  descripcion: string;
  proximoServicioKm?: number | null;
  proximoServicioFecha?: string | null;
  estado: 'PROGRAMADO' | 'EN_PROCESO' | 'REALIZADO';
  vehiculo?: {
    id: number;
    marca: string;
    modelo: string;
    anio: number;
    placas: string;
    kilometraje: number;
    estado: string;
    imagenPrincipal?: string;
  };
}

const SERVICE_TYPES = [
  { value: 'SERVICIO_GENERAL', label: 'Servicio General / Afinación' },
  { value: 'CAMBIO_ACEITE', label: 'Cambio de Aceite y Filtros' },
  { value: 'PREVENTIVO', label: 'Mantenimiento Preventivo' },
  { value: 'CORRECTIVO', label: 'Reparación / Correctivo' },
  { value: 'FRENOS', label: 'Frenos / Balatas' },
  { value: 'NEUMATICOS', label: 'Llantas / Alineación' },
  { value: 'VERIFICACION', label: 'Verificación / Tenencia' },
  { value: 'ESTETICA', label: 'Estética / Lavado Profundo' },
  { value: 'OTRO', label: 'Otro — escribir tipo de mantenimiento' },
];

const STANDARD_SERVICE_VALUES = new Set(
  SERVICE_TYPES.filter((t) => t.value !== 'OTRO').map((t) => t.value)
);

const FORM_INPUT_CLS =
  'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs sm:text-[13px] placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all';

const SERVICE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  SERVICE_TYPES.map((t) => [t.value, t.label])
);

const STATUS_META: Record<
  string,
  { label: string; badge: string; dot: string; border: string }
> = {
  REALIZADO: {
    label: 'Realizado',
    badge: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25',
    dot: 'bg-emerald-500',
    border: 'border-l-emerald-600',
  },
  EN_PROCESO: {
    label: 'En Proceso',
    badge: 'bg-amber-500/10 text-amber-700 border-amber-500/25',
    dot: 'bg-amber-500',
    border: 'border-l-amber-500',
  },
  PROGRAMADO: {
    label: 'Programado',
    badge: 'bg-blue-500/10 text-blue-700 border-blue-500/25',
    dot: 'bg-blue-600',
    border: 'border-l-blue-600',
  },
};

const formatMoney = (n: number) => `$${Math.round(n || 0).toLocaleString('es-MX')} MXN`;

const formatDate = (val?: string | null) => {
  if (!val) return '—';
  const d = new Date(val.includes('T') ? val : `${val}T12:00:00`);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const todayStr = () => new Date().toISOString().split('T')[0];

export const AdminMaintenanceSection: React.FC<AdminMaintenanceSectionProps> = ({
  onVehiclesRefresh,
}) => {
  const { vehicles: storeVehicles, fetchVehicles } = useVehicleStore();
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<string>('TODOS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'REALIZADO' | 'EN_PROCESO' | 'PROGRAMADO'>('TODOS');

  // Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    vehiculoId: '',
    tipo: 'SERVICIO_GENERAL',
    tipoPersonalizado: '',
    estado: 'REALIZADO' as 'PROGRAMADO' | 'EN_PROCESO' | 'REALIZADO',
    fecha: todayStr(),
    kilometraje: '',
    costo: '',
    taller: '',
    descripcion: '',
  });

  const loadVehicles = useCallback(async () => {
    try {
      const resVeh: any = await api.get('/vehiculos');
      if (resVeh?.success && Array.isArray(resVeh.data)) {
        setVehicles(resVeh.data);
      }
    } catch {
      fetchVehicles();
    }
  }, [fetchVehicles]);

  const fleetVehicles = useMemo(
    () => (vehicles.length > 0 ? vehicles : storeVehicles),
    [vehicles, storeVehicles]
  );

  const loadData = useCallback(async () => {
    if (!hasLoadedRef.current) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);
    try {
      const resMaint: any = await api.get('/mantenimientos');
      if (resMaint?.success && Array.isArray(resMaint.data)) {
        hasLoadedRef.current = true;
        setRecords(resMaint.data);
      } else {
        setError('No fue posible obtener los mantenimientos.');
      }
    } catch (err: any) {
      setError(err?.message || 'Error al consultar mantenimientos.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadVehicles();
  }, [loadData, loadVehicles]);

  const stats = useMemo(() => {
    const enProceso = records.filter((r) => r.estado === 'EN_PROCESO').length;
    const programados = records.filter((r) => r.estado === 'PROGRAMADO').length;
    const inversionTotal = records.reduce((sum, r) => sum + (r.costo || 0), 0);
    return {
      total: records.length,
      enProceso,
      programados,
      inversionTotal,
    };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (vehicleFilter !== 'TODOS' && String(r.vehiculoId) !== vehicleFilter) return false;
      if (statusFilter !== 'TODOS' && r.estado !== statusFilter) return false;
      if (!q) return true;
      return [
        r.taller,
        r.descripcion,
        SERVICE_LABEL_MAP[r.tipo] || r.tipo,
        r.vehiculo?.marca,
        r.vehiculo?.modelo,
        r.vehiculo?.placas,
      ]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(q));
    });
  }, [records, search, vehicleFilter, statusFilter]);

  const openCreateModal = () => {
    if (vehicles.length === 0) {
      loadVehicles();
      fetchVehicles();
    }
    const firstVeh = fleetVehicles[0];
    const km = firstVeh?.kilometraje ?? '';
    setEditing(null);
    setForm({
      vehiculoId: firstVeh ? String(firstVeh.id) : '',
      tipo: 'SERVICIO_GENERAL',
      tipoPersonalizado: '',
      estado: 'REALIZADO',
      fecha: todayStr(),
      kilometraje: km !== '' ? String(km) : '',
      costo: '',
      taller: '',
      descripcion: '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (rec: MaintenanceRecord) => {
    if (vehicles.length === 0) {
      loadVehicles();
      fetchVehicles();
    }
    const isStandardType = STANDARD_SERVICE_VALUES.has(rec.tipo);
    setEditing(rec);
    setForm({
      vehiculoId: String(rec.vehiculoId),
      tipo: isStandardType ? rec.tipo : 'OTRO',
      tipoPersonalizado: isStandardType ? '' : rec.tipo,
      estado: rec.estado,
      fecha: rec.fecha,
      kilometraje: String(rec.kilometraje),
      costo: String(rec.costo),
      taller: rec.taller,
      descripcion: rec.descripcion,
    });
    setEditorOpen(true);
  };

  const handleVehicleSelectChange = (vehiculoIdStr: string) => {
    const veh = fleetVehicles.find((v) => String(v.id) === vehiculoIdStr);
    if (!editing && veh) {
      const km = Number(veh.kilometraje || 0);
      setForm((prev) => ({
        ...prev,
        vehiculoId: vehiculoIdStr,
        kilometraje: String(km),
      }));
    } else {
      setForm((prev) => ({ ...prev, vehiculoId: vehiculoIdStr }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.vehiculoId || Number.isNaN(Number(form.vehiculoId))) {
      Swal.fire({
        icon: 'warning',
        title: 'Selecciona un vehículo',
        text: 'Elige una de las unidades de la flotilla para registrar el mantenimiento.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    const tipoFinal = form.tipo === 'OTRO' ? form.tipoPersonalizado.trim() : form.tipo;
    if (form.tipo === 'OTRO' && !tipoFinal) {
      Swal.fire({
        icon: 'warning',
        title: 'Especifica el tipo de mantenimiento',
        text: 'Escribe el tipo de servicio o trabajo realizado al vehículo.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        vehiculoId: Number(form.vehiculoId),
        tipo: tipoFinal,
        estado: form.estado,
        fecha: form.fecha,
        kilometraje: Number(form.kilometraje) || 0,
        costo: Number(form.costo) || 0,
        taller: form.taller.trim(),
        descripcion: form.descripcion.trim(),
        proximoServicioKm: null,
        proximoServicioFecha: null,
      };

      const res: any = editing
        ? await api.put(`/mantenimientos/${editing.id}`, payload)
        : await api.post('/mantenimientos', payload);

      if (res?.success) {
        setEditorOpen(false);
        await loadData();
        onVehiclesRefresh?.();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: editing ? 'Mantenimiento actualizado' : 'Mantenimiento registrado',
          showConfirmButton: false,
          timer: 2400,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: err?.message || 'Revisa los datos capturados.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatus = async (rec: MaintenanceRecord, estado: 'EN_PROCESO' | 'REALIZADO') => {
    try {
      const res: any = await api.patch(`/mantenimientos/${rec.id}/estado`, { estado });
      if (res?.success) {
        await loadData();
        onVehiclesRefresh?.();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: estado === 'EN_PROCESO' ? 'Unidad marcada en taller' : 'Servicio completado',
          showConfirmButton: false,
          timer: 2200,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo cambiar el estatus',
        text: err?.message || 'Intenta de nuevo.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleDelete = async (rec: MaintenanceRecord) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Eliminar registro de mantenimiento',
      text: `Se eliminará "${SERVICE_LABEL_MAP[rec.tipo] || rec.tipo}" de ${rec.vehiculo?.marca || ''} ${rec.vehiculo?.modelo || ''}.`,
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#E11D48',
      background: '#FFFFFF',
      color: '#0F172A',
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.delete(`/mantenimientos/${rec.id}`);
      await loadData();
      onVehiclesRefresh?.();
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error al eliminar',
        text: err?.message || 'No se pudo eliminar el registro.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleExportPDF = async () => {
    const inversionFiltrada = filtered.reduce((sum, r) => sum + (r.costo || 0), 0);
    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'MNT',
      title: 'Bitácora Oficial de Mantenimientos y Servicios',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Historial técnico de servicios preventivos, correctivos y costos por unidad.`,
      kpis: [
        { label: 'Servicios Listados', value: String(filtered.length), hint: 'Registros en bitácora', tone: 'navy' },
        { label: 'En Taller', value: String(stats.enProceso), hint: 'En proceso actualmente', tone: 'amber' },
        { label: 'Programados', value: String(stats.programados), hint: 'Próximos servicios', tone: 'blue' },
        { label: 'Inversión Total', value: formatMoney(inversionFiltrada), hint: 'Suma de costos listados', tone: 'rose' },
      ],
      sections: [
        {
          title: 'Registro de Mantenimientos y Servicios por Vehículo',
          tone: 'expense',
          expenseColumns: [7],
          head: ['Fecha', 'Vehículo', 'Placas', 'Tipo', 'Km', 'Taller', 'Descripción', 'Costo', 'Estado'],
          body: buildGroupedExpenseRows({
            items: filtered,
            totalColumns: 9,
            amountColumnIndex: 7,
            getGroupKey: (r) => (r.vehiculo ? String(r.vehiculo.id) : `unidad-${r.vehiculoId}`),
            getGroupTitle: (r) =>
              r.vehiculo
                ? `${r.vehiculo.marca} ${r.vehiculo.modelo} (${r.vehiculo.placas})`
                : `Unidad #${r.vehiculoId}`,
            getAmount: (r) => r.costo || 0,
            getSortDate: (r) => r.fecha,
            itemSingular: 'servicio',
            itemPlural: 'servicios',
            formatMoney,
            mapRow: (r) => [
              r.fecha,
              r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : `Unidad #${r.vehiculoId}`,
              r.vehiculo?.placas || 'N/A',
              SERVICE_LABEL_MAP[r.tipo] || r.tipo,
              `${r.kilometraje.toLocaleString('es-MX')} km`,
              r.taller,
              r.descripcion,
              `-${formatMoney(r.costo)}`,
              STATUS_META[r.estado]?.label || r.estado,
            ],
          }),
          foot: filtered.length > 0
            ? ['TOTALES', `${filtered.length} servicio(s)`, '', '', '', '', '', `-${formatMoney(inversionFiltrada)}`, '']
            : undefined,
          columnStyles: {
            4: { halign: 'right' },
            7: { halign: 'right', fontStyle: 'bold' },
            8: { halign: 'center' },
          },
          emptyMessage: 'Sin registros de mantenimiento para mostrar en este corte.',
        },
      ],
      filename: `KEYMOTORS_Mantenimientos_${todayStr()}.pdf`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Mantenimientos y Servicios
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-700 border border-blue-500/25">
              Bitácora vehicular
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Selecciona cualquier vehículo para registrar servicios, cambios de aceite, reparaciones, costos y próximo servicio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Actualizando...' : 'Sincronizar'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Mantenimiento</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Servicios Registrados</p>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">
              {isLoading ? '—' : stats.total}
            </p>
            <p className="text-[11px] text-slate-500">En toda la flotilla</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-700">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">En Taller / Proceso</p>
            <p className="text-2xl font-extrabold text-amber-700 font-mono">
              {isLoading ? '—' : stats.enProceso}
            </p>
            <p className="text-[11px] text-slate-500">Unidades en atención</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-700">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Programados</p>
            <p className="text-2xl font-extrabold text-cyan-700 font-mono">
              {isLoading ? '—' : stats.programados}
            </p>
            <p className="text-[11px] text-slate-500">Próximos servicios</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-700">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Inversión Total</p>
            <p className="text-2xl font-extrabold text-rose-700 font-mono">
              {isLoading ? '—' : formatMoney(stats.inversionTotal)}
            </p>
            <p className="text-[11px] text-slate-500">Suma de servicios</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-700">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por vehículo, placas, taller, tipo o descripción..."
            className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <select
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
          className="bg-white border border-slate-300 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
        >
          <option value="TODOS">Todos los vehículos</option>
          {fleetVehicles.map((v) => (
            <option key={v.id} value={String(v.id)}>
              {v.marca} {v.modelo} ({v.placas})
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center p-1 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold">
          {[
            { id: 'TODOS', label: 'Todos' },
            { id: 'REALIZADO', label: 'Realizados' },
            { id: 'EN_PROCESO', label: 'En Proceso' },
            { id: 'PROGRAMADO', label: 'Programados' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === tab.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de registros */}
      <div className="glass-panel rounded-3xl border border-slate-200 overflow-hidden">
        {error ? (
          <div className="p-10 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
            <p className="text-sm font-bold text-slate-900">Error al cargar</p>
            <p className="text-xs text-slate-500">{error}</p>
          </div>
        ) : isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Cargando bitácora de mantenimientos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
              <Wrench className="w-6 h-6" />
            </div>
            <p className="text-slate-900 font-bold text-sm">
              {records.length === 0
                ? 'Aún no hay mantenimientos registrados'
                : 'Ningún mantenimiento coincide con los filtros'}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar primer mantenimiento</span>
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-5 bg-slate-100/80 space-y-4">
            {filtered.map((r) => {
              const meta = STATUS_META[r.estado] || STATUS_META.REALIZADO;
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl bg-white border border-slate-200 border-l-4 ${meta.border} shadow-sm overflow-hidden`}
                >
                  {/* Banda superior */}
                  <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-bold">
                        {SERVICE_LABEL_MAP[r.tipo] || r.tipo}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatDate(r.fecha)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {r.estado === 'PROGRAMADO' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(r, 'EN_PROCESO')}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                        >
                          Iniciar en taller
                        </button>
                      )}
                      {r.estado === 'EN_PROCESO' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(r, 'REALIZADO')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Marcar realizado</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="p-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700"
                        title="Editar mantenimiento"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700"
                        title="Eliminar registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 4 columnas con divisores */}
                  <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-0 xl:divide-x xl:divide-slate-200/70 text-xs">
                    <div className="space-y-1 xl:pr-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Unidad y Odómetro
                      </p>
                      <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>
                          {r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : `Unidad #${r.vehiculoId}`}
                        </span>
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        Placas: {r.vehiculo?.placas || 'N/A'} · {r.kilometraje.toLocaleString('es-MX')} km
                      </p>
                    </div>

                    <div className="space-y-1 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Descripción del Trabajo
                      </p>
                      <p className="text-slate-800 leading-snug break-words">{r.descripcion}</p>
                    </div>

                    <div className="space-y-1 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Taller y Próximo Servicio
                      </p>
                      <p className="font-semibold text-slate-900">{r.taller}</p>
                      {r.proximoServicioKm || r.proximoServicioFecha ? (
                        <p className="text-[11px] text-blue-700 font-medium">
                          Próximo:{' '}
                          {r.proximoServicioKm ? `${r.proximoServicioKm.toLocaleString('es-MX')} km` : ''}
                          {r.proximoServicioKm && r.proximoServicioFecha ? ' · ' : ''}
                          {r.proximoServicioFecha ? formatDate(r.proximoServicioFecha) : ''}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-400">Sin recordatorio programado</p>
                      )}
                    </div>

                    <div className="space-y-0.5 xl:pl-4 xl:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Costo del Servicio
                      </p>
                      <p className="font-mono font-extrabold text-rose-700 text-base">
                        {formatMoney(r.costo)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Mantenimiento */}
      {editorOpen && (() => {
        const selectedVeh = fleetVehicles.find((v) => String(v.id) === String(form.vehiculoId));
        return createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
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
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                      {editing ? 'Editar Orden de Mantenimiento' : 'Registrar Mantenimiento o Servicio'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Si el estatus es <span className="font-semibold text-amber-700">En Proceso</span>, la unidad pasará automáticamente a Mantenimiento.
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

              {/* Cuerpo con secciones formales */}
              <form
                id="maintenance-editor-form"
                onSubmit={handleSave}
                className="flex-1 min-h-0 overflow-y-auto bg-slate-50/70 p-5 sm:p-6 space-y-4 text-xs"
              >
                {/* Bloque 1: Unidad de la Flotilla */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                          Unidad de la Flotilla *
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Selecciona el vehículo al que se realizó o programó el servicio.
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
                      {fleetVehicles.length} {fleetVehicles.length === 1 ? 'unidad' : 'unidades'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {fleetVehicles.map((v) => {
                      const isSelected = String(form.vehiculoId) === String(v.id);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleVehicleSelectChange(String(v.id))}
                          className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
                          }`}
                        >
                          {v.imagenPrincipal ? (
                            <img
                              src={v.imagenPrincipal}
                              alt={`${v.marca} ${v.modelo}`}
                              className="w-16 h-11 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Car className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 leading-snug">
                              {v.marca} {v.modelo}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                              <span>{v.anio}</span>
                              <span className="font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px]">
                                {v.placas}
                              </span>
                              <span className="font-mono">
                                {Number(v.kilometraje || 0).toLocaleString('es-MX')} km
                              </span>
                            </div>
                          </div>
                          {isSelected ? (
                            <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Bloque 2: Detalles del Mantenimiento / Servicio */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                        Detalles del Mantenimiento / Servicio
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Elige un servicio del catálogo o escríbelo manualmente si es específico.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="text-slate-700 font-semibold">Tipo de Servicio *</label>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              tipo: prev.tipo === 'OTRO' ? 'SERVICIO_GENERAL' : 'OTRO',
                            }))
                          }
                          className="text-[11px] font-semibold text-blue-700 hover:text-blue-600 underline underline-offset-2"
                        >
                          {form.tipo === 'OTRO' ? 'Usar lista' : 'Escribir otro'}
                        </button>
                      </div>
                      <select
                        required
                        value={form.tipo}
                        onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                        className={FORM_INPUT_CLS}
                      >
                        {SERVICE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Estado del Servicio *
                      </label>
                      <select
                        required
                        value={form.estado}
                        onChange={(e) => setForm({ ...form, estado: e.target.value as any })}
                        className={FORM_INPUT_CLS}
                      >
                        <option value="REALIZADO">Realizado</option>
                        <option value="EN_PROCESO">En Proceso (unidad en taller)</option>
                        <option value="PROGRAMADO">Programado</option>
                      </select>
                    </div>

                    {form.tipo === 'OTRO' && (
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-blue-50/40 border border-blue-200 space-y-1.5">
                        <label className="block text-blue-900 font-bold">
                          Especifica el tipo de mantenimiento realizado *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          autoFocus
                          value={form.tipoPersonalizado}
                          onChange={(e) => setForm({ ...form, tipoPersonalizado: e.target.value })}
                          placeholder="Ej. Cambio de amortiguadores, clutch, batería, hojalatería..."
                          className="w-full bg-white border border-blue-400 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs sm:text-[13px] placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 transition-all"
                        />
                        <p className="text-[11px] text-slate-500">
                          Este nombre aparecerá en la bitácora, en el historial del vehículo y en los reportes PDF.
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Fecha del Servicio *
                      </label>
                      <input
                        type="date"
                        required
                        value={form.fecha}
                        onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Kilometraje Actual *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          required
                          value={form.kilometraje}
                          onChange={(e) => setForm({ ...form, kilometraje: e.target.value })}
                          placeholder="Ej. 45000"
                          className={`${FORM_INPUT_CLS} font-mono pr-11`}
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400 pointer-events-none">
                          km
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Costo Total (MXN) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">
                          $
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          required
                          value={form.costo}
                          onChange={(e) => setForm({ ...form, costo: e.target.value })}
                          placeholder="1,850.00"
                          className={`${FORM_INPUT_CLS} font-mono pl-7 pr-12`}
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400 pointer-events-none">
                          MXN
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Taller / Agencia / Proveedor *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.taller}
                        onChange={(e) => setForm({ ...form, taller: e.target.value })}
                        placeholder="Ej. Agencia Nissan Pachuca / Taller López"
                        className={FORM_INPUT_CLS}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Descripción de Trabajos Realizados *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={form.descripcion}
                        onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                        placeholder="Detalla qué se le hizo al vehículo (cambio de aceite sintético 5W-30, filtros, revisión de frenos, refacciones, etc.)"
                        className={`${FORM_INPUT_CLS} resize-none`}
                      />
                    </div>
                  </div>
                </section>
              </form>

              {/* Pie fijo con resumen de unidad */}
              <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="text-xs text-slate-600 min-w-0 truncate">
                  {selectedVeh ? (
                    <span>
                      Unidad:{' '}
                      <strong className="text-slate-900">
                        {selectedVeh.marca} {selectedVeh.modelo}
                      </strong>{' '}
                      · <span className="font-mono font-semibold text-blue-700">{selectedVeh.placas}</span>
                    </span>
                  ) : (
                    <span className="text-amber-700 font-medium">Selecciona una unidad para continuar</span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    form="maintenance-editor-form"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-colors"
                  >
                    {isSaving ? 'Guardando...' : editing ? 'Actualizar Servicio' : 'Guardar Mantenimiento'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
};
