'use client';

import { useState, useEffect, useCallback } from 'react';

type Platform = 'xbox' | 'ps5' | null;
type Step = 'home' | 'checkout' | 'paying' | 'success' | 'error';

const PRICES = { xbox: 280, ps5: 250, fast: 10 };

const COVER_URL =
  'https://gta.wiki/images/thumb/Artwork-GTAVI-CoverArt-Landscape.jpg/1200px-Artwork-GTAVI-CoverArt-Landscape.jpg';

export default function HomePage() {
  const [step, setStep] = useState<Step>('home');
  const [platform, setPlatform] = useState<Platform>(null);
  const [fastDelivery, setFastDelivery] = useState(false);
  const [payerName, setPayerName] = useState('');
  const [payerDocument, setPayerDocument] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dados do PIX
  const [orderId, setOrderId] = useState('');
  const [qrBase64, setQrBase64] = useState('');
  const [copyPaste, setCopyPaste] = useState('');
  const [amount, setAmount] = useState(0);

  // Código entregue
  const [deliveredCode, setDeliveredCode] = useState('');

  const total = platform
    ? PRICES[platform] + (fastDelivery ? PRICES.fast : 0)
    : 0;

  const formatCpf = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  };

  const goToCheckout = (p: Platform) => {
    setPlatform(p);
    setStep('checkout');
    setError('');
  };

  const createPayment = async () => {
    if (!platform) return;
    if (!payerName.trim() || payerDocument.replace(/\D/g, '').length !== 11) {
      setError('Preencha nome completo e CPF válido.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          fastDelivery,
          payerName: payerName.trim(),
          payerDocument,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar pagamento');

      setOrderId(data.orderId);
      setQrBase64(data.qrCodeBase64);
      setCopyPaste(data.copyPaste);
      setAmount(data.amount);
      setStep('paying');
    } catch (err: any) {
      setError(err.message || 'Erro ao gerar PIX');
    } finally {
      setLoading(false);
    }
  };

  const checkPayment = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/check-payment?orderId=${orderId}`);
      const data = await res.json();

      if (data.status === 'delivered' && data.code) {
        setDeliveredCode(data.code);
        setStep('success');
      } else if (data.status === 'paid_no_stock') {
        setError(data.message || 'Pagamento confirmado, estoque esgotado. Contate o suporte.');
        setStep('error');
      }
    } catch {
      // silencioso — tenta de novo no próximo poll
    }
  }, [orderId]);

  // Polling a cada 4 segundos enquanto estiver aguardando pagamento
  useEffect(() => {
    if (step !== 'paying') return;
    checkPayment();
    const interval = setInterval(checkPayment, 4000);
    return () => clearInterval(interval);
  }, [step, checkPayment]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert('Copiado!');
    } catch {
      // fallback
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      alert('Copiado!');
    }
  };

  // ========== RENDER ==========

  if (step === 'home') {
    return (
      <div className="container">
        <div className="cover">
          <img src={COVER_URL} alt="Grand Theft Auto VI" />
        </div>

        <h1 style={{ fontSize: 22, textAlign: 'center', marginBottom: 8 }}>
          Grand Theft Auto VI
        </h1>
        <p className="muted" style={{ textAlign: 'center', marginBottom: 24 }}>
          Código de resgate digital · Entrega automática
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button className="btn btn-xbox" onClick={() => goToCheckout('xbox')}>
            <span>Xbox</span>
            <span className="price">R$ {PRICES.xbox}</span>
          </button>
          <p className="muted" style={{ textAlign: 'center', marginTop: -4 }}>
            Entrega em até 2 horas após o pagamento
          </p>

          <button className="btn btn-ps5" onClick={() => goToCheckout('ps5')}>
            <span>PlayStation 5</span>
            <span className="price">R$ {PRICES.ps5}</span>
          </button>
          <p className="muted" style={{ textAlign: 'center', marginTop: -4 }}>
            Entrega em até 2 horas após o pagamento
          </p>
        </div>

        <div className="footer">
          Pagamento via PIX · Entrega digital
        </div>
      </div>
    );
  }

  if (step === 'checkout') {
    return (
      <div className="container">
        <button
          className="btn btn-outline"
          style={{ width: 'auto', padding: '8px 14px', marginBottom: 20, fontSize: 14 }}
          onClick={() => {
            setStep('home');
            setPlatform(null);
            setFastDelivery(false);
          }}
        >
          ← Voltar
        </button>

        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>
            {platform === 'xbox' ? 'Xbox' : 'PlayStation 5'}
          </h2>
          <p className="muted" style={{ marginBottom: 20 }}>
            Código de resgate digital de GTA VI
          </p>

          <div className="input-group">
            <label>Nome completo</label>
            <input
              type="text"
              placeholder="Como no documento"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="input-group">
            <label>CPF</label>
            <input
              type="text"
              placeholder="000.000.000-00"
              value={payerDocument}
              onChange={(e) => setPayerDocument(formatCpf(e.target.value))}
              inputMode="numeric"
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={fastDelivery}
              onChange={(e) => setFastDelivery(e.target.checked)}
            />
            <div>
              <div style={{ fontWeight: 600 }}>
                Entrega rápida (+ R$ {PRICES.fast})
              </div>
              <div className="muted">
                Código entregue em até 10 minutos após o pagamento
              </div>
            </div>
          </label>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              margin: '24px 0 16px',
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
            }}
          >
            <span className="muted">Total</span>
            <span className="price">R$ {total.toFixed(2).replace('.', ',')}</span>
          </div>

          {error && (
            <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>
              {error}
            </p>
          )}

          <button
            className="btn btn-accent"
            onClick={createPayment}
            disabled={loading}
          >
            {loading ? <span className="spinner" /> : null}
            {loading ? 'Gerando PIX...' : 'Pagar com PIX'}
          </button>
        </div>
      </div>
    );
  }

  if (step === 'paying') {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center' }}>
          <span className="badge badge-pending">Aguardando pagamento</span>

          <h2 style={{ fontSize: 18, margin: '16px 0 4px' }}>
            R$ {amount.toFixed(2).replace('.', ',')}
          </h2>
          <p className="muted" style={{ marginBottom: 8 }}>
            {platform === 'xbox' ? 'Xbox' : 'PS5'}
            {fastDelivery ? ' · Entrega rápida' : ''}
          </p>

          {qrBase64 && (
            <div className="qr-box">
              <img src={qrBase64} alt="QR Code PIX" />
            </div>
          )}

          <p className="muted" style={{ marginBottom: 8 }}>
            Ou copie o código PIX:
          </p>
          <div className="copy-box">{copyPaste}</div>

          <button
            className="btn btn-outline"
            onClick={() => copyToClipboard(copyPaste)}
            style={{ marginBottom: 16 }}
          >
            Copiar código PIX
          </button>

          <p className="muted" style={{ fontSize: 12 }}>
            Após o pagamento, o código aparece automaticamente nesta tela.
            <br />
            Não feche esta página.
          </p>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center' }}>
          <span className="badge badge-success">Pagamento confirmado</span>

          <h2 style={{ fontSize: 18, margin: '16px 0 8px' }}>
            Seu código de resgate
          </h2>
          <p className="muted">
            {platform === 'xbox' ? 'Xbox' : 'PlayStation 5'}
            {fastDelivery ? ' · Entrega rápida' : ''}
          </p>

          <div className="code-box">
            <div className="muted" style={{ fontSize: 12 }}>
              Código
            </div>
            <div className="code">{deliveredCode}</div>
          </div>

          <button
            className="btn btn-accent"
            onClick={() => copyToClipboard(deliveredCode)}
            style={{ marginBottom: 12 }}
          >
            Copiar código
          </button>

          <p className="muted" style={{ fontSize: 12 }}>
            Guarde este código. Ele não será mostrado novamente.
            <br />
            Resgate na loja da sua plataforma.
          </p>
        </div>
      </div>
    );
  }

  // error
  return (
    <div className="container">
      <div className="card" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Atenção</h2>
        <p style={{ color: '#f59e0b', marginBottom: 20 }}>{error}</p>
        <button className="btn btn-outline" onClick={() => setStep('home')}>
          Voltar ao início
        </button>
      </div>
    </div>
  );
}
