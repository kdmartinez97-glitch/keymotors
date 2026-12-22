import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  TrendingUp,
  Car,
  DollarSign,
  Wrench,
  RefreshCw,
  Download,
  Search,
  Eye,
  X,
  Award,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  buildGroupedExpenseRows,
  buildGroupedPdfRows,
  generateCorporatePdfReport,
} from '../../utils/corporatePdfReport';

interface VehicleRentalItem {
  id: number;
  codigoReservacion: string;
  fechaInicio: string;
  fechaFin: string;
  numDias: number;
  total: number;
  estado: string;
  clienteNombre: string;
}

interface VehicleMaintItem {
  id: number;
  tipo: string;
  fecha: string;
  costo: number;
  taller: string;
  estado: string;
  descripcion: string;
}

interface VehicleExpenseItem {
  id: number;
  categoria: string;
  fecha: string;
  importe: number;
  descripcion: string;
  proveedor?: string;
  metodoPago: string;
}

interface VehicleIncomeRow {
  id: number;
  marca: string;
  modelo: string;
  anio: number;
  placas: string;
  estado: string;
  kilometraje: number;
  imagenPrincipal: string;
  ingresosTotales: number;
  totalRentas: number;
  diasRentados: number;
  rentasActivas: number;
  rentasFinalizadas: number;
  gastosDirectos: number;
  costoMantenimientos: number;
  egresosTotales: number;
  utilidadNeta: number;
  margenNeto: number;
  ticketPromedio: number;
  totalMantenimientos: number;
  participacionPct: number;
  ultimasRentas: VehicleRentalItem[];
  ultimosMantenimientos: VehicleMaintItem[];
  ultimosGastos?: VehicleExpenseItem[];
}

interface FleetIncomeSummary {
  totalIngresosFlotilla: number;
  totalEgresosFlotilla: number;
  totalUtilidadFlotilla: number;
  margenGlobal: number;
  totalRentasFlotilla: number;
  vehiculoTop: {
    id: number;
    nombre: string;
    placas: string;
    ingresosTotales: number;
  } | null;
}

const formatMoney = (n: number) => `$${Math.round(n || 0).toLocaleString('es-MX')} MXN`;

const formatDate = (val?: string) => {
  if (!val) return '—';
  const d = new Date(val.includes('T') ? val : `${val}T12:00:00`);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const VEHICLE_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  DISPONIBLE: { label: 'Disponible', cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25' },
  RESERVADO: { label: 'Reservado', cls: 'bg-blue-500/10 text-blue-700 border-blue-500/25' },
  EN_USO: { label: 'En Renta', cls: 'bg-cyan-500/10 text-cyan-700 border-cyan-500/25' },
  MANTENIMIENTO: { label: 'En Mantenimiento', cls: 'bg-amber-500/10 text-amber-700 border-amber-500/25' },
  FUERA_SERVICIO: { label: 'Fuera de Servicio', cls: 'bg-rose-500/10 text-rose-700 border-rose-500/25' },
};

const TIPO_MANT_LABELS: Record<string, string> = {
  SERVICIO_GENERAL: 'Servicio General',
  CAMBIO_ACEITE: 'Cambio de Aceite',
  PREVENTIVO: 'Preventivo',
  CORRECTIVO: 'Correctivo',
  FRENOS: 'Frenos',
  NEUMATICOS: 'Llantas / Alineación',
  VERIFICACION: 'Verificación',
  ESTETICA: 'Estética / Lavado',
};

export const AdminVehicleIncomeSection: React.FC = () => {
  const [rows, setRows] = useState<VehicleIncomeRow[]>([]);
  const [summary, setSummary] = useState<FleetIncomeSummary>({
    totalIngresosFlotilla: 0,
    totalEgresosFlotilla: 0,
    totalUtilidadFlotilla: 0,
    margenGlobal: 0,
    totalRentasFlotilla: 0,
    vehiculoTop: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'ingresos' | 'utilidad' | 'rentas'>('ingresos');
  const [selected, setSelected] = useState<VehicleIncomeRow | null>(null);
  const hasLoadedRef = useRef(false);

  const loadData = useCallback(async () => {
    if (!hasLoadedRef.current) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);
    try {
      const res: any = await api.get('/finanzas/ingresos-vehiculos');
      if (res?.success && res.data) {
        hasLoadedRef.current = true;
        setRows(res.data.vehiculos || []);
        setSummary(
          res.data.resumen || {
            totalIngresosFlotilla: 0,
            totalEgresosFlotilla: 0,
            totalUtilidadFlotilla: 0,
            margenGlobal: 0,
            totalRentasFlotilla: 0,
            vehiculoTop: null,
          }
        );
      } else {
        setError('No fue posible cargar los ingresos por vehículo.');
      }
    } catch (err: any) {
      setError(err?.message || 'Error al consultar la base de datos.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((v) => {
      if (!q) return true;
      return `${v.marca} ${v.modelo} ${v.placas} ${v.anio}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'utilidad') return b.utilidadNeta - a.utilidadNeta;
      if (sortBy === 'rentas') return b.totalRentas - a.totalRentas;
      return b.ingresosTotales - a.ingresosTotales;
    });
  }, [rows, search, sortBy]);

  const handleExportPDF = async () => {
    const EXPENSE_CAT_LABELS: Record<string, string> = {
      MANTENIMIENTO: 'Mantenimiento',
      GASOLINA: 'Combustible',
      REPARACION: 'Reparación',
      SEGURO: 'Póliza / Seguro',
      SUELDO_CHOFER: 'Nómina / Personal',
      COMISION: 'Comisiones',
      LAVADO: 'Estética / Lavado',
      OTRO: 'Gasto General',
    };

    const egresosDetallados = filtered.flatMap((v) => {
      const vehLabel = `${v.marca} ${v.modelo} (${v.placas})`;
      const gastosRows = (v.ultimosGastos || []).map((g) => ({
        groupKey: String(v.id),
        fecha: g.fecha,
        vehiculo: vehLabel,
        tipo: 'Gasto Operativo',
        rubro: EXPENSE_CAT_LABELS[g.categoria] || g.categoria,
        descripcion: g.descripcion,
        proveedor: g.proveedor || '—',
        monto: Number(g.importe || 0),
      }));
      const mantRows = (v.ultimosMantenimientos || []).map((m) => ({
        groupKey: String(v.id),
        fecha: m.fecha,
        vehiculo: vehLabel,
        tipo: 'Mantenimiento',
        rubro: TIPO_MANT_LABELS[m.tipo] || m.tipo,
        descripcion: m.descripcion,
        proveedor: m.taller || '—',
        monto: Number(m.costo || 0),
      }));
      return [...gastosRows, ...mantRows];
    });

    const totalEgresosDetallados = egresosDetallados.reduce((s, e) => s + e.monto, 0);

    const rentasDetalladas = filtered.flatMap((v) => {
      const vehLabel = `${v.marca} ${v.modelo} (${v.placas})`;
      return (v.ultimasRentas || []).map((r) => ({
        groupKey: String(v.id),
        vehiculo: vehLabel,
        folio: r.codigoReservacion,
        cliente: r.clienteNombre,
        fechaInicio: r.fechaInicio,
        periodo: `${r.fechaInicio} a ${r.fechaFin}`,
        diasEstado: `${r.numDias}d • ${r.estado}`,
        total: Number(r.total || 0),
      }));
    });
    const totalRentasDetalladas = rentasDetalladas.reduce((s, r) => s + r.total, 0);

    const formatUtilidad = (n: number) =>
      n >= 0 ? `+${formatMoney(n)}` : `-${formatMoney(Math.abs(n))}`;

    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'ING',
      title: 'Reporte de Ingresos y Rentabilidad por Vehículo',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Desempeño financiero individual, rentas generadas y detalle de en qué se gastó en cada unidad.`,
      kpis: [
        { label: 'Ingresos Flotilla', value: `+${formatMoney(summary.totalIngresosFlotilla)}`, hint: `${summary.totalRentasFlotilla} renta(s)`, tone: 'emerald' },
        { label: 'Egresos Totales', value: `-${formatMoney(summary.totalEgresosFlotilla)}`, hint: 'Gastos + mantenimientos', tone: 'rose' },
        { label: 'Utilidad Neta', value: formatUtilidad(summary.totalUtilidadFlotilla), hint: 'Flujo neto real', tone: summary.totalUtilidadFlotilla >= 0 ? 'emerald' : 'rose' },
        { label: 'Margen Global', value: `${summary.margenGlobal}%`, hint: summary.vehiculoTop ? `Líder: ${summary.vehiculoTop.placas}` : 'Sin datos', tone: 'navy' },
      ],
      sections: [
        {
          title: 'Rentabilidad por Unidad',
          incomeColumns: [4],
          expenseColumns: [5, 6],
          head: ['Vehículo', 'Placas', 'Rentas', 'Días', 'Ingresos', 'Gastos', 'Mantenimientos', 'Utilidad Neta', 'Margen'],
          body: filtered.map((v) => [
            `${v.marca} ${v.modelo} (${v.anio})`,
            v.placas,
            String(v.totalRentas),
            String(v.diasRentados),
            v.ingresosTotales > 0 ? `+${formatMoney(v.ingresosTotales)}` : '$0 MXN',
            v.gastosDirectos > 0 ? `-${formatMoney(v.gastosDirectos)}` : '$0 MXN',
            v.costoMantenimientos > 0 ? `-${formatMoney(v.costoMantenimientos)}` : '$0 MXN',
            formatUtilidad(v.utilidadNeta),
            `${v.margenNeto}%`,
          ]),
          foot: filtered.length > 0
            ? [
                'TOTAL FLOTILLA',
                `${filtered.length} unid.`,
                String(filtered.reduce((s, v) => s + v.totalRentas, 0)),
                String(filtered.reduce((s, v) => s + v.diasRentados, 0)),
                `+${formatMoney(filtered.reduce((s, v) => s + v.ingresosTotales, 0))}`,
                (() => {
                  const totalG = filtered.reduce((s, v) => s + v.gastosDirectos, 0);
                  return totalG > 0 ? `-${formatMoney(totalG)}` : '$0 MXN';
                })(),
                (() => {
                  const totalM = filtered.reduce((s, v) => s + v.costoMantenimientos, 0);
                  return totalM > 0 ? `-${formatMoney(totalM)}` : '$0 MXN';
                })(),
                formatUtilidad(filtered.reduce((s, v) => s + v.utilidadNeta, 0)),
                `${summary.margenGlobal}%`,
              ]
            : undefined,
          columnStyles: {
            2: { halign: 'center' },
            3: { halign: 'center' },
            4: { halign: 'right' },
            5: { halign: 'right' },
            6: { halign: 'right' },
            7: { halign: 'right', fontStyle: 'bold' },
            8: { halign: 'center' },
          },
          didParseCell: (data) => {
            if ((data.section === 'body' || data.section === 'foot') && data.column.index === 7) {
              const txt = String(data.cell.raw ?? '').trim();
              if (txt.startsWith('-')) {
                data.cell.styles.textColor = [190, 18, 60];
              } else {
                data.cell.styles.textColor = [4, 120, 87];
              }
              data.cell.styles.fontStyle = 'bold';
            }
          },
          emptyMessage: 'No hay unidades para mostrar en este corte.',
        },
        {
          title: 'Detalle de Ingresos y Ganancias por Vehículo (Rentas Realizadas)',
          tone: 'income',
          incomeColumns: [5],
          head: ['Folio', 'Vehículo / Placas', 'Cliente', 'Periodo', 'Días / Estado', 'Ingreso (MXN)'],
          body: buildGroupedPdfRows({
            items: rentasDetalladas,
            totalColumns: 6,
            amountColumnIndex: 5,
            tone: 'income',
            getGroupKey: (r) => r.groupKey,
            getGroupTitle: (r) => r.vehiculo,
            getAmount: (r) => r.total,
            getSortKey: (r) => r.fechaInicio,
            preserveGroupOrder: true,
            itemSingular: 'renta',
            itemPlural: 'rentas',
            formatMoney,
            mapRow: (r) => [
              r.folio,
              r.vehiculo,
              r.cliente,
              r.periodo,
              r.diasEstado,
              `+${formatMoney(r.total)}`,
            ],
          }),
          foot: rentasDetalladas.length > 0
            ? ['TOTAL INGRESOS', `${rentasDetalladas.length} renta(s)`, '', '', 'Ingresos brutos de las unidades', `+${formatMoney(totalRentasDetalladas)}`]
            : undefined,
          columnStyles: {
            0: { cellWidth: 28, halign: 'center' },
            1: { cellWidth: 48 },
            3: { cellWidth: 40, halign: 'center' },
            4: { cellWidth: 32, halign: 'center' },
            5: { halign: 'right', fontStyle: 'bold' },
          },
          emptyMessage: 'No hay rentas registradas para estas unidades.',
        },
        {
          title: 'Detalle de Gastos y Mantenimientos por Vehículo (¿En qué se gastó?)',
          tone: 'expense',
          expenseColumns: [6],
          head: ['Fecha', 'Vehículo / Placas', 'Tipo', 'Rubro / Servicio', 'En qué se gastó (Descripción)', 'Proveedor / Taller', 'Costo (MXN)'],
          body: buildGroupedExpenseRows({
            items: egresosDetallados,
            totalColumns: 7,
            amountColumnIndex: 6,
            getGroupKey: (e) => e.groupKey,
            getGroupTitle: (e) => e.vehiculo,
            getAmount: (e) => e.monto,
            getSortDate: (e) => e.fecha,
            preserveGroupOrder: true,
            itemSingular: 'registro',
            itemPlural: 'registros',
            formatMoney,
            mapRow: (e) => [
              e.fecha,
              e.vehiculo,
              e.tipo,
              e.rubro,
              e.descripcion,
              e.proveedor,
              `-${formatMoney(e.monto)}`,
            ],
          }),
          foot: egresosDetallados.length > 0
            ? ['TOTAL EGRESOS', `${egresosDetallados.length} registro(s)`, '', '', 'Total gastado en las unidades listadas', '', `-${formatMoney(totalEgresosDetallados)}`]
            : undefined,
          columnStyles: {
            0: { cellWidth: 20, halign: 'center' },
            1: { cellWidth: 38 },
            2: { cellWidth: 26, halign: 'center' },
            3: { cellWidth: 28 },
            4: { cellWidth: 74 },
            6: { halign: 'right', fontStyle: 'bold' },
          },
          emptyMessage: 'No hay gastos ni mantenimientos asociados a estas unidades.',
        },
      ],
      filename: `KEYMOTORS_Ingresos_Vehiculos_${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Ingresos por Vehículo
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/25">
              Rentabilidad real por unidad
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Consulta cuánto ha generado cada automóvil, cuántas rentas acumula, sus gastos/mantenimientos y su utilidad neta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Actualizando...' : 'Sincronizar'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Ingresos de Flotilla</p>
            <p className="text-2xl font-extrabold text-emerald-700 font-mono">
              {isLoading ? '—' : formatMoney(summary.totalIngresosFlotilla)}
            </p>
            <p className="text-[11px] text-slate-500">{summary.totalRentasFlotilla} renta(s) contabilizadas</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-700">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Gastos y Mantenimientos</p>
            <p className="text-2xl font-extrabold text-rose-700 font-mono">
              {isLoading ? '—' : formatMoney(summary.totalEgresosFlotilla)}
            </p>
            <p className="text-[11px] text-slate-500">Costos directos por unidad</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-700">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium">Utilidad Neta Flotilla</p>
            <p
              className={`text-2xl font-extrabold font-mono ${
                summary.totalUtilidadFlotilla >= 0 ? 'text-slate-900' : 'text-rose-700'
              }`}
            >
              {isLoading ? '—' : formatMoney(summary.totalUtilidadFlotilla)}
            </p>
            <p className="text-[11px] text-blue-700 font-semibold">Margen global: {summary.margenGlobal}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-700">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 flex items-start justify-between">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-slate-500 font-medium">Unidad Más Rentable</p>
            <p className="text-sm font-extrabold text-slate-900 truncate">
              {isLoading ? '—' : summary.vehiculoTop ? summary.vehiculoTop.nombre : 'Sin rentas aún'}
            </p>
            <p className="text-[11px] text-amber-700 font-mono font-semibold">
              {summary.vehiculoTop ? `${formatMoney(summary.vehiculoTop.ingresosTotales)} (${summary.vehiculoTop.placas})` : '—'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-700 shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Buscador y ordenamiento */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar vehículo por marca, modelo, año o placas..."
            className="w-full rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          <option value="ingresos">Ordenar: Mayor ingreso</option>
          <option value="utilidad">Ordenar: Mayor utilidad neta</option>
          <option value="rentas">Ordenar: Más rentas</option>
        </select>
      </div>

      {/* Lista de tarjetas independientes por vehículo */}
      <div className="glass-panel rounded-3xl border border-slate-200 overflow-hidden">
        {error ? (
          <div className="p-10 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
            <p className="text-sm font-bold text-slate-900">Error al cargar datos</p>
            <p className="text-xs text-slate-500">{error}</p>
          </div>
        ) : isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Calculando ingresos por vehículo...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No se encontraron vehículos que coincidan con tu búsqueda.
          </div>
        ) : (
          <div className="p-4 sm:p-5 bg-slate-100/80 space-y-4">
            {filtered.map((v, idx) => {
              const st = VEHICLE_STATUS_BADGE[v.estado] || {
                label: v.estado,
                cls: 'bg-slate-100 text-slate-700 border-slate-200',
              };
              const isTop = idx === 0 && v.ingresosTotales > 0;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelected(v)}
                  className={`rounded-2xl bg-white border border-slate-200 border-l-4 ${
                    isTop ? 'border-l-amber-500' : 'border-l-blue-600'
                  } shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer overflow-hidden`}
                >
                  {/* Banda superior */}
                  <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                          isTop
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="w-14 h-9 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={v.imagenPrincipal || '/cars/versa-negro.jpg'}
                          alt={v.modelo}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm">
                            {v.marca} {v.modelo} ({v.anio})
                          </h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">
                          Placas: {v.placas} · {v.kilometraje.toLocaleString('es-MX')} km
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(v);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                      <span>Ver detalle</span>
                    </button>
                  </div>

                  {/* 4 columnas con divisores */}
                  <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-0 xl:divide-x xl:divide-slate-200/70 text-xs">
                    <div className="space-y-1.5 xl:pr-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Ingresos Generados
                      </p>
                      <p className="font-mono font-extrabold text-emerald-700 text-base">
                        {formatMoney(v.ingresosTotales)}
                      </p>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${v.ingresosTotales > 0 ? Math.max(6, v.participacionPct) : 0}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500">{v.participacionPct}% del total de la flotilla</p>
                    </div>

                    <div className="space-y-1 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Rentas Realizadas
                      </p>
                      <p className="font-bold text-slate-900 text-sm">
                        {v.totalRentas} {v.totalRentas === 1 ? 'renta' : 'rentas'}{' '}
                        <span className="font-normal text-slate-500">({v.diasRentados} días)</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Ticket promedio: <strong className="font-mono text-slate-700">{formatMoney(v.ticketPromedio)}</strong>
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {v.rentasActivas} activa(s) · {v.rentasFinalizadas} finalizada(s)
                      </p>
                    </div>

                    <div className="space-y-1 xl:px-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Costos de la Unidad
                      </p>
                      <p className="font-mono font-bold text-rose-700 text-sm">
                        {formatMoney(v.egresosTotales)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Gastos: <span className="font-mono">{formatMoney(v.gastosDirectos)}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Mant. ({v.totalMantenimientos}):{' '}
                        <span className="font-mono">{formatMoney(v.costoMantenimientos)}</span>
                      </p>
                    </div>

                    <div className="space-y-1 xl:pl-4 xl:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Utilidad Neta
                      </p>
                      <p
                        className={`font-mono font-extrabold text-base ${
                          v.utilidadNeta >= 0 ? 'text-slate-900' : 'text-rose-700'
                        }`}
                      >
                        {formatMoney(v.utilidadNeta)}
                      </p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          v.utilidadNeta >= 0
                            ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                            : 'bg-rose-500/10 text-rose-700 border-rose-500/25'
                        }`}
                      >
                        Margen: {v.margenNeto}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de detalle por vehículo */}
      {selected &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => setSelected(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[85vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-11 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={selected.imagenPrincipal || '/cars/versa-negro.jpg'}
                      alt={selected.modelo}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold text-slate-900 truncate">
                      {selected.marca} {selected.modelo} ({selected.anio})
                    </h3>
                    <p className="text-xs font-mono text-slate-500">
                      Placas: {selected.placas} · {selected.kilometraje.toLocaleString('es-MX')} km
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto space-y-5 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Ingresos</p>
                    <p className="text-lg font-extrabold font-mono text-emerald-800">
                      {formatMoney(selected.ingresosTotales)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                    <p className="text-[10px] font-bold uppercase text-rose-700">Costos</p>
                    <p className="text-lg font-extrabold font-mono text-rose-800">
                      {formatMoney(selected.egresosTotales)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                    <p className="text-[10px] font-bold uppercase text-blue-700">Utilidad Neta</p>
                    <p className="text-lg font-extrabold font-mono text-blue-900">
                      {formatMoney(selected.utilidadNeta)}
                    </p>
                  </div>
                </div>

                {/* Rentas */}
                <div className="space-y-2.5">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    Historial de Rentas ({selected.ultimasRentas.length})
                  </h4>
                  {selected.ultimasRentas.length === 0 ? (
                    <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                      Esta unidad aún no tiene rentas registradas.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                      {selected.ultimasRentas.map((r) => (
                        <div key={r.id} className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900">
                              <span className="font-mono text-blue-700">{r.codigoReservacion}</span> · {r.clienteNombre}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatDate(r.fechaInicio)} → {formatDate(r.fechaFin)} ({r.numDias} {r.numDias === 1 ? 'día' : 'días'}) · {r.estado}
                            </p>
                          </div>
                          <span className="font-mono font-extrabold text-emerald-700">
                            {formatMoney(r.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mantenimientos */}
                <div className="space-y-2.5">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                    <Wrench className="w-4 h-4 text-amber-600" />
                    Mantenimientos y Servicios ({selected.ultimosMantenimientos.length})
                  </h4>
                  {selected.ultimosMantenimientos.length === 0 ? (
                    <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                      Sin mantenimientos registrados para esta unidad.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                      {selected.ultimosMantenimientos.map((m) => (
                        <div key={m.id} className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900">
                              {TIPO_MANT_LABELS[m.tipo] || m.tipo} · {m.taller}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatDate(m.fecha)} · {m.descripcion}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-rose-700">
                            -{formatMoney(m.costo)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
