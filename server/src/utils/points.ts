import { PrismaClient } from '@prisma/client';

/**
 * Regla oficial de acumulación KEYMOTORS:
 * +1 punto por cada $10 MXN facturados en rentas efectivas (no canceladas).
 */
export function calcularPuntosPorRenta(total: number, estado?: string): number {
  if (estado === 'CANCELADA') return 0;
  return Math.max(0, Math.floor((total || 0) / 10));
}

/**
 * Recalcula y persiste los puntos reales de un cliente a partir de todas sus rentas no canceladas.
 */
export async function sincronizarPuntosCliente(
  prisma: PrismaClient,
  clienteId: number
): Promise<number> {
  const reservaciones = await prisma.reservacion.findMany({
    where: { clienteId },
    select: { total: true, estado: true },
  });

  const puntosAcumulados = reservaciones.reduce(
    (acc, r) => acc + calcularPuntosPorRenta(r.total, r.estado),
    0
  );

  await prisma.cliente.update({
    where: { id: clienteId },
    data: { puntosFidelidad: puntosAcumulados },
  });

  return puntosAcumulados;
}
