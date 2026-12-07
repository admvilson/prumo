// Prumo — PIX automático (Mercado Pago)
// acao "criar": gera o PIX da cobrança em aberto do cliente que está logado.
// acao "webhook" (chamada pelo Mercado Pago): confere o pagamento direto no Mercado Pago e libera o acesso.
// Segredo necessário (Edge Functions → Secrets): MP_ACCESS_TOKEN (Access Token de produção do Mercado Pago).
// Publicar com "Verify JWT" DESLIGADO (o Mercado Pago não tem login); a função confere o login por conta própria.
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL_SB = Deno.env.get('SUPABASE_URL')!;
const SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const MP = Deno.env.get('MP_ACCESS_TOKEN') || '';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (obj: unknown, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const adm = createClient(URL_SB, SERVICO, { db: { schema: 'prumo' }, auth: { persistSession: false } });

async function mp(caminho: string, init: RequestInit = {}) {
  const r = await fetch('https://api.mercadopago.com' + caminho, { ...init, headers: { Authorization: 'Bearer ' + MP, 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Mercado Pago: ' + (j?.message || r.status));
  return j;
}

async function confirmarPeloMP(id: string) {
  const p = await mp('/v1/payments/' + encodeURIComponent(id));
  if (p.status !== 'approved' || !p.external_reference) return { ok: false, status: p.status };
  const { data, error } = await adm.rpc('pix_confirmar_auto', { p_id: p.external_reference, p_valor: p.transaction_amount, p_gateway: String(p.id) });
  if (error) throw error;
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return resp({ ok: true });
  const url = new URL(req.url);
  try {
    if (!MP) return resp({ ok: false, erro: 'PIX automático ainda não configurado.' }, 503);

    // ---------- aviso do Mercado Pago ----------
    if (url.searchParams.get('acao') === 'webhook') {
      const corpo = await req.json().catch(() => ({}));
      const id = corpo?.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
      const tipo = corpo?.type || corpo?.topic || url.searchParams.get('type') || url.searchParams.get('topic');
      if (id && (!tipo || String(tipo).includes('payment'))) await confirmarPeloMP(String(id));
      return resp({ ok: true });   // sempre 200 para o Mercado Pago não ficar repetindo
    }

    // ---------- cliente logado ----------
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const cli = createClient(URL_SB, ANON, { global: { headers: { Authorization: 'Bearer ' + token } }, auth: { persistSession: false } });
    const { data: u } = await cli.auth.getUser(token);
    if (!u?.user) return resp({ ok: false, erro: 'Entre de novo no aplicativo.' }, 401);
    const { acao } = await req.json().catch(() => ({ acao: '' }));

    const { data: pg } = await adm.from('pagamentos').select('*').eq('user_id', u.user.id).in('status', ['aguardando', 'informado']).order('criado_em', { ascending: false }).limit(1).maybeSingle();
    if (!pg) return resp({ ok: false, erro: 'Nenhuma cobrança em aberto.' });

    if (acao === 'conferir') {   // o aplicativo pergunta se já caiu
      if (pg.gateway_id) { const r = await confirmarPeloMP(pg.gateway_id); return resp({ ok: true, pago: !!r?.ok }); }
      return resp({ ok: true, pago: false });
    }

    // acao "criar": reaproveita o PIX já gerado se ainda estiver valendo
    if (pg.gateway_id && pg.gateway_qr) {
      const atual = await mp('/v1/payments/' + pg.gateway_id).catch(() => null);
      if (atual?.status === 'approved') { await confirmarPeloMP(pg.gateway_id); return resp({ ok: true, pago: true }); }
      if (atual?.status === 'pending') return resp({ ok: true, qr: pg.gateway_qr, img: atual?.point_of_interaction?.transaction_data?.qr_code_base64 || null, valor: pg.valor });
    }
    const { data: perfil } = await adm.from('perfis').select('nome, email, cpf').eq('id', u.user.id).single();
    const [primeiro, ...resto] = String(perfil?.nome || 'Cliente').split(' ');
    const novo = await mp('/v1/payments', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': pg.id + '-' + Date.now() },
      body: JSON.stringify({
        transaction_amount: Number(pg.valor), payment_method_id: 'pix', description: 'Prumo — plano de acesso',
        external_reference: pg.id, notification_url: `${URL_SB}/functions/v1/prumo-pix?acao=webhook`,
        date_of_expiration: new Date(Date.now() + 24 * 3600e3).toISOString().replace('Z', '-00:00'),
        payer: { email: perfil?.email || u.user.email, first_name: primeiro, last_name: resto.join(' ') || primeiro, identification: perfil?.cpf ? { type: 'CPF', number: perfil.cpf } : undefined },
      }),
    });
    const qr = novo?.point_of_interaction?.transaction_data?.qr_code;
    await adm.rpc('pix_guardar', { p_id: pg.id, p_gateway: String(novo.id), p_qr: qr });
    return resp({ ok: true, qr, img: novo?.point_of_interaction?.transaction_data?.qr_code_base64 || null, valor: pg.valor });
  } catch (e) {
    console.error(e);
    return resp({ ok: false, erro: 'Não foi possível gerar o PIX agora. Tente de novo em instantes.' }, 500);
  }
});
