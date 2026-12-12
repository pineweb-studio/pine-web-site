// Configuração do Me Achei. Nada aqui é segredo:
// - a chave "anon" do Supabase é pública por natureza (o banco é protegido pelo RLS);
// - a chave do Google Drive deve ser RESTRITA no Google Cloud ao site e à Drive API.
// NUNCA coloque aqui a chave service_role do Supabase.
export const CONFIG = {
  supabaseUrl: '',      // ex.: https://abcdefgh.supabase.co
  supabaseAnon: '',     // Supabase > Project Settings > API Keys > anon/publishable
  driveKey: '',         // Google Cloud > Credenciais > Chave de API (restrita)
  contato: 'pineweb1@gmail.com', // para pedidos de remoção (LGPD)
  diasGuardar: 90,      // prazo padrão para apagar os rostos do evento
};
export const configurado = () => Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnon);
