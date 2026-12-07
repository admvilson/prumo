/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — configuração do banco de dados.
   A chave abaixo é a chave PÚBLICA (anon / publishable) do Supabase: ela pode ficar no site,
   porque quem protege os dados são as regras de acesso do banco (cada um só vê o que é seu).
   NUNCA coloque aqui a chave "service_role" / "secret".
   Com os dois campos vazios o aplicativo abre em MODO DEMONSTRAÇÃO (dados só neste aparelho). */
window.PRUMO_CONFIG = {
  SUPABASE_URL: 'https://amejpdxmshxboujokhyn.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_yfDiJYcsaWrLxIhk1ihK2Q_j4IplvvF',
  INATIVIDADE_MIN: 15,   // sai sozinho depois de X minutos sem uso (a pessoa pode mudar no perfil)
};
