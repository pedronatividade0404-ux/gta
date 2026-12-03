const API_BASE = 'https://api.misticpay.com/api';

function getAuthHeader(): string {
  const clientId = process.env.MISTIC_CLIENT_ID;
  const clientSecret = process.env.MISTIC_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('MISTIC_CLIENT_ID e MISTIC_CLIENT_SECRET não configurados');
  }
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  return `Basic ${credentials}`;
}

export interface CreateTransactionParams {
  amount: number;
  payerName: string;
  payerDocument: string;
  transactionId: string;
  description: string;
  projectWebhook?: string;
}

export interface MisticTransaction {
  transactionId: string;
  payer: { name: string; document: string };
  transactionFee: number;
  transactionType: string;
  transactionMethod: string;
  transactionAmount: number;
  transactionState: string;
  qrCodeBase64: string;
  qrcodeUrl: string;
  copyPaste: string;
}

/**
 * Cria cobrança PIX (Cash-In)
 * POST /api/transactions/create
 * Docs: https://docs.misticpay.com/
 */
export async function createPixTransaction(
  params: CreateTransactionParams
): Promise<MisticTransaction> {
  const res = await fetch(`${API_BASE}/transactions/create`, {
    method: 'POST',
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amount,
      payerName: params.payerName,
      payerDocument: params.payerDocument.replace(/\D/g, ''),
      transactionId: params.transactionId,
      description: params.description,
      projectWebhook: params.projectWebhook,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    const msg =
      data?.message ||
      data?.code ||
      `Erro MisticPay HTTP ${res.status}`;
    throw new Error(msg);
  }

  // Resposta oficial: { message, data: { transactionId, qrCodeBase64, copyPaste, ... } }
  const tx = data.data || data;
  return {
    transactionId: String(tx.transactionId ?? params.transactionId),
    payer: tx.payer || {
      name: params.payerName,
      document: params.payerDocument,
    },
    transactionFee: tx.transactionFee ?? 0,
    transactionType: tx.transactionType || 'DEPOSITO',
    transactionMethod: tx.transactionMethod || 'PIX',
    transactionAmount: tx.transactionAmount ?? params.amount,
    transactionState: tx.transactionState || 'PENDENTE',
    qrCodeBase64: tx.qrCodeBase64 || '',
    qrcodeUrl: tx.qrcodeUrl || '',
    copyPaste: tx.copyPaste || '',
  };
}

/**
 * Consulta status da transação
 * POST /api/transactions/check
 * Use o mesmo transactionId enviado na criação.
 *
 * Resposta oficial:
 * {
 *   "message": "...",
 *   "transaction": {
 *     "transactionId": "...",
 *     "transactionState": "COMPLETO" | "PENDENTE" | ...,
 *     "value": 1.12,
 *     ...
 *   }
 * }
 */
export async function checkTransaction(transactionId: string): Promise<{
  status: string;
  value?: number;
  raw?: unknown;
}> {
  const res = await fetch(`${API_BASE}/transactions/check`, {
    method: 'POST',
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transactionId }),
  });

  const data = await res.json();

  if (!res.ok) {
    return {
      status: 'ERROR',
      raw: data,
    };
  }

  // Formato oficial da docs: data.transaction.transactionState
  const tx = data.transaction || data.data || data;
  const status = String(
    tx.transactionState ||
      tx.status ||
      data.transactionState ||
      data.status ||
      'PENDENTE'
  ).toUpperCase();

  return {
    status,
    value: tx.value ?? tx.transactionAmount,
    raw: data,
  };
}

/** Status que indicam pagamento confirmado */
export const PAID_STATUSES = [
  'COMPLETO',
  'COMPLETED',
  'PAID',
  'CONFIRMED',
  'APPROVED',
  'SUCCESS',
];

export function isPaidStatus(status: string): boolean {
  const s = status.toUpperCase();
  return PAID_STATUSES.some((p) => s.includes(p));
}
