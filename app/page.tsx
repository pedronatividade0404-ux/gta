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
  const [copied, setCopied] = useState('');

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

  const flashCopied = (text: string) => {
    setCopied(text);
    setTimeout(() => setCopied(''), 2000);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(text);
    } catch {
      // fallback
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      flashCopied(text);
    }
  };

  // ========== RENDER ==========

  const platformLabel = platform === 'xbox' ? 'Xbox' : 'PlayStation 5';

  const Stepper = ({ current }: { current: 1 | 2 | 3 }) => {
    const items = ['Seus dados', 'Pagamento', 'Seu código'];
    return (
      <div className="stepper" aria-label="Etapas da compra">
        {items.map((label, i) => {
          const n = i + 1;
          const cls = n < current ? 'dot done' : n === current ? 'dot on' : 'dot';
          return (
            <span key={label} style={{ display: 'contents' }}>
              <span className={cls}>
                <i>{n < current ? '✓' : n}</i>
                {label}
              </span>
              {n < 3 && <span className="bar" />}
            </span>
          );
        })}
      </div>
    );
  };

  const NarrowHeader = () => (
    <header className="header-narrow">
      <div className="narrow" style={{ paddingBottom: 0, paddingTop: 16 }}>
        <div className="brand">
          <span className="brand-mark">VI</span> GTA VI Store
        </div>
      </div>
    </header>
  );

  if (step === 'home') {
    return (
      <>
        <header className="site-header">
          <div className="wrap">
            <div className="brand">
              <span className="brand-mark">VI</span> GTA VI Store
            </div>
            <nav className="nav">
              <a href="#plataformas">Plataformas</a>
              <a href="#como-funciona">Como funciona</a>
              <a href="#duvidas">Dúvidas</a>
            </nav>
          </div>
        </header>

        <section className="hero">
          <img
            className="hero-img"
            src={COVER_URL}
            alt="Arte de capa de Grand Theft Auto VI"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="wrap hero-content">
            <h1>Grand Theft Auto VI</h1>
            <p className="hero-sub">
              Código de resgate digital para Xbox e PlayStation 5. Pague com PIX e
              receba o código na própria tela.
            </p>
            <div className="hero-actions">
              <a href="#plataformas" className="btn btn-primary">
                Escolher plataforma
              </a>
              <span className="muted">A partir de R$ {PRICES.ps5}</span>
            </div>
            <div className="chips">
              <span className="chip">Pagamento via PIX</span>
              <span className="chip">Entrega digital</span>
              <span className="chip">Entrega rápida opcional</span>
            </div>
          </div>
        </section>

        <main className="wrap">
          <section className="section" id="plataformas">
            <div className="section-head">
              <h2>Escolha sua plataforma</h2>
              <p>O código só funciona na plataforma escolhida. Confira antes de comprar.</p>
            </div>

            <div className="platforms">
              <article className="platform xbox">
                <div className="platform-top">
                  <h3 className="platform-name">Xbox</h3>
                  <span className="platform-icon" aria-hidden="true">X</span>
                </div>
                <div className="price-row">
                  <span className="price-big">R$ {PRICES.xbox}</span>
                </div>
                <ul className="perks">
                  <li>Código de resgate digital de GTA VI</li>
                  <li>Entrega em até 2 horas após o pagamento</li>
                  <li>Entrega rápida opcional por + R$ {PRICES.fast}</li>
                </ul>
                <button className="btn btn-xbox btn-block" onClick={() => goToCheckout('xbox')}>
                  Comprar para Xbox
                </button>
              </article>

              <article className="platform ps5">
                <div className="platform-top">
                  <h3 className="platform-name">PlayStation 5</h3>
                  <span className="platform-icon" aria-hidden="true">PS</span>
                </div>
                <div className="price-row">
                  <span className="price-big">R$ {PRICES.ps5}</span>
                </div>
                <ul className="perks">
                  <li>Código de resgate digital de GTA VI</li>
                  <li>Entrega em até 2 horas após o pagamento</li>
                  <li>Entrega rápida opcional por + R$ {PRICES.fast}</li>
                </ul>
                <button className="btn btn-ps5 btn-block" onClick={() => goToCheckout('ps5')}>
                  Comprar para PlayStation 5
                </button>
              </article>
            </div>
          </section>

          <section className="section" id="como-funciona">
            <div className="section-head">
              <h2>Como funciona</h2>
            </div>
            <ol className="steps">
              <li>
                <strong>Escolha a plataforma</strong>
                <span>Xbox ou PlayStation 5, com entrega rápida se quiser.</span>
              </li>
              <li>
                <strong>Informe seus dados</strong>
                <span>Nome completo e CPF para gerar a cobrança PIX.</span>
              </li>
              <li>
                <strong>Pague com PIX</strong>
                <span>Escaneie o QR Code ou use o código copia e cola.</span>
              </li>
              <li>
                <strong>Receba o código</strong>
                <span>Ele aparece na tela assim que o pagamento é confirmado.</span>
              </li>
            </ol>
          </section>

          <section className="section" id="duvidas">
            <div className="section-head">
              <h2>Dúvidas frequentes</h2>
            </div>
            <div className="faq">
              <details>
                <summary>Como recebo o código?</summary>
                <p>
                  Depois que o PIX é confirmado, o código aparece nesta mesma página.
                  Guarde-o: ele não é mostrado novamente.
                </p>
              </details>
              <details>
                <summary>O que é a entrega rápida?</summary>
                <p>
                  É um opcional de R$ {PRICES.fast} que reduz o prazo de entrega para até
                  10 minutos após o pagamento.
                </p>
              </details>
              <details>
                <summary>Onde resgato o código?</summary>
                <p>
                  Na loja da sua plataforma (Microsoft Store no Xbox ou PlayStation
                  Store no PS5), na opção de resgatar código.
                </p>
              </details>
              <details>
                <summary>Por que preciso informar o CPF?</summary>
                <p>O CPF do pagador é necessário para gerar a cobrança PIX.</p>
              </details>
            </div>
          </section>

          <footer className="footer">
            <p>Pagamento via PIX · Entrega digital</p>
            <p>
              Loja independente, sem vínculo com Rockstar Games, Take-Two, Microsoft ou
              Sony. Todas as marcas pertencem aos seus respectivos donos.
            </p>
          </footer>
        </main>
      </>
    );
  }

  if (step === 'checkout') {
    return (
      <>
        <NarrowHeader />
        <div className="narrow">
          <button
            className="btn btn-outline btn-small"
            style={{ marginBottom: 20 }}
            onClick={() => {
              setStep('home');
              setPlatform(null);
              setFastDelivery(false);
            }}
          >
            ← Voltar
          </button>

          <Stepper current={1} />

          <div className="card">
            <h2>{platformLabel}</h2>
            <p className="muted" style={{ marginBottom: 20 }}>
              Código de resgate digital de GTA VI
            </p>

            <div className="input-group">
              <label htmlFor="nome">Nome completo</label>
              <input
                id="nome"
                type="text"
                placeholder="Como no documento"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                autoComplete="name"
              />
            </div>

            <div className="input-group">
              <label htmlFor="cpf">CPF</label>
              <input
                id="cpf"
                type="text"
                placeholder="000.000.000-00"
                value={payerDocument}
                onChange={(e) => setPayerDocument(formatCpf(e.target.value))}
                inputMode="numeric"
              />
            </div>

            <label className={`checkbox-row${fastDelivery ? ' on' : ''}`}>
              <input
                type="checkbox"
                checked={fastDelivery}
                onChange={(e) => setFastDelivery(e.target.checked)}
              />
              <div>
                <div style={{ fontWeight: 700 }}>
                  Entrega rápida (+ R$ {PRICES.fast})
                </div>
                <div className="muted">
                  Código entregue em até 10 minutos após o pagamento
                </div>
              </div>
            </label>

            <div className="total-row">
              <span className="muted">Total</span>
              <span className="price">R$ {total.toFixed(2).replace('.', ',')}</span>
            </div>

            {error && <p className="error-text" role="alert">{error}</p>}

            <button
              className="btn btn-primary btn-block"
              onClick={createPayment}
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : null}
              {loading ? 'Gerando PIX...' : 'Pagar com PIX'}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (step === 'paying') {
    return (
      <>
        <NarrowHeader />
        <div className="narrow">
          <Stepper current={2} />
          <div className="card center">
            <span className="badge badge-pending">Aguardando pagamento</span>

            <h2 style={{ fontSize: 28, margin: '18px 0 4px' }}>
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
              className="btn btn-outline btn-block"
              onClick={() => copyToClipboard(copyPaste)}
              style={{ marginBottom: 16 }}
            >
              {copied === copyPaste ? 'Copiado!' : 'Copiar código PIX'}
            </button>

            <p className="muted" style={{ fontSize: 13 }}>
              Após o pagamento, o código aparece automaticamente nesta tela.
              <br />
              Não feche esta página.
            </p>
          </div>
        </div>
      </>
    );
  }

  if (step === 'success') {
    return (
      <>
        <NarrowHeader />
        <div className="narrow">
          <Stepper current={3} />
          <div className="card center">
            <span className="badge badge-success">Pagamento confirmado</span>

            <h2 style={{ fontSize: 22, margin: '18px 0 8px' }}>Seu código de resgate</h2>
            <p className="muted">
              {platformLabel}
              {fastDelivery ? ' · Entrega rápida' : ''}
            </p>

            <div className="code-box">
              <div className="muted" style={{ fontSize: 12 }}>Código</div>
              <div className="code">{deliveredCode}</div>
            </div>

            <button
              className="btn btn-primary btn-block"
              onClick={() => copyToClipboard(deliveredCode)}
              style={{ marginBottom: 14 }}
            >
              {copied === deliveredCode ? 'Copiado!' : 'Copiar código'}
            </button>

            <p className="muted" style={{ fontSize: 13 }}>
              Guarde este código. Ele não será mostrado novamente.
              <br />
              Resgate na loja da sua plataforma.
            </p>
          </div>
        </div>
      </>
    );
  }

  // error
  return (
    <>
      <NarrowHeader />
      <div className="narrow">
        <div className="card center">
          <h2 style={{ marginBottom: 12 }}>Atenção</h2>
          <p style={{ color: 'var(--warning)', marginBottom: 20 }}>{error}</p>
          <button className="btn btn-outline btn-block" onClick={() => setStep('home')}>
            Voltar ao início
          </button>
        </div>
      </div>
    </>
  );
}
