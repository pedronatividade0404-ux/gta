import { NextRequest, NextResponse } from 'next/server';
import { checkTransaction, isPaidStatus } from '@/lib/misticpay';
import { getOrder, updateOrder, getOrderByMisticId } from '@/lib/orders';
import { getNextCode } from '@/lib/codes';

export const runtime = 'nodejs';

async function deliverCode(orderId: string, platform: 'xbox' | 'ps5') {
  const code = await getNextCode(platform);
  if (code) {
    updateOrder(orderId, {
      status: 'delivered',
      code,
      deliveredAt: Date.now(),
    });
    return code;
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get('orderId');
    if (!orderId) {
      return NextResponse.json({ error: 'orderId obrigatório' }, { status: 400 });
    }

    let order = getOrder(orderId) || getOrderByMisticId(orderId);

    if (!order) {
      return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404 });
    }

    // Já entregue
    if (order.status === 'delivered' && order.code) {
      return NextResponse.json({
        status: 'delivered',
        code: order.code,
        platform: order.platform,
        amount: order.amount,
      });
    }

    // Já marcado como pago, tenta entregar código
    if (order.status === 'paid') {
      const code = await deliverCode(order.id, order.platform);
      if (code) {
        return NextResponse.json({
          status: 'delivered',
          code,
          platform: order.platform,
          amount: order.amount,
        });
      }
      return NextResponse.json({
        status: 'paid_no_stock',
        message:
          'Pagamento confirmado, mas estamos sem estoque no momento. Entre em contato com o suporte.',
      });
    }

    // Consulta na MisticPay — usa o ID que enviamos na criação (order.id)
    // e também tenta o ID retornado pela Mistic
    const idsToCheck = [order.id, order.misticTransactionId].filter(
      (id, i, arr) => id && arr.indexOf(id) === i
    );

    let paid = false;
    for (const id of idsToCheck) {
      const result = await checkTransaction(id);
      if (isPaidStatus(result.status)) {
        paid = true;
        break;
      }
    }

    if (paid) {
      updateOrder(order.id, { status: 'paid', paidAt: Date.now() });

      const code = await deliverCode(order.id, order.platform);
      if (code) {
        return NextResponse.json({
          status: 'delivered',
          code,
          platform: order.platform,
          amount: order.amount,
        });
      }

      return NextResponse.json({
        status: 'paid_no_stock',
        message:
          'Pagamento confirmado, mas estamos sem estoque no momento. Entre em contato com o suporte.',
      });
    }

    return NextResponse.json({
      status: 'pending',
      platform: order.platform,
      amount: order.amount,
    });
  } catch (err: any) {
    console.error('check-payment error:', err);
    return NextResponse.json(
      { error: err.message || 'Erro ao verificar pagamento' },
      { status: 500 }
    );
  }
}
