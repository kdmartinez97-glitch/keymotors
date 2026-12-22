export interface ContractPrintData {
  folio: string;
  fechaEmision: string;
  estado: string;
  tipoTarifa: '12H' | '24H';
  numDias: number;
  horasExtra: number;
  tarifaHoraExtra?: number;
  precioDia: number;
  subtotal: number;
  descuento: number;
  total: number;
  anticipo50: number;
  saldoRestante: number;
  depositoGarantia: number;
  coberturasExtraTexto: string;

  // Cliente Titular
  clienteNombre: string;
  clienteDireccion: string;
  clienteColonia: string;
  clienteMunicipio: string;
  clienteTelefono: string;
  clienteEmail: string;
  clienteLicencia: string;
  clienteLicenciaVence: string;
  clienteFotoLicencia?: string;
  envioUbicacionTexto: string;

  // Conductor adicional (opcional)
  adicionalNombre: string;
  adicionalLicencia: string;
  adicionalVence: string;
  adicionalEstado: string;
  adicionalCelular: string;
  adicionalCelular2: string;

  // Logística
  lugarSalida: string;
  fechaSalida: string;
  horaSalida: string;
  lugarRegreso: string;
  fechaRegreso: string;
  horaRegreso: string;

  // Vehículo
  vehiculoNombre: string;
  vehiculoAnio: string;
  vehiculoColor: string;
  vehiculoPlacas: string;
  vehiculoKmSalida: string;
  vehiculoPoliza: string;

  // Personal y observaciones
  entregadoPor: string;
  recibidoPor: string;
  observaciones: string;
}

const escapeHtml = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const resolvePrintImageUrl = (url?: string): string => {
  const clean = String(url ?? '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || /^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith('/') && typeof window !== 'undefined') {
    return `${window.location.origin}${clean}`;
  }
  return clean;
};

export const formatContractMoney = (amount: number): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$${safe.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatContractDate = (val?: string | null): string => {
  if (!val) return '';
  const raw = val.length === 10 ? `${val}T12:00:00` : val;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const extractVehicleColor = (modelo?: string | null): string => {
  if (!modelo) return '';
  const match = modelo.match(/\(([^)]+)\)/);
  return match ? match[1].trim().toUpperCase() : '';
};

export const stripVehicleColor = (modelo?: string | null): string => {
  if (!modelo) return '';
  return modelo.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
};

const buildKeyMotorsLogoSvg = (): string => `
<svg viewBox="0 0 280 62" width="160" height="36" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="KEYMOTORS">
  <g transform="translate(2, 4)">
    <path fill="#1E40AF" d="M22,2 A16,16 0 1,0 35,28 L39,28 L42,24 L48,24 L51,28 L57,28 L61,22 L65,26 L70,26 L76,18 L70,11 L35,11 A16,16 0 0,0 22,2 Z M16,18 A5.5,5.5 0 1,1 27,18 A5.5,5.5 0 1,1 16,18 Z" />
  </g>
  <text x="86" y="25" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="22" letter-spacing="1" fill="#1E40AF">KEY</text>
  <path d="M142,19 C165,4 205,4 232,16 L246,19 C220,16 184,12 152,20 Z" fill="#0F172A" />
  <text x="122" y="47" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="21" letter-spacing="1.2" fill="#0F172A">MOTORS</text>
  <line x1="86" y1="54" x2="108" y2="54" stroke="#1E40AF" stroke-width="1.2" />
  <text x="112" y="57" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="6.1" letter-spacing="0.55" fill="#334155">SERVICIO DE RENTA DE AUTOMÓVILES</text>
  <line x1="252" y1="54" x2="274" y2="54" stroke="#1E40AF" stroke-width="1.2" />
</svg>
`;

const buildFuelGaugeSvg = (filled: boolean): string => {
  // Generamos marcas graduadas alrededor de un semicírculo (180° a 0°)
  const cx = 120;
  const cy = 96;
  const rOuter = 74;
  const totalTicks = 20;
  let ticks = '';
  for (let i = 0; i <= totalTicks; i++) {
    const angle = Math.PI - (i / totalTicks) * Math.PI;
    const isMajor = i % 5 === 0;
    const isMid = i % 2 === 0 && !isMajor;
    const rInner = isMajor ? 58 : isMid ? 63 : 66;
    const x1 = (cx + Math.cos(angle) * rInner).toFixed(1);
    const y1 = (cy - Math.sin(angle) * rInner).toFixed(1);
    const x2 = (cx + Math.cos(angle) * rOuter).toFixed(1);
    const y2 = (cy - Math.sin(angle) * rOuter).toFixed(1);
    const strokeW = isMajor ? 2.6 : 1.5;
    const color = i === 0 ? '#B91C1C' : i === totalTicks && filled ? '#047857' : '#0F172A';
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round"/>`;
  }

  // Aguja apuntando a F (tanque lleno) cuando filled=true
  const needle = filled
    ? `
      <line x1="${cx}" y1="${cy}" x2="${cx + 58}" y2="${cy - 13}" stroke="#B91C1C" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="6" fill="#0F172A"/>
      <circle cx="${cx}" cy="${cy}" r="2.2" fill="#FFFFFF"/>
    `
    : `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.8"/>`;

  return `
  <svg viewBox="0 0 240 112" width="100%" height="92" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Medidor de gasolina">
    <path d="M 46 96 A 74 74 0 0 1 194 96" fill="none" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="3 3"/>
    ${ticks}
    <!-- Ícono bomba de gasolina -->
    <g transform="translate(109, 54)" fill="#0F172A">
      <rect x="2" y="2" width="14" height="19" rx="2"/>
      <rect x="4.5" y="4.5" width="9" height="6" rx="1" fill="#FFFFFF"/>
      <rect x="0" y="20" width="18" height="2.4" rx="0.8"/>
      <path d="M16 6 L19.5 8.5 L19.5 16.5 A1.5 1.5 0 0 1 16.5 16.5 L16.5 13" fill="none" stroke="#0F172A" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    ${needle}
    <text x="34" y="106" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="14" fill="#B91C1C">E</text>
    <text x="198" y="106" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="14" fill="${filled ? '#047857' : '#0F172A'}">F</text>
  </svg>
  `;
};

const buildCarSideSvg = (flip = false): string => `
<g transform="${flip ? 'translate(220,0) scale(-1,1)' : ''}" fill="none" stroke="#0F172A" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
  <!-- Carrocería lateral -->
  <path d="M12,56 L12,46 C12,41 18,38 30,36 L58,34 L82,14 C88,10 100,8 122,8 L148,9 C164,10 176,17 190,32 L205,36 C210,38 212,42 212,48 L212,56 L191,56 A16,16 0 0 0 159,56 L66,56 A16,16 0 0 0 34,56 Z"/>
  <!-- Ventanas -->
  <path d="M67,33 L86,17 C91,13 102,12 117,12 L117,33 Z" fill="#F8FAFC"/>
  <path d="M123,12 L146,12 C158,13 169,18 180,31 L123,33 Z" fill="#F8FAFC"/>
  <!-- Líneas de puerta y molduras -->
  <line x1="119" y1="12" x2="119" y2="54"/>
  <line x1="65" y1="34" x2="65" y2="54"/>
  <line x1="181" y1="33" x2="177" y2="50"/>
  <line x1="106" y1="39" x2="113" y2="39" stroke-width="1.6"/>
  <line x1="150" y1="39" x2="157" y2="39" stroke-width="1.6"/>
  <path d="M13,43 L28,43 L25,47 L13,47" fill="#E2E8F0"/>
  <path d="M211,42 L199,42 L200,46 L211,46" fill="#E2E8F0"/>
  <!-- Ruedas -->
  <circle cx="50" cy="56" r="14" fill="#FFFFFF" stroke-width="1.6"/>
  <circle cx="50" cy="56" r="8.5" fill="#F1F5F9" stroke-width="1.1"/>
  <circle cx="50" cy="56" r="2.6"/>
  <circle cx="175" cy="56" r="14" fill="#FFFFFF" stroke-width="1.6"/>
  <circle cx="175" cy="56" r="8.5" fill="#F1F5F9" stroke-width="1.1"/>
  <circle cx="175" cy="56" r="2.6"/>
</g>
`;

const buildCarTopSvg = (): string => `
<g fill="none" stroke="#0F172A" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
  <!-- Contorno superior -->
  <path d="M22,12 C12,14 6,22 6,38 C6,54 12,62 22,64 L184,64 C198,64 212,56 212,38 C212,20 198,12 184,12 Z"/>
  <!-- Parabrisas y medallón -->
  <path d="M58,17 L82,20 L82,56 L58,59 C52,48 52,28 58,17 Z" fill="#F8FAFC"/>
  <path d="M148,18 L168,16 C174,28 174,48 168,60 L148,58 Z" fill="#F8FAFC"/>
  <!-- Techo -->
  <rect x="82" y="19" width="66" height="38" rx="4"/>
  <!-- Cofre y cajuela -->
  <line x1="22" y1="22" x2="54" y2="20"/>
  <line x1="22" y1="54" x2="54" y2="56"/>
  <line x1="171" y1="20" x2="196" y2="24"/>
  <line x1="171" y1="56" x2="196" y2="52"/>
  <!-- Espejos -->
  <path d="M62,12 L68,4 L74,4 L71,12" fill="#FFFFFF"/>
  <path d="M62,64 L68,72 L74,72 L71,64" fill="#FFFFFF"/>
  <!-- Costuras puertas -->
  <line x1="112" y1="12" x2="112" y2="19"/>
  <line x1="112" y1="57" x2="112" y2="64"/>
</g>
`;

const buildCarFrontSvg = (): string => `
<g fill="none" stroke="#0F172A" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
  <!-- Contorno frontal -->
  <path d="M14,56 L14,42 C14,34 18,28 24,25 L31,11 C36,6 68,6 73,11 L80,25 C86,28 90,34 90,42 L90,56 Z"/>
  <!-- Parabrisas -->
  <path d="M27,24 L33,12 C38,9 66,9 71,12 L77,24 Z" fill="#F8FAFC"/>
  <!-- Cofre -->
  <line x1="25" y1="25" x2="79" y2="25"/>
  <!-- Faros -->
  <path d="M17,36 L34,39 L30,43 L16,41 Z" fill="#E2E8F0"/>
  <path d="M87,36 L70,39 L74,43 L88,41 Z" fill="#E2E8F0"/>
  <!-- Parrilla y placa -->
  <rect x="36" y="38" width="32" height="8" rx="2"/>
  <rect x="42" y="48" width="20" height="5" rx="1" fill="#F8FAFC"/>
  <!-- Espejos -->
  <path d="M22,26 L12,24 L11,29 L19,30" fill="#FFFFFF"/>
  <path d="M82,26 L92,24 L93,29 L85,30" fill="#FFFFFF"/>
  <!-- Llantas -->
  <rect x="17" y="56" width="12" height="9" rx="2" fill="#FFFFFF"/>
  <rect x="75" y="56" width="12" height="9" rx="2" fill="#FFFFFF"/>
</g>
`;

const buildCarRearSvg = (): string => `
<g fill="none" stroke="#0F172A" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
  <!-- Contorno trasero -->
  <path d="M14,56 L14,42 C14,34 18,28 24,25 L32,11 C37,7 67,7 72,11 L80,25 C86,28 90,34 90,42 L90,56 Z"/>
  <!-- Medallón -->
  <path d="M28,24 L34,13 C38,10 66,10 70,13 L76,24 Z" fill="#F8FAFC"/>
  <!-- Calaveras -->
  <path d="M16,33 L34,34 L32,40 L16,39 Z" fill="#FEE2E2"/>
  <path d="M88,33 L70,34 L72,40 L88,39 Z" fill="#FEE2E2"/>
  <!-- Cajuela y placa -->
  <line x1="25" y1="25" x2="79" y2="25"/>
  <rect x="41" y="38" width="22" height="7" rx="1" fill="#F8FAFC"/>
  <line x1="15" y1="50" x2="89" y2="50"/>
  <!-- Llantas -->
  <rect x="17" y="56" width="12" height="9" rx="2" fill="#FFFFFF"/>
  <rect x="75" y="56" width="12" height="9" rx="2" fill="#FFFFFF"/>
</g>
`;

const buildContractCarDiagramSvg = (): string => `
<svg viewBox="0 0 380 232" width="100%" height="186" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama de condición del vehículo">
  <!-- Perfil Izquierdo -->
  <g transform="translate(80, 2)">
    ${buildCarSideSvg(false)}
  </g>
  <!-- Frontal, Superior, Trasera -->
  <g transform="translate(0, 79)">
    ${buildCarFrontSvg()}
  </g>
  <g transform="translate(82, 76)">
    ${buildCarTopSvg()}
  </g>
  <g transform="translate(278, 79)">
    ${buildCarRearSvg()}
  </g>
  <!-- Perfil Derecho (invertido) -->
  <g transform="translate(80, 154)">
    ${buildCarSideSvg(true)}
  </g>
</svg>
`;

const buildInspectionCarDiagramSvg = (): string => `
<svg viewBox="0 0 420 172" width="100%" height="156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama de inspección del vehículo">
  <!-- Perfil lateral -->
  <g transform="translate(100, 2)">
    ${buildCarSideSvg(false)}
  </g>
  <!-- Frontal, Superior y Trasera -->
  <g transform="translate(4, 86)">
    ${buildCarFrontSvg()}
  </g>
  <g transform="translate(102, 82)">
    ${buildCarTopSvg()}
  </g>
  <g transform="translate(314, 86)">
    ${buildCarRearSvg()}
  </g>
</svg>
`;

const INVENTORY_ITEMS = [
  'Tarjeta de Circulación',
  'Póliza',
  'Tapetes',
  'Espejos En Buen Estado',
  'Rines En Buen Estado',
  '2 Placas',
  'Herramientas',
  'Tapón de Gasolina',
  'Llantas',
  'Gato',
  'Llave',
  'Señalamientos',
  'Birlo de seguridad',
];

export const buildPrintableRentalContractHtml = (data: ContractPrintData): string => {
  const is12H = data.tipoTarifa === '12H';
  const tarifa24Display = !is12H ? formatContractMoney(data.precioDia) : '';
  const tarifa12Display = is12H ? formatContractMoney(data.precioDia) : '';
  const tarifaHoraEx = Number.isFinite(Number(data.tarifaHoraExtra)) ? Number(data.tarifaHoraExtra) : 100;
  const horasExtraDisplay =
    data.horasExtra > 0 ? `${data.horasExtra} h (${formatContractMoney(data.horasExtra * tarifaHoraEx)})` : '';

  const inventoryHtml = INVENTORY_ITEMS.map(
    (item) => `
      <div class="inv-item">
        <span class="inv-box"></span>
        <span>${escapeHtml(item)}</span>
      </div>
    `
  ).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Contrato ${escapeHtml(data.folio)} - KEYMOTORS</title>
  <style>
    @page {
      size: letter portrait;
      margin: 8mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      background: #E2E8F0;
      color: #0F172A;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.5px;
      line-height: 1.28;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .sheet {
      width: 199mm;
      min-height: 262mm;
      margin: 8px auto;
      padding: 6mm 6.5mm;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
      display: flex;
      flex-direction: column;
    }

    .page-break {
      page-break-before: always;
      break-before: page;
    }

    @media print {
      html, body {
        background: #FFFFFF;
      }
      .sheet {
        width: 100%;
        min-height: 260mm;
        margin: 0;
        padding: 0;
        border: none;
        box-shadow: none;
      }
    }

    /* Utilidades de borde y tablas */
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 6px;
      padding-bottom: 5px;
      border-bottom: 2px solid #0F172A;
    }

    .title-box {
      border: 1.5px solid #0F172A;
      padding: 6px 14px;
      text-align: center;
      flex: 1;
      background: #F8FAFC;
    }

    .title-box h1 {
      font-size: 13.5px;
      font-weight: 900;
      letter-spacing: 1px;
      color: #0F172A;
    }

    .title-box p {
      font-size: 7.5px;
      color: #475569;
      margin-top: 2px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .folio-box {
      border: 1.2px solid #0F172A;
      padding: 4px 10px;
      text-align: right;
      min-width: 118px;
      background: #FFFFFF;
    }

    .folio-box .label {
      font-size: 7px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .folio-box .folio {
      font-family: "Courier New", Courier, monospace;
      font-size: 11.5px;
      font-weight: 900;
      color: #1E40AF;
      margin-top: 1px;
    }

    .folio-box .emision {
      font-size: 7px;
      color: #64748B;
      margin-top: 2px;
    }

    .box-grid {
      display: grid;
      border: 1.4px solid #0F172A;
    }

    .top-grid {
      grid-template-columns: 1.04fr 0.96fr;
      margin-bottom: 6px;
    }

    .bottom-grid {
      grid-template-columns: 1.04fr 0.96fr;
      flex: 1;
    }

    .cell-left {
      border-right: 1.2px solid #0F172A;
      padding: 7px 8px;
    }

    .cell-right {
      display: flex;
      flex-direction: column;
    }

    .section-tag {
      font-size: 8.5px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #0F172A;
      background: #F1F5F9;
      border-bottom: 1px solid #0F172A;
      padding: 3px 6px;
      margin: -7px -8px 6px -8px;
    }

    .section-tag-inline {
      font-size: 8.2px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.35px;
      color: #0F172A;
      background: #F1F5F9;
      border-bottom: 1px solid #0F172A;
      padding: 3px 8px;
    }

    .field-row {
      display: flex;
      align-items: baseline;
      gap: 5px;
      margin-bottom: 5.5px;
      min-height: 14px;
    }

    .field-label {
      font-size: 7.4px;
      font-weight: 700;
      color: #1E293B;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .field-line {
      flex: 1;
      border-bottom: 0.9px solid #334155;
      padding: 0 3px 1px 3px;
      font-size: 8.8px;
      font-weight: 700;
      color: #0F172A;
      min-height: 12.5px;
      word-break: break-word;
    }

    .field-pair {
      display: grid;
      grid-template-columns: 1fr 0.85fr;
      gap: 8px;
    }

    .right-top {
      padding: 0 0 6px 0;
      border-bottom: 1.2px solid #0F172A;
    }

    .right-top-body {
      padding: 6px 8px 0 8px;
    }

    .right-bottom {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .logistics-grid {
      display: grid;
      grid-template-columns: 1.4fr 0.82fr 0.65fr;
      gap: 4px 6px;
      padding: 6px 8px 7px 8px;
    }

    .log-item .lbl {
      font-size: 6.7px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.25px;
    }

    .log-item .val {
      border-bottom: 0.9px solid #334155;
      font-size: 8.3px;
      font-weight: 700;
      color: #0F172A;
      padding: 2px 2px 1px 2px;
      min-height: 14px;
      word-break: break-word;
    }

    .diagram-title {
      text-align: center;
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-bottom: 3px;
    }

    .diagram-legend {
      text-align: center;
      font-size: 7.5px;
      font-weight: 800;
      color: #0F172A;
      letter-spacing: 0.5px;
      border-top: 0.8px solid #CBD5E1;
      border-bottom: 0.8px solid #CBD5E1;
      padding: 3px 0;
      margin: 3px 0 8px 0;
    }

    .rates-box {
      border: 1px solid #94A3B8;
      background: #F8FAFC;
      padding: 7px 8px;
      margin-top: 6px;
    }

    .rates-box .field-row {
      margin-bottom: 6px;
    }

    .rates-box .field-row:last-child {
      margin-bottom: 0;
    }

    .total-highlight {
      background: #EFF6FF;
      border: 1px solid #1E40AF;
      padding: 4px 6px;
      margin-top: 5px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }

    .total-cell .lbl {
      font-size: 6.7px;
      font-weight: 700;
      color: #1E3A8A;
      text-transform: uppercase;
    }

    .total-cell .val {
      font-family: "Courier New", Courier, monospace;
      font-size: 11px;
      font-weight: 900;
      color: #0F172A;
    }

    /* Columna derecha de cláusulas */
    .clauses-col {
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .cov-head {
      display: flex;
      justify-content: space-between;
      font-size: 8px;
      font-weight: 900;
      border-bottom: 1px solid #0F172A;
      padding-bottom: 2px;
      margin-bottom: 4px;
      text-transform: uppercase;
    }

    .cov-list {
      font-size: 7.7px;
      font-weight: 700;
      line-height: 1.5;
      margin-bottom: 6px;
    }

    .cov-list span {
      display: inline-block;
      min-width: 34px;
      color: #1E40AF;
    }

    .clause-block {
      font-size: 7.25px;
      line-height: 1.38;
      color: #1E293B;
      text-align: justify;
      margin-bottom: 5.5px;
    }

    .clause-block strong {
      color: #0F172A;
    }

    .policy-strip {
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      padding: 4px 6px;
      margin: 4px 0 6px 0;
      font-size: 7px;
      line-height: 1.35;
      color: #0F172A;
    }

    .sig-area {
      margin-top: 10px;
      text-align: center;
      padding-top: 6px;
    }

    .sig-line {
      width: 82%;
      margin: 22px auto 3px auto;
      border-top: 1.1px solid #0F172A;
    }

    .sig-label {
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    .sig-sub {
      font-size: 7.4px;
      color: #334155;
      margin-top: 1px;
    }

    .doc-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 6.9px;
      color: #64748B;
      border-top: 0.8px solid #CBD5E1;
      padding-top: 4px;
      margin-top: 6px;
    }

    /* ================= PÁGINA 2: HOJA DE INSPECCIÓN ================= */
    .insp-table {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #0F172A;
    }

    .insp-table td, .insp-table th {
      border: 1.1px solid #0F172A;
      vertical-align: top;
    }

    .insp-title {
      font-size: 16px;
      font-weight: 900;
      text-align: center;
      padding: 9px 10px;
      letter-spacing: 0.3px;
      background: #F8FAFC;
    }

    .insp-contract-cell {
      padding: 5px 10px;
      text-align: center;
      width: 34%;
    }

    .insp-contract-cell .lbl {
      font-size: 8px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
    }

    .insp-contract-cell .val {
      font-family: "Courier New", Courier, monospace;
      font-size: 12.5px;
      font-weight: 900;
      color: #1E40AF;
      margin-top: 3px;
      border-bottom: 1px solid #0F172A;
      padding-bottom: 2px;
    }

    .veh-cell {
      padding: 5px 9px 7px 9px;
    }

    .veh-cell .lbl {
      font-size: 7.5px;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .veh-cell .val {
      font-size: 14px;
      font-weight: 900;
      color: #0F172A;
      margin-top: 3px;
      text-transform: uppercase;
    }

    .veh-cell .val.plates {
      font-family: "Courier New", Courier, monospace;
      letter-spacing: 1px;
      color: #1E3A8A;
    }

    .io-head {
      padding: 4px 9px;
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;
      background: #F1F5F9;
      letter-spacing: 0.5px;
    }

    .io-km {
      padding: 5px 9px;
      font-size: 9px;
      font-weight: 800;
    }

    .io-km span {
      font-family: "Courier New", Courier, monospace;
      font-size: 10.5px;
      font-weight: 900;
      color: #0F172A;
      margin-left: 6px;
    }

    .io-gauge {
      padding: 6px 10px 4px 10px;
      text-align: center;
    }

    .gauge-caption {
      font-size: 7px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin-top: 1px;
    }

    .gauge-caption.full {
      color: #047857;
    }

    .io-datetime {
      padding: 6px 9px;
      font-size: 8.5px;
      font-weight: 800;
      line-height: 1.9;
    }

    .io-datetime .dt-val {
      font-family: "Courier New", Courier, monospace;
      font-size: 9.5px;
      font-weight: 900;
      color: #0F172A;
      margin-left: 6px;
    }

    .cond-section {
      border: 1.5px solid #0F172A;
      border-top: none;
      padding: 8px 10px 10px 10px;
    }

    .cond-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 6px;
    }

    .cond-header .spacer {
      width: 110px;
    }

    .cond-header h2 {
      font-size: 11.5px;
      font-weight: 900;
      color: #0F172A;
      text-align: center;
    }

    .cond-header .model-tag {
      width: 140px;
      text-align: right;
      font-size: 8.5px;
      font-weight: 900;
      color: #334155;
      text-transform: uppercase;
    }

    .cond-body {
      display: grid;
      grid-template-columns: 0.42fr 0.58fr;
      gap: 10px;
      align-items: start;
    }

    .inv-title {
      font-size: 8px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-bottom: 5px;
      color: #0F172A;
    }

    .inv-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 8.8px;
      font-weight: 700;
      color: #0F172A;
      margin-bottom: 4.5px;
    }

    .inv-box {
      width: 10.5px;
      height: 10.5px;
      border: 1.2px solid #0F172A;
      display: inline-block;
      flex-shrink: 0;
      background: #FFFFFF;
    }

    .obs-box {
      margin-top: 8px;
      padding-top: 4px;
    }

    .obs-line {
      border-bottom: 0.9px solid #334155;
      min-height: 16px;
      padding: 2px 3px 1px 3px;
      font-size: 8.6px;
      color: #0F172A;
      font-weight: 600;
    }

    .sign-table {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #0F172A;
      margin-top: 10px;
    }

    .sign-table td {
      border: 1.1px solid #0F172A;
      width: 50%;
      padding: 7px 10px 10px 10px;
      height: 60px;
      vertical-align: top;
      font-size: 8.6px;
    }

    .sign-table .st-lbl {
      font-weight: 900;
      color: #0F172A;
    }

    .sign-table .st-line {
      border-bottom: 0.9px solid #0F172A;
      margin-top: 22px;
      padding-bottom: 2px;
      font-size: 8.8px;
      font-weight: 700;
      color: #0F172A;
    }

    .insp-note {
      margin-top: 6px;
      font-size: 7.5px;
      color: #475569;
      text-align: center;
      font-style: italic;
    }
  </style>
</head>
<body>
  <!-- ================= PÁGINA 1: CONTRATO DE ARRENDAMIENTO ================= -->
  <section class="sheet">
    <div class="doc-header">
      <div>${buildKeyMotorsLogoSvg()}</div>
      <div class="title-box">
        <h1>CONTRATO DE ARRENDAMIENTO</h1>
        <p>Renta de Automóviles • Oficina Grupo Keysistem — Tlaxcoapan, Hgo.</p>
      </div>
      <div class="folio-box">
        <div class="label">Contrato / Folio</div>
        <div class="folio">${escapeHtml(data.folio)}</div>
        <div class="emision">Emisión: ${escapeHtml(data.fechaEmision)}</div>
      </div>
    </div>

    <!-- Bloque Superior -->
    <div class="box-grid top-grid">
      <!-- Izquierda: Datos del Cliente Titular -->
      <div class="cell-left">
        <div class="section-tag">Datos del Arrendatario (Cliente Titular)</div>

        <div class="field-row">
          <span class="field-label">Nombre:</span>
          <span class="field-line">${escapeHtml(data.clienteNombre)}</span>
        </div>

        <div class="field-row">
          <span class="field-label">Dirección:</span>
          <span class="field-line">${escapeHtml(data.clienteDireccion)}</span>
        </div>

        <div class="field-row">
          <span class="field-label">Colonia:</span>
          <span class="field-line">${escapeHtml(data.clienteColonia)}</span>
        </div>

        <div class="field-row">
          <span class="field-label">Celular:</span>
          <span class="field-line">${escapeHtml(data.clienteTelefono)}</span>
        </div>

        <div class="field-row">
          <span class="field-label">¿Envió ubicación de domicilio?:</span>
          <span class="field-line">${escapeHtml(data.envioUbicacionTexto)}</span>
        </div>

        <div class="field-pair">
          <div class="field-row">
            <span class="field-label">Estado / Mun.:</span>
            <span class="field-line">${escapeHtml(data.clienteMunicipio)}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Correo:</span>
            <span class="field-line" style="font-size:7.6px;">${escapeHtml(data.clienteEmail)}</span>
          </div>
        </div>

        <div class="field-pair">
          <div class="field-row" style="margin-bottom:0;">
            <span class="field-label">Licencia:</span>
            <span class="field-line">${escapeHtml(data.clienteLicencia)}</span>
          </div>
          <div class="field-row" style="margin-bottom:0;">
            <span class="field-label">Vence:</span>
            <span class="field-line">${escapeHtml(data.clienteLicenciaVence)}</span>
          </div>
        </div>

        ${(() => {
          const licUrl = resolvePrintImageUrl(data.clienteFotoLicencia);
          if (licUrl) {
            return `
              <div style="margin-top:6px; border:1px solid #CBD5E1; background:#F8FAFC; border-radius:4px; padding:4px 6px; display:flex; align-items:center; gap:8px;">
                <img
                  src="${escapeHtml(licUrl)}"
                  alt="Licencia de conducir"
                  style="width:112px; height:64px; object-fit:cover; border:1px solid #334155; border-radius:3px; background:#FFFFFF; flex-shrink:0;"
                />
                <div style="min-width:0; line-height:1.35;">
                  <div style="font-size:6.8px; font-weight:900; text-transform:uppercase; color:#1E3A8A; letter-spacing:0.35px;">
                    Licencia de Conducir del Titular
                  </div>
                  <div style="font-size:8px; font-weight:800; color:#0F172A; font-family:'Courier New', Courier, monospace; margin-top:2px;">
                    ${escapeHtml(data.clienteLicencia || 'Adjunta')}
                  </div>
                  <div style="font-size:6.6px; font-weight:700; color:#047857; margin-top:2px;">
                    Documento adjunto verificado
                  </div>
                </div>
              </div>
            `;
          }
          return `
            <div style="margin-top:6px; border:1px dashed #94A3B8; background:#F8FAFC; border-radius:4px; padding:6px 8px; text-align:center; font-size:6.8px; color:#64748B;">
              Sin imagen de licencia cargada — el cliente puede subirla en su Portal de Cliente
            </div>
          `;
        })()}
      </div>

      <!-- Derecha: Conductor Adicional + Salida / Regreso -->
      <div class="cell-right">
        <div class="right-top">
          <div class="section-tag-inline">Conductor Adicional / Copiloto (Solo Contacto)</div>
          <div class="right-top-body">
            <div class="field-row">
              <span class="field-label">Nombre:</span>
              <span class="field-line">${escapeHtml(data.adicionalNombre)}</span>
            </div>
            <div class="field-pair">
              <div class="field-row">
                <span class="field-label">Licencia (opc.):</span>
                <span class="field-line">${escapeHtml(data.adicionalLicencia)}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Vence:</span>
                <span class="field-line">${escapeHtml(data.adicionalVence)}</span>
              </div>
            </div>
            <div class="field-pair">
              <div class="field-row">
                <span class="field-label">Estado:</span>
                <span class="field-line">${escapeHtml(data.adicionalEstado)}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Firma:</span>
                <span class="field-line"></span>
              </div>
            </div>
            <div class="field-pair">
              <div class="field-row" style="margin-bottom:0;">
                <span class="field-label">Celular:</span>
                <span class="field-line">${escapeHtml(data.adicionalCelular)}</span>
              </div>
              <div class="field-row" style="margin-bottom:0;">
                <span class="field-label">Celular 2:</span>
                <span class="field-line">${escapeHtml(data.adicionalCelular2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="right-bottom">
          <div class="section-tag-inline">Programación de Entrega y Devolución</div>
          <div class="logistics-grid">
            <div class="log-item">
              <div class="lbl">Lugar / Salida</div>
              <div class="val">${escapeHtml(data.lugarSalida)}</div>
            </div>
            <div class="log-item">
              <div class="lbl">Fecha Salida</div>
              <div class="val" style="text-align:center;">${escapeHtml(data.fechaSalida)}</div>
            </div>
            <div class="log-item">
              <div class="lbl">Hora Salida</div>
              <div class="val" style="text-align:center;">${escapeHtml(data.horaSalida)}</div>
            </div>

            <div class="log-item">
              <div class="lbl">Lugar / Regreso</div>
              <div class="val">${escapeHtml(data.lugarRegreso)}</div>
            </div>
            <div class="log-item">
              <div class="lbl">Fecha Regreso</div>
              <div class="val" style="text-align:center;">${escapeHtml(data.fechaRegreso)}</div>
            </div>
            <div class="log-item">
              <div class="lbl">Hora Regreso</div>
              <div class="val" style="text-align:center;">${escapeHtml(data.horaRegreso)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bloque Inferior: Diagrama + Tarifas | Coberturas + Cláusulas + Firma -->
    <div class="box-grid bottom-grid">
      <div class="cell-left" style="display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <div class="diagram-title">Condición del Vehículo</div>
          ${buildContractCarDiagramSvg()}
          <div class="diagram-legend">
            1. GOLPES &nbsp;&nbsp;&nbsp; 2. RAYONES &nbsp;&nbsp;&nbsp; 3. FALTANTES &nbsp;&nbsp;&nbsp; 4. ROTOS
          </div>
        </div>

        <div class="rates-box">
          <div class="field-row">
            <span class="field-label">Modo de contratación 24 horas o más:</span>
            <span class="field-line" style="font-family:monospace;">${escapeHtml(tarifa24Display)}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Solo 12 horas:</span>
            <span class="field-line" style="font-family:monospace;">${escapeHtml(tarifa12Display)}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Horas extra (${escapeHtml(formatContractMoney(tarifaHoraEx))} MXN c/u):</span>
            <span class="field-line" style="font-family:monospace;">${escapeHtml(horasExtraDisplay)}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Menos de 5 horas:</span>
            <span class="field-line"></span>
          </div>
          <div class="field-row">
            <span class="field-label">Coberturas extra:</span>
            <span class="field-line">${escapeHtml(data.coberturasExtraTexto)}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Depósito en garantía:</span>
            <span class="field-line" style="font-family:monospace;">${escapeHtml(formatContractMoney(data.depositoGarantia))}</span>
          </div>

          <div class="total-highlight">
            <div class="total-cell">
              <div class="lbl">Total de Renta</div>
              <div class="val">${escapeHtml(formatContractMoney(data.total))}</div>
            </div>
            <div class="total-cell">
              <div class="lbl">Anticipo (50% Presencial)</div>
              <div class="val" style="color:#1E40AF;">${escapeHtml(formatContractMoney(data.anticipo50))}</div>
            </div>
          </div>
          <div class="field-row" style="margin-top:5px;">
            <span class="field-label">Saldo restante al entregar:</span>
            <span class="field-line" style="font-family:monospace; color:#047857;">${escapeHtml(formatContractMoney(data.saldoRestante))}</span>
          </div>
        </div>
      </div>

      <div class="clauses-col">
        <div>
          <div class="cov-head">
            <span>Coberturas</span>
            <span>Por Día</span>
          </div>
          <div class="cov-list">
            <div><span>CDW</span> COLISIÓN</div>
            <div><span>PAI</span> GASTOS MÉDICOS</div>
            <div><span>PLI</span> DAÑOS A TERCEROS</div>
          </div>

          <div class="clause-block" style="margin-bottom:4px;">
            <strong>DEDUCIBLE EN CASO DE ROBO DE AUTO:</strong> _____________________<br />
            <strong>DEDUCIBLE EN CASO DE PÉRDIDA TOTAL DEL AUTO:</strong> _____________
          </div>

          <div class="clause-block">
            <strong>EN CASO DE DAÑOS MENORES AL DEDUCIBLE EL ARRENDATARIO ES CIEN POR CIENTO RESPONSABLE DEL DAÑO.</strong>
          </div>

          <div class="clause-block">
            Por medio de la presente carta el arrendatario afirma que es conocedor de las siguientes cláusulas:
          </div>

          <div class="clause-block">
            En caso de causar alguna colisión o daño en la unidad estando bajo los efectos de sustancias ilícitas o en estado de ebriedad, la aseguradora se deslindará de toda responsabilidad. Esto implica que el titular deberá cubrir los daños ocasionados en la unidad.
          </div>

          <div class="clause-block">
            • El arrendatario asume la responsabilidad del pago del importe generado por cualquier sanción, debido a la violación o incumplimiento del reglamento de tránsito, esto aun finalizado el contrato de renta.
          </div>

          <div class="clause-block">
            <strong>IMPORTANTE: ES RESPONSABILIDAD DEL ARRENDATARIO DOCUMENTAR CÓMO RECIBE EL AUTO.</strong>
          </div>

          <div class="policy-strip">
            <strong>COMBUSTIBLE Y ANTICIPO:</strong> La unidad se entrega con <strong>tanque lleno</strong> y deberá devolverse en la misma condición. Para proceder con la reservación se requiere el <strong>50% de anticipo de forma presencial</strong>. En caso de cancelación por parte del cliente, <strong>se pierde el anticipo</strong>.${
              data.lugarSalida.toLowerCase().includes('domicilio')
                ? ' La entrega en domicilio genera un <strong>costo extra según distancia y ubicación</strong>.'
                : ''
            }
          </div>

          <div class="field-row" style="margin-top:6px;">
            <span class="field-label">Costo extravío / daño de llave $:</span>
            <span class="field-line"></span>
          </div>
          <div class="field-row">
            <span class="field-label">Cargo combustible por duplicado de llave:</span>
            <span class="field-line"></span>
          </div>

          <div class="clause-block" style="margin-top:8px; font-weight:700;">
            HE LEÍDO AL FRENTE Y EL REVERSO DE ESTE CONTRATO Y ACEPTO TODAS LAS CONDICIONES QUE EN EL MISMO SE INDICAN.
          </div>
        </div>

        <div class="sig-area">
          <div class="sig-line"></div>
          <div class="sig-label">Firma del Cliente</div>
          <div class="sig-sub">${escapeHtml(data.clienteNombre)}</div>
          <div class="sig-sub" style="margin-top:4px; font-size:7px;">
            Unidad: <strong>${escapeHtml(data.vehiculoNombre)} ${escapeHtml(data.vehiculoAnio)}</strong> · Placas: <strong>${escapeHtml(data.vehiculoPlacas)}</strong>
          </div>
        </div>
      </div>
    </div>

    <div class="doc-footer">
      <span>KEYMOTORS — Servicio de Renta de Automóviles • Página 1 de 2 (Contrato de Arrendamiento)</span>
      <span>Folio: ${escapeHtml(data.folio)}</span>
    </div>
  </section>

  <!-- ================= PÁGINA 2: HOJA DE INSPECCIÓN ================= -->
  <section class="sheet page-break">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
      <div>${buildKeyMotorsLogoSvg()}</div>
      <div style="text-align:right; font-size:8px; color:#475569;">
        <div style="font-weight:900; color:#0F172A; font-size:9px;">ANEXO DE ENTREGA Y RECEPCIÓN</div>
        <div>Emisión: ${escapeHtml(data.fechaEmision)}</div>
      </div>
    </div>

    <table class="insp-table">
      <tr>
        <td colspan="2" class="insp-title">Hoja de inspección</td>
        <td class="insp-contract-cell">
          <div class="lbl">Contrato</div>
          <div class="val">${escapeHtml(data.folio)}</div>
        </td>
      </tr>
      <tr>
        <td class="veh-cell" style="width:42%;">
          <div class="lbl">Vehículo</div>
          <div class="val">${escapeHtml(data.vehiculoNombre)}</div>
        </td>
        <td class="veh-cell" style="width:24%;">
          <div class="lbl">Color</div>
          <div class="val">${escapeHtml(data.vehiculoColor || '—')}</div>
        </td>
        <td class="veh-cell" style="width:34%;">
          <div class="lbl">Placas</div>
          <div class="val plates">${escapeHtml(data.vehiculoPlacas)}</div>
        </td>
      </tr>
    </table>

    <table class="insp-table" style="border-top:none;">
      <tr>
        <td class="io-head" style="width:50%;">Salida</td>
        <td class="io-head" style="width:50%;">Entrada</td>
      </tr>
      <tr>
        <td class="io-km">KM: <span>${escapeHtml(data.vehiculoKmSalida)}</span></td>
        <td class="io-km">KM: <span></span></td>
      </tr>
      <tr>
        <td class="io-gauge">
          ${buildFuelGaugeSvg(true)}
          <div class="gauge-caption full">Se entrega con tanque lleno (F)</div>
        </td>
        <td class="io-gauge">
          ${buildFuelGaugeSvg(false)}
          <div class="gauge-caption">Marcar nivel de recepción al devolver</div>
        </td>
      </tr>
      <tr>
        <td class="io-datetime">
          <div>FECHA SALIDA:<span class="dt-val">${escapeHtml(data.fechaSalida)}</span></div>
          <div>HORA SALIDA:<span class="dt-val">${escapeHtml(data.horaSalida)}</span></div>
        </td>
        <td class="io-datetime">
          <div>FECHA ENTREGA:<span class="dt-val">${escapeHtml(data.fechaRegreso)}</span></div>
          <div>HORA ENTREGA:<span class="dt-val">${escapeHtml(data.horaRegreso)}</span></div>
        </td>
      </tr>
    </table>

    <div class="cond-section">
      <div class="cond-header">
        <span class="spacer"></span>
        <h2>Condiciones del vehículo al salir</h2>
        <span class="model-tag">${escapeHtml(data.vehiculoNombre)} ${escapeHtml(data.vehiculoAnio)}</span>
      </div>

      <div class="cond-body">
        <div>
          <div class="inv-title">Inventario</div>
          ${inventoryHtml}
        </div>
        <div>
          ${buildInspectionCarDiagramSvg()}
          <div class="diagram-legend" style="margin-top:4px;">
            MARCAR CON PLUMA: &nbsp; 1. GOLPES &nbsp; 2. RAYONES &nbsp; 3. FALTANTES &nbsp; 4. ROTOS
          </div>
          <div style="margin-top:6px; font-size:7.6px; color:#334155; line-height:1.45; border:0.8px solid #CBD5E1; background:#F8FAFC; padding:5px 7px;">
            <strong>Póliza / Seguro:</strong> ${escapeHtml(data.vehiculoPoliza || 'Vigente')} &nbsp;|&nbsp;
            <strong>Cliente:</strong> ${escapeHtml(data.clienteNombre)}<br />
            <strong>Lugar salida:</strong> ${escapeHtml(data.lugarSalida)}<br />
            <strong>Lugar regreso:</strong> ${escapeHtml(data.lugarRegreso)}
          </div>
        </div>
      </div>

      <div class="obs-box">
        <div style="font-size:8.8px; font-weight:900; color:#0F172A; margin-bottom:2px;">Observaciones:</div>
        <div class="obs-line">${escapeHtml(data.observaciones)}</div>
        <div class="obs-line"></div>
        <div class="obs-line"></div>
      </div>
    </div>

    <table class="sign-table">
      <tr>
        <td>
          <div class="st-lbl">He revisado / Firma de Conformidad</div>
          <div class="st-line"></div>
        </td>
        <td>
          <div class="st-lbl">ENTREGADO por:</div>
          <div class="st-line">${escapeHtml(data.entregadoPor)}</div>
        </td>
      </tr>
      <tr>
        <td>
          <div class="st-lbl">Cliente:</div>
          <div class="st-line">${escapeHtml(data.clienteNombre)}</div>
        </td>
        <td>
          <div class="st-lbl">Recibido por:</div>
          <div class="st-line">${escapeHtml(data.recibidoPor)}</div>
        </td>
      </tr>
    </table>

    <p class="insp-note">
      * La unidad se entrega verificada, limpia y con tanque lleno. Deberá devolverse en las mismas condiciones mecánicas, estéticas y de combustible.
    </p>

    <div class="doc-footer" style="margin-top:auto;">
      <span>KEYMOTORS — Servicio de Renta de Automóviles • Página 2 de 2 (Hoja de Inspección)</span>
      <span>Folio: ${escapeHtml(data.folio)} · Placas: ${escapeHtml(data.vehiculoPlacas)}</span>
    </div>
  </section>
</body>
</html>`;
};

export const openPrintableRentalContract = (data: ContractPrintData): void => {
  const html = buildPrintableRentalContractHtml(data);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        iframe.remove();
      }, 1500);
    }
  };

  const waitForImagesAndPrint = () => {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    const imgs = doc ? Array.from(doc.images) : [];
    if (imgs.length === 0 || imgs.every((img) => img.complete)) {
      window.setTimeout(triggerPrint, 120);
      return;
    }

    let pending = imgs.filter((img) => !img.complete).length;
    const doneOne = () => {
      pending -= 1;
      if (pending <= 0) {
        window.setTimeout(triggerPrint, 80);
      }
    };

    imgs.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', doneOne, { once: true });
        img.addEventListener('error', doneOne, { once: true });
      }
    });

    window.setTimeout(triggerPrint, 1200);
  };

  iframe.onload = waitForImagesAndPrint;

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(waitForImagesAndPrint, 250);
  } else {
    iframe.remove();
  }
};
