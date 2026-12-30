// Acesso ao Supabase (banco + login do ADM).
// A chave abaixo é a chave PÚBLICA (publishable). Quem protege os dados são as regras RLS do banco
// (supabase/schema.sql): visitante só lê medidas ativas e a config; só o ADM logado altera e vê o histórico.
(function () {
  const SUPABASE_URL = 'https://yobkebxxbmimackjjgdd.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_FSnNgqubsFX9a13friW2ag_EeConxKU';
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const falha = (error, padrao) => {
    if (!error) return;
    const msg = String(error.message || '');
    if (/Invalid login credentials/i.test(msg)) throw new Error('E-mail ou senha incorretos.');
    if (/Failed to fetch|NetworkError/i.test(msg)) throw new Error('Sem conexão com a internet.');
    if (/row-level security|permission denied|JWT/i.test(msg)) throw new Error('Sessão expirada. Entre de novo.');
    throw new Error(padrao || msg);
  };

  const linhaHist = (r) => ({
    id: r.id, criadoEm: r.criado_em, espessura: Number(r.espessura), comprimento: Number(r.comprimento), largura: Number(r.largura),
    seccionadoraId: r.seccionadora_id ?? null, seccionadora: r.seccionadora_nome || '',
    totalPecas: r.total_pecas, totalCortes: r.total_cortes ?? null, aproveitamento: Number(r.aproveitamento), areaPecas: Number(r.area_pecas), areaSobra: Number(r.area_sobra),
    resumo: r.resumo, nomeArquivo: r.nome_arquivo,
    ...(r.pecas ? { pecas: r.pecas } : {}), ...(r.xml ? { xml: r.xml } : {}),
    ...(r.serra != null ? { serra: Number(r.serra), refilo: Number(r.refilo) } : {}),
  });
  const COLS = 'id,criado_em,seccionadora_id,seccionadora_nome,total_cortes,espessura,comprimento,largura,total_pecas,aproveitamento,area_pecas,area_sobra,resumo,nome_arquivo';

  // Datas do filtro ('AAAA-MM-DD') no fuso local -> ISO
  const inicioDia = (d) => new Date(`${d}T00:00:00`).toISOString();
  const fimDia = (d) => new Date(`${d}T23:59:59.999`).toISOString();
  function aplicarFiltros(q, f = {}) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(f.de || '')) q = q.gte('criado_em', inicioDia(f.de));
    if (/^\d{4}-\d{2}-\d{2}$/.test(f.ate || '')) q = q.lte('criado_em', fimDia(f.ate));
    if (f.espessura) q = q.eq('espessura', Number(f.espessura));
    if (f.seccionadora) q = q.eq('seccionadora_id', Number(f.seccionadora));
    return q;
  }

  // Código de vinculação de 6 dígitos, sorteado no navegador do ADM
  const novoCodigo = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');

  window.Banco = {
    // ---------- operador ----------
    async medidasAtivas() {
      const { data, error } = await sb.from('medidas').select('id,espessura,comprimento,largura,prioridade,codigo').eq('ativa', true);
      falha(error, 'Não foi possível carregar as medidas.');
      return data.map(m => ({ ...m, espessura: Number(m.espessura), comprimento: Number(m.comprimento), largura: Number(m.largura), prioridade: Number(m.prioridade) || 0 }));
    },
    async config() {
      const { data, error } = await sb.from('config').select('chave,valor');
      falha(error, 'Não foi possível carregar a configuração.');
      const c = Object.fromEntries(data.map(l => [l.chave, Number(l.valor)]));
      // Serra e refilo de cada marca de seccionadora (as chaves sem sufixo são da Nanxing)
      return {
        nanxing: { serra: c.serra ?? 4.4, refilo: c.refilo ?? 7.5 },
        scm: { serra: c.serra_scm ?? 4.4, refilo: c.refilo_scm ?? 7.5 },
      };
    },
    // Padrões da tela de usinagem (Flexdrill). Sem o supabase/06-usinagem.sql rodado, usa os valores de fábrica.
    async configUsinagem() {
      const { data, error } = await sb.from('config').select('chave,valor').like('chave', 'usin\\_%');
      falha(error, 'Não foi possível carregar a configuração.');
      const c = Object.fromEntries(data.map(l => [l.chave, Number(l.valor)]));
      const p = window.Banco.PADROES_USINAGEM;
      return Object.fromEntries(Object.keys(p).map(k => [k, c[k] ?? p[k]]));
    },
    // Confere o código de vinculação do computador. Devolve { id, nome, marca } ou null se não existir / estiver inativa.
    async seccionadoraPorCodigo(codigo) {
      const { data, error } = await sb.rpc('seccionadora_por_codigo', { p_codigo: String(codigo).trim() });
      falha(error, 'Não foi possível conferir o código.');
      return data && data.length ? { ...data[0], marca: data[0].marca || 'nanxing' } : null;
    },
    async registrarPlano(p, codigo) {
      const { data, error } = await sb.rpc('registrar_plano', {
        p_codigo: codigo, p_total_cortes: p.totalCortes,
        p_espessura: p.espessura, p_comprimento: p.retalho.w, p_largura: p.retalho.h, p_total_pecas: p.totalPecas,
        p_aproveitamento: p.aproveitamento, p_area_pecas: p.areaPecasM2, p_area_sobra: p.areaSobraM2,
        p_serra: p.serra, p_refilo: p.refilo, p_resumo: p.resumo, p_pecas: p.pecas, p_xml: p.xml, p_nome_arquivo: p.nomeArquivo,
      });
      if (error && /não vinculado/i.test(error.message)) throw new Error('Este computador não está vinculado a uma seccionadora ativa.');
      falha(error, 'Não foi possível registrar o plano no histórico.');
      return data;
    },

    // ---------- ADM ----------
    // ---------- Ambiente 3D: meus modelos (supabase/18-modelos-ambiente.sql) ----------
    async modelosAmbiente() {
      const { data, error } = await sb.from('modelos_ambiente').select('nome,modulo').order('nome');
      falha(error, 'Não foi possível carregar os modelos.');
      return data.map(l => ({ mod: l.modulo }));
    },
    async salvarModeloAmbiente(mod) {
      const { error } = await sb.from('modelos_ambiente').upsert({ nome: mod.nome, modulo: mod, atualizado_em: new Date().toISOString() }, { onConflict: 'nome' });
      falha(error, 'Não foi possível salvar o modelo.');
    },
    async excluirModeloAmbiente(nome) {
      const { error } = await sb.from('modelos_ambiente').delete().eq('nome', nome);
      falha(error, 'Não foi possível tirar o modelo.');
    },
    // ---------- Ambiente 3D: projetos (supabase/19-projetos-ambiente.sql) ----------
    // false = a atualização 19 ainda não foi rodada no Supabase
    async temProjetos() {
      const { error } = await sb.from('projetos_ambiente').select('numero').limit(1);
      return !(error && /PGRST205|42P01/.test(error.code || ''));
    },
    async projetos() {
      const tudo = [];
      for (let i = 0; ; i += 500) {
        const { data, error } = await sb.from('projetos_ambiente').select('numero,nome,cliente,modulos,imagem,atualizado_em').order('atualizado_em', { ascending: false }).order('numero').range(i, i + 499);
        falha(error, 'Não foi possível carregar os projetos.');
        tudo.push(...data);
        if (data.length < 500) return tudo;
      }
    },
    async projeto(numero) {
      const { data, error } = await sb.from('projetos_ambiente').select('*').eq('numero', numero).maybeSingle();
      falha(error, 'Não foi possível abrir o projeto.');
      return data;
    },
    async criarProjeto(p) {
      const { data, error } = await sb.from('projetos_ambiente').upsert({ ...p, atualizado_em: new Date().toISOString() }, { onConflict: 'chave' }).select('numero,rev').single();
      falha(error, 'Não foi possível salvar o projeto.');
      return data;
    },
    // só grava se ninguém gravou depois da versão que está aberta aqui; senão devolve null
    async gravarProjeto(numero, rev, p) {
      const { chave, ...campos } = p;
      const { data, error } = await sb.from('projetos_ambiente').update({ ...campos, rev: rev + 1, atualizado_em: new Date().toISOString() }).eq('numero', numero).eq('rev', rev).select('numero,rev');
      falha(error, 'Não foi possível salvar o projeto.');
      return data[0] || null;
    },
    async excluirProjeto(numero) {
      const { error } = await sb.from('projetos_ambiente').delete().eq('numero', numero);
      falha(error, 'Não foi possível excluir o projeto.');
    },
    async sessao() { const { data } = await sb.auth.getSession(); return data.session; },
    async entrar(email, senha) { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha }); falha(error); },
    async sair() { await sb.auth.signOut(); },
    // Envia o e-mail com o link de redefinição; o link volta para esta mesma página (área do ADM)
    async esqueciSenha(email) {
      const destino = location.origin + location.pathname;
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: destino });
      if (error && /rate limit|security purposes/i.test(error.message)) throw new Error('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
      falha(error, 'Não foi possível enviar o e-mail.');
    },
    aoRecuperarSenha(cb) { sb.auth.onAuthStateChange((evento) => { if (evento === 'PASSWORD_RECOVERY') cb(); }); },
    async trocarSenha(senha) { const { error } = await sb.auth.updateUser({ password: senha }); falha(error, 'Não foi possível trocar a senha.'); },

    async listarMedidas() {
      const { data, error } = await sb.from('medidas').select('id,espessura,comprimento,largura,ativa,prioridade,codigo')
        .order('espessura').order('comprimento', { ascending: false }).order('largura', { ascending: false });
      falha(error, 'Não foi possível carregar as medidas.');
      return data.map(m => ({ ...m, espessura: Number(m.espessura), comprimento: Number(m.comprimento), largura: Number(m.largura), prioridade: Number(m.prioridade) || 0 }));
    },
    async criarMedida(m) { const { error } = await sb.from('medidas').insert(m); falha(error, 'Não foi possível salvar a medida.'); },
    async atualizarMedida(id, campos) { const { error } = await sb.from('medidas').update(campos).eq('id', id); falha(error, 'Não foi possível salvar a medida.'); },
    async excluirMedida(id) { const { error } = await sb.from('medidas').delete().eq('id', id); falha(error, 'Não foi possível excluir a medida.'); },
    async salvarConfig({ marca, serra, refilo }) {
      const suf = marca === 'scm' ? '_scm' : '';
      for (const [chave, valor] of [['serra' + suf, serra], ['refilo' + suf, refilo]]) {
        const { data, error } = await sb.from('config').update({ valor }).eq('chave', chave).select('chave');
        falha(error, 'Não foi possível salvar.');
        if (!data || !data.length) throw new Error('Configuração não encontrada no banco. Rode o supabase/04-marcas.sql.');
      }
    },

    // Espessuras que a furadeira usina (ADM cadastra; o operador escolhe num botão)
    async espessurasUsinagem() {
      const { data, error } = await sb.from('espessuras_usinagem').select('id,espessura').order('espessura');
      falha(error, 'Não foi possível carregar as espessuras.');
      return data.map(e => ({ id: e.id, espessura: Number(e.espessura) }));
    },
    async criarEspessuraUsinagem(espessura) {
      const { error } = await sb.from('espessuras_usinagem').insert({ espessura });
      if (error && error.code === '23505') throw new Error(`A espessura ${espessura} mm já está cadastrada.`);
      falha(error, 'Não foi possível cadastrar a espessura.');
    },
    async excluirEspessuraUsinagem(id) {
      const { error } = await sb.from('espessuras_usinagem').delete().eq('id', id);
      falha(error, 'Não foi possível excluir a espessura.');
    },

    async salvarConfigUsinagem(valores) {
      for (const [chave, valor] of Object.entries(valores)) {
        const { data, error } = await sb.from('config').update({ valor }).eq('chave', chave).select('chave');
        falha(error, 'Não foi possível salvar.');
        if (!data || !data.length) throw new Error('Configuração de usinagem não encontrada no banco. Rode o supabase/06-usinagem.sql.');
      }
    },

    async listarSeccionadoras() {
      const { data, error } = await sb.from('seccionadoras').select('id,nome,codigo,ativa,marca').order('nome');
      falha(error, 'Não foi possível carregar as seccionadoras.');
      return data;
    },
    async criarSeccionadora(nome, marca = 'nanxing') {
      for (let i = 0; i < 5; i++) {
        const { error } = await sb.from('seccionadoras').insert({ nome: nome.trim(), marca, codigo: novoCodigo() });
        if (error && /duplicate key/i.test(error.message)) continue; // código repetido: sorteia outro
        return falha(error, 'Não foi possível salvar a seccionadora.');
      }
    },
    async atualizarSeccionadora(id, campos) { const { error } = await sb.from('seccionadoras').update(campos).eq('id', id); falha(error, 'Não foi possível salvar a seccionadora.'); },
    // Troca o código: os computadores ligados a ela precisam ser vinculados de novo
    async trocarCodigoSeccionadora(id) {
      for (let i = 0; i < 5; i++) {
        const { error } = await sb.from('seccionadoras').update({ codigo: novoCodigo() }).eq('id', id);
        if (error && /duplicate key/i.test(error.message)) continue;
        return falha(error, 'Não foi possível gerar o novo código.');
      }
    },
    async excluirSeccionadora(id) { const { error } = await sb.from('seccionadoras').delete().eq('id', id); falha(error, 'Não foi possível excluir a seccionadora.'); },

    async historico(f, pagina = 1, porPagina = 10) {
      const de = (pagina - 1) * porPagina;
      const { data, error, count } = await aplicarFiltros(sb.from('historico').select(COLS, { count: 'exact' }), f)
        .order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + porPagina - 1);
      falha(error, 'Não foi possível carregar o histórico.');
      return { itens: data.map(linhaHist), total: count || 0, pagina, paginas: Math.max(1, Math.ceil((count || 0) / porPagina)) };
    },
    async historicoTodos(f) {
      const todos = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await aplicarFiltros(sb.from('historico').select(COLS), f)
          .order('criado_em', { ascending: false }).order('id', { ascending: false }).range(de, de + 999);
        falha(error, 'Não foi possível carregar o histórico.');
        todos.push(...data.map(linhaHist));
        if (data.length < 1000) break;
      }
      return todos;
    },
    async obterPlano(id) {
      const { data, error } = await sb.from('historico').select('*').eq('id', id).single();
      falha(error, 'Plano não encontrado.');
      return linhaHist(data);
    },
  };

  // Valores de fábrica da usinagem (iguais aos do supabase/06-usinagem.sql)
  window.Banco.PADROES_USINAGEM = {
    usin_cava_dist: 20, usin_cava_prof: 10, usin_cava_sobra: 50,
    usin_mux_lado: 50, usin_mux_espaco: 20, usin_mux_margem: 50, usin_mux_fresa: 6,
    usin_furo_diam: 8, usin_furo_prof: 10, usin_topo_diam: 8, usin_topo_prof: 20,
    // dobradiça: medidas conferidas na Flexdrill (programa feito na máquina, 14/12/2026)
    usin_dob_diam: 35, usin_dob_prof: 12.5, usin_dob_recuo: 21.5, usin_dob_canto: 100,
    usin_dob_fix_diam: 3, usin_dob_fix_prof: 1, usin_dob_fix_entre: 48, usin_dob_fix_recuo: 5.5,
    usin_pux_diam: 5, usin_pux_entre: 128, usin_pux_prof: 0,
    usin_rec_fresa: 6, usin_rec_prof: 8,
    usin_fundo_prof: 8, usin_fundo_folga: 10, usin_rebaixo_prof: 11,
    // passada de acabamento (cava 45°, rasgo largo e rebaixo): a última passada tira só isso; 0 = desligado
    usin_acabamento: 1,
    // minifix
    usin_mfx_canto: 37, usin_mfx_tam_diam: 15, usin_mfx_tam_prof: 12, usin_mfx_tam_recuo: 25,
    usin_mfx_pino_diam: 8, usin_mfx_pino_prof: 24, usin_mfx_par_diam: 5, usin_mfx_par_prof: 11,
    // rasgo para LED: até 3 perfis (largura 0 = não usa); furo do fio nas 2 pontas
    usin_led1_larg: 11.2, usin_led1_prof: 11, usin_led2_larg: 19.2, usin_led2_prof: 10, usin_led3_larg: 0, usin_led3_prof: 0,
    usin_led_furo_diam: 10, usin_led_folga: 10,
  };

  // Totais e agrupamentos usados na tela e nos relatórios
  window.Banco.totais = (lista) => {
    const pecas = lista.reduce((s, h) => s + h.totalPecas, 0);
    const cortes = lista.reduce((s, h) => s + (h.totalCortes || 0), 0);
    const areaPecas = lista.reduce((s, h) => s + h.areaPecas, 0);
    const areaSobra = lista.reduce((s, h) => s + h.areaSobra, 0);
    const tot = areaPecas + areaSobra;
    return { planos: lista.length, pecas, cortes, areaPecas, areaSobra, aproveitamentoMedio: tot ? Math.round(areaPecas / tot * 1000) / 10 : 0 };
  };
  window.Banco.porSeccionadora = (lista) => {
    const m = new Map();
    for (const h of lista) {
      const k = h.seccionadora || '(sem seccionadora)';
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(h);
    }
    return [...m.entries()].map(([nome, l]) => ({ nome, ...window.Banco.totais(l) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  };
  window.Banco.pecasPorMedida = (lista) => {
    const m = new Map();
    for (const h of lista) for (const r of h.resumo) {
      const k = `${h.espessura}|${r.comprimento}|${r.largura}|${r.codigo || ''}`;
      if (!m.has(k)) m.set(k, { espessura: h.espessura, comprimento: r.comprimento, largura: r.largura, codigo: r.codigo || '', quantidade: 0 });
      m.get(k).quantidade += r.quantidade;
    }
    return [...m.values()].sort((a, b) => a.espessura - b.espessura || b.quantidade - a.quantidade);
  };
})();
