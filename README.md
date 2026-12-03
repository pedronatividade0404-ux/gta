# GTA VI Store — Códigos Digitais

Site de venda de códigos de resgate digitais de **Grand Theft Auto VI** (Xbox e PS5) com pagamento via PIX (MisticPay) e entrega automática.

## Funcionalidades

- Página inicial com capa do jogo + botões Xbox (R$ 280) e PS5 (R$ 250)
- Opção de **entrega rápida** (+ R$ 10 → até 10 min)
- Checkout com nome + CPF
- Gera QR Code e código copia-e-cola via **MisticPay**
- Após confirmação do pagamento, entrega o código na tela
- Códigos lidos de arquivos `xbox.txt` e `ps5.txt` no GitHub (1 por linha)

## Deploy no Vercel

### 1. Subir o projeto

```bash
# Na pasta do projeto
npm install
npx vercel
```

Ou conecte o repositório no dashboard da Vercel.

### 2. Variáveis de ambiente (obrigatórias)

No painel da Vercel → Settings → Environment Variables:

| Variável | Descrição |
|----------|-----------|
| `MISTIC_CLIENT_ID` | Client ID (pk_...) da MisticPay |
| `MISTIC_CLIENT_SECRET` | Client Secret (sk_...) da MisticPay |
| `GITHUB_XBOX_URL` | URL raw do arquivo xbox.txt |
| `GITHUB_PS5_URL` | URL raw do arquivo ps5.txt |
| `NEXT_PUBLIC_BASE_URL` | URL pública do site (ex: https://seu-site.vercel.app) |
| `GITHUB_TOKEN` | (opcional) Token GitHub com permissão de escrita no repo dos códigos — remove o código usado do arquivo |

### 3. Arquivos de códigos no GitHub

Crie um repositório (pode ser privado se usar `GITHUB_TOKEN`) com:

```
xbox.txt
AAAA-BBBB-CCCC-DDDD
EEEE-FFFF-GGGG-HHHH

ps5.txt
1111-2222-3333-4444
5555-6666-7777-8888
```

URLs raw (públicas):
```
https://raw.githubusercontent.com/SEU_USER/SEU_REPO/main/xbox.txt
https://raw.githubusercontent.com/SEU_USER/SEU_REPO/main/ps5.txt
```

### 4. Credenciais MisticPay

1. Acesse o painel MisticPay → **API → Chaves de Acesso**
2. Ative 2FA se ainda não tiver
3. Crie uma chave com escopos **Gerar transação** e **Verificar transação**
4. Copie o `pk_...` e o `sk_...` (o secret só aparece uma vez)
5. Cole nas variáveis de ambiente da Vercel

### 5. Webhook

O site já envia a URL `/api/webhook` na criação da transação.  
Certifique-se de que `NEXT_PUBLIC_BASE_URL` está correto (URL de produção).

## Fluxo do cliente

1. Escolhe Xbox ou PS5
2. (Opcional) Marca entrega rápida
3. Informa nome + CPF
4. Gera PIX → mostra QR + copia-e-cola
5. Paga no banco
6. Site detecta pagamento (polling + webhook) e mostra o código na tela

## Observações importantes

- O armazenamento de pedidos é **em memória** (serverless). Em cold starts os pedidos pendentes somem do Map, mas o polling continua consultando a MisticPay pelo `transactionId`. Para produção séria, troque `lib/orders.ts` por Vercel KV, Redis ou banco.
- Sem `GITHUB_TOKEN`, o código é entregue mas **não é removido** do arquivo. Vendas simultâneas podem pegar o mesmo código. Com o token, o arquivo é atualizado removendo a linha.
- Mantenha estoque suficiente nos arquivos `.txt`.

## Desenvolvimento local

```bash
cp .env.example .env.local
# Preencha as variáveis
npm install
npm run dev
```

Abra http://localhost:3000
