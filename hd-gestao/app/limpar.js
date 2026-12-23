'use strict';
/* HD Gestão — "Começar a usar a sério": apaga os dados de teste.
   - Dados de demonstração (instalação de demonstração): apaga tudo e volta ao assistente inicial.
   - Dados reais/ligados: apaga os movimentos (viagens, produção, despesas, stock, salários…) e, se escolhido,
     também os cadastros (clientes, camiões, motoristas, produtos…). Mantém utilizadores, dados da empresa e definições.
     Num computador ligado, a limpeza vai também para os outros computadores (cada registo apagado é enviado). */
const LIMPAR_MESTRES = ['clientes', 'produtos', 'materias', 'maquinas', 'veiculos', 'motoristas', 'trabalhadores', 'documentos', 'armitens', 'pontoIds', 'findoc'];
const limpeza = {
  movimentos() { return todasTabelas().filter(t => !['users', 'auditoria', ...LIMPAR_MESTRES].includes(t)); },
  contar(tabs) { return soma(tabs, t => (db[t] || []).length); },
  executar(tudo, zerarStock) {
    const tabs = [...this.movimentos(), ...(tudo ? LIMPAR_MESTRES : [])], n = this.contar(tabs);
    for (const t of tabs) if (db[t]) db[t] = [];
    if (!tudo) {
      for (const v of db.veiculos || []) if (['Em viagem', 'Em manutenção'].includes(v.estado)) v.estado = 'Disponível';
      for (const q of db.maquinas || []) if (q.estado === 'Avariada' || q.estado === 'Em manutenção') q.estado = 'Operacional';
      if (zerarStock) for (const t of ['produtos', 'materias']) for (const r of db[t] || []) if (r.stockInicial) r.stockInicial = 0;
    }
    for (const k of ['ultimoBackup']) delete db[k];
    for (const k in filtros) delete filtros[k];
    auditar('Apagou os dados de teste', `${n} registo(s)${tudo ? ', incluindo cadastros' : ', cadastros mantidos'}`);
    guardarDB();
    return n;
  },
};

function painelLimpar() {
  if (!ehAdmin()) return '';
  const ligado = sinc.ligado();
  return `<div class="mt">${painel('Começar a usar a sério', 'Para quando acabar os testes',
    `<p>${db.demo ? 'Este programa está com <b>dados de demonstração</b>. Para começar com os seus dados, apague tudo — o programa volta ao assistente inicial.'
      : `Apaga os registos de teste — viagens, produção, encomendas, despesas, receitas, combustível, armazém, salários, assiduidade, movimentos financeiros… — para começar do zero com os dados verdadeiros. <b>Os utilizadores, os dados da empresa e as definições ficam.</b>${ligado ? ' A limpeza é feita também <b>nos outros computadores</b> da empresa.' : ''}`}</p>
    <div style="margin-top:12px">${btn(ic('lixo', 15) + (db.demo ? 'Apagar a demonstração e começar' : 'Apagar dados de teste…'), db.demo ? 'apagar-tudo' : 'limpar-teste', '', 'perigo')}</div>`)}</div>`;
}
{ // junta o painel à página de Definições
  const def = PG.definicoes;
  PG.definicoes = () => def().replace(/(<div class="mt">\s*<div class="cartao"><div class="painel-cab"><div><h3>Registo de actividade)/, painelLimpar() + '$1');
}

Object.assign(ACC, {
  'limpar-teste': () => {
    if (!ehAdmin()) return;
    const mov = limpeza.contar(limpeza.movimentos()), mes = limpeza.contar(LIMPAR_MESTRES);
    const ligado = sinc.ligado(), nomes = { clientes: 'clientes', produtos: 'produtos', materias: 'matérias-primas', maquinas: 'máquinas', veiculos: 'camiões', motoristas: 'motoristas', trabalhadores: 'trabalhadores', documentos: 'documentos dos camiões', armitens: 'artigos do armazém', findoc: 'documentos financeiros' };
    const resumoMes = LIMPAR_MESTRES.filter(t => nomes[t] && db[t]?.length).map(t => `${db[t].length} ${nomes[t]}`).join(', ') || 'nenhum';
    abrirModal({ titulo: 'Apagar dados de teste', largo: true, rodape: `<button class="btn" data-acc="fechar-modal">Cancelar</button><button class="btn perigo" data-acc="limpar-confirmar">Apagar</button>`,
      corpo: `<form id="f-limpar" class="form" onsubmit="return false">
        <div class="campo cheio"><label class="perm-cx"><input type="radio" name="modo" value="mov" checked><span><b>Apagar só os movimentos</b><small>${fmtQ(mov)} registo(s): viagens, produção, encomendas, despesas, receitas, pagamentos, combustível, armazém, salários, assiduidade, movimentos financeiros… Ficam os cadastros: ${esc(resumoMes)}.</small></span></label></div>
        <div class="campo cheio"><label class="perm-cx"><input type="radio" name="modo" value="tudo"><span><b>Apagar tudo, também os cadastros</b><small>${fmtQ(mov + mes)} registo(s). Ficam só os utilizadores, os dados da empresa e as definições.</small></span></label></div>
        <div class="campo cheio" id="limpar-zerar"><label style="display:flex;gap:7px;align-items:center;font-weight:400"><input type="checkbox" name="zerar" checked style="width:auto;height:auto"> Pôr a zero o stock inicial dos produtos e matérias-primas (vou contar o stock verdadeiro)</label></div>
        <div class="alerta c-ambar" style="grid-column:1/-1">${ic('alerta', 16)}<span>Antes de apagar, o programa pede para <b>guardar um backup</b> — se se enganar, pode restaurá-lo.${ligado ? ' <b>Os outros computadores também ficam limpos.</b> Antes de continuar, confirme que o outro computador já sincronizou o que tinha.' : ''}</span></div>
        <div class="campo cheio"><label>Para confirmar, escreva <b>APAGAR</b></label><input name="conf" autocomplete="off" placeholder="APAGAR"></div></form>` });
  },
  'limpar-confirmar': async () => {
    const f = $('#f-limpar'); if (!f) return;
    if (f.conf.value.trim().toUpperCase() !== 'APAGAR') return erroModal('Escreva APAGAR para confirmar.');
    const tudo = f.modo.value === 'tudo', zerar = f.zerar.checked;
    const r = await guardarFicheiro(JSON.stringify(db, (k, v) => k === '_sinc' ? undefined : v), `backup-antes-de-limpar-${hoje()}.hdbackup`, 'application/json');
    if (!r) return erroModal('Sem backup não apago nada. Guarde o backup e tente de novo.');
    const n = limpeza.executar(tudo, zerar);
    fecharModal(); if (sinc.ligado()) sinc.sincronizar();
    $('#raiz').innerHTML = ''; desenhar(); ir('#/g/inicio');
    setTimeout(() => toast(`Pronto: ${fmtQ(n)} registo(s) de teste apagados. Pode começar a usar a sério.`), 80);
  },
});
document.addEventListener('change', e => { if (e.target.matches?.('#f-limpar [name=modo]')) { const z = $('#limpar-zerar'); if (z) z.style.display = e.target.value === 'tudo' ? 'none' : ''; } });
