import { NextRequest, NextResponse } from 'next/server';
import { isPaidStatus } from '@/lib/misticpay';
import { getOrderByMisticId, updateOrder } from '@/lib/orders';
import { getNextCode } from '@/lib/codes';

export const runtime = 'nodejs';

/**
 * Webhook MisticPay (Cash-In / Depósito)
 *
 * Payload oficial quando status = COMPLETO:
 * {
 *   "transactionId": 31484480,
 *   "transactionType": "DEPOSITO",
 *   "transactionMethod": "PIX",
 *   "clientName": "...",
 *   "clientDocument": "...",
 *   "status": "COMPLETO",
 *   "value": 455,
 *   "fee": 23,
 *   "e2e": "...",
 *   "ispb": "...",
 *   "bankName": "..."
 * }
 *
 * Sempre responda HTTP 2xx. Processamento deve ser idempotente.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('[webhook] MisticPay:', JSON.stringify(body));

    const transactionId = String(
      body.transactionId ?? body.data?.transactionId ?? ''
    );
    const status = String(
      body.status ??
        body.transactionState ??
        body.data?.status ??
        body.data?.transactionState ??
        ''
    ).toUpperCase();

    if (!transactionId) {
      return NextResponse.json({ ok: true });
    }

    if (!isPaidStatus(status)) {
      return NextResponse.json({ ok: true });
    }

    const order = getOrderByMisticId(transactionId);
    if (!order) {
      console.warn('[webhook] Pedido não encontrado:', transactionId);
      return NextResponse.json({ ok: true });
    }

    // Idempotência: já entregue
    if (order.status === 'delivered') {
      return NextResponse.json({ ok: true });
    }

    updateOrder(order.id, { status: 'paid', paidAt: Date.now() });

    const code = await getNextCode(order.platform);
    if (code) {
      updateOrder(order.id, {
        status: 'delivered',
        code,
        deliveredAt: Date.now(),
      });
      console.log('[webhook] Código entregue para pedido', order.id);
    } else {
      console.warn('[webhook] Sem estoque para', order.platform, order.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[webhook] Erro:', err);
    return NextResponse.json({ ok: true });
  }
}
