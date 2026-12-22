import fs from 'fs';
import path from 'path';

const DEFAULT_ADMIN_PHONE = '5217731018762';

export interface WhatsAppConfigStatus {
  phone: string;
  provider: 'META_CLOUD_API' | 'CALLMEBOT' | 'UNCONFIGURED';
  configured: boolean;
  hasCallmebotKey: boolean;
  hasMetaConfig: boolean;
}

export const normalizePhone = (raw?: string): string => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return DEFAULT_ADMIN_PHONE;
  if (digits.length === 10) return `521${digits}`;
  if (digits.length === 12 && digits.startsWith('52') && !digits.startsWith('521')) {
    return `521${digits.slice(2)}`;
  }
  return digits;
};

export const getWhatsAppConfigStatus = (): WhatsAppConfigStatus => {
  const phone = normalizePhone(process.env.ADMIN_WHATSAPP_PHONE || DEFAULT_ADMIN_PHONE);
  const callmebotKey = String(process.env.CALLMEBOT_APIKEY || '').trim();
  const metaToken = String(process.env.WHATSAPP_META_TOKEN || '').trim();
  const metaPhoneId = String(process.env.WHATSAPP_META_PHONE_ID || '').trim();

  const hasMetaConfig = Boolean(metaToken && metaPhoneId);
  const hasCallmebotKey = Boolean(callmebotKey);

  let provider: WhatsAppConfigStatus['provider'] = 'UNCONFIGURED';
  if (hasMetaConfig) provider = 'META_CLOUD_API';
  else if (hasCallmebotKey) provider = 'CALLMEBOT';

  return {
    phone,
    provider,
    configured: hasMetaConfig || hasCallmebotKey,
    hasCallmebotKey,
    hasMetaConfig,
  };
};

const upsertEnvFile = (updates: Record<string, string>) => {
  const envPath = path.resolve(process.cwd(), '.env');
  let content = '';
  try {
    content = fs.readFileSync(envPath, 'utf-8');
  } catch {
    content = '';
  }

  const lines = content ? content.split(/\r?\n/) : [];
  const handled = new Set<string>();

  const nextLines = lines.map((line) => {
    for (const [key, value] of Object.entries(updates)) {
      if (new RegExp(`^\\s*${key}\\s*=`).test(line)) {
        handled.add(key);
        return `${key}="${value.replace(/"/g, '')}"`;
      }
    }
    return line;
  });

  for (const [key, value] of Object.entries(updates)) {
    if (!handled.has(key)) {
      nextLines.push(`${key}="${value.replace(/"/g, '')}"`);
    }
  }

  const finalContent = nextLines.join('\n').replace(/\n+$/, '') + '\n';
  fs.writeFileSync(envPath, finalContent, 'utf-8');
};

export const updateWhatsAppConfig = (opts: {
  phone?: string;
  callmebotApiKey?: string;
}): WhatsAppConfigStatus => {
  const envUpdates: Record<string, string> = {};

  if (typeof opts.phone === 'string' && opts.phone.trim()) {
    const normalized = normalizePhone(opts.phone);
    process.env.ADMIN_WHATSAPP_PHONE = normalized;
    envUpdates.ADMIN_WHATSAPP_PHONE = normalized;
  }

  if (typeof opts.callmebotApiKey === 'string') {
    const cleanKey = opts.callmebotApiKey.trim();
    process.env.CALLMEBOT_APIKEY = cleanKey;
    envUpdates.CALLMEBOT_APIKEY = cleanKey;
  }

  if (Object.keys(envUpdates).length > 0) {
    try {
      upsertEnvFile(envUpdates);
    } catch (err: any) {
      console.error('[WhatsApp Admin] No se pudo persistir .env:', err?.message || err);
    }
  }

  return getWhatsAppConfigStatus();
};

export const sendAdminWhatsAppAlert = async (
  message: string
): Promise<{ sent: boolean; provider: string; detail: string }> => {
  const phone = normalizePhone(process.env.ADMIN_WHATSAPP_PHONE || DEFAULT_ADMIN_PHONE);
  const callmebotKey = String(process.env.CALLMEBOT_APIKEY || '').trim();
  const metaToken = String(process.env.WHATSAPP_META_TOKEN || '').trim();
  const metaPhoneId = String(process.env.WHATSAPP_META_PHONE_ID || '').trim();

  // Opción 1: WhatsApp Cloud API oficial de Meta
  if (metaToken && metaPhoneId) {
    try {
      const resp = await fetch(`https://graph.facebook.com/v20.0/${metaPhoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${metaToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phone,
          type: 'text',
          text: { body: message },
        }),
      });

      const bodyText = await resp.text();
      if (!resp.ok) {
        return {
          sent: false,
          provider: 'META_CLOUD_API',
          detail: `Meta Cloud API respondió ${resp.status}: ${bodyText.slice(0, 180)}`,
        };
      }

      return {
        sent: true,
        provider: 'META_CLOUD_API',
        detail: `Alerta enviada vía WhatsApp Cloud API (Meta) a +${phone}.`,
      };
    } catch (err: any) {
      return {
        sent: false,
        provider: 'META_CLOUD_API',
        detail: `Error de red con Meta Cloud API: ${err?.message || 'desconocido'}`,
      };
    }
  }

  // Opción 2: CallMeBot (gratuito para alertas al número del administrador)
  if (callmebotKey) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        phone
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(callmebotKey)}`;
      const resp = await fetch(url, { method: 'GET' });
      const bodyText = await resp.text();

      if (!resp.ok || /error|invalid|not\s+found|wrong\s+apikey/i.test(bodyText)) {
        return {
          sent: false,
          provider: 'CALLMEBOT',
          detail: `CallMeBot rechazó el envío (${resp.status}): ${bodyText.replace(/<[^>]+>/g, '').trim().slice(0, 180)}`,
        };
      }

      return {
        sent: true,
        provider: 'CALLMEBOT',
        detail: `Alerta enviada vía CallMeBot a +${phone}.`,
      };
    } catch (err: any) {
      return {
        sent: false,
        provider: 'CALLMEBOT',
        detail: `Error al conectar con CallMeBot: ${err?.message || 'desconocido'}`,
      };
    }
  }

  return {
    sent: false,
    provider: 'UNCONFIGURED',
    detail: 'Falta configurar CALLMEBOT_APIKEY (o Meta Cloud API) para envío automático.',
  };
};

export const buildReservationWhatsAppMessage = (resData: any): string => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const total = Number(resData?.total || 0);
  const anticipo = Math.round(total * 0.5);
  const clienteNombre = resData?.cliente
    ? `${resData.cliente.nombre || ''} ${resData.cliente.apellidos || ''}`.trim()
    : 'Cliente KEYMOTORS';
  const clienteTel = resData?.cliente?.telefono || 'Sin teléfono';
  const vehiculoLabel = resData?.vehiculo
    ? `${resData.vehiculo.marca || ''} ${resData.vehiculo.modelo || ''} (${resData.vehiculo.placas || 'S/P'})`.trim()
    : `Unidad #${resData?.vehiculoId || ''}`;

  let mapsLine = '';
  try {
    const extras =
      typeof resData?.serviciosAdicionales === 'string'
        ? JSON.parse(resData.serviciosAdicionales || '{}')
        : resData?.serviciosAdicionales || {};
    const dom = extras?.ubicacionDomicilio;
    if (dom) {
      if (dom.mapsUrl) {
        mapsLine = `\nUbicación Maps: ${dom.mapsUrl}`;
      } else if (dom.lat !== null && dom.lat !== undefined && dom.lng !== null && dom.lng !== undefined) {
        mapsLine = `\nUbicación Maps: https://www.google.com/maps?q=${dom.lat},${dom.lng}`;
      }
    }
  } catch {
    mapsLine = '';
  }

  return [
    '🚨 *NUEVA RESERVACIÓN — KEYMOTORS*',
    '',
    `Folio: *${resData?.codigoReservacion || 'N/A'}*`,
    `Cliente: ${clienteNombre}`,
    `Teléfono: ${clienteTel}`,
    `Vehículo: ${vehiculoLabel}`,
    `Periodo: ${resData?.fechaInicio || ''} al ${resData?.fechaFin || ''} (${resData?.numDias || 1} día(s))`,
    `Entrega: ${resData?.lugarRecogida || 'Oficina Grupo Keysistem'}${mapsLine}`,
    `Total: *$${total.toLocaleString('es-MX')} MXN*`,
    `Anticipo presencial 50%: *$${anticipo.toLocaleString('es-MX')} MXN*`,
    `Estado: Pendiente de aprobación`,
    '',
    `Ingresa al Panel Admin para revisarla:\n${clientUrl}/admin`,
  ].join('\n');
};

export const notifyAdminNewReservation = async (resData: any): Promise<void> => {
  try {
    const message = buildReservationWhatsAppMessage(resData);
    const result = await sendAdminWhatsAppAlert(message);
    console.log(
      `[WhatsApp Admin] Folio ${resData?.codigoReservacion || 'N/A'} — sent=${result.sent} (${result.provider}): ${result.detail}`
    );
  } catch (err: any) {
    console.error('[WhatsApp Admin] Error inesperado:', err?.message || err);
  }
};
