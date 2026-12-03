import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { createPixTransaction } from '@/lib/misticpay';
import { saveOrder, Order } from '@/lib/orders';

export const runtime = 'nodejs';

const PRICES = {
  xbox: 280,
  ps5: 250,
  fast: 10,
} as const;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { platform, fastDelivery, payerName, payerDocument } = body;

    if (!platform || !['xbox', 'ps5'].includes(platform)) {
      return NextResponse.json({ error: 'Plataforma inválida' }, { status: 400 });
    }

    if (!payerName || !payerDocument) {
      return NextResponse.json(
        { error: 'Nome e CPF são obrigatórios' },
        { status: 400 }
      );
    }

    const cleanCpf = String(payerDocument).replace(/\D/g, '');
    if (cleanCpf.length !== 11) {
      return NextResponse.json({ error: 'CPF inválido' }, { status: 400 });
    }

    if (!process.env.MISTIC_CLIENT_ID || !process.env.MISTIC_CLIENT_SECRET) {
      return NextResponse.json(
        {
          error:
            'Gateway de pagamento não configurado. Defina MISTIC_CLIENT_ID e MISTIC_CLIENT_SECRET.',
        },
        { status: 500 }
      );
    }

    const basePrice = platform === 'xbox' ? PRICES.xbox : PRICES.ps5;
    const amount = basePrice + (fastDelivery ? PRICES.fast : 0);

    const orderId = uuidv4();
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL
      ? process.env.NEXT_PUBLIC_BASE_URL
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : req.nextUrl.origin;

    const webhookUrl = `${baseUrl.replace(/\/$/, '')}/api/webhook`;

    const mistic = await createPixTransaction({
      amount,
      payerName: String(payerName).trim(),
      payerDocument: cleanCpf,
      transactionId: orderId,
      description: `GTA VI ${platform.toUpperCase()}${
        fastDelivery ? ' + Entrega Rapida' : ''
      }`,
      projectWebhook: webhookUrl,
    });

    if (!mistic.copyPaste && !mistic.qrCodeBase64) {
      return NextResponse.json(
        { error: 'MisticPay não retornou QR Code / copia e cola' },
        { status: 502 }
      );
    }

    const order: Order = {
      id: orderId,
      platform,
      fastDelivery: !!fastDelivery,
      amount,
      payerName: String(payerName).trim(),
      payerDocument: cleanCpf,
      misticTransactionId: mistic.transactionId,
      status: 'pending',
      createdAt: Date.now(),
    };

    saveOrder(order);

    return NextResponse.json({
      orderId,
      amount,
      qrCodeBase64: mistic.qrCodeBase64,
      qrcodeUrl: mistic.qrcodeUrl,
      copyPaste: mistic.copyPaste,
      misticTransactionId: mistic.transactionId,
    });
  } catch (err: any) {
    console.error('create-payment error:', err);
    return NextResponse.json(
      { error: err.message || 'Erro ao criar pagamento' },
      { status: 500 }
    );
  }
}
