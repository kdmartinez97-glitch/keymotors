import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  RefreshCw,
  Download,
  Plus,
  Edit3,
  Trash2,
  X,
  AlertTriangle,
  Car,
  LogIn,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import {
  buildGroupedExpenseRows,
  buildGroupedPdfRows,
  generateCorporatePdfReport,
} from '../../utils/corporatePdfReport';
import { useAuthStore } from '../../store/useAuthStore';
import { useVehicleStore } from '../../store/useVehicleStore';
import { Expense } from '../../types';

interface ExpenseRecord {
  id: number;
  vehiculoId?: number | null;
  vehiculo?: {
    id: number;
    marca: string;
    modelo: string;
    placas: string;
  } | null;
  categoria: string;
  importe: number;
  fecha: string;
  descripcion: string;
  metodoPago: string;
  proveedor?: string | null;
  registradoPor: string;
}

interface LedgerMovement {
  id: string;
  registroId: number;
  tipo: 'INGRESO' | 'EGRESO';
  referencia: string;
  categoria: string;
  concepto: string;
  unidad: string;
  metodoPago: string;
  proveedor?: string;
  estado: string;
  fecha: string;
  importe: number;
}

interface CategorySummary {
  categoria: string;
  total: number;
  cantidad: number;
}

interface FinanceSummaryResponse {
  ingresosTotales: number;
  gastosTotales: number;
  gananciaNeta: number;
  margenNeto: number;
  totalReservaciones: number;
  totalGastosRegistrados: number;
  ticketPromedioIngreso: number;
  gastoPromedio: number;
  gastosPorCategoria: CategorySummary[];
  gastos: ExpenseRecord[];
  ingresos: LedgerMovement[];
  movimientos: LedgerMovement[];
}

interface AdminFinanceSectionProps {
  mode?: 'finanzas' | 'gastos';
  onExpensesChange?: (expenses: Expense[]) => void;
}

const CATEGORY_META: Record<string, { label: string; badge: string; bar: string }> = {
  MANTENIMIENTO: {
    label: 'Mantenimiento',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    bar: 'from-amber-500 to-amber-300',
  },
  GASOLINA: {
    label: 'Combustible',
    badge: 'bg-orange-500/10 text-orange-300 border-orange-500/25',
    bar: 'from-orange-500 to-amber-400',
  },
  REPARACION: {
    label: 'Reparación',
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    bar: 'from-rose-500 to-pink-400',
  },
  SEGURO: {
    label: 'Póliza / Seguro',
    badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
    bar: 'from-indigo-500 to-blue-400',
  },
  SUELDO_CHOFER: {
    label: 'Nómina / Personal',
    badge: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
    bar: 'from-cyan-500 to-sky-400',
  },
  COMISION: {
    label: 'Comisiones',
    badge: 'bg-violet-500/10 text-violet-300 border-violet-500/25',
    bar: 'from-violet-500 to-purple-400',
  },
  LAVADO: {
    label: 'Estética / Lavado',
    badge: 'bg-teal-500/10 text-teal-300 border-teal-500/25',
    bar: 'from-teal-500 to-emerald-400',
  },
  OTRO: {
    label: 'Gasto General',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    bar: 'from-slate-500 to-slate-300',
  },
  RENTA_VEHICULO: {
    label: 'Renta Vehicular',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    bar: 'from-emerald-500 to-teal-400',
  },
  RENTA_CON_CHOFER: {
    label: 'Renta Vehicular',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    bar: 'from-emerald-500 to-cyan-400',
  },
};

const PAYMENT_LABELS: Record<string, string> = {
  TRANSFERENCIA: 'Transferencia SPEI',
  TARJETA: 'Tarjeta Corporativa',
  EFECTIVO: 'Caja / Efectivo',
  CONTRATO: 'Contrato de Renta',
};

const formatDate = (value?: string) => {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatMoney = (value: number) =>
  `$${Math.abs(value || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MXN`;

const formatSignedMoney = (value: number) =>
  `${value < 0 ? '-' : ''}$${Math.abs(value || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} MXN`;

const getTodayStr = () => new Date().toISOString().split('T')[0];

export const AdminFinanceSection: React.FC<AdminFinanceSectionProps> = ({
  mode = 'finanzas',
  onExpensesChange,
}) => {
  const { user, login } = useAuthStore();
  const { vehicles: storeVehicles, fetchVehicles } = useVehicleStore();
  const [summary, setSummary] = useState<FinanceSummaryResponse | null>(null);
  const [vehiclesCatalog, setVehiclesCatalog] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const hasLoadedRef = useRef(false);
  const onExpensesChangeRef = useRef(onExpensesChange);
  onExpensesChangeRef.current = onExpensesChange;

  // Sub-pestaña contable y filtros
  const [activeLedgerTab, setActiveLedgerTab] = useState<'mayor' | 'gastos' | 'ingresos'>(
    mode === 'gastos' ? 'gastos' : 'mayor'
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('TODAS');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal Crear / Editar Gasto
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    categoria: 'MANTENIMIENTO',
    importe: '',
    fecha: getTodayStr(),
    vehiculoId: '',
    metodoPago: 'TRANSFERENCIA',
    proveedor: '',
    descripcion: '',
  });

  // Reconexión rápida de sesión
  const [reauthEmail, setReauthEmail] = useState(user?.email || 'admin@keymotors.mx');
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthLoading, setReauthLoading] = useState(false);

  useEffect(() => {
    setActiveLedgerTab(mode === 'gastos' ? 'gastos' : 'mayor');
  }, [mode]);

  const loadVehiclesCatalog = useCallback(async () => {
    try {
      const resVehicles: any = await api.get('/vehiculos');
      if (resVehicles?.success && Array.isArray(resVehicles.data)) {
        setVehiclesCatalog(resVehicles.data);
      }
    } catch {
      fetchVehicles();
    }
  }, [fetchVehicles]);

  const fleetVehicles = useMemo(
    () => (vehiclesCatalog.length > 0 ? vehiclesCatalog : storeVehicles),
    [vehiclesCatalog, storeVehicles]
  );

  const loadFinance = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);
    setIsAuthError(false);

    try {
      const resFinance: any = await api.get('/finanzas/resumen');

      if (resFinance?.success && resFinance.data) {
        hasLoadedRef.current = true;
        setSummary(resFinance.data);
        setLastUpdated(new Date());
        if (Array.isArray(resFinance.data.gastos)) {
          onExpensesChangeRef.current?.(resFinance.data.gastos);
        }
      } else {
        setError('No fue posible calcular el flujo contable.');
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      const tokenIssue = /token|sesión|acceso|autorizado|expirado|inválido/i.test(msg);
      setIsAuthError(tokenIssue);
      setError(
        tokenIssue
          ? 'Tu sesión actual se inició en modo local antes de encender el servidor. Confirma tu contraseña de administrador para consultar libros contables reales.'
          : 'No se pudo conectar con el servidor backend (puerto 5000).'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFinance();
    loadVehiclesCatalog();
  }, [loadFinance, loadVehiclesCatalog]);

  const handleQuickReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reauthEmail || !reauthPassword) return;
    setReauthLoading(true);
    const res = await login(reauthEmail, reauthPassword);
    setReauthLoading(false);
    if (res.success) {
      setReauthPassword('');
      await loadFinance();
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

  const filteredMovements = useMemo(() => {
    const list = summary?.movimientos || [];
    const q = search.trim().toLowerCase();
    return list.filter((m) => {
      if (categoryFilter !== 'TODAS' && m.categoria !== categoryFilter) return false;
      if (dateFrom && String(m.fecha).slice(0, 10) < dateFrom) return false;
      if (dateTo && String(m.fecha).slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return [m.referencia, m.concepto, m.unidad, m.proveedor, m.categoria]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [summary, search, categoryFilter, dateFrom, dateTo]);

  const filteredExpenses = useMemo(() => {
    const list = summary?.gastos || [];
    const q = search.trim().toLowerCase();
    return list.filter((g) => {
      if (categoryFilter !== 'TODAS' && g.categoria !== categoryFilter) return false;
      if (dateFrom && String(g.fecha).slice(0, 10) < dateFrom) return false;
      if (dateTo && String(g.fecha).slice(0, 10) > dateTo) return false;
      if (!q) return true;
      const vehStr = g.vehiculo ? `${g.vehiculo.marca} ${g.vehiculo.modelo} ${g.vehiculo.placas}` : '';
      return [`POL-${String(g.id).padStart(4, '0')}`, g.descripcion, g.proveedor, g.categoria, vehStr]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [summary, search, categoryFilter, dateFrom, dateTo]);

  const filteredIncomes = useMemo(() => {
    const list = summary?.ingresos || [];
    const q = search.trim().toLowerCase();
    return list.filter((ing) => {
      if (dateFrom && String(ing.fecha).slice(0, 10) < dateFrom) return false;
      if (dateTo && String(ing.fecha).slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return [ing.referencia, ing.concepto, ing.unidad]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [summary, search, dateFrom, dateTo]);

  const openCreateExpense = () => {
    if (vehiclesCatalog.length === 0) {
      loadVehiclesCatalog();
    }
    setEditingExpense(null);
    setForm({
      categoria: 'MANTENIMIENTO',
      importe: '',
      fecha: getTodayStr(),
      vehiculoId: '',
      metodoPago: 'TRANSFERENCIA',
      proveedor: '',
      descripcion: '',
    });
    setEditorOpen(true);
  };

  const openEditExpense = (expense: ExpenseRecord) => {
    if (vehiclesCatalog.length === 0) {
      loadVehiclesCatalog();
    }
    setEditingExpense(expense);
    setForm({
      categoria: expense.categoria || 'OTRO',
      importe: String(expense.importe || ''),
      fecha: expense.fecha || getTodayStr(),
      vehiculoId: expense.vehiculoId ? String(expense.vehiculoId) : '',
      metodoPago: expense.metodoPago || 'TRANSFERENCIA',
      proveedor: expense.proveedor || '',
      descripcion: expense.descripcion || '',
    });
    setEditorOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const monto = parseFloat(form.importe);
    if (!Number.isFinite(monto) || monto <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Importe inválido',
        text: 'Ingresa un monto numérico mayor a $0 MXN.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        categoria: form.categoria,
        importe: monto,
        fecha: form.fecha,
        vehiculoId: form.vehiculoId ? Number(form.vehiculoId) : null,
        metodoPago: form.metodoPago,
        proveedor: form.proveedor,
        descripcion: form.descripcion,
      };

      if (editingExpense) {
        const res: any = await api.put(`/finanzas/gastos/${editingExpense.id}`, payload);
        if (res?.success) {
          setEditorOpen(false);
          await loadFinance();
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Póliza de gasto actualizada',
            showConfirmButton: false,
            timer: 2000,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      } else {
        const res: any = await api.post('/finanzas/gastos', payload);
        if (res?.success) {
          setEditorOpen(false);
          await loadFinance();
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Gasto registrado en libros contables',
            showConfirmButton: false,
            timer: 2200,
            background: '#FFFFFF',
            color: '#0F172A',
          });
        }
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar la póliza',
        text: err?.message || 'Revisa los datos capturados.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExpense = async (expense: ExpenseRecord) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: `¿Eliminar póliza POL-${String(expense.id).padStart(4, '0')}?`,
      text: `Se eliminará el cargo por ${formatMoney(expense.importe)} (${expense.descripcion}) del balance contable.`,
      showCancelButton: true,
      confirmButtonText: 'Eliminar póliza',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#E11D48',
      background: '#FFFFFF',
      color: '#0F172A',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res: any = await api.delete(`/finanzas/gastos/${expense.id}`);
      if (res?.success) {
        await loadFinance();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Póliza eliminada',
          showConfirmButton: false,
          timer: 1800,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'No se pudo eliminar',
        text: err?.message || 'Intenta nuevamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleExportExpensesPDF = async () => {
    const totalGastado = filteredExpenses.reduce((acc, g) => acc + (g.importe || 0), 0);
    const promedio =
      filteredExpenses.length > 0 ? Math.round(totalGastado / filteredExpenses.length) : 0;

    const mapCat: Record<string, { categoria: string; total: number; cantidad: number; conceptos: string[] }> = {};
    filteredExpenses.forEach((g) => {
      const cat = g.categoria || 'OTRO';
      if (!mapCat[cat]) {
        mapCat[cat] = { categoria: cat, total: 0, cantidad: 0, conceptos: [] };
      }
      mapCat[cat].total += g.importe || 0;
      mapCat[cat].cantidad += 1;
      const desc = (g.descripcion || '').trim();
      if (desc && !mapCat[cat].conceptos.includes(desc)) {
        mapCat[cat].conceptos.push(desc);
      }
    });
    const porCategoria = Object.values(mapCat).sort((a, b) => b.total - a.total);
    const topCat = porCategoria[0];

    const periodoStr =
      dateFrom || dateTo
        ? `Periodo: ${dateFrom || 'inicio'} al ${dateTo || getTodayStr()}`
        : `Corte al ${new Date().toLocaleDateString('es-MX')}`;
    const catStr =
      categoryFilter !== 'TODAS'
        ? `  •  Categoría: ${CATEGORY_META[categoryFilter]?.label || categoryFilter}`
        : '  •  Todas las categorías';

    await generateCorporatePdfReport({
      orientation: 'landscape',
      reportCode: 'GAS',
      accentTone: 'rose',
      title: 'Reporte Oficial de Gastos y Egresos',
      subtitle: `${periodoStr}${catStr}  •  Desglose de en qué se gastó el dinero, producto/servicio adquirido, proveedor y costo.`,
      kpis: [
        {
          label: 'Total Gastado',
          value: `-${formatMoney(totalGastado)}`,
          hint: 'Egresos en este corte',
          tone: 'rose',
        },
        {
          label: 'Compras / Pólizas',
          value: String(filteredExpenses.length),
          hint: 'Registros incluidos',
          tone: 'navy',
        },
        {
          label: 'Rubro de Mayor Gasto',
          value: topCat ? CATEGORY_META[topCat.categoria]?.label || topCat.categoria : 'Sin datos',
          hint: topCat ? `-${formatMoney(topCat.total)}` : 'Sin egresos',
          tone: 'rose',
        },
        {
          label: 'Gasto Promedio',
          value: formatMoney(promedio),
          hint: 'Promedio por póliza',
          tone: 'amber',
        },
      ],
      sections: [
        {
          title: 'Resumen: ¿En qué se gastó el dinero?',
          tone: 'expense',
          expenseColumns: [3],
          head: ['Rubro / Categoría', 'Cantidad', 'Conceptos / Productos Incluidos', 'Total Gastado (MXN)', '% del Total'],
          body: porCategoria.map((c) => {
            const pct = totalGastado > 0 ? ((c.total / totalGastado) * 100).toFixed(1) : '0.0';
            const resumenConceptos =
              c.conceptos.length > 3
                ? `${c.conceptos.slice(0, 3).join(' • ')} (+${c.conceptos.length - 3} más)`
                : c.conceptos.join(' • ') || '—';
            return [
              CATEGORY_META[c.categoria]?.label || c.categoria,
              `${c.cantidad} compra(s)`,
              resumenConceptos,
              `-${formatMoney(c.total)}`,
              `${pct}%`,
            ];
          }),
          foot:
            porCategoria.length > 0
              ? ['TOTAL GASTADO', `${filteredExpenses.length} póliza(s)`, 'Consolidado por categoría', `-${formatMoney(totalGastado)}`, '100%']
              : undefined,
          columnStyles: {
            0: { cellWidth: 36 },
            1: { halign: 'center', cellWidth: 24 },
            2: { cellWidth: 128 },
            3: { halign: 'right', fontStyle: 'bold', cellWidth: 36 },
            4: { halign: 'center', cellWidth: 24 },
          },
          emptyMessage: 'No hay gastos registrados con los filtros actuales.',
        },
        {
          title: 'Desglose de Gastos por Vehículo (Producto / Concepto y Costo)',
          tone: 'expense',
          expenseColumns: [7],
          head: [
            'Póliza',
            'Fecha',
            'Categoría',
            'Producto / En qué se gastó',
            'Proveedor / Tienda',
            'Vehículo / Área',
            'Método de Pago',
            'Costo (MXN)',
          ],
          body: buildGroupedExpenseRows({
            items: filteredExpenses,
            totalColumns: 8,
            amountColumnIndex: 7,
            getGroupKey: (g) => (g.vehiculo ? String(g.vehiculo.id) : '__GENERAL__'),
            getGroupTitle: (g) =>
              g.vehiculo
                ? `${g.vehiculo.marca} ${g.vehiculo.modelo} (${g.vehiculo.placas})`
                : 'Operación General (Sin unidad asignada)',
            isGeneralGroup: (g) => !g.vehiculo,
            getAmount: (g) => g.importe || 0,
            getSortDate: (g) => g.fecha,
            formatMoney,
            mapRow: (g) => [
              `POL-${String(g.id).padStart(4, '0')}`,
              g.fecha,
              CATEGORY_META[g.categoria]?.label || g.categoria,
              g.descripcion,
              g.proveedor || '—',
              g.vehiculo
                ? `${g.vehiculo.marca} ${g.vehiculo.modelo} (${g.vehiculo.placas})`
                : 'Operación General',
              PAYMENT_LABELS[g.metodoPago] || g.metodoPago,
              `-${formatMoney(g.importe)}`,
            ],
          }),
          foot:
            filteredExpenses.length > 0
              ? [
                  'TOTAL GENERAL',
                  `${filteredExpenses.length} gasto(s)`,
                  '',
                  'Suma total de erogaciones del corte',
                  '',
                  '',
                  '',
                  `-${formatMoney(totalGastado)}`,
                ]
              : undefined,
          columnStyles: {
            0: { halign: 'center', cellWidth: 20 },
            1: { halign: 'center', cellWidth: 21 },
            2: { cellWidth: 25 },
            3: { cellWidth: 68 },
            7: { halign: 'right', fontStyle: 'bold' },
          },
          emptyMessage: 'No hay compras o gastos registrados en este corte.',
        },
      ],
      filename: `KEYMOTORS_Reporte_Gastos_${getTodayStr()}.pdf`,
    });
  };

  const handleExportPDF = async () => {
    if (!summary) return;
    const totalIngresosFiltrados = filteredIncomes.reduce((acc, i) => acc + (i.importe || 0), 0);
    const totalGastosFiltrados = filteredExpenses.reduce((acc, g) => acc + (g.importe || 0), 0);
    const movsOrdenados = [...filteredMovements].sort((a, b) =>
      String(a.fecha || '').localeCompare(String(b.fecha || ''))
    );

    await generateCorporatePdfReport({
      orientation: 'portrait',
      reportCode: 'FIN',
      title: 'Estado de Resultados y Libro Mayor',
      subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Contabilidad auditada en tiempo real (Utilidad Neta = Ingresos − Pólizas de Gasto).`,
      kpis: [
        { label: 'Ingresos Brutos', value: `+${formatMoney(summary.ingresosTotales)}`, hint: `${summary.totalReservaciones} contrato(s)`, tone: 'emerald' },
        { label: 'Gastos Operativos', value: `-${formatMoney(summary.gastosTotales)}`, hint: `${summary.totalGastosRegistrados} póliza(s)`, tone: 'rose' },
        { label: 'Utilidad Neta', value: formatSignedMoney(summary.gananciaNeta), hint: summary.gananciaNeta >= 0 ? 'Superávit' : 'Déficit', tone: summary.gananciaNeta >= 0 ? 'emerald' : 'rose' },
        { label: 'Margen Neto', value: `${summary.margenNeto}%`, hint: 'Rentabilidad global', tone: 'navy' },
      ],
      sections: [
        {
          title: 'Resumen Contable',
          head: ['Rubro Contable', 'Importe (MXN)', 'Detalle'],
          body: [
            ['Ingresos Brutos por Contratos', `+${formatMoney(summary.ingresosTotales)}`, `${summary.totalReservaciones} contrato(s) efectivos`],
            ['Egresos y Gastos Operativos', `-${formatMoney(summary.gastosTotales)}`, `${summary.totalGastosRegistrados} póliza(s) registradas`],
            [
              'UTILIDAD / BALANCE NETO',
              summary.gananciaNeta >= 0
                ? `+${formatMoney(summary.gananciaNeta)}`
                : `-${formatMoney(summary.gananciaNeta)}`,
              `Margen operativo: ${summary.margenNeto}%`,
            ],
          ],
          columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
          didParseCell: (data) => {
            if (data.section === 'body') {
              if (data.row.index === 0) {
                data.cell.styles.textColor = [4, 120, 87];
                data.cell.styles.fillColor = [240, 253, 244];
                if (data.column.index === 0 || data.column.index === 1) {
                  data.cell.styles.fontStyle = 'bold';
                }
              } else if (data.row.index === 1) {
                data.cell.styles.textColor = [190, 18, 60];
                data.cell.styles.fillColor = [255, 245, 246];
                if (data.column.index === 0 || data.column.index === 1) {
                  data.cell.styles.fontStyle = 'bold';
                }
              } else if (data.row.index === 2) {
                const isPos = summary.gananciaNeta >= 0;
                data.cell.styles.textColor = isPos ? [6, 95, 70] : [159, 18, 57];
                data.cell.styles.fillColor = isPos ? [209, 250, 229] : [255, 228, 230];
                data.cell.styles.fontStyle = 'bold';
              }
            }
          },
        },
        {
          title: 'Desglose de Ingresos / Ganancias por Vehículo',
          tone: 'income',
          incomeColumns: [4],
          head: ['Fecha', 'Folio', 'Cliente y Contrato', 'Estado', 'Ingreso (MXN)'],
          body: buildGroupedPdfRows({
            items: filteredIncomes,
            totalColumns: 5,
            amountColumnIndex: 4,
            tone: 'income',
            getGroupKey: (i) => i.unidad || 'Flotilla',
            getGroupTitle: (i) => i.unidad || 'Flotilla General',
            getAmount: (i) => i.importe || 0,
            getSortKey: (i) => i.fecha,
            itemSingular: 'contrato',
            itemPlural: 'contratos',
            formatMoney,
            mapRow: (i) => [
              i.fecha,
              i.referencia,
              i.concepto,
              i.estado,
              `+${formatMoney(i.importe)}`,
            ],
          }),
          foot:
            filteredIncomes.length > 0
              ? ['TOTAL INGRESOS', `${filteredIncomes.length} contrato(s)`, 'Total facturado en este corte', '', `+${formatMoney(totalIngresosFiltrados)}`]
              : undefined,
          columnStyles: {
            0: { cellWidth: 20, halign: 'center' },
            1: { cellWidth: 26, halign: 'center' },
            3: { cellWidth: 24, halign: 'center' },
            4: { halign: 'right', fontStyle: 'bold' },
          },
          emptyMessage: 'No hay ingresos registrados con los filtros actuales.',
        },
        {
          title: 'Desglose de Gastos por Vehículo: ¿En qué se gastó el dinero?',
          tone: 'expense',
          expenseColumns: [5],
          head: ['Fecha', 'Rubro', 'Producto / En qué se gastó', 'Proveedor', 'Vehículo / Área', 'Costo (MXN)'],
          body: buildGroupedExpenseRows({
            items: filteredExpenses,
            totalColumns: 6,
            amountColumnIndex: 5,
            getGroupKey: (g) => (g.vehiculo ? String(g.vehiculo.id) : '__GENERAL__'),
            getGroupTitle: (g) =>
              g.vehiculo
                ? `${g.vehiculo.marca} ${g.vehiculo.modelo} (${g.vehiculo.placas})`
                : 'Operación General (Sin unidad asignada)',
            isGeneralGroup: (g) => !g.vehiculo,
            getAmount: (g) => g.importe || 0,
            getSortDate: (g) => g.fecha,
            formatMoney,
            mapRow: (g) => [
              g.fecha,
              CATEGORY_META[g.categoria]?.label || g.categoria,
              g.descripcion,
              g.proveedor || '—',
              g.vehiculo
                ? `${g.vehiculo.marca} ${g.vehiculo.modelo} (${g.vehiculo.placas})`
                : 'Operación General',
              `-${formatMoney(g.importe)}`,
            ],
          }),
          foot:
            filteredExpenses.length > 0
              ? ['TOTAL GASTOS', `${filteredExpenses.length} póliza(s)`, 'Total erogado en este corte', '', '', `-${formatMoney(totalGastosFiltrados)}`]
              : undefined,
          columnStyles: {
            0: { cellWidth: 19 },
            1: { cellWidth: 24 },
            2: { cellWidth: 56 },
            5: { halign: 'right', fontStyle: 'bold' },
          },
          emptyMessage: 'No hay gastos registrados con los filtros actuales.',
        },
        {
          title: 'Movimientos del Libro Mayor (Orden Cronológico)',
          head: ['Fecha', 'Referencia', 'Tipo', 'Categoría', 'Concepto / Unidad', 'Importe'],
          body: movsOrdenados.map((m) => [
            m.fecha,
            m.referencia,
            m.tipo,
            CATEGORY_META[m.categoria]?.label || m.categoria,
            m.proveedor ? `${m.concepto} — Prov.: ${m.proveedor} (${m.unidad})` : `${m.concepto} (${m.unidad})`,
            m.tipo === 'INGRESO' ? `+${formatMoney(m.importe)}` : `-${formatMoney(m.importe)}`,
          ]),
          foot: movsOrdenados.length > 0
            ? [
                'BALANCE',
                `${movsOrdenados.length} mov.`,
                '',
                '',
                'Utilidad neta del corte',
                summary.gananciaNeta >= 0
                  ? `+${formatMoney(summary.gananciaNeta)}`
                  : `-${formatMoney(summary.gananciaNeta)}`,
              ]
            : undefined,
          columnStyles: { 2: { halign: 'center' }, 5: { halign: 'right', fontStyle: 'bold' } },
          didParseCell: (data) => {
            if (data.section === 'body') {
              const rawRow = data.row.raw as (string | number)[] | undefined;
              if (rawRow && rawRow[2] === 'EGRESO') {
                data.cell.styles.fillColor = [255, 247, 248];
                if (data.column.index === 2 || data.column.index === 5) {
                  data.cell.styles.textColor = [190, 18, 60];
                  data.cell.styles.fontStyle = 'bold';
                }
              } else if (rawRow && rawRow[2] === 'INGRESO') {
                data.cell.styles.fillColor = [244, 252, 248];
                if (data.column.index === 2 || data.column.index === 5) {
                  data.cell.styles.textColor = [4, 120, 87];
                  data.cell.styles.fontStyle = 'bold';
                }
              }
            }
          },
          emptyMessage: 'No hay movimientos contables registrados en este corte.',
        },
      ],
      filename: `KEYMOTORS_Estado_Resultados_${getTodayStr()}.pdf`,
    });
  };

  const ingresosTotales = summary?.ingresosTotales ?? 0;
  const gastosTotales = summary?.gastosTotales ?? 0;
  const gananciaNeta = summary?.gananciaNeta ?? 0;
  const margenNeto = summary?.margenNeto ?? 0;

  return (
    <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
      {/* Encabezado Ejecutivo */}
      <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Finanzas y Contabilidad
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Prisma ORM • Balance exacto
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Estado de resultados auditado en tiempo real (<span className="font-mono text-slate-300">UTILIDAD NETA = INGRESOS POR CONTRATOS − PÓLIZAS DE GASTO</span>).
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
            onClick={loadFinance}
            disabled={isLoading || isRefreshing}
            className="px-3.5 py-2.5 bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${isLoading || isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Sincronizando...' : 'Sincronizar'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportExpensesPDF}
            disabled={!summary || isLoading}
            className="px-3.5 py-2.5 bg-white hover:bg-rose-50 border border-slate-200 text-slate-800 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-rose-500" />
            <span>PDF de Gastos</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            disabled={!summary || isLoading}
            className="px-3.5 py-2.5 bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Reporte PDF</span>
          </button>
        </div>
      </div>

      {/* KPIs Contables Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-emerald-500/20 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Ingresos Brutos Reales</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">
              {isLoading ? '—' : formatMoney(ingresosTotales)}
            </p>
            <p className="text-[11px] text-slate-400">
              {summary?.totalReservaciones ?? 0} contrato(s) efectivos en BD
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-rose-500/20 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Gastos Operativos & Nómina</p>
            <p className="text-2xl font-extrabold text-rose-400 font-mono">
              {isLoading ? '—' : formatMoney(gastosTotales)}
            </p>
            <p className="text-[11px] text-slate-400">
              {summary?.totalGastosRegistrados ?? 0} póliza(s) de egreso registradas
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div
          className={`glass-card p-5 rounded-2xl border flex items-start justify-between ${
            gananciaNeta >= 0
              ? 'border-electric/35 bg-electric/5'
              : 'border-amber-500/30 bg-amber-500/5'
          }`}
        >
          <div className="space-y-1">
            <p className="text-xs text-blue-300 font-bold uppercase tracking-wide">
              Balance / Utilidad Neta
            </p>
            <p
              className={`text-2xl font-extrabold font-mono ${
                gananciaNeta >= 0 ? 'text-white' : 'text-amber-300'
              }`}
            >
              {isLoading ? '—' : formatSignedMoney(gananciaNeta)}
            </p>
            <p className="text-[11px] text-slate-400">
              {gananciaNeta >= 0 ? 'Superávit operativo neto' : 'Egresos superan ingresos actuales'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-300">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-white/10 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 font-medium">Rentabilidad & Promedios</p>
            <p className="text-2xl font-extrabold text-cyan-400 font-mono">
              {isLoading ? '—' : ingresosTotales > 0 ? `${margenNeto}%` : '0.0%'}
            </p>
            <p className="text-[11px] text-slate-400">
              Gasto prom.: <strong className="text-slate-200">{formatMoney(summary?.gastoPromedio ?? 0)}</strong>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Distribución Real de Gastos por Categoría */}
      {!error && summary && summary.gastosPorCategoria.length > 0 && (
        <div className="glass-panel p-5 rounded-3xl border border-white/10 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-wider font-bold text-slate-300 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-rose-400" />
              Distribución Real de Egresos por Categoría
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Total egresos: <strong className="text-rose-400">{formatMoney(gastosTotales)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {summary.gastosPorCategoria.map((cat) => {
              const meta = CATEGORY_META[cat.categoria] || CATEGORY_META.OTRO;
              const pct = gastosTotales > 0 ? Math.round((cat.total / gastosTotales) * 100) : 0;
              return (
                <div
                  key={cat.categoria}
                  className="bg-navy-950/80 border border-white/10 rounded-2xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${meta.badge}`}>
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-300">{pct}%</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <p className="font-mono font-extrabold text-white text-sm">{formatMoney(cat.total)}</p>
                    <p className="text-[10px] text-slate-500">{cat.cantidad} póliza(s)</p>
                  </div>
                  <div className="w-full h-1.5 bg-navy-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${meta.bar} rounded-full`}
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pestañas del Libro Contable + Buscador */}
      <div className="glass-panel p-4 rounded-2xl border border-white/10 flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        <div className="flex flex-wrap items-center p-1 bg-navy-950 border border-white/10 rounded-xl text-xs font-semibold">
          {[
            { id: 'mayor', label: `Libro Mayor (${summary?.movimientos.length ?? 0})` },
            { id: 'gastos', label: `Pólizas de Gasto (${summary?.gastos.length ?? 0})` },
            { id: 'ingresos', label: `Ingresos por Contratos (${summary?.ingresos.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLedgerTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                activeLedgerTab === tab.id
                  ? 'bg-electric text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por póliza, folio KM, concepto, proveedor o unidad..."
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

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Fecha desde"
            title="Filtrar desde fecha"
            className="bg-navy-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-electric-400"
          />
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Fecha hasta"
            title="Filtrar hasta fecha"
            className="bg-navy-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-electric-400"
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1"
              title="Limpiar rango de fechas"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {activeLedgerTab !== 'ingresos' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-electric-400"
          >
            <option value="TODAS">Todas las categorías</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="GASOLINA">Combustible / Gasolina</option>
            <option value="REPARACION">Reparación Mecánica</option>
            <option value="SEGURO">Póliza / Seguro</option>
            <option value="SUELDO_CHOFER">Nómina / Personal</option>
            <option value="COMISION">Comisiones</option>
            <option value="LAVADO">Estética / Lavado</option>
            <option value="OTRO">Otros Gastos</option>
          </select>
        )}

        {activeLedgerTab === 'gastos' && (
          <button
            type="button"
            onClick={openCreateExpense}
            className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Gasto</span>
          </button>
        )}
      </div>

      {/* Tabla Contable */}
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
                  <span>{reauthLoading ? 'Autenticando...' : 'Conectar sesión y abrir libros contables'}</span>
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={loadFinance}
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
                  <div className="h-3.5 w-36 bg-white/10 rounded" />
                  <div className="h-2.5 w-56 bg-white/5 rounded" />
                </div>
                <div className="h-5 w-24 bg-white/10 rounded" />
              </div>
            ))}
          </div>
        ) : activeLedgerTab === 'gastos' ? (
          /* TABLA DE PÓLIZAS DE GASTO CON EDICIÓN Y ELIMINACIÓN */
          filteredExpenses.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-500">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-white font-bold text-base">No hay pólizas de gasto que mostrar</p>
              <p className="text-xs text-slate-400">
                Registra gastos de combustible, mantenimiento, seguros o nómina para llevar el balance exacto.
              </p>
              <button
                type="button"
                onClick={openCreateExpense}
                className="mt-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar primera póliza de gasto</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-navy-950/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Póliza / Fecha</th>
                    <th className="px-5 py-4 font-semibold">Categoría</th>
                    <th className="px-5 py-4 font-semibold">Concepto & Proveedor</th>
                    <th className="px-5 py-4 font-semibold">Unidad Vinculada</th>
                    <th className="px-5 py-4 font-semibold">Método de Pago</th>
                    <th className="px-5 py-4 font-semibold text-right">Importe</th>
                    <th className="px-6 py-4 font-semibold text-right">Gestión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredExpenses.map((g) => {
                    const meta = CATEGORY_META[g.categoria] || CATEGORY_META.OTRO;
                    return (
                      <tr key={g.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-mono font-bold text-slate-200">
                            POL-{String(g.id).padStart(4, '0')}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{formatDate(g.fecha)}</p>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-white max-w-md">{g.descripcion}</p>
                          {g.proveedor && (
                            <p className="text-[11px] text-slate-400 mt-0.5">Proveedor: {g.proveedor}</p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          {g.vehiculo ? (
                            <div>
                              <p className="text-slate-200 font-medium">
                                {g.vehiculo.marca} {g.vehiculo.modelo}
                              </p>
                              <span className="font-mono text-[10px] text-slate-500">
                                Placas: {g.vehiculo.placas}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Operación General</span>
                          )}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-slate-300">
                          {PAYMENT_LABELS[g.metodoPago] || g.metodoPago}
                        </td>

                        <td className="px-5 py-4 text-right whitespace-nowrap font-mono font-extrabold text-rose-400 text-sm">
                          -{formatMoney(g.importe)}
                        </td>

                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditExpense(g)}
                              title="Editar póliza"
                              className="p-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 border border-white/10 text-slate-300 hover:text-white transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(g)}
                              title="Eliminar póliza"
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
          )
        ) : activeLedgerTab === 'ingresos' ? (
          /* TABLA DE INGRESOS POR CONTRATOS REALES */
          filteredIncomes.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <TrendingUp className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-white font-bold text-base">Sin ingresos facturados en este filtro</p>
              <p className="text-xs text-slate-400">
                Cada contrato de reservación confirmado o finalizado aparece automáticamente aquí como ingreso contable.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-navy-950/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Folio / Fecha</th>
                    <th className="px-5 py-4 font-semibold">Modalidad</th>
                    <th className="px-5 py-4 font-semibold">Cliente & Contrato</th>
                    <th className="px-5 py-4 font-semibold">Unidad Rentada</th>
                    <th className="px-5 py-4 font-semibold text-center">Estado</th>
                    <th className="px-6 py-4 font-semibold text-right">Ingreso Bruto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredIncomes.map((ing) => {
                    const meta = CATEGORY_META[ing.categoria] || CATEGORY_META.RENTA_VEHICULO;
                    return (
                      <tr key={ing.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-mono font-bold text-blue-300">{ing.referencia}</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{formatDate(ing.fecha)}</p>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-white">{ing.concepto}</td>
                        <td className="px-5 py-4 text-slate-300">{ing.unidad}</td>
                        <td className="px-5 py-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                            {ing.estado}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap font-mono font-extrabold text-emerald-400 text-sm">
                          +{formatMoney(ing.importe)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          /* LIBRO MAYOR UNIFICADO (INGRESOS Y EGRESOS) */
          filteredMovements.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Scale className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-white font-bold text-base">Sin movimientos contables registrados</p>
              <p className="text-xs text-slate-400">
                Aquí se concentran cronológicamente todas las entradas por rentas y salidas por pólizas de gasto.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-navy-950/90 text-slate-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Fecha / Ref.</th>
                    <th className="px-5 py-4 font-semibold">Tipo</th>
                    <th className="px-5 py-4 font-semibold">Rubro</th>
                    <th className="px-5 py-4 font-semibold">Concepto</th>
                    <th className="px-5 py-4 font-semibold">Unidad / Centro</th>
                    <th className="px-6 py-4 font-semibold text-right">Flujo (MXN)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredMovements.map((m) => {
                    const meta = CATEGORY_META[m.categoria] || CATEGORY_META.OTRO;
                    const isIncome = m.tipo === 'INGRESO';
                    return (
                      <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`font-mono font-bold ${
                              isIncome ? 'text-blue-300' : 'text-slate-200'
                            }`}
                          >
                            {m.referencia}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{formatDate(m.fecha)}</p>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          {isIncome ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                              <ArrowUpRight className="w-3 h-3" />
                              INGRESO
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-300 border border-rose-500/25">
                              <ArrowDownRight className="w-3 h-3" />
                              EGRESO
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-white max-w-md">{m.concepto}</p>
                          {m.proveedor && (
                            <p className="text-[11px] text-slate-400 mt-0.5">Proveedor: {m.proveedor}</p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-slate-300">{m.unidad}</td>

                        <td
                          className={`px-6 py-4 text-right whitespace-nowrap font-mono font-extrabold text-sm ${
                            isIncome ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isIncome ? `+${formatMoney(m.importe)}` : `-${formatMoney(m.importe)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {!isLoading && !error && summary && (
          <div className="px-6 py-3.5 bg-navy-950/60 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Registros auditados en Prisma: <strong className="text-white">{summary.totalReservaciones}</strong>{' '}
              ingresos • <strong className="text-white">{summary.totalGastosRegistrados}</strong> pólizas de gasto
            </span>
            <span className="font-mono">
              Resultado neto actual:{' '}
              <strong className={gananciaNeta >= 0 ? 'text-emerald-400' : 'text-amber-300'}>
                {formatSignedMoney(gananciaNeta)}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Modal Registrar / Editar Póliza de Gasto */}
      {editorOpen &&
        createPortal(
          <div
            className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fade-in"
            onClick={() => !isSaving && setEditorOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[85vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="px-6 py-4 bg-navy-950 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  {editingExpense
                    ? `Editar Póliza POL-${String(editingExpense.id).padStart(4, '0')}`
                    : 'Registrar Póliza de Gasto Operativo'}
                </h3>
                <p className="text-xs text-slate-400">
                  Impacta de inmediato el cálculo de utilidad neta en la base de datos.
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

            <form onSubmit={handleSaveExpense} className="p-6 flex-1 min-h-0 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Categoría Contable *</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  >
                    <option value="MANTENIMIENTO">Mantenimiento Preventivo</option>
                    <option value="GASOLINA">Combustible / Gasolina</option>
                    <option value="REPARACION">Reparación Mecánica</option>
                    <option value="SEGURO">Póliza de Seguro</option>
                    <option value="SUELDO_CHOFER">Nómina / Personal</option>
                    <option value="COMISION">Comisiones</option>
                    <option value="LAVADO">Estética / Lavado</option>
                    <option value="OTRO">Otro Gasto Operativo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Costo del Gasto (MXN) *</label>
                  <div className="relative">
                    <DollarSign className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={form.importe}
                      onChange={(e) => setForm({ ...form, importe: e.target.value })}
                      className="w-full bg-navy-950 border border-white/10 rounded-xl pl-8 pr-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-electric-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Fecha del Gasto *</label>
                  <input
                    type="date"
                    required
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Método de Pago *</label>
                  <select
                    value={form.metodoPago}
                    onChange={(e) => setForm({ ...form, metodoPago: e.target.value })}
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  >
                    <option value="TRANSFERENCIA">Transferencia SPEI</option>
                    <option value="TARJETA">Tarjeta Corporativa</option>
                    <option value="EFECTIVO">Efectivo / Caja Chica</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-slate-900 font-bold text-xs">
                        Asignar a Unidad de la Flotilla
                      </label>
                      <p className="text-[11px] text-slate-500">
                        {fleetVehicles.length} unidad{fleetVehicles.length === 1 ? '' : 'es'} disponible{fleetVehicles.length === 1 ? '' : 's'} — selecciona una o registra como gasto general
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, vehiculoId: '' }))}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${
                        form.vehiculoId === ''
                          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/15'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Gasto General (Sin unidad)</span>
                      {form.vehiculoId === '' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {fleetVehicles.map((v) => {
                      const isSelected = String(form.vehiculoId) === String(v.id);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, vehiculoId: String(v.id) }))}
                          className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                          }`}
                        >
                          {v.imagenPrincipal ? (
                            <img
                              src={v.imagenPrincipal}
                              alt={`${v.marca} ${v.modelo}`}
                              className="w-14 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Car className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {v.marca} {v.modelo}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                              <span>{v.anio}</span>
                              <span>•</span>
                              <span className="font-mono font-semibold text-slate-700">
                                {v.placas}
                              </span>
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    Proveedor / Taller / Beneficiario
                  </label>
                  <input
                    type="text"
                    value={form.proveedor}
                    onChange={(e) => setForm({ ...form, proveedor: e.target.value })}
                    placeholder="Ej. Agencia Nissan, Gasolinera Pemex, AXA Seguros..."
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    Producto / Servicio (¿En qué se gastó?) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.descripcion}
                    onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                    placeholder="Ej. 4L aceite sintético, balatas delanteras, carga de gasolina, póliza de seguro..."
                    className="w-full bg-navy-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-electric-400 resize-none"
                  />
                </div>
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
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-lg disabled:opacity-50"
                >
                  {isSaving ? 'Guardando...' : editingExpense ? 'Actualizar póliza' : 'Registrar en libros'}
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
