/**
 * Armazenamento simples de pedidos em memória.
 * Em produção, troque por Vercel KV, Redis, Supabase ou banco de dados.
 * Cada cold start do serverless perde os dados — por isso o webhook + polling é importante.
 */

export type OrderStatus = 'pending' | 'paid' | 'delivered' | 'failed';

export interface Order {
  id: string;
  platform: 'xbox' | 'ps5';
  fastDelivery: boolean;
  amount: number;
  payerName: string;
  payerDocument: string;
  misticTransactionId: string;
  status: OrderStatus;
  code?: string;
  createdAt: number;
  paidAt?: number;
  deliveredAt?: number;
}

// Map em memória (funciona bem enquanto a mesma instância estiver quente)
const orders = new Map<string, Order>();

export function saveOrder(order: Order): void {
  orders.set(order.id, order);
}

export function getOrder(id: string): Order | undefined {
  return orders.get(id);
}

export function getOrderByMisticId(misticId: string): Order | undefined {
  // Array.from evita erro de downlevelIteration no target ES5 do Next
  const list = Array.from(orders.values());
  for (let i = 0; i < list.length; i++) {
    const order = list[i];
    if (order.misticTransactionId === misticId || order.id === misticId) {
      return order;
    }
  }
  return undefined;
}

export function updateOrder(id: string, updates: Partial<Order>): Order | undefined {
  const order = orders.get(id);
  if (!order) return undefined;
  const updated = { ...order, ...updates };
  orders.set(id, updated);
  return updated;
}
