/**
 * Gerenciamento de códigos de resgate a partir de arquivos .txt no GitHub.
 * Cada linha = 1 código.
 *
 * Se GITHUB_TOKEN estiver configurado, tenta remover o código usado via API do GitHub.
 * Caso contrário, apenas entrega (pode haver reutilização em vendas simultâneas).
 */

const usedCodes = new Set<string>(); // fallback em memória (reinicia a cada cold start)

async function fetchCodes(url: string): Promise<string[]> {
  const headers: HeadersInit = {
    'User-Agent': 'GTA6-Store/1.0',
    Accept: 'text/plain',
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(url, {
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Falha ao buscar códigos (${res.status}): ${url}`);
  }

  const text = await res.text();
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
}

/**
 * Tenta atualizar o arquivo no GitHub removendo a linha do código usado.
 * Requer GITHUB_TOKEN com permissão de escrita no repositório.
 */
async function removeCodeFromGitHub(
  rawUrl: string,
  codeToRemove: string
): Promise<boolean> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return false;

  // Extrai owner/repo/path do raw URL
  // Formato: https://raw.githubusercontent.com/owner/repo/branch/path/to/file.txt
  const match = rawUrl.match(
    /raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)/
  );
  if (!match) return false;

  const [, owner, repo, branch, path] = match;

  try {
    // 1. Pegar o SHA atual do arquivo
    const contentRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
      {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': 'GTA6-Store/1.0',
        },
      }
    );

    if (!contentRes.ok) return false;
    const contentData = await contentRes.json();
    const currentSha = contentData.sha;
    const currentContent = Buffer.from(contentData.content, 'base64').toString(
      'utf-8'
    );

    const lines = currentContent
      .split(/\r?\n/)
      .filter((l) => l.trim() !== codeToRemove.trim());

    const newContent = lines.join('\n') + (lines.length ? '\n' : '');

    // 2. Atualizar o arquivo
    const updateRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
          'User-Agent': 'GTA6-Store/1.0',
        },
        body: JSON.stringify({
          message: `Entrega de código - removido ${codeToRemove.substring(0, 8)}...`,
          content: Buffer.from(newContent).toString('base64'),
          sha: currentSha,
          branch,
        }),
      }
    );

    return updateRes.ok;
  } catch {
    return false;
  }
}

export type Platform = 'xbox' | 'ps5';

export async function getNextCode(platform: Platform): Promise<string | null> {
  const url =
    platform === 'xbox'
      ? process.env.GITHUB_XBOX_URL
      : process.env.GITHUB_PS5_URL;

  if (!url) {
    throw new Error(`URL do GitHub para ${platform} não configurada`);
  }

  const codes = await fetchCodes(url);
  const available = codes.filter((c) => !usedCodes.has(c));

  if (available.length === 0) {
    return null;
  }

  const code = available[0];
  usedCodes.add(code);

  // Tenta remover do arquivo (não bloqueia a entrega se falhar)
  await removeCodeFromGitHub(url, code).catch(() => {});

  return code;
}
