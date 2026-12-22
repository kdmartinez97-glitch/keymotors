import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import { VehicleEditorModal } from '../components/vehicles/VehicleEditorModal';
import { VehicleDetailModal } from '../components/vehicles/VehicleDetailModal';
import { AdminClientsSection } from '../components/admin/AdminClientsSection';
import { AdminDriversSection } from '../components/admin/AdminDriversSection';
import { AdminReservationsSection } from '../components/admin/AdminReservationsSection';
import { AdminFinanceSection } from '../components/admin/AdminFinanceSection';
import { AdminVehicleIncomeSection } from '../components/admin/AdminVehicleIncomeSection';
import { AdminMaintenanceSection } from '../components/admin/AdminMaintenanceSection';
import { api } from '../services/api';
import { 
  LayoutDashboard, 
  Car, 
  Users, 
  UserCheck,
  Calendar, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Wrench, 
  FileText, 
  Bell, 
  Settings, 
  LogOut, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Edit3, 
  Image as ImageIcon,
  Trash2, 
  Sparkles, 
  ArrowRight, 
  PieChart, 
  BarChart3, 
  Activity, 
  Scale,
  Volume2,
  X,
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  PieChart as RechartsPie, 
  Pie, 
  Cell 
} from 'recharts';
import { useAuthStore } from '../store/useAuthStore';
import { useVehicleStore } from '../store/useVehicleStore';
import { Vehicle, Reservation, Expense, Income, Maintenance, SmartRecommendation } from '../types';
import Swal from 'sweetalert2';
import {
  buildGroupedExpenseRows,
  buildGroupedPdfRows,
  generateCorporatePdfReport,
} from '../utils/corporatePdfReport';

const SEEN_RES_KEY = 'keymotors_admin_seen_res_ids';

interface LiveReservationAlert {
  id: number;
  codigo: string;
  cliente: string;
  vehiculo: string;
  total: number;
  fechaInicio: string;
  fechaFin: string;
  createdAt: string;
}

const NOTIF_STATUS_META: Record<
  string,
  { label: string; badge: string; bar: string }
> = {
  PENDIENTE: {
    label: 'Pendiente de aprobación',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
  },
  EN_REVISION: {
    label: 'En Revisión',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
  },
  CONFIRMADA: {
    label: 'Confirmada',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    bar: 'bg-emerald-500',
  },
  PREPARACION: {
    label: 'En Preparación',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    bar: 'bg-indigo-500',
  },
  EN_CURSO: {
    label: 'En Curso',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    bar: 'bg-sky-500',
  },
  FINALIZADA: {
    label: 'Finalizada',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    bar: 'bg-slate-400',
  },
  CANCELADA: {
    label: 'Cancelada',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
  },
};

const formatNotifDate = (val?: string) => {
  if (!val) return '—';
  const d = new Date(val.length === 10 ? `${val}T12:00:00` : val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
};

const formatNotifTime = (val?: string) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

let sharedAudioCtx: AudioContext | null = null;

const getOrCreateAudioCtx = (): AudioContext | null => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
};

const unlockNotificationAudio = () => {
  const ctx = getOrCreateAudioCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
};

const playNotificationChime = () => {
  try {
    const ctx = getOrCreateAudioCtx();
    if (!ctx) return;

    const triggerTones = () => {
      const now = ctx.currentTime;
      const playTone = (freq: number, start: number, duration: number, peak: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + duration);
      };
      // Timbre ejecutivo formal de 3 notas armónicas (A5 -> D6 -> G6)
      playTone(880, 0, 0.28, 0.22);
      playTone(1174.66, 0.16, 0.34, 0.24);
      playTone(1567.98, 0.34, 0.48, 0.20);
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(triggerTones)
        .catch(() => {});
    } else {
      triggerTones();
    }
  } catch {
    // audio optional
  }
};

export const AdminPanelPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { vehicles, fetchVehicles } = useVehicleStore();
  const navigate = useNavigate();

  // Menú activo
  const [activeMenu, setActiveMenu] = useState<
    | 'dashboard'
    | 'vehiculos'
    | 'clientes'
    | 'choferes'
    | 'reservaciones'
    | 'ingresos'
    | 'mantenimientos'
    | 'finanzas'
  >('dashboard');

  // Filtro de temporalidad en Dashboard
  const [dashboardFilter, setDashboardFilter] = useState<'dia' | 'semana' | 'mes' | 'anio'>('mes');

  // Editor e inspección de vehículos
  const [vehicleEditorOpen, setVehicleEditorOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [inspectingVehicle, setInspectingVehicle] = useState<Vehicle | null>(null);

  // Reservaciones reales cargadas desde la base de datos
  const [reservations, setReservations] = useState<Reservation[]>([]);

  // Alertas en vivo y centro de notificaciones siempre activas
  const [notifOpen, setNotifOpen] = useState(false);
  const [liveAlerts, setLiveAlerts] = useState<LiveReservationAlert[]>([]);
  const [seenIds, setSeenIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(SEEN_RES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const knownIdsRef = useRef<Set<number> | null>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const dismissLiveAlert = useCallback((id: number) => {
    setLiveAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const markIdsSeen = useCallback((ids: number[]) => {
    setSeenIds((prev) => {
      const next = Array.from(new Set([...prev, ...ids]));
      try {
        localStorage.setItem(SEEN_RES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Desbloqueo automático de audio y permiso silencioso de alertas del navegador
  useEffect(() => {
    const activateAlertsOnGesture = () => {
      unlockNotificationAudio();
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', activateAlertsOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', activateAlertsOnGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', activateAlertsOnGesture);
      window.removeEventListener('keydown', activateAlertsOnGesture);
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    fetchVehicles();

    const syncReservations = (isInitial: boolean) => {
      api
        .get('/reservaciones')
        .then((res: any) => {
          if (res?.success && Array.isArray(res.data)) {
            const list: Reservation[] = res.data;
            if (isInitial || knownIdsRef.current === null) {
              knownIdsRef.current = new Set(list.map((r) => r.id));
            } else {
              const incoming = list.filter((r) => !knownIdsRef.current!.has(r.id));
              if (incoming.length > 0) {
                incoming.forEach((r) => knownIdsRef.current!.add(r.id));
                playNotificationChime();

                const newAlertCards: LiveReservationAlert[] = incoming.map((item) => ({
                  id: item.id,
                  codigo: item.codigoReservacion,
                  cliente: item.cliente
                    ? `${item.cliente.nombre || ''} ${item.cliente.apellidos || ''}`.trim()
                    : 'Cliente KEYMOTORS',
                  vehiculo: item.vehiculo
                    ? `${item.vehiculo.marca} ${item.vehiculo.modelo}`
                    : `Unidad #${item.vehiculoId}`,
                  total: Number(item.total || 0),
                  fechaInicio: item.fechaInicio || '',
                  fechaFin: item.fechaFin || '',
                  createdAt: item.createdAt || new Date().toISOString(),
                }));

                setLiveAlerts((prev) => [...newAlertCards, ...prev].slice(0, 4));

                newAlertCards.forEach((card) => {
                  window.setTimeout(() => {
                    setLiveAlerts((prev) => prev.filter((a) => a.id !== card.id));
                  }, 14000);
                });

                const latest = newAlertCards[0];
                if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
                  try {
                    const n = new Notification(`KEYMOTORS — Nueva reservación ${latest.codigo}`, {
                      body: `${latest.cliente} · ${latest.vehiculo} · $${latest.total.toLocaleString('es-MX')} MXN`,
                    });
                    n.onclick = () => {
                      window.focus();
                      markIdsSeen(incoming.map((x) => x.id));
                      dismissLiveAlert(latest.id);
                      setActiveMenu('reservaciones');
                      n.close();
                    };
                  } catch {
                    // ignore notification errors
                  }
                }
              }
            }
            setReservations(list);
          }
        })
        .catch(() => {});
    };

    syncReservations(true);
    const interval = window.setInterval(() => syncReservations(false), 5000);

    api
      .get('/finanzas/gastos')
      .then((res: any) => {
        if (res?.success && Array.isArray(res.data)) {
          setExpenses(res.data);
        }
      })
      .catch(() => {});

    return () => window.clearInterval(interval);
  }, [fetchVehicles, markIdsSeen, dismissLiveAlert]);

  const unreadReservations = reservations.filter(
    (r) => (r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION') && !seenIds.includes(r.id)
  );
  const recentAlertReservations = reservations.slice(0, 8);

  useEffect(() => {
    if (unreadReservations.length > 0) {
      document.title = `(${unreadReservations.length}) Nueva Reservación — KEYMOTORS Admin`;
    } else {
      document.title = 'KEYMOTORS — Panel Administrativo';
    }
    return () => {
      document.title = 'KEYMOTORS';
    };
  }, [unreadReservations.length]);

  const handleReservationsChange = useCallback((list: any[]) => {
    setReservations(list as Reservation[]);
  }, []);

  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Datos financieros reales calculados desde Prisma (sin sumas ficticias)
  const totalIngresos = reservations
    .filter((r) => r.estado !== 'CANCELADA')
    .reduce((acc, r) => acc + (r.total || 0), 0);
  const totalGastos = expenses.reduce((acc, e) => acc + (e.importe || 0), 0);
  const gananciaNeta = totalIngresos - totalGastos;
  const margenOperativoStr =
    totalIngresos > 0 ? `${((gananciaNeta / totalIngresos) * 100).toFixed(1)}%` : '0.0%';

  // Gráfica de ingresos vs gastos por mes (100% calculada de registros reales en BD)
  const financialChartData = (() => {
    const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const now = new Date();
    const buckets: { key: string; mes: string; ingresos: number; gastos: number; ganancia: number }[] = [];

    for (let i = 4; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        mes: `${mesesNombres[d.getMonth()]}`,
        ingresos: 0,
        gastos: 0,
        ganancia: 0,
      });
    }

    reservations
      .filter((r) => r.estado !== 'CANCELADA')
      .forEach((r) => {
        const dateStr = (r.fechaInicio || r.createdAt || '').slice(0, 7);
        const b = buckets.find((x) => x.key === dateStr) || buckets[buckets.length - 1];
        if (b) b.ingresos += r.total || 0;
      });

    expenses.forEach((e) => {
      const dateStr = (e.fecha || '').slice(0, 7);
      const b = buckets.find((x) => x.key === dateStr) || buckets[buckets.length - 1];
      if (b) b.gastos += e.importe || 0;
    });

    buckets.forEach((b) => {
      b.ganancia = b.ingresos - b.gastos;
    });

    return buckets;
  })();

  // Ocupación real de flotilla desde BD
  const vehiculosDisponiblesCount = vehicles.filter((v) => v.estado === 'DISPONIBLE').length;
  const vehiculosEnUsoCount = vehicles.filter(
    (v) => v.estado === 'EN_USO' || v.estado === 'RESERVADO'
  ).length;
  const vehiculosMantenimientoCount = vehicles.filter(
    (v) => v.estado === 'MANTENIMIENTO' || v.estado === 'FUERA_SERVICIO'
  ).length;

  const fleetOccupancyData = [
    { name: 'Disponibles', value: vehiculosDisponiblesCount, color: '#10B981' },
    { name: 'En Renta / Reservados', value: vehiculosEnUsoCount, color: '#0066FF' },
    { name: 'En Mantenimiento', value: vehiculosMantenimientoCount, color: '#F59E0B' },
  ];

  // Exportar Reporte Gerencial PDF Oficial con Logo KEYMOTORS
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

  const handleExportPDFReport = async () => {
    try {
      const issuedBy = user?.cliente?.nombre
        ? `${user.cliente.nombre} ${user.cliente.apellidos || ''}`.trim()
        : 'Keytel Martinez Sanicolas';

      await generateCorporatePdfReport({
        orientation: 'portrait',
        reportCode: 'GER',
        title: 'Reporte Gerencial Ejecutivo',
        subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Resumen integral de ingresos, egresos, ocupación y contratos registrados.`,
        issuedBy,
        kpis: [
          { label: 'Ingresos Brutos', value: `$${totalIngresos.toLocaleString('es-MX')} MXN`, hint: `${reservations.filter((r) => r.estado !== 'CANCELADA').length} contrato(s) efectivos`, tone: 'emerald' },
          { label: 'Gastos Operativos', value: `$${totalGastos.toLocaleString('es-MX')} MXN`, hint: `${expenses.length} póliza(s) registradas`, tone: 'rose' },
          { label: 'Ganancia Neta', value: `$${gananciaNeta.toLocaleString('es-MX')} MXN`, hint: gananciaNeta >= 0 ? 'Superávit operativo' : 'Déficit operativo', tone: 'blue' },
          { label: 'Margen Operativo', value: margenOperativoStr, hint: `${vehicles.length} unidades activas`, tone: 'navy' },
        ],
        sections: [
          {
            title: 'Resumen Financiero y Operativo',
            head: ['Indicador Gerencial', 'Cifra Acumulada', 'Observación'],
            body: [
              ['Ingresos Brutos Registrados', `+$${totalIngresos.toLocaleString('es-MX')} MXN`, 'Contratos no cancelados en BD'],
              ['Gastos Operativos y Mantenimiento', `-$${totalGastos.toLocaleString('es-MX')} MXN`, `${expenses.length} póliza(s) de egreso`],
              [
                'Utilidad / Ganancia Neta Total',
                `${gananciaNeta >= 0 ? '+' : '-'}$${Math.abs(gananciaNeta).toLocaleString('es-MX')} MXN`,
                `Margen operativo: ${margenOperativoStr}`,
              ],
              ['Flotilla Activa', `${vehicles.length} Unidades`, `${vehiculosDisponiblesCount} disponibles • ${vehiculosEnUsoCount} en renta/reservadas`],
              ['Reservaciones Registradas', `${reservations.length} Contratos`, 'Sincronizado en tiempo real'],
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
                  const isPos = gananciaNeta >= 0;
                  data.cell.styles.textColor = isPos ? [6, 95, 70] : [159, 18, 57];
                  data.cell.styles.fillColor = isPos ? [209, 250, 229] : [255, 228, 230];
                  data.cell.styles.fontStyle = 'bold';
                }
              }
            },
          },
          {
            title: 'Detalle de Ingresos y Contratos por Vehículo',
            tone: 'income',
            incomeColumns: [4],
            head: ['Folio', 'Cliente', 'Periodo', 'Estado', 'Total (MXN)'],
            body: buildGroupedPdfRows({
              items: reservations,
              totalColumns: 5,
              amountColumnIndex: 4,
              tone: 'income',
              getGroupKey: (r) => (r.vehiculo ? String(r.vehiculo.id) : `unidad-${r.vehiculoId}`),
              getGroupTitle: (r) =>
                r.vehiculo
                  ? `${r.vehiculo.marca} ${r.vehiculo.modelo} (${r.vehiculo.placas})`
                  : `Unidad #${r.vehiculoId}`,
              getAmount: (r) => (r.estado === 'CANCELADA' ? 0 : r.total || 0),
              getSortKey: (r) => r.fechaInicio || r.createdAt || '',
              itemSingular: 'contrato',
              itemPlural: 'contratos',
              formatMoney: (n) => `$${(n || 0).toLocaleString('es-MX')} MXN`,
              mapRow: (r) => [
                r.codigoReservacion,
                `${r.cliente?.nombre || ''} ${r.cliente?.apellidos || ''}`.trim() || '—',
                `${r.fechaInicio} a ${r.fechaFin} (${r.numDias}d)`,
                r.estado,
                r.estado === 'CANCELADA'
                  ? `$${(r.total || 0).toLocaleString('es-MX')} MXN (Cancelada)`
                  : `+$${(r.total || 0).toLocaleString('es-MX')} MXN`,
              ],
            }),
            foot: reservations.length > 0
              ? ['TOTALES', `${reservations.length} contrato(s)`, 'Suma efectiva (sin canceladas)', '', `+$${totalIngresos.toLocaleString('es-MX')} MXN`]
              : undefined,
            columnStyles: {
              0: { cellWidth: 26, halign: 'center' },
              2: { cellWidth: 42, halign: 'center' },
              3: { cellWidth: 24, halign: 'center' },
              4: { halign: 'right', fontStyle: 'bold' },
            },
            didParseCell: (data) => {
              if (data.section === 'body') {
                const rawRow = data.row.raw as any[] | undefined;
                if (rawRow && rawRow[3] === 'CANCELADA') {
                  data.cell.styles.textColor = [148, 163, 184];
                  if (data.column.index === 3) {
                    data.cell.styles.textColor = [190, 18, 60];
                    data.cell.styles.fontStyle = 'bold';
                  }
                }
              }
            },
            emptyMessage: 'No existen reservaciones registradas en este corte.',
          },
          {
            title: 'Detalle de Gastos por Vehículo: ¿En qué se gastó el dinero?',
            tone: 'expense',
            expenseColumns: [6],
            head: ['Fecha', 'Categoría', 'En qué se gastó (Producto / Concepto)', 'Proveedor', 'Vehículo / Área', 'Método', 'Costo'],
            body: buildGroupedExpenseRows({
              items: expenses,
              totalColumns: 7,
              amountColumnIndex: 6,
              getGroupKey: (e) => (e.vehiculo ? String(e.vehiculo.id) : '__GENERAL__'),
              getGroupTitle: (e) =>
                e.vehiculo
                  ? `${e.vehiculo.marca} ${e.vehiculo.modelo} (${e.vehiculo.placas})`
                  : 'Operación General (Sin unidad asignada)',
              isGeneralGroup: (e) => !e.vehiculo,
              getAmount: (e) => e.importe || 0,
              getSortDate: (e) => e.fecha,
              formatMoney: (n) => `$${(n || 0).toLocaleString('es-MX')} MXN`,
              mapRow: (e) => [
                e.fecha,
                EXPENSE_CAT_LABELS[e.categoria] || e.categoria,
                e.descripcion,
                e.proveedor || '—',
                e.vehiculo ? `${e.vehiculo.marca} ${e.vehiculo.modelo} (${e.vehiculo.placas})` : 'Operación General',
                e.metodoPago,
                `-$${e.importe.toLocaleString('es-MX')} MXN`,
              ],
            }),
            foot: expenses.length > 0
              ? ['TOTAL GASTOS', `${expenses.length} póliza(s)`, 'Suma total de erogaciones del corte', '', '', '', `-$${totalGastos.toLocaleString('es-MX')} MXN`]
              : undefined,
            columnStyles: {
              0: { cellWidth: 19 },
              1: { cellWidth: 23 },
              2: { cellWidth: 52 },
              6: { halign: 'right', fontStyle: 'bold' },
            },
            emptyMessage: 'No se han registrado gastos operativos en este corte.',
          },
        ],
        filename: `KEYMOTORS_Reporte_Gerencial_${new Date().toISOString().split('T')[0]}.pdf`,
      });

      Swal.fire({
        icon: 'success',
        title: 'Reporte PDF Generado',
        text: 'Se ha descargado el informe ejecutivo oficial de KEYMOTORS con membrete y logo.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } catch {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo generar el reporte en PDF.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  // Exportar Reporte PDF Operativo de Flotilla y Gastos
  const handleExportOperationalPDFReport = async () => {
    try {
      const issuedBy = user?.cliente?.nombre
        ? `${user.cliente.nombre} ${user.cliente.apellidos || ''}`.trim()
        : 'Keytel Martinez Sanicolas';

      await generateCorporatePdfReport({
        orientation: 'portrait',
        reportCode: 'OPE',
        title: 'Auditoría Operativa de Flotilla y Gastos',
        subtitle: `Corte al ${new Date().toLocaleDateString('es-MX')}  •  Inventario vehicular vigente y pólizas de egreso operativo.`,
        issuedBy,
        kpis: [
          { label: 'Unidades en Flotilla', value: `${vehicles.length} Unidades`, hint: `${vehiculosDisponiblesCount} disponibles`, tone: 'navy' },
          { label: 'En Renta / Reservadas', value: `${vehiculosEnUsoCount}`, hint: 'Operación activa', tone: 'blue' },
          { label: 'En Mantenimiento', value: `${vehiculosMantenimientoCount}`, hint: 'En revisión / taller', tone: 'amber' },
          { label: 'Total Gastos', value: `$${totalGastos.toLocaleString('es-MX')} MXN`, hint: `${expenses.length} póliza(s)`, tone: 'rose' },
        ],
        sections: [
          {
            title: 'Inventario y Tarifas de Flotilla por Estado Operativo',
            head: ['Unidad', 'Placas', 'Año', 'Kilometraje', '12h / 24h', 'Estado'],
            body: (() => {
              const statusOrder: Record<string, number> = {
                DISPONIBLE: 1,
                EN_USO: 2,
                RESERVADO: 3,
                MANTENIMIENTO: 4,
                FUERA_SERVICIO: 5,
              };
              const statusLabel: Record<string, string> = {
                DISPONIBLE: 'Unidades Disponibles',
                EN_USO: 'Unidades en Renta',
                RESERVADO: 'Unidades Reservadas',
                MANTENIMIENTO: 'Unidades en Mantenimiento',
                FUERA_SERVICIO: 'Unidades Fuera de Servicio',
              };
              return buildGroupedPdfRows({
                items: vehicles,
                totalColumns: 6,
                tone: 'neutral',
                showSubtotal: false,
                getGroupKey: (v) => v.estado,
                getGroupTitle: (v) => statusLabel[v.estado] || v.estado,
                getGroupOrder: (v) => statusOrder[v.estado] ?? 99,
                getSortKey: (v) => `${v.marca} ${v.modelo}`,
                itemSingular: 'unidad',
                itemPlural: 'unidades',
                mapRow: (v) => [
                  `${v.marca} ${v.modelo}`,
                  v.placas,
                  String(v.anio),
                  `${v.kilometraje.toLocaleString('es-MX')} km`,
                  `$${(v.precio12Horas ?? 900).toLocaleString('es-MX')} / $${v.precioPorDia.toLocaleString('es-MX')}`,
                  v.estado,
                ],
              });
            })(),
            columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'center' } },
          },
          {
            title: 'Pólizas de Gasto Operativo por Vehículo (¿En qué se gastó?)',
            tone: 'expense',
            expenseColumns: [6],
            head: ['Fecha', 'Categoría', 'Producto / En qué se gastó', 'Proveedor', 'Vehículo / Área', 'Método', 'Costo (MXN)'],
            body: buildGroupedExpenseRows({
              items: expenses,
              totalColumns: 7,
              amountColumnIndex: 6,
              getGroupKey: (e) => (e.vehiculo ? String(e.vehiculo.id) : '__GENERAL__'),
              getGroupTitle: (e) =>
                e.vehiculo
                  ? `${e.vehiculo.marca} ${e.vehiculo.modelo} (${e.vehiculo.placas})`
                  : 'Operación General (Sin unidad asignada)',
              isGeneralGroup: (e) => !e.vehiculo,
              getAmount: (e) => e.importe || 0,
              getSortDate: (e) => e.fecha,
              formatMoney: (n) => `$${(n || 0).toLocaleString('es-MX')} MXN`,
              mapRow: (e) => [
                e.fecha,
                EXPENSE_CAT_LABELS[e.categoria] || e.categoria,
                e.descripcion,
                e.proveedor || '—',
                e.vehiculo ? `${e.vehiculo.marca} ${e.vehiculo.modelo} (${e.vehiculo.placas})` : 'Operación General',
                e.metodoPago,
                `-$${e.importe.toLocaleString('es-MX')} MXN`,
              ],
            }),
            foot: expenses.length > 0
              ? ['TOTAL', `${expenses.length} póliza(s)`, 'Suma total de egresos', '', '', '', `-$${totalGastos.toLocaleString('es-MX')} MXN`]
              : undefined,
            columnStyles: {
              0: { cellWidth: 19 },
              1: { cellWidth: 23 },
              2: { cellWidth: 52 },
              6: { halign: 'right', fontStyle: 'bold' },
            },
            emptyMessage: 'No hay gastos operativos registrados en este corte.',
          },
        ],
        filename: `KEYMOTORS_Auditoria_Operativa_${new Date().toISOString().split('T')[0]}.pdf`,
      });

      Swal.fire({
        icon: 'success',
        title: 'Reporte Operativo PDF Descargado',
        text: 'El documento oficial en PDF se generó correctamente.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    } catch {
      Swal.fire({
        icon: 'error',
        title: 'Error al generar PDF',
        text: 'Ocurrió un error al construir el documento PDF.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
    }
  };

  const handleUpdateReservationStatus = (resId: number, newStatus: any) => {
    setReservations(prev => prev.map(r => r.id === resId ? { ...r, estado: newStatus } : r));
    Swal.fire({
      icon: 'success',
      title: 'Estatus Actualizado',
      text: `La reservación cambió a ${newStatus}.`,
      background: '#FFFFFF',
      color: '#0F172A'
    });
  };

  return (
    <div className="portal-light min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      
      {/* Topbar Administrativo */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link to="/" aria-label="Inicio KEYMOTORS">
            <BrandLogo subtitle="Panel Administrativo" variant="admin" size="sm" surface="light" />
          </Link>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Centro de Notificaciones Formal (siempre activo con sonido) */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                unlockNotificationAudio();
                setNotifOpen((prev) => !prev);
              }}
              aria-label="Centro de Notificaciones"
              title="Centro de Notificaciones (Alertas activas)"
              className="relative p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadReservations.length > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm">
                  {unreadReservations.length > 9 ? '9+' : unreadReservations.length}
                </span>
              ) : (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2.5 w-[370px] sm:w-[420px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden text-left">
                {/* Encabezado Ejecutivo */}
                <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-slate-900 tracking-tight">
                          Centro de Notificaciones
                        </p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Alertas activas
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {unreadReservations.length > 0
                          ? `${unreadReservations.length} solicitud(es) pendiente(s) por revisar`
                          : 'Todas las solicitudes recientes están al día'}
                      </p>
                    </div>
                  </div>
                  {unreadReservations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => markIdsSeen(unreadReservations.map((r) => r.id))}
                      className="shrink-0 text-[11px] font-semibold text-blue-700 hover:text-blue-600 transition-colors"
                    >
                      Marcar todas
                    </button>
                  )}
                </div>

                {/* Franja de monitoreo sonoro continuo */}
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Monitoreo en vivo y sonido siempre activos</span>
                  </span>
                  <button
                    type="button"
                    onClick={playNotificationChime}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-[10px] transition-colors"
                  >
                    Probar sonido
                  </button>
                </div>

                {/* Lista formal de reservaciones recientes */}
                <div className="max-h-80 overflow-y-auto p-3 space-y-2 bg-slate-50/50">
                  {recentAlertReservations.length === 0 ? (
                    <div className="py-8 px-4 text-center space-y-1.5 bg-white border border-dashed border-slate-200 rounded-xl">
                      <Bell className="w-6 h-6 text-slate-300 mx-auto" />
                      <p className="text-xs font-semibold text-slate-700">Sin notificaciones recientes</p>
                      <p className="text-[11px] text-slate-400">
                        Aquí aparecerán las nuevas solicitudes de reservación con aviso sonoro inmediato.
                      </p>
                    </div>
                  ) : (
                    recentAlertReservations.map((r) => {
                      const isUnread =
                        (r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION') &&
                        !seenIds.includes(r.id);
                      const statusMeta = NOTIF_STATUS_META[r.estado] || {
                        label: r.estado,
                        badge: 'bg-slate-100 text-slate-700 border-slate-200',
                        bar: 'bg-slate-400',
                      };
                      const clientLabel = r.cliente
                        ? `${r.cliente.nombre || ''} ${r.cliente.apellidos || ''}`.trim()
                        : 'Cliente KEYMOTORS';
                      const vehicleLabel = r.vehiculo
                        ? `${r.vehiculo.marca} ${r.vehiculo.modelo}`
                        : `Unidad #${r.vehiculoId}`;
                      const vehiclePlates = r.vehiculo?.placas;

                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            markIdsSeen([r.id]);
                            setNotifOpen(false);
                            setActiveMenu('reservaciones');
                          }}
                          className={`relative w-full text-left rounded-xl border transition-all overflow-hidden flex ${
                            isUnread
                              ? 'bg-blue-50/40 border-blue-200 hover:border-blue-300 hover:bg-blue-50/70 shadow-sm'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                          }`}
                        >
                          <span
                            className={`w-1 shrink-0 ${isUnread ? 'bg-blue-600' : statusMeta.bar}`}
                          />
                          <div className="flex-1 min-w-0 p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[11px] font-bold text-slate-900 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                                  {r.codigoReservacion}
                                </span>
                                {isUnread && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                                )}
                              </div>
                              <span
                                className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusMeta.badge}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {clientLabel}
                              </p>
                              <p className="text-[11px] text-slate-600 truncate">
                                {vehicleLabel}
                                {vehiclePlates ? ` · ${vehiclePlates}` : ''}
                              </p>
                            </div>

                            <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px]">
                              <span className="text-slate-500 truncate">
                                {formatNotifDate(r.fechaInicio)} → {formatNotifDate(r.fechaFin)}
                                {r.createdAt ? ` · ${formatNotifTime(r.createdAt)}` : ''}
                              </span>
                              <span className="font-mono font-extrabold text-slate-900 shrink-0">
                                ${Number(r.total || 0).toLocaleString('es-MX')} MXN
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Pie formal */}
                <div className="p-3 bg-white border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setActiveMenu('reservaciones');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Ver todas las reservaciones</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportPDFReport}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Reporte PDF</span>
          </button>

          <div className="flex items-center gap-3 pl-3 ml-1 border-l border-slate-800">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center text-xs font-bold tracking-wide">
              KM
            </div>
            <div className="hidden md:block text-left leading-tight">
              <p className="text-xs font-semibold text-white">Keytel Martinez Sanicolas</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Administrador</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg border border-transparent hover:border-slate-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor Admin con Menú Lateral Completo (17 ítems especificados) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar Administrativo */}
        <aside className="w-64 bg-navy-900/90 border-r border-white/10 p-4 space-y-1 overflow-y-auto flex-shrink-0">
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Control Operativo</p>
          
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'vehiculos', label: 'Vehículos (Flotilla)', icon: Car, badge: vehicles.length },
            { id: 'clientes', label: 'Clientes Registrados', icon: Users },
            { id: 'choferes', label: 'Choferes', icon: UserCheck },
            { id: 'reservaciones', label: 'Reservaciones', icon: Calendar, badge: reservations.length },
            { id: 'ingresos', label: 'Ingresos por Vehículo', icon: TrendingUp },
            { id: 'mantenimientos', label: 'Mantenimientos', icon: Wrench },
            { id: 'finanzas', label: 'Finanzas y Contabilidad', icon: DollarSign },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveMenu(item.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-electric text-white shadow-glow'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-navy-950 text-slate-400'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Panel de Contenido Dinámico */}
        <main className="flex-1 p-6 sm:p-8 overflow-y-auto space-y-6 bg-dark-bg">
          
          {/* 1. VISTA DASHBOARD */}
          {activeMenu === 'dashboard' && (
            <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
              
              {/* Header con Filtros de Temporalidad */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-2xl font-black text-white">Dashboard Empresarial</h2>
                  <p className="text-xs text-slate-400">Monitoreo en tiempo real de operaciones, finanzas y ocupación de flotilla.</p>
                </div>

                <div className="flex items-center gap-1.5 p-1 bg-navy-900 rounded-xl border border-white/10 text-xs">
                  {(['dia', 'semana', 'mes', 'anio'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setDashboardFilter(t)}
                      className={`px-3 py-1.5 rounded-lg capitalize font-semibold transition-all ${
                        dashboardFilter === t
                          ? 'bg-electric text-white shadow-glow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* 11 Tarjetas de Indicadores Principales */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                
                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Ingresos Acumulados</p>
                  <p className="text-xl font-black text-emerald-400 font-mono">${totalIngresos.toLocaleString()} MXN</p>
                  <p className="text-[10px] text-slate-400">
                    {reservations.filter((r) => r.estado !== 'CANCELADA').length} contrato(s) efectivos
                  </p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Gastos Registrados</p>
                  <p className="text-xl font-black text-rose-400 font-mono">${totalGastos.toLocaleString()} MXN</p>
                  <p className="text-[10px] text-slate-400">{expenses.length} póliza(s) de egreso</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-electric/40 bg-electric/5 space-y-1">
                  <p className="text-[11px] text-electric-glow font-bold">GANANCIA NETA</p>
                  <p className="text-xl font-black text-white font-mono">${gananciaNeta.toLocaleString()} MXN</p>
                  <p className="text-[10px] text-slate-300 font-semibold">Margen neto: {margenOperativoStr}</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Total Reservaciones</p>
                  <p className="text-xl font-bold text-white">{reservations.length} Contratos</p>
                  <p className="text-[10px] text-amber-400 font-semibold">
                    {reservations.filter((r) => r.estado === 'PENDIENTE').length} pendiente(s) de revisión
                  </p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Vehículos Disponibles</p>
                  <p className="text-xl font-bold text-emerald-400 font-mono">
                    {vehiculosDisponiblesCount} / {vehicles.length}
                  </p>
                  <p className="text-[10px] text-slate-400">Listos para entrega inmediata</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Vehículos en Uso / Apartados</p>
                  <p className="text-xl font-bold text-electric font-mono">{vehiculosEnUsoCount} Unidades</p>
                  <p className="text-[10px] text-slate-400">Contratos activos o confirmados</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">En Mantenimiento</p>
                  <p className="text-xl font-bold text-amber-400 font-mono">{vehiculosMantenimientoCount} Unidades</p>
                  <p className="text-[10px] text-slate-400">Fuera de circulación temporal</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400 font-medium">Contratos Finalizados</p>
                  <p className="text-xl font-bold text-cyan-400 font-mono">
                    {reservations.filter((r) => r.estado === 'FINALIZADA').length}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {reservations.filter((r) => r.estado === 'EN_CURSO').length} en curso • {reservations.filter((r) => r.estado === 'CONFIRMADA').length} confirmadas
                  </p>
                </div>

              </div>

              {/* Gráficas: Ingresos vs Gastos + Ocupación */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Gráfica de Tendencia Financiera */}
                <div className="lg:col-span-8 glass-panel p-6 rounded-3xl border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base">Evolución de Ingresos, Gastos y Ganancias</h3>
                      <p className="text-xs text-slate-400">Datos consolidados de los últimos 5 meses (MXN).</p>
                    </div>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={financialChartData}>
                        <defs>
                          <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorGanancias" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0066FF" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#0066FF" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="mes" stroke="#64748B" />
                        <YAxis stroke="#64748B" />
                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A', borderRadius: '12px', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)' }} />
                        <Legend />
                        <Area type="monotone" dataKey="ingresos" stroke="#10B981" fillOpacity={1} fill="url(#colorIngresos)" name="Ingresos" />
                        <Area type="monotone" dataKey="ganancia" stroke="#0066FF" fillOpacity={1} fill="url(#colorGanancias)" name="Ganancia Neta" />
                        <Area type="monotone" dataKey="gastos" stroke="#EF4444" fillOpacity={0} name="Gastos" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Ocupación de Flotilla PieChart */}
                <div className="lg:col-span-4 glass-panel p-6 rounded-3xl border border-white/10 space-y-4 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base">Ocupación de la Flotilla</h3>
                    <p className="text-xs text-slate-400">Distribución de estados en tiempo real.</p>
                  </div>

                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie
                          data={fleetOccupancyData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {fleetOccupancyData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A', borderRadius: '12px', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)' }} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {fleetOccupancyData.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-300">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                          {item.name}
                        </span>
                        <strong className="text-white font-mono">{item.value} autos</strong>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* 2. GESTIÓN DE VEHÍCULOS */}
          {activeMenu === 'vehiculos' && (
            <div className="space-y-6 animate-fade-in text-xs sm:text-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight">Gestión de la Flotilla</h2>
                  <p className="text-xs text-slate-400">Edita la información de cada unidad, administra su galería de fotos y consulta su expediente.</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingVehicle(null);
                    setVehicleEditorOpen(true);
                  }}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo Vehículo</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {vehicles.map((v) => {
                  const photoCount = v.imagenes && v.imagenes.length > 0 ? v.imagenes.length : 1;
                  const statusColor =
                    v.estado === 'DISPONIBLE'
                      ? 'bg-emerald-600 text-white'
                      : v.estado === 'RESERVADO'
                      ? 'bg-blue-600 text-white'
                      : v.estado === 'EN_USO'
                      ? 'bg-amber-600 text-white'
                      : v.estado === 'MANTENIMIENTO'
                      ? 'bg-orange-600 text-white'
                      : 'bg-rose-600 text-white';

                  return (
                    <div
                      key={v.id}
                      onClick={() => setInspectingVehicle(v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectingVehicle(v);
                        }
                      }}
                      className="bg-slate-900 rounded-2xl p-5 border border-slate-800 hover:border-blue-400 transition-all cursor-pointer flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-4">
                        <div className="aspect-[16/10] rounded-xl overflow-hidden bg-white p-2 border border-slate-200 relative flex items-center justify-center">
                          <img src={v.imagenPrincipal} alt={v.modelo} className="w-full h-full object-contain" />
                          <span className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-sm ${statusColor}`}>
                            {v.estado}
                          </span>
                          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[10px] font-semibold flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            <span>{photoCount} {photoCount === 1 ? 'foto' : 'fotos'}</span>
                          </span>
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-mono">
                            {v.placas}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">{v.marca}</span>
                            <span className="text-[11px] font-mono text-slate-400">{v.anio}</span>
                          </div>
                          <h4 className="text-base font-bold text-white leading-snug">{v.modelo}</h4>
                          <p className="text-slate-400 text-[11px] font-mono">VIN: {v.vin}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-[11px] p-3 bg-slate-950 border border-slate-800 rounded-xl">
                          <div>
                            <span className="text-slate-400 block">Kilometraje</span>
                            <strong className="text-white font-mono">{v.kilometraje.toLocaleString()} km</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Tarifas 12h / 24h</span>
                            <strong className="text-white font-mono">
                              ${(v.precio12Horas ?? 900).toLocaleString()} / ${v.precioPorDia.toLocaleString()}
                            </strong>
                            <span className="text-[10px] text-amber-600 font-semibold block">
                              +${(v.precioHoraExtra ?? 100).toLocaleString()} hora extra
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Transmisión</span>
                            <strong className="text-slate-200">{v.transmision === 'AUTOMATICA' ? 'Automática' : 'Estándar'}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Vigencia seguro</span>
                            <strong className="text-slate-200">{v.seguroVigencia || 'Vigente'}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingVehicle(v);
                            setVehicleEditorOpen(true);
                          }}
                          className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar y Fotos</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectingVehicle(v);
                          }}
                          className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
                        >
                          Expediente
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. GESTIÓN DE RESERVACIONES (Datos reales desde Prisma) */}
          {activeMenu === 'reservaciones' && (
            <AdminReservationsSection
              mode="todas"
              onReservationsChange={handleReservationsChange}
            />
          )}

          {/* 5. FINANZAS Y CONTABILIDAD (Ingresos, Gastos y Libro Mayor — Datos reales de Prisma) */}
          {activeMenu === 'finanzas' && (
            <AdminFinanceSection onExpensesChange={setExpenses} />
          )}

          {/* 6. CLIENTES REGISTRADOS */}
          {activeMenu === 'clientes' && <AdminClientsSection />}

          {/* 6b. CHOFERES (Plantilla interna formal) */}
          {activeMenu === 'choferes' && <AdminDriversSection />}

          {/* 7. INGRESOS Y RENTABILIDAD POR VEHÍCULO */}
          {activeMenu === 'ingresos' && <AdminVehicleIncomeSection />}

          {/* 8. MANTENIMIENTOS Y SERVICIOS POR VEHÍCULO */}
          {activeMenu === 'mantenimientos' && (
            <AdminMaintenanceSection onVehiclesRefresh={fetchVehicles} />
          )}

        </main>
      </div>

      <VehicleEditorModal
        isOpen={vehicleEditorOpen}
        vehicle={editingVehicle}
        onClose={() => {
          setVehicleEditorOpen(false);
          setEditingVehicle(null);
        }}
      />

      <VehicleDetailModal
        vehicle={inspectingVehicle}
        onClose={() => setInspectingVehicle(null)}
        hideBookingActions
        showAdminSpecs
      />

      {/* Alertas flotantes formales de nuevas reservaciones */}
      {liveAlerts.length > 0 && (
        <div
          aria-live="assertive"
          className="fixed top-20 right-5 z-[110] flex flex-col gap-3 w-[340px] sm:w-[380px] max-w-[calc(100vw-2.5rem)] pointer-events-none"
        >
          {liveAlerts.map((alert) => (
            <div
              key={alert.id}
              className="pointer-events-auto bg-white border border-slate-200 border-t-4 border-t-blue-700 rounded-2xl shadow-2xl p-4 space-y-3 animate-fade-in"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                      Nueva Reservación Recibida
                    </p>
                    <p className="text-sm font-extrabold font-mono text-slate-900">
                      {alert.codigo}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissLiveAlert(alert.id)}
                  aria-label="Cerrar alerta"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs space-y-1">
                <p className="font-bold text-slate-900 truncate">{alert.cliente}</p>
                <p className="text-slate-600 truncate">{alert.vehiculo}</p>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 text-[11px]">
                  <span className="text-slate-500">
                    {formatNotifDate(alert.fechaInicio)} → {formatNotifDate(alert.fechaFin)}
                  </span>
                  <span className="font-mono font-extrabold text-emerald-700">
                    ${alert.total.toLocaleString('es-MX')} MXN
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => dismissLiveAlert(alert.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markIdsSeen([alert.id]);
                    dismissLiveAlert(alert.id);
                    setActiveMenu('reservaciones');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Revisar reservación</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

