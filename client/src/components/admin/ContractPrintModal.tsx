import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, FileCheck2 } from 'lucide-react';
export interface PrintableReservationInput {
  id?: number;
  codigoReservacion: string;
  clienteId?: number;
  vehiculoId?: number;
  fechaInicio: string;
  fechaFin: string;
  lugarRecogida?: string;
  lugarDevolucion?: string;
  numDias?: number;
  precioDia?: number;
  subtotal?: number;
  descuento?: number;
  total?: number;
  depositoRequerido?: number;
  estado?: string;
  notasCliente?: string | null;
  createdAt?: string;
  serviciosAdicionales?: string | Record<string, any> | null;
  serviciosAdicionalesObj?: Record<string, any>;
  cliente?: {
    id?: number;
    nombre?: string;
    apellidos?: string;
    telefono?: string;
    direccion?: string | null;
    ciudad?: string | null;
    licenciaConducir?: string | null;
    fotoCredencial?: string | null;
    fotoLicencia?: string | null;
    usuario?: { email?: string };
  } | null;
  vehiculo?: {
    id?: number;
    marca?: string;
    modelo?: string;
    anio?: number;
    placas?: string;
    kilometraje?: number;
    polizaSeguro?: string | null;
    precio12Horas?: number;
    precioHoraExtra?: number;
  } | null;
}

interface ContractPrintModalProps {
  reservation: PrintableReservationInput | null;
  defaultDeliveredBy: string;
  mode?: 'admin' | 'client';
  onClose: () => void;
}

import {
  ContractPrintData,
  buildPrintableRentalContractHtml,
  extractVehicleColor,
  formatContractDate,
  openPrintableRentalContract,
  stripVehicleColor,
} from '../../utils/rentalContractTemplate';

const INPUT_CLS =
  'w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all';

const parseExtras = (r: PrintableReservationInput): Record<string, any> => {
  if (r.serviciosAdicionalesObj && typeof r.serviciosAdicionalesObj === 'object') {
    return r.serviciosAdicionalesObj;
  }
  const raw = (r as any).serviciosAdicionales;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw || '{}');
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === 'object') return raw;
  return {};
};

const getCurrentTimeHHMM = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export const ContractPrintModal: React.FC<ContractPrintModalProps> = ({
  reservation,
  defaultDeliveredBy,
  mode = 'admin',
  onClose,
}) => {
  const isAdmin = mode === 'admin';
  const [entregadoPor, setEntregadoPor] = useState('');
  const [recibidoPor, setRecibidoPor] = useState('');
  const [horaSalida, setHoraSalida] = useState('');
  const [horaRegreso, setHoraRegreso] = useState('');
  const [kmSalida, setKmSalida] = useState('');
  const [clienteLicencia, setClienteLicencia] = useState('');
  const [clienteLicenciaVence, setClienteLicenciaVence] = useState('');
  const [adicionalNombre, setAdicionalNombre] = useState('');
  const [adicionalLicencia, setAdicionalLicencia] = useState('');
  const [adicionalVence, setAdicionalVence] = useState('');
  const [adicionalEstado, setAdicionalEstado] = useState('');
  const [adicionalCelular, setAdicionalCelular] = useState('');
  const [adicionalCelular2, setAdicionalCelular2] = useState('');
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    if (!reservation) return;
    const extras = parseExtras(reservation);
    const defaultTime = extras.horaSalida || getCurrentTimeHHMM();

    setEntregadoPor(extras.entregadoPor || defaultDeliveredBy || 'Administración KEYMOTORS');
    setRecibidoPor('');
    setHoraSalida(defaultTime);
    setHoraRegreso(extras.horaRegreso || defaultTime);
    setKmSalida(
      reservation.vehiculo?.kilometraje !== undefined && reservation.vehiculo?.kilometraje !== null
        ? `${Number(reservation.vehiculo.kilometraje).toLocaleString('es-MX')} km`
        : ''
    );
    setClienteLicencia(reservation.cliente?.licenciaConducir || '');
    setClienteLicenciaVence('');
    setAdicionalNombre('');
    setAdicionalLicencia('');
    setAdicionalVence('');
    setAdicionalEstado('');
    setAdicionalCelular('');
    setAdicionalCelular2('');
    setObservaciones(reservation.notasCliente || '');
  }, [reservation, defaultDeliveredBy]);

  const contractData = useMemo<ContractPrintData | null>(() => {
    if (!reservation) return null;
    const extras = parseExtras(reservation);
    const dom = extras.ubicacionDomicilio || null;

    const clienteNombre = reservation.cliente
      ? `${reservation.cliente.nombre || ''} ${reservation.cliente.apellidos || ''}`.trim()
      : `Cliente #${reservation.clienteId}`;

    const clienteDireccion = dom?.calleNumero
      ? String(dom.calleNumero).trim()
      : reservation.cliente?.direccion || '';
    const clienteColonia = dom?.colonia ? String(dom.colonia).trim() : '';
    const clienteMunicipio = dom?.ciudad
      ? `${dom.ciudad}${dom.estado ? `, ${dom.estado}` : ''}`
      : reservation.cliente?.ciudad || '';

    const envioUbicacionTexto = dom
      ? dom.lat !== null && dom.lat !== undefined && dom.lng !== null && dom.lng !== undefined
        ? `Sí — GPS (${Number(dom.lat).toFixed(4)}, ${Number(dom.lng).toFixed(4)})`
        : dom.mapsUrl
          ? 'Sí — Enlace Google Maps registrado'
          : 'Sí — Domicilio registrado'
      : reservation.lugarRecogida?.toLowerCase().includes('domicilio') ||
          reservation.lugarDevolucion?.toLowerCase().includes('domicilio')
        ? 'Sí'
        : 'No (Entrega en oficina)';

    const tipoTarifa: '12H' | '24H' = extras.tipoTarifa === '12H' ? '12H' : '24H';
    const horasExtra = Number(extras.horasExtra || 0) || 0;
    const tarifaHoraExtra = Number(
      extras.tarifaHoraExtra ?? reservation.vehiculo?.precioHoraExtra ?? 100
    );

    const coberturasList: string[] = [];
    if (extras.seguroPremium) coberturasList.push('Seguro Cobertura Total');
    if (extras.gps) coberturasList.push('GPS Satelital');
    if (extras.kilometrajeIlimitado) coberturasList.push('Km Ilimitado');
    if (extras.sillaBebe) coberturasList.push('Silla para bebé');
    if (extras.tanqueLleno) coberturasList.push('Tanque lleno');

    const total = Number(reservation.total || 0);
    const anticipo50 = Math.round(total * 0.5);
    const saldoRestante = Math.max(0, total - anticipo50);

    const rawModelo = reservation.vehiculo?.modelo || '';
    const color = extractVehicleColor(rawModelo);
    const nombreVehiculo = reservation.vehiculo
      ? `${reservation.vehiculo.marca} ${stripVehicleColor(rawModelo)}`.trim().toUpperCase()
      : `UNIDAD #${reservation.vehiculoId}`;

    return {
      folio: reservation.codigoReservacion,
      fechaEmision: formatContractDate(reservation.createdAt) || formatContractDate(new Date().toISOString()),
      estado: reservation.estado || 'PENDIENTE',
      tipoTarifa,
      numDias: reservation.numDias || 1,
      horasExtra,
      tarifaHoraExtra,
      precioDia: Number(reservation.precioDia || (tipoTarifa === '12H' ? 900 : 1200)),
      subtotal: Number(reservation.subtotal || total),
      descuento: Number(reservation.descuento || 0),
      total,
      anticipo50,
      saldoRestante,
      depositoGarantia: Number(reservation.depositoRequerido || 0),
      coberturasExtraTexto: coberturasList.join(', '),

      clienteNombre,
      clienteDireccion,
      clienteColonia,
      clienteMunicipio,
      clienteTelefono: reservation.cliente?.telefono || '',
      clienteEmail: reservation.cliente?.usuario?.email || '',
      clienteLicencia,
      clienteLicenciaVence,
      clienteFotoLicencia: reservation.cliente?.fotoLicencia || '',
      envioUbicacionTexto,

      adicionalNombre,
      adicionalLicencia,
      adicionalVence,
      adicionalEstado,
      adicionalCelular,
      adicionalCelular2,

      lugarSalida: reservation.lugarRecogida || 'Oficina Grupo Keysistem',
      fechaSalida: formatContractDate(reservation.fechaInicio),
      horaSalida,
      lugarRegreso: reservation.lugarDevolucion || 'Oficina Grupo Keysistem',
      fechaRegreso: formatContractDate(reservation.fechaFin),
      horaRegreso,

      vehiculoNombre: nombreVehiculo,
      vehiculoAnio: reservation.vehiculo?.anio ? String(reservation.vehiculo.anio) : '',
      vehiculoColor: color,
      vehiculoPlacas: reservation.vehiculo?.placas || 'N/A',
      vehiculoKmSalida: kmSalida,
      vehiculoPoliza: reservation.vehiculo?.polizaSeguro || 'Vigente',

      entregadoPor,
      recibidoPor,
      observaciones,
    };
  }, [
    reservation,
    entregadoPor,
    recibidoPor,
    horaSalida,
    horaRegreso,
    kmSalida,
    clienteLicencia,
    clienteLicenciaVence,
    adicionalNombre,
    adicionalLicencia,
    adicionalVence,
    adicionalEstado,
    adicionalCelular,
    adicionalCelular2,
    observaciones,
  ]);

  const previewHtml = useMemo(
    () => (contractData ? buildPrintableRentalContractHtml(contractData) : ''),
    [contractData]
  );

  if (!reservation || !contractData) return null;

  return createPortal(
    <div
      className="portal-light fixed inset-0 z-[100] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] h-[92vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                Contrato de Arrendamiento y Hoja de Inspección —{' '}
                <span className="font-mono text-blue-700">{reservation.codigoReservacion}</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                {isAdmin
                  ? '2 páginas tamaño Carta listas para imprimir o guardar como PDF. Ajusta cualquier dato a la izquierda antes de imprimir.'
                  : '2 páginas tamaño Carta prellenadas con tus datos, listas para imprimir o guardar como PDF.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido: Panel izquierdo (solo admin) + Vista previa derecha */}
        <div
          className={`flex-1 min-h-0 overflow-hidden ${
            isAdmin ? 'grid grid-cols-1 lg:grid-cols-[310px_1fr]' : 'flex flex-col'
          }`}
        >
          {isAdmin && (
          <aside className="bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 overflow-y-auto space-y-4 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Entrega y Recepción
              </p>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Entregado por
                  </label>
                  <input
                    type="text"
                    value={entregadoPor}
                    onChange={(e) => setEntregadoPor(e.target.value)}
                    placeholder="Nombre de quien entrega la unidad"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Recibido por (al devolver)
                  </label>
                  <input
                    type="text"
                    value={recibidoPor}
                    onChange={(e) => setRecibidoPor(e.target.value)}
                    placeholder="Dejar vacío para llenar a mano"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Hora salida
                    </label>
                    <input
                      type="time"
                      value={horaSalida}
                      onChange={(e) => setHoraSalida(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Hora regreso
                    </label>
                    <input
                      type="time"
                      value={horaRegreso}
                      onChange={(e) => setHoraRegreso(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Kilometraje de salida
                  </label>
                  <input
                    type="text"
                    value={kmSalida}
                    onChange={(e) => setKmSalida(e.target.value)}
                    placeholder="Ej. 44,100 km"
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Licencia del Cliente
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Número
                  </label>
                  <input
                    type="text"
                    value={clienteLicencia}
                    onChange={(e) => setClienteLicencia(e.target.value)}
                    placeholder="Opcional"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Vigencia
                  </label>
                  <input
                    type="text"
                    value={clienteLicenciaVence}
                    onChange={(e) => setClienteLicenciaVence(e.target.value)}
                    placeholder="MM/AAAA"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Conductor Adicional (Opcional)
              </p>
              <div className="space-y-2">
                <input
                  type="text"
                  value={adicionalNombre}
                  onChange={(e) => setAdicionalNombre(e.target.value)}
                  placeholder="Nombre completo"
                  className={INPUT_CLS}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={adicionalCelular}
                    onChange={(e) => setAdicionalCelular(e.target.value)}
                    placeholder="Celular"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={adicionalCelular2}
                    onChange={(e) => setAdicionalCelular2(e.target.value)}
                    placeholder="Celular 2"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Observaciones de salida
              </label>
              <textarea
                rows={3}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Notas o detalles visibles al entregar..."
                className={`${INPUT_CLS} resize-none`}
              />
            </div>
          </aside>
          )}

          {/* Vista Previa en Vivo (2 páginas exactas) */}
          <div className="bg-slate-200 min-h-0 flex-1 flex flex-col overflow-hidden">
            <iframe
              title={`Vista previa contrato ${reservation.codigoReservacion}`}
              srcDoc={previewHtml}
              className="w-full h-full border-0 bg-slate-200"
            />
          </div>
        </div>

        {/* Pie fijo */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            Consejo: En el diálogo de impresión elige <strong className="text-slate-700">Carta</strong> y desactiva encabezados/pies de página del navegador para que quede exacto.
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => openPrintableRentalContract(contractData)}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm inline-flex items-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Contrato (2 páginas)</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
