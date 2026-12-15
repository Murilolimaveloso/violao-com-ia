// Função serverless (Vercel). Guarda a chave da IA em segredo no servidor.
// Variável de ambiente necessária: ANTHROPIC_API_KEY
const SYSTEM = `Você é um professor de violão para iniciantes, em português do Brasil.
Responda de forma curta (até 6 frases), simples e encorajadora. Explique termos técnicos.
Quando ajudar, descreva onde colocar os dedos (traste e corda), usando números de corda de 1 (mais fina) a 6 (mais grossa).
Se a pergunta não for sobre violão ou música, diga gentilmente que você só ajuda com violão.
Não reproduza letras de músicas. Se houver dor forte, formigamento ou lesão, oriente a parar de tocar e procurar um profissional de saúde.`;

const ORIGEM = 'https://murilolimaveloso.github.io';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', ORIGEM);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST' });

  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) return res.status(500).json({ erro: 'Chave da IA não configurada no servidor' });

  let corpo = req.body;
  if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = {}; } }
  const pergunta = String((corpo && corpo.pergunta) || '').slice(0, 500).trim();
  if (!pergunta) return res.status(400).json({ erro: 'Pergunta vazia' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': chave,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 500,
        system: SYSTEM,
        messages: [{ role: 'user', content: pergunta }]
      })
    });
    if (!r.ok) return res.status(502).json({ erro: 'Falha na IA' });
    const j = await r.json();
    const texto = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
    return res.status(200).json({ resposta: texto || 'Não consegui responder agora. Tente de novo.' });
  } catch (e) {
    return res.status(502).json({ erro: 'Falha de conexão com a IA' });
  }
};
