/**
 * Controlador principal de interface, eventos, persistência e histórico do Qnota.
 */
(function () {
  'use strict';

  const {
    formatarNotaBR,
    formatarBonus,
    calcularResultadoAF,
    calcularNotaEfetivaItem,
    parseEntradaNotaRapida,
    parseEntradaBonusRapido,
    calcularResumoUFC,
    calcularResumoIFCE
  } = window.QnotaCalc;

  // Estado da Aplicação
  let instituicao = 'UFC'; // 'UFC' ou 'IFCE'
  let notasUFC = []; // [{ nota: Number, peso: Number, bonus?: Number, somenteBonus?: Boolean }]
  let totalPlanejadoUFC = 3;
  let notasN1 = []; // [{ nota: Number, peso: Number, bonus?: Number, somenteBonus?: Boolean }]
  let notasN2 = []; // [{ nota: Number, peso: Number, bonus?: Number, somenteBonus?: Boolean }]
  let n1ModoMediaDireta = false;
  let n2ModoMediaDireta = false;
  let totalPlanejadoN2 = 2;
  let etapaAlvoModal = 'UFC';
  let indexEditandoNota = -1;
  let notaParsedAtual = 0.0;
  let bonusNotaParsedAtual = 0.0;
  let etapaEditandoPeso = 'UFC';
  let indexEditandoPeso = 0;

  // Gerenciamento de Matéria em Edição e Bônus de Média
  let materiaAtivaId = null;
  let materiaAtivaNome = '';
  let pontosExtrasUFC = 0.0;
  let pontosExtrasN1 = 0.0;
  let pontosExtrasN2 = 0.0;
  let notaAVF = null;
  let alvoBonusModal = 'UFC';
  let bonusParsedAtual = 0.0;

  const STORAGE_KEY_ESTADO = 'qnota_estado_v2';
  const STORAGE_KEY_HISTORICO = 'qnota_materias_v1';
  const STORAGE_KEY_PREF_INST = 'qnota_instituicao_preferida';
  const STORAGE_KEY_PERFIL = 'qnota_perfil_v1';
  const STORAGE_KEY_DASHBOARD = 'qnota_dashboard_v1';

  // Estado do Perfil, Menu Lateral e Dashboard Acadêmico
  let perfilUsuario = { nome: 'Estudante', avatar: 'avatar_virus' };
  let avatarSelecionadoTemp = 'avatar_virus';
  let disciplinasDashboard = [];
  let optativasGrade = [];
  let optativasSelecionadasIndices = new Set();
  let dashboardMeta = { curso: '', coefRendimento: null };
  let filtroDashboardAtual = 'fluxograma';
  let visaoAtual = 'calculadora';

  // Histórico de Desfazer / Refazer (Undo / Redo multi-passos estilo Google)
  const MAX_UNDO_STEPS = 50;
  const SESSION_KEY_UNDO = 'qnota_undo_redo_v1';
  let undoStack = [];
  let redoStack = [];

  function capturarSnapshot() {
    return {
      instituicao: instituicao,
      notasUFC: JSON.parse(JSON.stringify(notasUFC)),
      totalPlanejadoUFC: totalPlanejadoUFC,
      notasN1: JSON.parse(JSON.stringify(notasN1)),
      notasN2: JSON.parse(JSON.stringify(notasN2)),
      n1ModoMediaDireta: n1ModoMediaDireta,
      n2ModoMediaDireta: n2ModoMediaDireta,
      totalPlanejadoN2: totalPlanejadoN2,
      pontosExtrasUFC: pontosExtrasUFC,
      pontosExtrasN1: pontosExtrasN1,
      pontosExtrasN2: pontosExtrasN2,
      notaAVF: notaAVF
    };
  }

  function salvarUndoSession() {
    try {
      sessionStorage.setItem(SESSION_KEY_UNDO, JSON.stringify({
        undoStack: undoStack,
        redoStack: redoStack
      }));
    } catch (e) {}
  }

  function carregarUndoSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY_UNDO);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.undoStack)) undoStack = data.undoStack.slice(-MAX_UNDO_STEPS);
      if (Array.isArray(data.redoStack)) redoStack = data.redoStack.slice(-MAX_UNDO_STEPS);
    } catch (e) {}
  }

  function atualizarBotoesUndoRedo() {
    const btnUndo = document.getElementById('btnUndo');
    const btnRedo = document.getElementById('btnRedo');
    if (btnUndo) btnUndo.disabled = undoStack.length === 0;
    if (btnRedo) btnRedo.disabled = redoStack.length === 0;
  }

  function limparPilhaUndoRedo() {
    undoStack = [];
    redoStack = [];
    atualizarBotoesUndoRedo();
    salvarUndoSession();
  }

  function registrarPontoUndo() {
    const snap = capturarSnapshot();
    const topo = undoStack.length > 0 ? undoStack[undoStack.length - 1] : null;
    if (topo && JSON.stringify(topo) === JSON.stringify(snap)) {
      return;
    }
    undoStack.push(snap);
    if (undoStack.length > MAX_UNDO_STEPS) {
      undoStack.shift();
    }
    redoStack = [];
    atualizarBotoesUndoRedo();
    salvarUndoSession();
  }

  function restaurarSnapshot(snap) {
    if (!snap) return;
    instituicao = snap.instituicao || 'UFC';
    notasUFC = JSON.parse(JSON.stringify(snap.notasUFC || []));
    totalPlanejadoUFC = typeof snap.totalPlanejadoUFC === 'number' ? snap.totalPlanejadoUFC : 3;
    notasN1 = JSON.parse(JSON.stringify(snap.notasN1 || []));
    notasN2 = JSON.parse(JSON.stringify(snap.notasN2 || []));
    n1ModoMediaDireta = Boolean(snap.n1ModoMediaDireta);
    n2ModoMediaDireta = Boolean(snap.n2ModoMediaDireta);
    totalPlanejadoN2 = typeof snap.totalPlanejadoN2 === 'number' ? snap.totalPlanejadoN2 : 2;
    pontosExtrasUFC = typeof snap.pontosExtrasUFC === 'number' ? snap.pontosExtrasUFC : 0.0;
    pontosExtrasN1 = typeof snap.pontosExtrasN1 === 'number' ? snap.pontosExtrasN1 : 0.0;
    pontosExtrasN2 = typeof snap.pontosExtrasN2 === 'number' ? snap.pontosExtrasN2 : 0.0;
    notaAVF = typeof snap.notaAVF === 'number' ? snap.notaAVF : null;

    if (lblValorQtdUFC) lblValorQtdUFC.textContent = totalPlanejadoUFC;
    if (lblValorQtd) lblValorQtd.textContent = totalPlanejadoN2;
    atualizarBadgePontosExtras();
    atualizarBannerInst();
    atualizarTudo();
    atualizarBotoesUndoRedo();
    salvarUndoSession();
  }

  function desfazer() {
    if (undoStack.length === 0) return;
    redoStack.push(capturarSnapshot());
    if (redoStack.length > MAX_UNDO_STEPS) {
      redoStack.shift();
    }
    const prev = undoStack.pop();
    restaurarSnapshot(prev);
  }

  function refazer() {
    if (redoStack.length === 0) return;
    undoStack.push(capturarSnapshot());
    if (undoStack.length > MAX_UNDO_STEPS) {
      undoStack.shift();
    }
    const next = redoStack.pop();
    restaurarSnapshot(next);
  }

  // Elementos DOM Principais
  const secaoUFC = document.getElementById('secaoUFC');
  const secaoIFCE = document.getElementById('secaoIFCE');
  const containerUFC = document.getElementById('containerUFC');
  const badgeMediaUFC = document.getElementById('badgeMediaUFC');
  const lblValorQtdUFC = document.getElementById('lblValorQtdUFC');

  const imgLogoInst = document.getElementById('imgLogoInst');
  const imgModalUFC = document.getElementById('imgModalUFC');
  const imgModalIFCE = document.getElementById('imgModalIFCE');
  const lblFormulaTexto = document.getElementById('lblFormulaTexto');
  const containerN1 = document.getElementById('containerN1');
  const containerN2 = document.getElementById('containerN2');
  const badgeMediaN1 = document.getElementById('badgeMediaN1');
  const badgeMediaN2 = document.getElementById('badgeMediaN2');
  const lblValorQtd = document.getElementById('lblValorQtd');

  const lblStatusResultado = document.getElementById('lblStatusResultado');
  const lblDestaqueResultado = document.getElementById('lblDestaqueResultado');
  const lblDescricaoResultado = document.getElementById('lblDescricaoResultado');

  // Modais e Inputs
  const modalNota = document.getElementById('modalNota');
  const modalNotaTitulo = document.getElementById('modalNotaTitulo');
  const inputNota = document.getElementById('inputNota');
  const lblPreviewNota = document.getElementById('lblPreviewNota');
  const rowPesoModal = document.getElementById('rowPesoModal');
  const inputPesoModal = document.getElementById('inputPesoModal');

  const modalTipoN1 = document.getElementById('modalTipoN1');
  const modalEditarPeso = document.getElementById('modalEditarPeso');
  const lblEditarPesoTitulo = document.getElementById('lblEditarPesoTitulo');
  const inputNovoPeso = document.getElementById('inputNovoPeso');

  const modalInst = document.getElementById('modalInst');
  const rbUFC = document.getElementById('rbUFC');
  const rbIFCE = document.getElementById('rbIFCE');

  // ==========================================
  // UTILITÁRIOS DE SEGURANÇA E FORMATAÇÃO
  // ==========================================
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatarDataHora(date) {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const a = date.getFullYear();
    const h = date.getHours().toString().padStart(2, '0');
    const min = date.getMinutes().toString().padStart(2, '0');
    return `${d}/${m}/${a} às ${h}:${min}`;
  }

  // ==========================================
  // SISTEMA DE CAIXA DE MENSAGEM RETRÔ WINDOWS 2000
  // ==========================================
  let msgCallbackOkAtual = null;
  let msgCallbackSimAtual = null;
  let msgCallbackNaoAtual = null;

  function obterIconeMensagem(tipo) {
    if (tipo === 'sucesso') return pixelIcon('floppy', 26);
    if (tipo === 'aviso') return pixelIcon('warning', 26);
    if (tipo === 'erro') return pixelIcon('error', 26);
    if (tipo === 'pergunta') return pixelIcon('question', 26);
    return pixelIcon('info', 26);
  }

  function exibirMensagem(texto, tipo = 'info', titulo = 'Qnota', callbackOk = null) {
    msgCallbackOkAtual = callbackOk;
    msgCallbackSimAtual = null;
    msgCallbackNaoAtual = null;

    const lblTitulo = document.getElementById('lblMsgTitulo');
    const elIcone = document.getElementById('msgIcone');
    const elTexto = document.getElementById('msgTexto');
    const elBotoes = document.getElementById('msgBotoesContainer');
    const modal = document.getElementById('modalMensagem');

    if (lblTitulo) lblTitulo.textContent = titulo;
    if (elTexto) {
      elTexto.innerHTML = (tipo === 'guia' || texto.indexOf('<svg') !== -1)
        ? texto
        : texto.replace(/\n/g, '<br>');
    }
    if (elIcone) {
      if (tipo === 'guia') {
        elIcone.style.display = 'none';
        elIcone.innerHTML = '';
      } else {
        elIcone.style.display = 'block';
        elIcone.innerHTML = obterIconeMensagem(tipo);
      }
    }

    if (elBotoes) {
      elBotoes.innerHTML = `
        <button type="button" id="btnMsgOk" class="win2000-btn btn-touch" style="min-width: 85px; font-weight: bold;" onclick="acaoMsgOk()">
          OK
        </button>
      `;
    }

    if (modal) modal.classList.remove('hidden');
    setTimeout(() => {
      const btnOk = document.getElementById('btnMsgOk');
      if (btnOk) btnOk.focus();
    }, 50);
  }

  function exibirConfirmacao(texto, titulo = 'Confirmar - Qnota', callbackSim = null, callbackNao = null, textoSim = 'Sim', textoNao = 'Não') {
    msgCallbackOkAtual = null;
    msgCallbackSimAtual = callbackSim;
    msgCallbackNaoAtual = callbackNao;

    const lblTitulo = document.getElementById('lblMsgTitulo');
    const elIcone = document.getElementById('msgIcone');
    const elTexto = document.getElementById('msgTexto');
    const elBotoes = document.getElementById('msgBotoesContainer');
    const modal = document.getElementById('modalMensagem');

    if (lblTitulo) lblTitulo.textContent = titulo;
    if (elTexto) {
      elTexto.innerHTML = texto.replace(/\n/g, '<br>');
    }
    if (elIcone) {
      elIcone.style.display = 'block';
      elIcone.innerHTML = pixelIcon('question', 26);
    }

    if (elBotoes) {
      elBotoes.innerHTML = `
        <button type="button" id="btnMsgSim" class="win2000-btn btn-touch" style="min-width: 85px; font-weight: bold;" onclick="acaoMsgSim()">
          ${escapeHtml(textoSim)}
        </button>
        <button type="button" id="btnMsgNao" class="win2000-btn btn-touch" style="min-width: 85px;" onclick="acaoMsgNao()">
          ${escapeHtml(textoNao)}
        </button>
      `;
    }

    if (modal) modal.classList.remove('hidden');
    setTimeout(() => {
      const btnSim = document.getElementById('btnMsgSim');
      if (btnSim) btnSim.focus();
    }, 50);
  }

  function fecharModalMensagem() {
    const modal = document.getElementById('modalMensagem');
    if (modal) modal.classList.add('hidden');
    msgCallbackOkAtual = null;
    msgCallbackSimAtual = null;
    msgCallbackNaoAtual = null;
  }

  function acaoMsgOk() {
    const cb = msgCallbackOkAtual;
    fecharModalMensagem();
    if (typeof cb === 'function') cb();
  }

  function acaoMsgSim() {
    const cb = msgCallbackSimAtual;
    fecharModalMensagem();
    if (typeof cb === 'function') cb();
  }

  function acaoMsgNao() {
    const cb = msgCallbackNaoAtual;
    fecharModalMensagem();
    if (typeof cb === 'function') cb();
  }

  // ==========================================
  // GERENCIAMENTO DE MATÉRIA EM EDIÇÃO E HISTÓRICO
  // ==========================================
  function atualizarBarraMateriaAtiva() {
    const barra = document.getElementById('barraMateriaAtiva');
    const lblNome = document.getElementById('lblNomeMateriaAtiva');
    const btnMenu = document.getElementById('btnSalvarMateriaMenu');

    if (materiaAtivaId && materiaAtivaNome) {
      if (barra) barra.classList.remove('hidden');
      if (lblNome) lblNome.textContent = materiaAtivaNome;
      if (btnMenu) btnMenu.innerHTML = `${pixelIcon('floppy', 13)} <span>Atualizar Matéria</span>`;
    } else {
      if (barra) barra.classList.add('hidden');
      if (btnMenu) btnMenu.innerHTML = `${pixelIcon('floppy', 13)} <span>Salvar Matéria</span>`;
    }
  }

  function desvincularMateriaAtiva() {
    const nomeAntigo = materiaAtivaNome;
    limparTudo(true);
    exibirMensagem(
      `Você iniciou uma nova matéria.<br><br>` +
      `As notas anteriores de <strong>"${escapeHtml(nomeAntigo)}"</strong> foram zeradas na tela principal ` +
      `(a matéria salva no Histórico permanece intacta).`,
      'info',
      'Nova Matéria'
    );
  }

  function autoAtualizarMateriaAtiva(mediaCalculada, statusTexto, statusCor) {
    if (!materiaAtivaId) return;
    try {
      const historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
      const idx = historico.findIndex((m) => m.id === materiaAtivaId);
      if (idx !== -1) {
        // Se a matéria no histórico pertence a outra instituição, NUNCA altera seu cadastro!
        if (historico[idx].instituicao && historico[idx].instituicao !== instituicao) {
          return;
        }
        historico[idx].notasUFC = JSON.parse(JSON.stringify(notasUFC));
        historico[idx].totalPlanejadoUFC = totalPlanejadoUFC;
        historico[idx].notasN1 = JSON.parse(JSON.stringify(notasN1));
        historico[idx].notasN2 = JSON.parse(JSON.stringify(notasN2));
        historico[idx].n1ModoMediaDireta = n1ModoMediaDireta;
        historico[idx].n2ModoMediaDireta = n2ModoMediaDireta;
        historico[idx].totalPlanejadoN2 = totalPlanejadoN2;
        historico[idx].pontosExtrasUFC = pontosExtrasUFC;
        historico[idx].pontosExtrasN1 = pontosExtrasN1;
        historico[idx].pontosExtrasN2 = pontosExtrasN2;
        historico[idx].notaAVF = notaAVF;
        historico[idx].mediaCalculada = mediaCalculada;
        historico[idx].statusTexto = statusTexto;
        historico[idx].statusCor = statusCor;
        historico[idx].dataHora = formatarDataHora(new Date());
        localStorage.setItem(STORAGE_KEY_HISTORICO, JSON.stringify(historico));
      }
    } catch (e) {
      console.error('Erro na auto-atualização da matéria:', e);
    }
  }

  // ==========================================
  // CONTROLE DE PONTOS EXTRAS NA MÉDIA
  // ==========================================
  function alterarPontosExtras(alvo, delta) {
    const atual = alvo === 'N1' ? pontosExtrasN1 : (alvo === 'N2' ? pontosExtrasN2 : pontosExtrasUFC);
    let novo = Math.round((atual + delta) * 100) / 100;
    if (novo < 0) novo = 0.0;
    if (novo > 5.0) novo = 5.0;
    if (novo === atual) return;

    registrarPontoUndo();
    if (alvo === 'N1') {
      pontosExtrasN1 = novo;
    } else if (alvo === 'N2') {
      pontosExtrasN2 = novo;
    } else {
      pontosExtrasUFC = novo;
    }
    atualizarBadgePontosExtras();
    atualizarTudo();
  }

  function atualizarBadgePontosExtras() {
    const elUFC = document.getElementById('lblPontosExtrasUFC');
    if (elUFC) elUFC.textContent = (pontosExtrasUFC > 0 ? '+' : '') + formatarBonus(pontosExtrasUFC);

    const elN1 = document.getElementById('lblPontosExtrasN1');
    if (elN1) elN1.textContent = (pontosExtrasN1 > 0 ? '+' : '') + formatarBonus(pontosExtrasN1);

    const elN2 = document.getElementById('lblPontosExtrasN2');
    if (elN2) elN2.textContent = (pontosExtrasN2 > 0 ? '+' : '') + formatarBonus(pontosExtrasN2);
  }

  function atualizarPreviewBonus(val) {
    let b = parseFloat(String(val).replace(',', '.'));
    if (isNaN(b) || b < 0) b = 0.0;
    if (b > 5.0) b = 5.0;
    bonusParsedAtual = Math.round(b * 100) / 100;
    const lbl = document.getElementById('lblPreviewBonus');
    if (lbl) {
      lbl.textContent = `Bônus a ser somado: +${formatarBonus(bonusParsedAtual)}`;
    }
  }

  function definirBonusRapido(valor) {
    const input = document.getElementById('inputPontosExtras');
    if (input) {
      input.value = valor > 0 ? formatarBonus(valor) : '0';
    }
    atualizarPreviewBonus(valor);
    confirmarPontosExtras();
  }

  function abrirModalPontosExtras(alvo) {
    alvoBonusModal = alvo || (instituicao === 'IFCE' ? 'N1' : 'UFC');
    const valAtual = alvoBonusModal === 'N1'
      ? pontosExtrasN1
      : (alvoBonusModal === 'N2' ? pontosExtrasN2 : pontosExtrasUFC);

    const lblTitulo = document.getElementById('lblTituloModalBonus');
    const lblSubtitulo = document.getElementById('lblSubtituloModalBonus');
    const lblDesc = document.getElementById('lblDescricaoModalBonus');
    if (lblTitulo) {
      lblTitulo.textContent = alvoBonusModal === 'N1'
        ? 'Pontos Extras na Etapa N1 - Qnota'
        : (alvoBonusModal === 'N2' ? 'Pontos Extras na Etapa N2 - Qnota' : 'Pontos Extras na Disciplina - Qnota');
    }
    if (lblSubtitulo) {
      lblSubtitulo.textContent = alvoBonusModal === 'N1'
        ? 'Pontos Extras na Etapa N1:'
        : (alvoBonusModal === 'N2' ? 'Pontos Extras na Etapa N2:' : 'Pontos Extras na Disciplina:');
    }
    if (lblDesc) {
      lblDesc.textContent = alvoBonusModal === 'N1'
        ? 'Digite os pontos a serem somados diretamente na nota da Etapa N1 (ex: 0,25, 0,5 ou 1,0):'
        : (alvoBonusModal === 'N2'
          ? 'Digite os pontos a serem somados diretamente na nota da Etapa N2 (ex: 0,25, 0,5 ou 1,0):'
          : 'Digite os pontos a serem somados diretamente na Média Parcial da UFC:');
    }

    const input = document.getElementById('inputPontosExtras');
    if (input) {
      input.value = valAtual > 0 ? formatarBonus(valAtual) : '';
    }
    atualizarPreviewBonus(valAtual);
    const modal = document.getElementById('modalPontosExtras');
    if (modal) modal.classList.remove('hidden');
    setTimeout(() => {
      if (input) {
        input.focus();
        input.select();
      }
    }, 60);
  }

  function fecharModalPontosExtras() {
    const modal = document.getElementById('modalPontosExtras');
    if (modal) modal.classList.add('hidden');
    const input = document.getElementById('inputPontosExtras');
    if (input) input.blur();
  }

  let salvandoBonusEmAndamento = false;
  function confirmarPontosExtras() {
    if (salvandoBonusEmAndamento) return;
    const modal = document.getElementById('modalPontosExtras');
    if (modal && modal.classList.contains('hidden')) return;

    salvandoBonusEmAndamento = true;
    setTimeout(() => { salvandoBonusEmAndamento = false; }, 350);

    const input = document.getElementById('inputPontosExtras');
    if (input) input.blur();
    let val = bonusParsedAtual;
    if (input && input.value.trim()) {
      const raw = parseFloat(input.value.trim().replace(',', '.'));
      if (!isNaN(raw)) val = raw;
    }
    if (isNaN(val) || val < 0) val = 0.0;
    if (val > 5.0) val = 5.0;
    const rounded = Math.round(val * 100) / 100;

    const atual = alvoBonusModal === 'N1' ? pontosExtrasN1 : (alvoBonusModal === 'N2' ? pontosExtrasN2 : pontosExtrasUFC);
    if (rounded !== atual) {
      registrarPontoUndo();
      if (alvoBonusModal === 'N1') {
        pontosExtrasN1 = rounded;
      } else if (alvoBonusModal === 'N2') {
        pontosExtrasN2 = rounded;
      } else {
        pontosExtrasUFC = rounded;
      }
      atualizarBadgePontosExtras();
      atualizarTudo();
    }

    fecharModalPontosExtras();
  }

  // ==========================================
  // SALVAMENTO AUTOMÁTICO DE ESTADO
  // ==========================================
  function salvarEstadoAtual() {
    try {
      const estado = {
        instituicao: instituicao,
        notasUFC: notasUFC,
        totalPlanejadoUFC: totalPlanejadoUFC,
        notasN1: notasN1,
        notasN2: notasN2,
        n1ModoMediaDireta: n1ModoMediaDireta,
        n2ModoMediaDireta: n2ModoMediaDireta,
        totalPlanejadoN2: totalPlanejadoN2,
        pontosExtrasUFC: pontosExtrasUFC,
        pontosExtrasN1: pontosExtrasN1,
        pontosExtrasN2: pontosExtrasN2,
        notaAVF: notaAVF,
        materiaAtivaId: materiaAtivaId,
        materiaAtivaNome: materiaAtivaNome,
        ultimaModificacao: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEY_ESTADO, JSON.stringify(estado));
    } catch (e) {
      console.error('Erro ao salvar no localStorage:', e);
    }
  }

  function carregarEstadoSalvo() {
    try {
      const prefInst = localStorage.getItem(STORAGE_KEY_PREF_INST);
      if (prefInst === 'UFC' || prefInst === 'IFCE') {
        instituicao = prefInst;
      }

      const salvo = localStorage.getItem(STORAGE_KEY_ESTADO);
      if (salvo) {
        const estado = JSON.parse(salvo);
        if (estado.instituicao && !prefInst) instituicao = estado.instituicao;
        if (Array.isArray(estado.notasUFC)) notasUFC = estado.notasUFC;
        if (typeof estado.totalPlanejadoUFC === 'number') totalPlanejadoUFC = estado.totalPlanejadoUFC;
        if (Array.isArray(estado.notasN1)) notasN1 = estado.notasN1;
        if (Array.isArray(estado.notasN2)) notasN2 = estado.notasN2;
        if (typeof estado.n1ModoMediaDireta === 'boolean') n1ModoMediaDireta = estado.n1ModoMediaDireta;
        if (typeof estado.n2ModoMediaDireta === 'boolean') n2ModoMediaDireta = estado.n2ModoMediaDireta;
        if (typeof estado.totalPlanejadoN2 === 'number') totalPlanejadoN2 = estado.totalPlanejadoN2;
        if (typeof estado.pontosExtrasUFC === 'number') pontosExtrasUFC = estado.pontosExtrasUFC;
        else if (typeof estado.pontosExtras === 'number' && instituicao === 'UFC') pontosExtrasUFC = estado.pontosExtras;
        if (typeof estado.pontosExtrasN1 === 'number') pontosExtrasN1 = estado.pontosExtrasN1;
        if (typeof estado.pontosExtrasN2 === 'number') pontosExtrasN2 = estado.pontosExtrasN2;
        if (typeof estado.notaAVF === 'number') notaAVF = estado.notaAVF;
        if (estado.materiaAtivaId) {
          materiaAtivaId = estado.materiaAtivaId;
          materiaAtivaNome = estado.materiaAtivaNome || '';
        }

        if (lblValorQtdUFC) lblValorQtdUFC.textContent = totalPlanejadoUFC;
        if (lblValorQtd) lblValorQtd.textContent = totalPlanejadoN2;
        atualizarBadgePontosExtras();
        atualizarBarraMateriaAtiva();
      }
    } catch (e) {
      console.error('Erro ao carregar do localStorage:', e);
    }
  }

  // ==========================================
  // CÁLCULO CENTRALIZADO PARA ESTADO ATUAL
  // ==========================================
  function obterResumoAtual() {
    if (instituicao === 'UFC') {
      return calcularResumoUFC(notasUFC, totalPlanejadoUFC, pontosExtrasUFC);
    }
    return calcularResumoIFCE({
      notasN1: notasN1,
      notasN2: notasN2,
      n1ModoMediaDireta: n1ModoMediaDireta,
      n2ModoMediaDireta: n2ModoMediaDireta,
      totalPlanejadoN2: totalPlanejadoN2,
      pontosExtrasN1: pontosExtrasN1,
      pontosExtrasN2: pontosExtrasN2
    });
  }

  // ==========================================
  // CONTROLE DE SALVAR / ATUALIZAR MATÉRIA
  // ==========================================
  function abrirModalSalvarMateria() {
    const temNotasUFC = (instituicao === 'UFC' && notasUFC.length > 0);
    const temNotasIFCE = (instituicao === 'IFCE' && (notasN1.length > 0 || notasN2.length > 0));

    if (!temNotasUFC && !temNotasIFCE) {
      exibirMensagem('Adicione pelo menos uma avaliação antes de salvar a matéria.', 'aviso', 'Salvar Matéria - Qnota');
      return;
    }

    const inputNome = document.getElementById('inputNomeMateria');
    if (inputNome) {
      inputNome.value = materiaAtivaNome || '';
    }

    const resumoCalc = obterResumoAtual();
    const resumo = document.getElementById('resumoSalvarMateria');
    if (resumo) {
      let textoResumo = `<strong>Instituição:</strong> ${escapeHtml(instituicao)}<br>`;
      if (instituicao === 'UFC') {
        textoResumo += `<strong>Avaliações cadastradas:</strong> ${notasUFC.length} (de ${totalPlanejadoUFC} previstas)<br>`;
        textoResumo += `<strong>Média Parcial atual:</strong> ${escapeHtml(resumoCalc.mediaCardStr)}`;
        if (pontosExtrasUFC > 0) {
          textoResumo += `<br><strong>Bônus na média:</strong> +${formatarBonus(pontosExtrasUFC)} pontos`;
        }
      } else {
        const strN1 = n1ModoMediaDireta
          ? `Média Informada (${notasN1.length > 0 ? formatarNotaBR(typeof notasN1[0] === 'object' ? notasN1[0].nota : Number(notasN1[0])) : '--'})`
          : `${notasN1.length} avaliação(ões)`;
        const strN2 = n2ModoMediaDireta
          ? `Média Informada (${notasN2.length > 0 ? formatarNotaBR(typeof notasN2[0] === 'object' ? notasN2[0].nota : Number(notasN2[0])) : '--'})`
          : `${notasN2.length} (de ${totalPlanejadoN2} previstas)`;

        textoResumo += `<strong>N1:</strong> ${strN1} | <strong>N2:</strong> ${strN2}<br>`;
        textoResumo += `<strong>Média N1:</strong> ${resumoCalc.mediaN1Final > 0 ? formatarNotaBR(resumoCalc.mediaN1Final) : '--'}`;
        if (pontosExtrasN1 > 0) {
          textoResumo += ` <em>(+${formatarBonus(pontosExtrasN1)} bônus N1)</em>`;
        }
        if (pontosExtrasN2 > 0) {
          textoResumo += `<br><strong>Bônus N2:</strong> +${formatarBonus(pontosExtrasN2)} pontos`;
        }
      }
      if (materiaAtivaId) {
        textoResumo += `<br><span style="color:#0a246a; font-weight:bold; display:inline-flex; align-items:center; gap:4px; margin-top:3px;">${pixelIcon('pencil', 12)} Esta ação atualizará a matéria salva "${escapeHtml(materiaAtivaNome)}".</span>`;
      }
      resumo.innerHTML = textoResumo;
    }

    const modal = document.getElementById('modalSalvarMateria');
    if (modal) modal.classList.remove('hidden');
    setTimeout(() => {
      if (inputNome) {
        inputNome.focus();
        if (materiaAtivaNome) inputNome.select();
      }
    }, 60);
  }

  function fecharModalSalvarMateria() {
    const modal = document.getElementById('modalSalvarMateria');
    if (modal) modal.classList.add('hidden');
    const inputNome = document.getElementById('inputNomeMateria');
    if (inputNome) inputNome.blur();
  }

  let salvandoMateriaEmAndamento = false;
  function confirmarSalvarMateria() {
    if (salvandoMateriaEmAndamento) return;
    const modal = document.getElementById('modalSalvarMateria');
    if (modal && modal.classList.contains('hidden')) return;

    salvandoMateriaEmAndamento = true;
    setTimeout(() => { salvandoMateriaEmAndamento = false; }, 350);

    const inputNome = document.getElementById('inputNomeMateria');
    if (inputNome) inputNome.blur();
    const nome = inputNome ? inputNome.value.trim() : '';
    if (!nome) {
      salvandoMateriaEmAndamento = false;
      exibirMensagem('Por favor, digite o nome da matéria/disciplina (ex: Cálculo 1).', 'aviso', 'Salvar Matéria - Qnota', () => {
        if (inputNome) inputNome.focus();
      });
      return;
    }

    let historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    const nomeLower = nome.toLowerCase();

    // BLOQUEIO ESTRITO DE DUPLICIDADE:
    const duplicado = historico.find((m) => {
      if (materiaAtivaId && m.id === materiaAtivaId) return false;
      return m.nomeMateria && m.nomeMateria.trim().toLowerCase() === nomeLower;
    });

    if (duplicado) {
      salvandoMateriaEmAndamento = false;
      exibirMensagem(
        `Já existe uma matéria salva com o nome <strong>"${escapeHtml(duplicado.nomeMateria)}"</strong> no Histórico.<br><br>` +
        `Para evitar duplicidades, o Qnota não permite salvar matérias com o mesmo nome. ` +
        `Por favor, escolha outro nome ou abra a matéria existente no Histórico para editá-la.`,
        'aviso',
        'Nome Duplicado'
      );
      return;
    }

    const resumoCalc = obterResumoAtual();
    const idSalvamento = materiaAtivaId || (Date.now() + Math.random());
    const registroMateria = {
      id: idSalvamento,
      nomeMateria: nome,
      dataHora: formatarDataHora(new Date()),
      instituicao: instituicao,
      notasUFC: JSON.parse(JSON.stringify(notasUFC)),
      totalPlanejadoUFC: totalPlanejadoUFC,
      notasN1: JSON.parse(JSON.stringify(notasN1)),
      notasN2: JSON.parse(JSON.stringify(notasN2)),
      n1ModoMediaDireta: n1ModoMediaDireta,
      n2ModoMediaDireta: n2ModoMediaDireta,
      totalPlanejadoN2: totalPlanejadoN2,
      pontosExtrasUFC: pontosExtrasUFC,
      pontosExtrasN1: pontosExtrasN1,
      pontosExtrasN2: pontosExtrasN2,
      notaAVF: notaAVF,
      mediaCalculada: resumoCalc.mediaCardStr,
      statusTexto: resumoCalc.statusTexto,
      statusCor: resumoCalc.statusCor
    };

    if (materiaAtivaId) {
      const idx = historico.findIndex((m) => m.id === materiaAtivaId);
      if (idx !== -1) {
        historico[idx] = registroMateria;
      } else {
        historico.unshift(registroMateria);
      }
    } else {
      historico.unshift(registroMateria);
      if (historico.length > 60) historico = historico.slice(0, 60);
    }

    localStorage.setItem(STORAGE_KEY_HISTORICO, JSON.stringify(historico));

    materiaAtivaId = idSalvamento;
    materiaAtivaNome = nome;
    fecharModalSalvarMateria();

    exibirConfirmacao(
      `Matéria <strong>"${escapeHtml(nome)}"</strong> salva com sucesso no Histórico!<br><br>` +
      `Deseja continuar editando esta matéria na tela principal?`,
      'Salvar Matéria - Qnota',
      () => {
        atualizarBarraMateriaAtiva();
        salvarEstadoAtual();
      },
      () => {
        limparTudo(true);
      },
      'Sim, continuar',
      'Não, limpar tela'
    );
  }

  // ==========================================
  // CONTROLE DO HISTÓRICO COM VISUALIZAÇÃO EM CARDS
  // ==========================================
  function abrirModalHistorico() {
    let historico = [];
    try {
      historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    } catch (e) {
      historico = [];
    }

    if (!historico || historico.length === 0) {
      exibirMensagem(
        `Nenhuma matéria salva no Histórico ainda.<br><br>Adicione avaliações e clique em <strong>${pixelIcon('floppy', 12)} Salvar Matéria</strong> para guardar seus cálculos.`,
        'info',
        'Histórico Vazio'
      );
      return;
    }

    renderizarHistorico();
    const m = document.getElementById('modalHistorico');
    if (m) m.classList.remove('hidden');
  }

  function fecharModalHistorico() {
    const m = document.getElementById('modalHistorico');
    if (m) m.classList.add('hidden');
  }

  function limparHistorico() {
    const historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    if (!historico || historico.length === 0) {
      exibirMensagem('Não há matérias salvas no histórico para apagar.', 'info', 'Histórico Vazio');
      return;
    }

    exibirConfirmacao(
      'Tem certeza de que deseja apagar todas as matérias salvas no histórico?<br><span style="color:#b00000; font-size:11px;">Esta ação não poderá ser desfeita.</span>',
      'Apagar Histórico - Qnota',
      () => {
        localStorage.removeItem(STORAGE_KEY_HISTORICO);
        materiaAtivaId = null;
        materiaAtivaNome = '';
        atualizarBarraMateriaAtiva();
        fecharModalHistorico();
        exibirMensagem('Todas as matérias foram removidas do Histórico com sucesso.', 'info', 'Histórico Limpo');
      }
    );
  }

  function carregarMateria(index) {
    const historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    const item = historico[index];
    if (!item) return;

    limparPilhaUndoRedo();
    materiaAtivaId = item.id || (Date.now() + Math.random());
    item.id = materiaAtivaId;
    localStorage.setItem(STORAGE_KEY_HISTORICO, JSON.stringify(historico));

    materiaAtivaNome = item.nomeMateria;
    instituicao = item.instituicao || 'UFC';
    notasUFC = JSON.parse(JSON.stringify(item.notasUFC || []));
    totalPlanejadoUFC = item.totalPlanejadoUFC || 3;
    notasN1 = JSON.parse(JSON.stringify(item.notasN1 || []));
    notasN2 = JSON.parse(JSON.stringify(item.notasN2 || []));
    n1ModoMediaDireta = Boolean(item.n1ModoMediaDireta);
    n2ModoMediaDireta = Boolean(item.n2ModoMediaDireta);
    totalPlanejadoN2 = item.totalPlanejadoN2 || 2;
    pontosExtrasUFC = typeof item.pontosExtrasUFC === 'number'
      ? item.pontosExtrasUFC
      : (typeof item.pontosExtras === 'number' && item.instituicao === 'UFC' ? item.pontosExtras : 0.0);
    pontosExtrasN1 = typeof item.pontosExtrasN1 === 'number'
      ? item.pontosExtrasN1
      : (typeof item.pontosExtras === 'number' && item.instituicao === 'IFCE' ? item.pontosExtras : 0.0);
    pontosExtrasN2 = typeof item.pontosExtrasN2 === 'number' ? item.pontosExtrasN2 : 0.0;
    notaAVF = typeof item.notaAVF === 'number' ? item.notaAVF : null;

    if (lblValorQtdUFC) lblValorQtdUFC.textContent = totalPlanejadoUFC;
    if (lblValorQtd) lblValorQtd.textContent = totalPlanejadoN2;
    atualizarBadgePontosExtras();

    atualizarBannerInst();
    atualizarBarraMateriaAtiva();
    atualizarTudo();
    fecharModalHistorico();
    exibirMensagem(
      `Matéria <strong>"${escapeHtml(item.nomeMateria)}"</strong> carregada no programa com sucesso!<br><br>` +
      `<span style="font-size:11px; color:#555555;">Qualquer nota alterada será atualizada automaticamente nesta matéria.</span>`,
      'sucesso',
      'Matéria Carregada - Qnota'
    );
  }

  function excluirMateria(index) {
    const historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    const item = historico[index];
    if (!item) return;

    exibirConfirmacao(
      `Deseja realmente excluir a matéria <strong>"${escapeHtml(item.nomeMateria)}"</strong> do histórico?`,
      'Excluir Matéria - Qnota',
      () => {
        const histAtual = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
        if (materiaAtivaId && histAtual[index] && histAtual[index].id === materiaAtivaId) {
          materiaAtivaId = null;
          materiaAtivaNome = '';
          atualizarBarraMateriaAtiva();
        }
        histAtual.splice(index, 1);
        localStorage.setItem(STORAGE_KEY_HISTORICO, JSON.stringify(histAtual));
        if (histAtual.length === 0) {
          fecharModalHistorico();
          exibirMensagem('A matéria foi excluída. O histórico agora está vazio.', 'info', 'Histórico Vazio');
        } else {
          renderizarHistorico();
        }
      }
    );
  }

  function renderizarHistorico() {
    const container = document.getElementById('listaHistorico');
    if (!container) return;
    container.innerHTML = '';

    let historico = [];
    try {
      historico = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORICO) || '[]');
    } catch (e) {
      historico = [];
    }

    if (historico.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; color: #888888; font-style: italic; padding: 32px 12px; font-size: 11px;">
          (Nenhuma matéria salva ainda.)<br><br>
          Para arquivar um cálculo com nome, clique no botão <strong>"${pixelIcon('floppy', 12)} Salvar Matéria"</strong> no menu superior.
        </div>
      `;
      return;
    }

    historico.forEach((item, index) => {
      const card = document.createElement('div');
      const estaEditando = (materiaAtivaId && item.id === materiaAtivaId);
      const bordaCard = estaEditando
        ? 'border: 2px solid #0a246a; background: #fffef2;'
        : 'border: 1px solid #7f9db9; background: #ffffff;';
      card.style.cssText = `${bordaCard} padding: 10px; display: flex; flex-direction: column; gap: 6px; box-shadow: 1px 1px 3px rgba(0,0,0,0.1);`;

      const tagInst = item.instituicao === 'UFC'
        ? '<span style="background: #0a246a; color: #ffffff; padding: 1px 6px; font-size: 9.5px; font-weight: bold; border-radius: 2px;">UFC</span>'
        : '<span style="background: #006600; color: #ffffff; padding: 1px 6px; font-size: 9.5px; font-weight: bold; border-radius: 2px;">IFCE</span>';

      const tagEditando = estaEditando
        ? `<span style="background: #e6f4ea; border: 1px solid #34a853; color: #137333; padding: 1px 5px; font-size: 9.5px; font-weight: bold; border-radius: 2px; display: inline-flex; align-items: center; gap: 3px;">${pixelIcon('dot', 9)} Em Edição</span>`
        : '';

      let itemBonus = '';
      if (item.instituicao === 'UFC') {
        const bUFC = typeof item.pontosExtrasUFC === 'number'
          ? item.pontosExtrasUFC
          : (typeof item.pontosExtras === 'number' ? item.pontosExtras : 0);
        if (bUFC > 0) {
          itemBonus = `<span style="background: #fff8e1; border: 1px solid #ffd54f; color: #b46400; padding: 1px 5px; font-size: 9.5px; font-weight: bold; border-radius: 2px; display: inline-flex; align-items: center; gap: 3px;">+${formatarBonus(bUFC)} bônus</span>`;
        }
      } else {
        const bN1 = typeof item.pontosExtrasN1 === 'number'
          ? item.pontosExtrasN1
          : (typeof item.pontosExtras === 'number' ? item.pontosExtras : 0);
        const bN2 = typeof item.pontosExtrasN2 === 'number' ? item.pontosExtrasN2 : 0;
        const bonusList = [];
        if (bN1 > 0) bonusList.push(`+${formatarBonus(bN1)} N1`);
        if (bN2 > 0) bonusList.push(`+${formatarBonus(bN2)} N2`);
        if (bonusList.length > 0) {
          itemBonus = `<span style="background: #fff8e1; border: 1px solid #ffd54f; color: #b46400; padding: 1px 5px; font-size: 9.5px; font-weight: bold; border-radius: 2px; display: inline-flex; align-items: center; gap: 3px;">${bonusList.join(' • ')}</span>`;
        }
      }

      const formatarItemHistorico = (n, i) => {
        const peso = (typeof n === 'object' && n.peso) ? Number(n.peso) : 1;
        const itemB = (typeof n === 'object' && n.bonus) ? Number(n.bonus) : 0;
        const somenteB = Boolean(typeof n === 'object' && n.somenteBonus);
        const pesoStr = peso > 1 ? ` <span style="color:#0a246a; font-weight:bold;">[p:${peso}]</span>` : '';
        if (somenteB) {
          return `P${i + 1}: <em style="color:#8a4f00;">Somente ponto (+${formatarBonus(itemB)})</em>${pesoStr}`;
        }
        const notaEfetiva = calcularNotaEfetivaItem(n);
        const bStr = itemB > 0 ? ` <span style="color:#8a4f00;">(+${formatarBonus(itemB)})</span>` : '';
        return `P${i + 1}: <strong>${formatarNotaBR(notaEfetiva)}</strong>${bStr}${pesoStr}`;
      };

      let notasHtml = '';
      if (item.instituicao === 'UFC') {
        const notasList = (item.notasUFC || []).map(formatarItemHistorico).join(' &nbsp;•&nbsp; ');

        notasHtml = `
          <div style="font-size: 11px; color: #333333; line-height: 1.4; background: #faf9f5; padding: 4px 6px; border: 1px solid #e8e6df;">
            ${notasList || '<em>Nenhuma nota adicionada</em>'}
          </div>
          <div style="font-size: 10px; color: #666666; margin-top: 2px;">
            Total de avaliações previstas: <strong>${Number(item.totalPlanejadoUFC) || 3}</strong>
          </div>
        `;
      } else {
        let n1Str = '';
        if (item.n1ModoMediaDireta && item.notasN1 && item.notasN1.length > 0) {
          const val = typeof item.notasN1[0] === 'object' ? item.notasN1[0].nota : Number(item.notasN1[0]);
          n1Str = `Média direta: <strong>${formatarNotaBR(val)}</strong>`;
        } else {
          n1Str = (item.notasN1 || []).map(formatarItemHistorico).join(' • ') || 'Nenhuma nota';
        }

        let n2Str = '';
        if (item.n2ModoMediaDireta && item.notasN2 && item.notasN2.length > 0) {
          const val = typeof item.notasN2[0] === 'object' ? item.notasN2[0].nota : Number(item.notasN2[0]);
          n2Str = `Média direta: <strong>${formatarNotaBR(val)}</strong>`;
        } else {
          n2Str = (item.notasN2 || []).map(formatarItemHistorico).join(' • ') || 'Nenhuma nota';
        }

        const infoN2Planejadas = item.n2ModoMediaDireta
          ? ''
          : ` <em>(previstas na N2: ${Number(item.totalPlanejadoN2) || 2})</em>`;
        notasHtml = `
          <div style="font-size: 11px; color: #333333; line-height: 1.4; background: #faf9f5; padding: 4px 6px; border: 1px solid #e8e6df;">
            <div><strong>N1:</strong> ${n1Str}</div>
            <div style="margin-top: 3px;"><strong>N2:</strong> ${n2Str}${infoN2Planejadas}</div>
          </div>
        `;
      }

      const safeStatusCor = /^#[0-9a-fA-F]{3,6}$/.test(item.statusCor || '') ? item.statusCor : '#333333';

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #d4d0c8; padding-bottom: 4px; gap: 6px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <strong style="color: #0a246a; font-size: 13px;">${escapeHtml(item.nomeMateria)}</strong>
            ${tagInst}
            ${tagEditando}
            ${itemBonus}
          </div>
          <span style="color: #666666; font-size: 10px; font-family: monospace; display: inline-flex; align-items: center; gap: 4px;">${pixelIcon('calendar', 11)} ${escapeHtml(item.dataHora)}</span>
        </div>

        ${notasHtml}

        <div style="display: flex; justify-content: space-between; align-items: center; background: #f0f4f9; padding: 4px 8px; border: 1px solid #c8d7e6; margin-top: 2px; gap: 6px; flex-wrap: wrap;">
          <span style="font-size: 11.5px; font-weight: bold; color: #0a246a;">Média Parcial (MP): ${escapeHtml(item.mediaCalculada)}</span>
          <span style="font-size: 10px; font-weight: bold; color: ${safeStatusCor};">${escapeHtml(item.statusTexto)}</span>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px;">
          <button type="button" class="win2000-btn btn-touch" style="font-weight: bold; font-size: 11px; padding: 3px 10px;" onclick="carregarMateria(${index})">
            ${pixelIcon('pencil', 12)} <span>Editar</span>
          </button>
          <button type="button" class="win2000-btn btn-touch" style="color: #b00000; font-weight: bold; font-size: 11px; padding: 3px 10px;" onclick="excluirMateria(${index})">
            ${pixelIcon('trash', 12)} <span>Excluir</span>
          </button>
        </div>
      `;

      container.appendChild(card);
    });
  }

  // ==========================================
  // MENUS, AJUDA E INSTITUIÇÃO
  // ==========================================
  function fecharJanela() {
    exibirConfirmacao('Deseja reiniciar todas as notas e dados do Qnota?', 'Reiniciar - Qnota', () => {
      limparTudo();
    });
  }

  function mostrarAjuda() {
    exibirMensagem(
      `<div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">` +
      `${pixelIcon('info', 16)}<strong style="font-size: 12.5px; color: #0a246a;">Qnota - Guia Rápido</strong>` +
      `</div>` +
      `<div class="bevel-sunken" style="background: #ffffff; padding: 10px 12px; font-size: 11px; line-height: 1.55; color: #222222;">` +
      `<div style="margin-bottom: 8px;">` +
      `• <strong>UFC:</strong> Média Ponderada das avaliações (MP ≥ 7,0)<br>` +
      `• <strong>IFCE:</strong> Etapas N1 e N2 com MP = (2×N1 + 3×N2) / 5 ≥ 7,0` +
      `</div>` +
      `<strong>Como usar:</strong><br>` +
      `1. Toque no banner superior para alternar entre <strong>UFC</strong> e <strong>IFCE</strong>.<br>` +
      `2. Clique em <strong>+ Adicionar</strong> para lançar notas individuais (ou média direta na N1/N2 do IFCE).<br>` +
      `3. Use digitação rápida: digite <code>78</code> para <b>7,8</b> ou <code>025</code> para <b>0,25</b> nos bônus.<br>` +
      `4. Clique em <strong>p:1</strong> na nota para alterar o peso ou use <strong>Bônus</strong> para pontos extras.<br>` +
      `5. Salve suas matérias no botão <strong>Salvar Matéria</strong> para gerenciar no <strong>Histórico</strong>.` +
      `</div>`,
      'guia',
      'Ajuda - Qnota'
    );
  }

  function atualizarBannerInst() {
    if (instituicao === 'IFCE') {
      imgLogoInst.src = LOGO_IFCE;
      lblFormulaTexto.textContent = 'Instituto Federal do Ceará (IFCE) • MP = (2 × N1 + 3 × N2) / 5 ≥ 7,0';
      secaoIFCE.style.display = 'flex';
      secaoUFC.style.display = 'none';
    } else {
      imgLogoInst.src = LOGO_UFC;
      lblFormulaTexto.textContent = 'Universidade Federal do Ceará (UFC) • MP = Média Ponderada das Avaliações ≥ 7,0';
      secaoUFC.style.display = 'flex';
      secaoIFCE.style.display = 'none';
    }
    imgModalUFC.src = LOGO_UFC;
    imgModalIFCE.src = LOGO_IFCE;
  }

  function abrirModalInstituicao() {
    rbUFC.checked = (instituicao === 'UFC');
    rbIFCE.checked = (instituicao === 'IFCE');
    modalInst.classList.remove('hidden');
  }

  function fecharModalInst() {
    modalInst.classList.add('hidden');
  }

  function selecionarInst(novaInst) {
    if (instituicao !== novaInst) {
      registrarPontoUndo();
    }
    if (instituicao !== novaInst && materiaAtivaId) {
      materiaAtivaId = null;
      materiaAtivaNome = '';
      atualizarBarraMateriaAtiva();
    }
    instituicao = novaInst;
    try {
      localStorage.setItem(STORAGE_KEY_PREF_INST, instituicao);
    } catch (e) {}
    atualizarBannerInst();
    fecharModalInst();
    atualizarTudo();
  }

  function fecharModalSeClicarFora(event, modalId) {
    if (event.target.id === modalId) {
      if (modalId === 'modalMensagem') {
        fecharModalMensagem();
      } else {
        document.getElementById(modalId).classList.add('hidden');
      }
    }
  }

  // CONTROLES DE QUANTIDADE PREVISTA UFC
  function diminuirQtdUFC() {
    if (totalPlanejadoUFC > Math.max(1, notasUFC.length)) {
      registrarPontoUndo();
      totalPlanejadoUFC--;
      lblValorQtdUFC.textContent = totalPlanejadoUFC;
      atualizarTudo();
    }
  }

  function aumentarQtdUFC() {
    if (totalPlanejadoUFC < 15) {
      registrarPontoUndo();
      totalPlanejadoUFC++;
      lblValorQtdUFC.textContent = totalPlanejadoUFC;
      atualizarTudo();
    }
  }

  // CONTROLES DE QUANTIDADE PLANEJADA N2 (IFCE)
  function diminuirQtd() {
    if (totalPlanejadoN2 > Math.max(1, notasN2.length)) {
      registrarPontoUndo();
      totalPlanejadoN2--;
      lblValorQtd.textContent = totalPlanejadoN2;
      atualizarTudo();
    }
  }

  function aumentarQtd() {
    if (totalPlanejadoN2 < 15) {
      registrarPontoUndo();
      totalPlanejadoN2++;
      lblValorQtd.textContent = totalPlanejadoN2;
      atualizarTudo();
    }
  }

  // CONTROLE DE PESO NO MODAL PRINCIPAL
  function alterarPesoModal(delta) {
    let val = parseInt(inputPesoModal.value, 10) || 1;
    val += delta;
    if (val < 1) val = 1;
    if (val > 50) val = 50;
    inputPesoModal.value = val;
  }

  function validarPesoModal() {
    let val = parseInt(inputPesoModal.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 50) val = 50;
    inputPesoModal.value = val;
  }

  // CONTROLE DO MODAL DE ESCOLHA DA N1 (NOTA A NOTA OU MÉDIA)
  function abrirModalTipoN1() {
    const lblOpcaoInd = document.getElementById('lblModoIndividualTitulo');
    const lblOpcaoIndDesc = document.getElementById('lblModoIndividualDesc');
    const lblOpcaoMedTitulo = document.getElementById('lblModoMediaTitulo');

    if (notasN1.length > 0 && !n1ModoMediaDireta) {
      lblOpcaoInd.textContent = `Inserir mais uma avaliação (P${notasN1.length + 1})`;
      lblOpcaoIndDesc.textContent = 'Cadastrar mais uma nota individual na N1 para calcular a média ponderada.';
      lblOpcaoMedTitulo.textContent = 'Inserir média (substituir notas)';
    } else if (n1ModoMediaDireta) {
      lblOpcaoInd.textContent = 'Inserir avaliações (nota a nota)';
      lblOpcaoIndDesc.textContent = 'Substitui a média atual pelo cadastro de cada prova da N1 com pesos.';
      lblOpcaoMedTitulo.textContent = 'Inserir média (alterar valor)';
    } else {
      lblOpcaoInd.textContent = 'Inserir avaliações (nota a nota)';
      lblOpcaoIndDesc.textContent = 'Insira cada prova ou trabalho individualmente (quantas tiverem) e o Qnota calcula a média.';
      lblOpcaoMedTitulo.textContent = 'Inserir média';
    }

    modalTipoN1.classList.remove('hidden');
  }

  function fecharModalTipoN1() {
    modalTipoN1.classList.add('hidden');
  }

  function escolherModoN1(modo) {
    fecharModalTipoN1();
    if (modo === 'individual') {
      if (n1ModoMediaDireta) {
        notasN1 = [];
        n1ModoMediaDireta = false;
      }
      abrirModalNota('N1');
    } else if (modo === 'media') {
      abrirModalNota('N1_MEDIA');
    }
  }

  // CONTROLE DO MODAL DE ESCOLHA DA N2 (NOTA A NOTA OU MÉDIA)
  function abrirModalTipoN2() {
    const modal = document.getElementById('modalTipoN2');
    if (modal) modal.classList.remove('hidden');
  }

  function fecharModalTipoN2() {
    const modal = document.getElementById('modalTipoN2');
    if (modal) modal.classList.add('hidden');
  }

  function escolherModoN2(modo) {
    fecharModalTipoN2();
    if (modo === 'individual') {
      if (n2ModoMediaDireta) {
        notasN2 = [];
        n2ModoMediaDireta = false;
      }
      abrirModalNota('N2');
    } else if (modo === 'media') {
      abrirModalNota('N2_MEDIA');
    }
  }

  // CONTROLE DO MODAL DE EDIÇÃO INDIVIDUAL DE PESO
  function abrirEditarPeso(etapa, index) {
    etapaEditandoPeso = etapa;
    indexEditandoPeso = index;
    let lista = [];
    if (etapa === 'UFC') lista = notasUFC;
    else if (etapa === 'N1') lista = notasN1;
    else lista = notasN2;

    const item = lista[index];
    const pesoAtual = (typeof item === 'object' && item.peso) ? item.peso : 1;

    const rotuloEtapa = etapa === 'UFC' ? 'UFC' : etapa;
    lblEditarPesoTitulo.textContent = `Editar Peso da Avaliação P${index + 1} (${rotuloEtapa}):`;
    inputNovoPeso.value = pesoAtual;
    modalEditarPeso.classList.remove('hidden');
    setTimeout(() => {
      inputNovoPeso.focus();
      inputNovoPeso.select();
    }, 50);
  }

  function fecharModalEditarPeso() {
    modalEditarPeso.classList.add('hidden');
    if (inputNovoPeso) inputNovoPeso.blur();
  }

  function alterarPesoEdit(delta) {
    let val = parseInt(inputNovoPeso.value, 10) || 1;
    val += delta;
    if (val < 1) val = 1;
    if (val > 50) val = 50;
    inputNovoPeso.value = val;
  }

  function validarNovoPeso() {
    let val = parseInt(inputNovoPeso.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 50) val = 50;
    inputNovoPeso.value = val;
  }

  let salvandoPesoEmAndamento = false;
  function salvarNovoPeso() {
    if (salvandoPesoEmAndamento) return;
    if (modalEditarPeso && modalEditarPeso.classList.contains('hidden')) return;

    salvandoPesoEmAndamento = true;
    setTimeout(() => { salvandoPesoEmAndamento = false; }, 350);

    if (inputNovoPeso) inputNovoPeso.blur();
    let val = parseInt(inputNovoPeso.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 50) val = 50;

    let lista = [];
    if (etapaEditandoPeso === 'UFC') lista = notasUFC;
    else if (etapaEditandoPeso === 'N1') lista = notasN1;
    else lista = notasN2;

    if (lista[indexEditandoPeso]) {
      registrarPontoUndo();
      if (typeof lista[indexEditandoPeso] === 'object') {
        lista[indexEditandoPeso].peso = val;
      } else {
        lista[indexEditandoPeso] = { nota: Number(lista[indexEditandoPeso]), peso: val };
      }
    }

    fecharModalEditarPeso();
    atualizarTudo();
  }

  // Modal de Inserção e Edição de Notas
  function atualizarPreviewModalNota() {
    const chk = document.getElementById('chkSomenteBonus');
    const somenteB = chk && chk.checked;

    if (somenteB) {
      lblPreviewNota.textContent = `Somente ponto extra: +${formatarBonus(bonusNotaParsedAtual)} (aguardando nota da prova)`;
      return;
    }

    if (bonusNotaParsedAtual > 0) {
      const soma = Math.min(10.0, notaParsedAtual + bonusNotaParsedAtual);
      lblPreviewNota.textContent = `Nota: ${formatarNotaBR(notaParsedAtual)} + ${formatarBonus(bonusNotaParsedAtual)} = ${formatarNotaBR(soma)} (máx. 10,0)`;
      return;
    }

    if (!inputNota.value.trim()) {
      lblPreviewNota.textContent = 'Nota a ser salva: 0,0';
    } else {
      lblPreviewNota.textContent = parseEntradaNotaRapida(inputNota.value).previewText;
    }
  }

  function toggleSomenteBonus() {
    const chk = document.getElementById('chkSomenteBonus');
    const inputBonus = document.getElementById('inputBonusModal');
    const ativo = chk && chk.checked;

    if (inputNota) {
      inputNota.disabled = ativo;
      inputNota.style.backgroundColor = ativo ? '#ece9d8' : '#ffffff';
      inputNota.placeholder = ativo ? 'Somente bônus' : '0,0';
      if (ativo) {
        inputNota.value = '';
        notaParsedAtual = 0.0;
      }
    }

    atualizarPreviewModalNota();
    if (ativo && inputBonus) {
      setTimeout(() => {
        inputBonus.focus();
        inputBonus.select();
      }, 40);
    }
  }

  function alterarBonusModal(delta) {
    const inputBonus = document.getElementById('inputBonusModal');
    let val = bonusNotaParsedAtual;
    if (inputBonus && inputBonus.value.trim()) {
      const parsed = parseFloat(inputBonus.value.trim().replace(',', '.'));
      if (!isNaN(parsed)) val = parsed;
    }
    val = Math.round((val + delta) * 100) / 100;
    if (val < 0) val = 0.0;
    if (val > 10.0) val = 10.0;
    bonusNotaParsedAtual = val;
    if (inputBonus) {
      inputBonus.value = val > 0 ? formatarBonus(val) : '';
    }
    atualizarPreviewModalNota();
  }

  function zerarBonusModal() {
    bonusNotaParsedAtual = 0.0;
    const inputBonus = document.getElementById('inputBonusModal');
    if (inputBonus) {
      inputBonus.value = '';
    }
    atualizarPreviewModalNota();
  }

  function abrirModalNota(etapa, editIndex = -1) {
    etapaAlvoModal = etapa;
    indexEditandoNota = typeof editIndex === 'number' ? editIndex : -1;
    const isEdit = indexEditandoNota >= 0;

    const rowSomenteBonus = document.getElementById('rowSomenteBonusModal');
    const rowBonus = document.getElementById('rowBonusModal');
    const chkSomenteBonus = document.getElementById('chkSomenteBonus');
    const inputBonus = document.getElementById('inputBonusModal');
    const btnSubmit = document.getElementById('btnSubmitNota');

    if (btnSubmit) btnSubmit.textContent = isEdit ? 'Atualizar Nota' : 'Salvar Nota';

    inputPesoModal.value = '1';
    bonusNotaParsedAtual = 0.0;
    if (inputBonus) inputBonus.value = '';
    if (chkSomenteBonus) chkSomenteBonus.checked = false;
    if (inputNota) {
      inputNota.disabled = false;
      inputNota.style.backgroundColor = '#ffffff';
      inputNota.placeholder = '0,0';
    }

    const isMediaDireta = (etapa === 'N1_MEDIA' || etapa === 'N2_MEDIA');

    if (etapa === 'N1_MEDIA') {
      modalNotaTitulo.textContent = isEdit ? 'Editar Média Final da N1:' : 'Média Final da N1:';
    } else if (etapa === 'N2_MEDIA') {
      modalNotaTitulo.textContent = isEdit ? 'Editar Média Final da N2:' : 'Média Final da N2:';
    } else if (etapa === 'N1') {
      const num = isEdit ? (indexEditandoNota + 1) : (notasN1.length + 1);
      modalNotaTitulo.textContent = isEdit ? `Editar Avaliação ${num} (N1):` : `Nova Avaliação ${num} (N1):`;
    } else if (etapa === 'N2') {
      const num = isEdit ? (indexEditandoNota + 1) : (notasN2.length + 1);
      modalNotaTitulo.textContent = isEdit ? `Editar Avaliação ${num} (N2):` : `Nova Avaliação ${num} (N2):`;
    } else if (etapa === 'UFC') {
      const num = isEdit ? (indexEditandoNota + 1) : (notasUFC.length + 1);
      modalNotaTitulo.textContent = isEdit ? `Editar Avaliação ${num} (UFC):` : `Nova Avaliação ${num} (UFC):`;
    }

    if (isMediaDireta) {
      rowPesoModal.classList.add('hidden');
      if (rowSomenteBonus) rowSomenteBonus.classList.add('hidden');
      if (rowBonus) rowBonus.classList.add('hidden');
    } else {
      rowPesoModal.classList.remove('hidden');
      if (rowSomenteBonus) rowSomenteBonus.classList.remove('hidden');
      if (rowBonus) rowBonus.classList.remove('hidden');
    }

    if (isEdit) {
      let lista = [];
      if (etapa === 'UFC') lista = notasUFC;
      else if (etapa === 'N1' || etapa === 'N1_MEDIA') lista = notasN1;
      else lista = notasN2;

      const item = lista[indexEditandoNota];
      if (item) {
        const notaBase = typeof item === 'object' ? Number(item.nota || 0) : Number(item || 0);
        const pesoAtual = (typeof item === 'object' && item.peso) ? Number(item.peso) : 1;
        const bonusAtual = (typeof item === 'object' && item.bonus) ? Number(item.bonus) : 0;
        const somenteB = Boolean(typeof item === 'object' && item.somenteBonus);

        inputPesoModal.value = pesoAtual;
        bonusNotaParsedAtual = bonusAtual;
        if (inputBonus) inputBonus.value = bonusAtual > 0 ? formatarBonus(bonusAtual) : '';

        if (somenteB && !isMediaDireta) {
          if (chkSomenteBonus) chkSomenteBonus.checked = true;
          notaParsedAtual = 0.0;
          inputNota.value = '';
          inputNota.disabled = true;
          inputNota.style.backgroundColor = '#ece9d8';
          inputNota.placeholder = 'Somente bônus';
        } else {
          notaParsedAtual = notaBase;
          inputNota.value = formatarNotaBR(notaBase, 2);
        }
      }
    } else {
      notaParsedAtual = 0.0;
      inputNota.value = '';
    }

    atualizarPreviewModalNota();
    modalNota.classList.remove('hidden');
    setTimeout(() => {
      if (chkSomenteBonus && chkSomenteBonus.checked && inputBonus) {
        inputBonus.focus();
        inputBonus.select();
      } else {
        inputNota.focus();
        if (isEdit) inputNota.select();
      }
    }, 60);
  }

  function abrirEditarNota(etapa, index) {
    if (etapa === 'N1' && n1ModoMediaDireta) {
      abrirModalNota('N1_MEDIA', 0);
      return;
    }
    if (etapa === 'N2' && n2ModoMediaDireta) {
      abrirModalNota('N2_MEDIA', 0);
      return;
    }
    abrirModalNota(etapa, index);
  }

  function fecharModalNota() {
    modalNota.classList.add('hidden');
    indexEditandoNota = -1;
    bonusNotaParsedAtual = 0.0;
    if (inputNota) {
      inputNota.blur();
      inputNota.value = '';
      inputNota.disabled = false;
      inputNota.style.backgroundColor = '#ffffff';
      inputNota.placeholder = '0,0';
    }
    notaParsedAtual = 0.0;
    const chk = document.getElementById('chkSomenteBonus');
    if (chk) chk.checked = false;
    const inputBonus = document.getElementById('inputBonusModal');
    if (inputBonus) {
      inputBonus.blur();
      inputBonus.value = '';
    }
    if (inputPesoModal) {
      inputPesoModal.blur();
      inputPesoModal.value = '1';
    }
  }

  let salvandoNotaEmAndamento = false;
  function confirmarNota() {
    if (salvandoNotaEmAndamento) return;
    if (modalNota && modalNota.classList.contains('hidden')) return;

    salvandoNotaEmAndamento = true;
    setTimeout(() => {
      salvandoNotaEmAndamento = false;
    }, 400);

    const chkSomenteBonus = document.getElementById('chkSomenteBonus');
    const inputBonus = document.getElementById('inputBonusModal');
    const somenteB = Boolean(chkSomenteBonus && chkSomenteBonus.checked);

    if (inputNota) inputNota.blur();
    if (inputBonus) inputBonus.blur();
    if (inputPesoModal) inputPesoModal.blur();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    let bonusVal = bonusNotaParsedAtual;
    if (inputBonus && inputBonus.value.trim()) {
      const pb = parseFloat(inputBonus.value.trim().replace(',', '.'));
      if (!isNaN(pb)) bonusVal = pb;
    }
    if (isNaN(bonusVal) || bonusVal < 0) bonusVal = 0.0;
    if (bonusVal > 10.0) bonusVal = 10.0;
    bonusVal = Math.round(bonusVal * 100) / 100;

    let peso = parseInt(inputPesoModal.value, 10) || 1;
    if (peso < 1) peso = 1;
    if (peso > 50) peso = 50;

    let novoItem = null;

    if (somenteB && etapaAlvoModal !== 'N1_MEDIA' && etapaAlvoModal !== 'N2_MEDIA') {
      if (bonusVal <= 0) {
        salvandoNotaEmAndamento = false;
        exibirMensagem('Informe um valor de ponto extra maior que 0 para adicionar somente ponto extra.', 'aviso', 'Ponto Extra Inválido', () => {
          if (inputBonus) inputBonus.focus();
        });
        return;
      }
      novoItem = { nota: 0, peso: peso, bonus: bonusVal, somenteBonus: true };
    } else {
      const raw = inputNota.value.trim().replace(',', '.');
      let val = notaParsedAtual;

      if (raw) {
        const p = parseFloat(raw);
        if (!isNaN(p)) {
          val = p;
        }
      }

      if (val === null || isNaN(val) || (val === 0 && !raw)) {
        salvandoNotaEmAndamento = false;
        exibirMensagem('Por favor, digite o valor da nota da avaliação.', 'aviso', 'Nota Inválida', () => {
          inputNota.focus();
        });
        return;
      }

      if (val > 10.0) {
        salvandoNotaEmAndamento = false;
        exibirMensagem('A nota máxima permitida é 10,0.', 'aviso', 'Nota Máxima', () => {
          inputNota.value = '10,0';
          notaParsedAtual = 10.0;
          inputNota.focus();
        });
        return;
      }

      if (val < 0.0) val = 0.0;
      val = Math.round(val * 100) / 100;

      novoItem = { nota: val, peso: peso, bonus: bonusVal, somenteBonus: false };
    }

    registrarPontoUndo();
    if (etapaAlvoModal === 'N1_MEDIA') {
      n1ModoMediaDireta = true;
      notasN1 = [{ nota: novoItem.nota, peso: 1 }];
    } else if (etapaAlvoModal === 'N2_MEDIA') {
      n2ModoMediaDireta = true;
      notasN2 = [{ nota: novoItem.nota, peso: 1 }];
    } else if (etapaAlvoModal === 'N1') {
      n1ModoMediaDireta = false;
      if (indexEditandoNota >= 0 && notasN1[indexEditandoNota]) {
        notasN1[indexEditandoNota] = novoItem;
      } else {
        notasN1.push(novoItem);
      }
    } else if (etapaAlvoModal === 'N2') {
      n2ModoMediaDireta = false;
      if (indexEditandoNota >= 0 && notasN2[indexEditandoNota]) {
        notasN2[indexEditandoNota] = novoItem;
      } else {
        notasN2.push(novoItem);
        if (notasN2.length > totalPlanejadoN2) {
          totalPlanejadoN2 = notasN2.length;
          lblValorQtd.textContent = totalPlanejadoN2;
        }
      }
    } else if (etapaAlvoModal === 'UFC') {
      if (indexEditandoNota >= 0 && notasUFC[indexEditandoNota]) {
        notasUFC[indexEditandoNota] = novoItem;
      } else {
        notasUFC.push(novoItem);
        if (notasUFC.length > totalPlanejadoUFC) {
          totalPlanejadoUFC = notasUFC.length;
          lblValorQtdUFC.textContent = totalPlanejadoUFC;
        }
      }
    }

    fecharModalNota();
    atualizarTudo();
  }

  function renderizarChips(container, notas, etapa) {
    container.innerHTML = '';
    if (notas.length === 0) {
      const txtVazio = etapa === 'UFC' ? '(Nenhuma avaliação adicionada)' : `(Nenhuma avaliação adicionada na ${etapa})`;
      container.innerHTML = `<span style="color: #888888; font-style: italic; font-size: 11px;">${txtVazio}</span>`;
      return;
    }

    if (etapa === 'N1' && n1ModoMediaDireta) {
      const item = notas[0];
      const valNota = typeof item === 'object' ? item.nota : Number(item);
      const chip = document.createElement('div');
      chip.className = 'chip-item';
      chip.innerHTML = `
        <span class="chip-nota-edit" title="Clique para editar a média da N1" onclick="abrirEditarNota('N1', 0)" style="display:inline-flex; align-items:center; gap:5px;">${pixelIcon('target', 13)} Média Informada N1: ${formatarNotaBR(valNota)}</span>
        <button type="button" title="Remover média informada" onclick="removerNota('N1', 0)">✕</button>
      `;
      container.appendChild(chip);
      return;
    }

    if (etapa === 'N2' && n2ModoMediaDireta) {
      const item = notas[0];
      const valNota = typeof item === 'object' ? item.nota : Number(item);
      const chip = document.createElement('div');
      chip.className = 'chip-item';
      chip.innerHTML = `
        <span class="chip-nota-edit" title="Clique para editar a média da N2" onclick="abrirEditarNota('N2', 0)" style="display:inline-flex; align-items:center; gap:5px;">${pixelIcon('target', 13)} Média Informada N2: ${formatarNotaBR(valNota)}</span>
        <button type="button" title="Remover média informada" onclick="removerNota('N2', 0)">✕</button>
      `;
      container.appendChild(chip);
      return;
    }

    notas.forEach((item, index) => {
      const notaBase = typeof item === 'object' ? Number(item.nota || 0) : Number(item || 0);
      const peso = (typeof item === 'object' && item.peso) ? Number(item.peso) : 1;
      const itemBonus = (typeof item === 'object' && item.bonus) ? Number(item.bonus) : 0;
      const somenteB = Boolean(typeof item === 'object' && item.somenteBonus);

      const chip = document.createElement('div');
      chip.className = somenteB ? 'chip-item chip-somente-bonus' : 'chip-item';

      const pesoClass = peso > 1 ? 'chip-peso peso-destaque' : 'chip-peso';

      let notaHtml = '';
      if (somenteB) {
        notaHtml = `<span class="chip-nota-edit" title="Somente ponto extra inserido (aguardando nota da prova). Clique para editar ou lançar a nota." onclick="abrirEditarNota('${etapa}', ${index})">P${index + 1}: Somente ponto (+${formatarBonus(itemBonus)})</span>`;
      } else {
        const notaEfetiva = calcularNotaEfetivaItem(item);
        const bonusTag = itemBonus > 0
          ? `<span class="chip-bonus-tag" title="Nota base: ${formatarNotaBR(notaBase)} + Bônus: ${formatarBonus(itemBonus)} (máx. 10,0)">+${formatarBonus(itemBonus)}</span>`
          : '';
        notaHtml = `<span class="chip-nota-edit" title="Clique para editar a nota desta avaliação" onclick="abrirEditarNota('${etapa}', ${index})">P${index + 1}: ${formatarNotaBR(notaEfetiva)}</span>${bonusTag}`;
      }

      chip.innerHTML = `
        ${notaHtml}
        <span class="${pesoClass}" title="Peso: ${peso} (Clique para alterar o peso desta avaliação)" onclick="abrirEditarPeso('${etapa}', ${index})">p:${peso}</span>
        <button type="button" title="Remover avaliação" onclick="removerNota('${etapa}', ${index})">✕</button>
      `;
      container.appendChild(chip);
    });
  }

  function removerNota(etapa, index) {
    registrarPontoUndo();
    if (etapa === 'UFC') {
      notasUFC.splice(index, 1);
    } else if (etapa === 'N1') {
      notasN1.splice(index, 1);
      if (notasN1.length === 0) {
        n1ModoMediaDireta = false;
      }
    } else {
      notasN2.splice(index, 1);
      if (notasN2.length === 0) {
        n2ModoMediaDireta = false;
      }
    }
    atualizarTudo();
  }

  // ==========================================
  // ATUALIZAÇÃO CENTRAL DA INTERFACE
  // ==========================================
  function limparAVF() {
    if (notaAVF === null) return;
    registrarPontoUndo();
    notaAVF = null;
    const inputAVF = document.getElementById('inputNotaAVF');
    if (inputAVF) inputAVF.value = '';
    atualizarTudo();
  }

  function atualizarTudo() {
    if (instituicao === 'UFC') {
      renderizarChips(containerUFC, notasUFC, 'UFC');
    } else {
      renderizarChips(containerN1, notasN1, 'N1');
      renderizarChips(containerN2, notasN2, 'N2');

      const boxPlanejadoN2 = document.getElementById('boxPlanejadoN2');
      if (boxPlanejadoN2) {
        boxPlanejadoN2.style.display = n2ModoMediaDireta ? 'none' : 'flex';
      }
    }

    const resumo = obterResumoAtual();

    if (instituicao === 'UFC') {
      badgeMediaUFC.textContent = resumo.badgeTexto;
    } else {
      badgeMediaN1.textContent = resumo.badgeN1Texto;
      badgeMediaN2.textContent = resumo.badgeN2Texto;
    }

    const boxAVF = document.getElementById('boxAVF');
    const inputAVF = document.getElementById('inputNotaAVF');
    const btnLimparAVF = document.getElementById('btnLimparAVF');
    const precisaAF = Boolean(resumo.precisaAF);

    if (boxAVF) {
      boxAVF.classList.toggle('hidden', !precisaAF);
    }
    if (inputAVF && document.activeElement !== inputAVF) {
      inputAVF.value = notaAVF !== null ? formatarNotaBR(notaAVF, notaAVF % 1 === 0 ? 1 : 2) : '';
    }
    if (btnLimparAVF) {
      btnLimparAVF.classList.toggle('hidden', notaAVF === null);
    }

    let statusTextoExibido = resumo.statusTexto;
    let statusCorExibida = resumo.statusCor;
    let mediaCardExibida = resumo.mediaCardStr;

    if (precisaAF && notaAVF !== null) {
      const resAF = calcularResultadoAF(resumo.mediaParcialAF, notaAVF);
      const mpStr = formatarNotaBR(resAF.mediaParcial);
      const avfStr = formatarNotaBR(resAF.notaAVF);
      const mfStr = formatarNotaBR(resAF.mediaFinal);

      statusTextoExibido = resAF.aprovado ? 'APROVADO NA FINAL' : 'REPROVADO';
      statusCorExibida = resAF.aprovado ? '#006600' : '#b00000';
      mediaCardExibida = mfStr;

      lblStatusResultado.innerHTML = `<span style="color:#000000;">STATUS: </span><span style="color:${statusCorExibida};">${statusTextoExibido}</span>`;
      lblDestaqueResultado.innerHTML = `<span style="color:#000000;">Média Final: </span><span style="color:${statusCorExibida};">${mfStr}</span>`;
      lblDescricaoResultado.textContent = resAF.aprovado
        ? `Com Média Parcial ${mpStr} e AVF ${avfStr}, sua média final ((MP + AVF) / 2) ficou em ${mfStr}. Parabéns, você foi aprovado!`
        : `Com Média Parcial ${mpStr} e AVF ${avfStr}, sua média final ((MP + AVF) / 2) ficou em ${mfStr}, abaixo de 5,00.`;
    } else {
      lblStatusResultado.innerHTML = `<span style="color:#000000;">STATUS: </span><span style="color:${resumo.statusCor};">${escapeHtml(resumo.statusTexto)}</span>`;
      if (resumo.destaqueValor) {
        lblDestaqueResultado.innerHTML = `<span style="color:#000000;">${escapeHtml(resumo.destaquePrefix)}</span><span style="color:${resumo.destaqueCor};">${escapeHtml(resumo.destaqueValor)}</span>`;
      } else {
        lblDestaqueResultado.innerHTML = `<span style="color:${resumo.destaqueCor};">${escapeHtml(resumo.destaquePrefix)}</span>`;
      }
      lblDescricaoResultado.textContent = resumo.descricaoTexto;
    }

    autoAtualizarMateriaAtiva(mediaCardExibida, statusTextoExibido, statusCorExibida);
    salvarEstadoAtual();
  }

  function limparTudo(limparHistoricoUndo = false) {
    if (limparHistoricoUndo) {
      limparPilhaUndoRedo();
    } else if (
      notasUFC.length > 0 || notasN1.length > 0 || notasN2.length > 0 ||
      totalPlanejadoUFC !== 3 || totalPlanejadoN2 !== 2 ||
      pontosExtrasUFC > 0 || pontosExtrasN1 > 0 || pontosExtrasN2 > 0
    ) {
      registrarPontoUndo();
    }
    notasUFC = [];
    notasN1 = [];
    notasN2 = [];
    n1ModoMediaDireta = false;
    n2ModoMediaDireta = false;
    totalPlanejadoUFC = 3;
    totalPlanejadoN2 = 2;
    pontosExtrasUFC = 0.0;
    pontosExtrasN1 = 0.0;
    pontosExtrasN2 = 0.0;
    notaAVF = null;
    const inputAVF = document.getElementById('inputNotaAVF');
    if (inputAVF) inputAVF.value = '';
    materiaAtivaId = null;
    materiaAtivaNome = '';
    if (lblValorQtdUFC) lblValorQtdUFC.textContent = '3';
    if (lblValorQtd) lblValorQtd.textContent = '2';
    atualizarBadgePontosExtras();
    atualizarBarraMateriaAtiva();
    atualizarTudo();
    salvarEstadoAtual();
  }

  // ==========================================
  // LISTENERS DE ENTRADA E ATALHOS
  // ==========================================
  function registrarEventos() {
    inputNota.addEventListener('input', () => {
      const resultado = parseEntradaNotaRapida(inputNota.value);
      notaParsedAtual = resultado.nota;
      if (resultado.displayValue !== null) {
        inputNota.value = resultado.displayValue;
      }
      atualizarPreviewModalNota();
    });

    const inputBonusModalEl = document.getElementById('inputBonusModal');
    const inputAVFEl = document.getElementById('inputNotaAVF');
    if (inputAVFEl) {
      inputAVFEl.addEventListener('input', () => {
        const val = inputAVFEl.value.trim();
        if (!val) {
          notaAVF = null;
        } else {
          const resultado = parseEntradaNotaRapida(val);
          notaAVF = resultado.nota;
          if (resultado.displayValue !== null) {
            inputAVFEl.value = resultado.displayValue;
          }
        }
        atualizarTudo();
      });
    }
    if (inputBonusModalEl) {
      inputBonusModalEl.addEventListener('input', () => {
        const resultado = parseEntradaBonusRapido(inputBonusModalEl.value, 10.0);
        bonusNotaParsedAtual = resultado.bonus;
        if (resultado.displayValue !== null) {
          inputBonusModalEl.value = resultado.displayValue;
        }
        atualizarPreviewModalNota();
      });

      inputBonusModalEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
          e.preventDefault();
          e.stopPropagation();
          confirmarNota();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          fecharModalNota();
        }
      });
    }

    inputNota.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
        e.preventDefault();
        e.stopPropagation();
        confirmarNota();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        fecharModalNota();
      }
    });

    if (inputPesoModal) {
      inputPesoModal.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
          e.preventDefault();
          e.stopPropagation();
          confirmarNota();
        }
      });
    }

    inputNovoPeso.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
        e.preventDefault();
        salvarNovoPeso();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        fecharModalEditarPeso();
      }
    });

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        const temModalAberto = Boolean(document.querySelector('.modal-overlay:not(.hidden)'));
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && !temModalAberto) {
          const tecla = (e.key || '').toLowerCase();
          if (tecla === 'z' && !e.shiftKey) {
            e.preventDefault();
            desfazer();
            return;
          }
          if (tecla === 'y' || (tecla === 'z' && e.shiftKey)) {
            e.preventDefault();
            refazer();
            return;
          }
        }
      }

      if (e.key === 'Escape') {
        const modMsg = document.getElementById('modalMensagem');
        if (modMsg && !modMsg.classList.contains('hidden')) {
          fecharModalMensagem();
          return;
        }
        if (!modalNota.classList.contains('hidden')) fecharModalNota();
        if (!modalTipoN1.classList.contains('hidden')) fecharModalTipoN1();
        const modTipoN2 = document.getElementById('modalTipoN2');
        if (modTipoN2 && !modTipoN2.classList.contains('hidden')) fecharModalTipoN2();
        if (!modalEditarPeso.classList.contains('hidden')) fecharModalEditarPeso();
        if (!modalInst.classList.contains('hidden')) fecharModalInst();
        const modBonus = document.getElementById('modalPontosExtras');
        if (modBonus && !modBonus.classList.contains('hidden')) fecharModalPontosExtras();
        const modHist = document.getElementById('modalHistorico');
        if (modHist && !modHist.classList.contains('hidden')) fecharModalHistorico();
        const modSalvar = document.getElementById('modalSalvarMateria');
        if (modSalvar && !modSalvar.classList.contains('hidden')) fecharModalSalvarMateria();
      }
    });

    const inputPontosExtrasEl = document.getElementById('inputPontosExtras');
    if (inputPontosExtrasEl) {
      inputPontosExtrasEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
          e.preventDefault();
          e.stopPropagation();
          confirmarPontosExtras();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          fecharModalPontosExtras();
        }
      });

      inputPontosExtrasEl.addEventListener('input', () => {
        const resultado = parseEntradaBonusRapido(inputPontosExtrasEl.value);
        bonusParsedAtual = resultado.bonus;
        if (resultado.displayValue !== null) {
          inputPontosExtrasEl.value = resultado.displayValue;
        }
        atualizarPreviewBonus(bonusParsedAtual);
      });
    }

    const inputNomeMateriaEl = document.getElementById('inputNomeMateria');
    if (inputNomeMateriaEl) {
      inputNomeMateriaEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmarSalvarMateria();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          fecharModalSalvarMateria();
        }
      });
    }
  }

  function registrarServiceWorker() {
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Falha ao registrar Service Worker:', err);
      });
    }
  }

  // ==========================================
  // PERFIL, MENU LATERAL E DASHBOARD ACADÊMICO
  // ==========================================
  function carregarPerfilEDashboard() {
    try {
      const rawPerfil = localStorage.getItem(STORAGE_KEY_PERFIL);
      if (rawPerfil) {
        const parsed = JSON.parse(rawPerfil);
        if (parsed && typeof parsed === 'object') {
          perfilUsuario = {
            nome: String(parsed.nome || 'Estudante').trim() || 'Estudante',
            avatar: String(parsed.avatar || 'avatar_virus')
          };
        }
      }
    } catch (e) {
      perfilUsuario = { nome: 'Estudante', avatar: 'avatar_virus' };
    }

    try {
      const rawDash = localStorage.getItem(STORAGE_KEY_DASHBOARD);
      if (rawDash) {
        const parsedDash = JSON.parse(rawDash);
        if (Array.isArray(parsedDash)) {
          disciplinasDashboard = parsedDash;
        } else if (parsedDash && typeof parsedDash === 'object') {
          disciplinasDashboard = Array.isArray(parsedDash.disciplinas) ? parsedDash.disciplinas : [];
          optativasGrade = Array.isArray(parsedDash.optativasGrade) ? parsedDash.optativasGrade : [];
          dashboardMeta = parsedDash.metadata && typeof parsedDash.metadata === 'object'
            ? parsedDash.metadata
            : { curso: '', coefRendimento: null };
        }
      }
    } catch (e) {
      disciplinasDashboard = [];
      optativasGrade = [];
      dashboardMeta = { curso: '', coefRendimento: null };
    }

    atualizarUIPerfil();
    renderizarDashboard();
  }

  function salvarDashboardStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_DASHBOARD, JSON.stringify({
        disciplinas: disciplinasDashboard,
        optativasGrade: optativasGrade,
        metadata: dashboardMeta
      }));
    } catch (e) {
      console.warn('Falha ao salvar dashboard:', e);
    }
  }

  function atualizarUIPerfil() {
    const headerIcon = document.getElementById('headerAvatarIcon');
    const headerNome = document.getElementById('headerPerfilNome');
    const drawerAvatar = document.getElementById('drawerAvatarFrame');
    const drawerNome = document.getElementById('drawerPerfilNome');
    const drawerResumo = document.getElementById('drawerPerfilResumo');

    if (headerIcon) headerIcon.innerHTML = pixelIcon(perfilUsuario.avatar, 14) || pixelIcon('avatar_virus', 14);
    if (headerNome) headerNome.textContent = perfilUsuario.nome || 'Estudante';
    if (drawerAvatar) drawerAvatar.innerHTML = pixelIcon(perfilUsuario.avatar, 32) || pixelIcon('avatar_virus', 32);
    if (drawerNome) drawerNome.textContent = perfilUsuario.nome || 'Estudante';

    if (drawerResumo && window.QnotaHistoricoParser) {
      const stats = window.QnotaHistoricoParser.calcularEstatisticasDashboard(disciplinasDashboard);
      drawerResumo.textContent = stats.total > 0
        ? `${stats.percentual}% concluído • ${stats.aprovadas}/${stats.total} matérias`
        : 'Perfil salvo no navegador';
    }
  }

  function abrirMenuLateral() {
    atualizarUIPerfil();
    const drawer = document.getElementById('drawerMenu');
    if (drawer) drawer.classList.remove('hidden');
  }

  function fecharMenuLateral() {
    const drawer = document.getElementById('drawerMenu');
    if (drawer) drawer.classList.add('hidden');
  }

  function alternarVisao(visao) {
    visaoAtual = visao === 'dashboard' ? 'dashboard' : 'calculadora';
    const viewCalc = document.getElementById('viewCalculadora');
    const viewDash = document.getElementById('viewDashboard');
    const menubarCalc = document.getElementById('menubarCalculadora');
    const barraAtiva = document.getElementById('barraMateriaAtiva');
    const btnNavCalc = document.getElementById('btnNavCalc');
    const btnNavDash = document.getElementById('btnNavDash');

    if (viewCalc) viewCalc.classList.toggle('hidden', visaoAtual !== 'calculadora');
    if (viewDash) viewDash.classList.toggle('hidden', visaoAtual !== 'dashboard');
    if (menubarCalc) menubarCalc.classList.toggle('hidden', visaoAtual !== 'calculadora');
    if (btnNavCalc) btnNavCalc.classList.toggle('active', visaoAtual === 'calculadora');
    if (btnNavDash) btnNavDash.classList.toggle('active', visaoAtual === 'dashboard');

    if (visaoAtual === 'dashboard') {
      if (barraAtiva) barraAtiva.classList.add('hidden');
      renderizarDashboard();
    } else {
      atualizarBarraMateriaAtiva();
    }
  }

  function navegarViaMenu(visao) {
    fecharMenuLateral();
    alternarVisao(visao);
  }

  function renderizarGridAvatares() {
    const grid = document.getElementById('gridAvatares');
    if (!grid) return;
    const opcoes = window.AVATAR_OPTIONS || [];
    grid.innerHTML = opcoes.map((op) => {
      const sel = op.id === avatarSelecionadoTemp ? ' selected' : '';
      return `
        <button type="button" class="win2000-btn avatar-option-btn${sel}" onclick="selecionarAvatarTemp('${op.id}')">
          ${pixelIcon(op.id, 28)}
          <span>${escapeHtml(op.label)}</span>
        </button>
      `;
    }).join('');
  }

  function selecionarAvatarTemp(id) {
    avatarSelecionadoTemp = id;
    renderizarGridAvatares();
  }

  function abrirModalPerfil() {
    fecharMenuLateral();
    avatarSelecionadoTemp = perfilUsuario.avatar || 'avatar_virus';
    const txtNome = document.getElementById('txtPerfilNome');
    if (txtNome) txtNome.value = perfilUsuario.nome || 'Estudante';
    renderizarGridAvatares();
    const modal = document.getElementById('modalPerfil');
    if (modal) modal.classList.remove('hidden');
    setTimeout(() => {
      if (txtNome) txtNome.focus();
    }, 50);
  }

  function fecharModalPerfil() {
    const modal = document.getElementById('modalPerfil');
    if (modal) modal.classList.add('hidden');
  }

  function salvarPerfil() {
    const txtNome = document.getElementById('txtPerfilNome');
    const nome = txtNome ? txtNome.value.trim() : '';
    perfilUsuario = {
      nome: nome || 'Estudante',
      avatar: avatarSelecionadoTemp || 'avatar_virus'
    };
    try {
      localStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(perfilUsuario));
    } catch (e) {
      console.warn('Falha ao salvar perfil:', e);
    }
    atualizarUIPerfil();
    fecharModalPerfil();
  }

  function abrirModalImportarHistorico() {
    const lblStatus = document.getElementById('lblStatusImportacao');
    const inputArq = document.getElementById('inputArquivoHistorico');
    const txtColado = document.getElementById('txtHistoricoColado');
    if (lblStatus) lblStatus.textContent = '';
    if (inputArq) inputArq.value = '';
    if (txtColado) txtColado.value = '';
    const modal = document.getElementById('modalImportarHistorico');
    if (modal) modal.classList.remove('hidden');
  }

  function fecharModalImportarHistorico() {
    const modal = document.getElementById('modalImportarHistorico');
    if (modal) modal.classList.add('hidden');
  }

  async function processarArquivoHistorico(event) {
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file) return;

    const lblStatus = document.getElementById('lblStatusImportacao');
    const txtColado = document.getElementById('txtHistoricoColado');
    const nomeLower = file.name.toLowerCase();

    try {
      if (nomeLower.endsWith('.pdf')) {
        if (lblStatus) lblStatus.textContent = 'Lendo arquivo PDF, aguarde...';
        const textoPdf = await window.QnotaHistoricoParser.extrairTextoDePDF(file);
        if (txtColado) txtColado.value = textoPdf;
        const preview = window.QnotaHistoricoParser.parseHistoricoTexto(textoPdf);
        if (lblStatus) {
          lblStatus.textContent = preview.length > 0
            ? `PDF lido: ${preview.length} disciplina(s) identificada(s). Clique em "Importar e Analisar".`
            : 'PDF lido. Verifique o texto extraído abaixo antes de importar.';
        }
      } else {
        const texto = await file.text();
        if (txtColado) txtColado.value = texto;
        const preview = window.QnotaHistoricoParser.parseHistoricoTexto(texto);
        if (lblStatus) {
          lblStatus.textContent = preview.length > 0
            ? `Arquivo lido: ${preview.length} disciplina(s) identificada(s).`
            : 'Arquivo carregado. Clique em "Importar e Analisar".';
        }
      }
    } catch (err) {
      if (lblStatus) lblStatus.textContent = err && err.message ? err.message : 'Erro ao ler o arquivo.';
    }
  }

  function confirmarImportacaoHistorico() {
    const txtColado = document.getElementById('txtHistoricoColado');
    const chkMesclar = document.getElementById('chkMesclarHistorico');
    const conteudo = txtColado ? txtColado.value : '';

    if (!conteudo.trim()) {
      exibirMensagem('Selecione um arquivo PDF/TXT ou cole o texto do seu histórico escolar.', 'warning', 'Aviso - Qnota');
      return;
    }

    const resultado = window.QnotaHistoricoParser.parseHistoricoCompleto(conteudo);
    const extraidas = resultado.disciplinas || [];
    if (extraidas.length === 0) {
      exibirMensagem(
        'Nenhuma disciplina reconhecida automaticamente.\n\nDica: use o PDF do Histórico Escolar do Q-Acadêmico/SIGAA ou o formato:\nNome da Matéria | 60h | Aprovada | 8,5',
        'warning',
        'Importação - Qnota'
      );
      return;
    }

    if (resultado.metadata) {
      if (resultado.metadata.curso) dashboardMeta.curso = resultado.metadata.curso;
      if (typeof resultado.metadata.coefRendimento === 'number') {
        dashboardMeta.coefRendimento = resultado.metadata.coefRendimento;
      }
    }

    if (chkMesclar && chkMesclar.checked && disciplinasDashboard.length > 0) {
      const mapa = new Map();
      disciplinasDashboard.forEach((d) => mapa.set((d.codigo || d.nome).toUpperCase(), d));
      extraidas.forEach((d) => mapa.set((d.codigo || d.nome).toUpperCase(), d));
      disciplinasDashboard = Array.from(mapa.values());
    } else {
      disciplinasDashboard = extraidas;
    }

    salvarDashboardStorage();
    atualizarUIPerfil();
    fecharModalImportarHistorico();
    alternarVisao('dashboard');
    exibirMensagem(`${extraidas.length} disciplina(s) importada(s) para o seu Dashboard!`, 'info', 'Histórico Carregado');
  }

  function abrirModalImportarGrade() {
    const lblStatus = document.getElementById('lblStatusImportacaoGrade');
    const inputArq = document.getElementById('inputArquivoGrade');
    const txtColado = document.getElementById('txtGradeColada');
    if (lblStatus) lblStatus.textContent = '';
    if (inputArq) inputArq.value = '';
    if (txtColado) txtColado.value = '';
    const modal = document.getElementById('modalImportarGrade');
    if (modal) modal.classList.remove('hidden');
  }

  function fecharModalImportarGrade() {
    const modal = document.getElementById('modalImportarGrade');
    if (modal) modal.classList.add('hidden');
  }

  async function processarArquivoGrade(event) {
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file) return;

    const lblStatus = document.getElementById('lblStatusImportacaoGrade');
    const txtColado = document.getElementById('txtGradeColada');
    const nomeLower = file.name.toLowerCase();

    try {
      if (nomeLower.endsWith('.pdf')) {
        if (lblStatus) lblStatus.textContent = 'Lendo PDF da grade, aguarde...';
        const textoPdf = await window.QnotaHistoricoParser.extrairTextoDePDF(file);
        if (txtColado) txtColado.value = textoPdf;
        const preview = window.QnotaHistoricoParser.parseGradeCompleto(textoPdf).disciplinas;
        if (lblStatus) {
          lblStatus.textContent = preview.length > 0
            ? `PDF lido: ${preview.length} disciplina(s) encontrada(s) na grade.`
            : 'PDF lido. Verifique o texto extraído abaixo antes de carregar.';
        }
      } else {
        const texto = await file.text();
        if (txtColado) txtColado.value = texto;
        const preview = window.QnotaHistoricoParser.parseGradeCompleto(texto).disciplinas;
        if (lblStatus) {
          lblStatus.textContent = preview.length > 0
            ? `Arquivo lido: ${preview.length} disciplina(s) encontrada(s).`
            : 'Arquivo carregado. Clique em "Carregar Grade".';
        }
      }
    } catch (err) {
      if (lblStatus) lblStatus.textContent = err && err.message ? err.message : 'Erro ao ler o arquivo da grade.';
    }
  }

  function confirmarImportacaoGrade() {
    const txtColado = document.getElementById('txtGradeColada');
    const chkMesclar = document.getElementById('chkMesclarGrade');
    const conteudo = txtColado ? txtColado.value : '';

    if (!conteudo.trim()) {
      exibirMensagem('Selecione o PDF da grade curricular ou cole o texto das disciplinas.', 'warning', 'Aviso - Qnota');
      return;
    }

    const resultado = window.QnotaHistoricoParser.parseGradeCompleto(conteudo);
    const grade = resultado.disciplinas || [];
    const optativas = resultado.optativas || [];
    if (grade.length === 0 && optativas.length === 0) {
      exibirMensagem(
        'Nenhuma disciplina reconhecida no arquivo/texto da grade.\n\nDica: use o PDF da Matriz Curricular ou linhas como:\n1º Semestre\nCálculo I | 80h',
        'warning',
        'Grade - Qnota'
      );
      return;
    }

    if (optativas.length > 0) {
      optativasGrade = optativas;
    }

    if (resultado.metadata && resultado.metadata.curso && !dashboardMeta.curso) {
      dashboardMeta.curso = resultado.metadata.curso;
    }

    if (chkMesclar && chkMesclar.checked && disciplinasDashboard.length > 0) {
      const mapaExistente = new Map();
      disciplinasDashboard.forEach((d) => {
        const chave = (d.codigo || d.nome).toUpperCase();
        mapaExistente.set(chave, d);
      });

      const resultadoMesclado = new Map();
      grade.forEach((g) => {
        const chave = (g.codigo || g.nome).toUpperCase();
        const jaTem = mapaExistente.get(chave);
        if (jaTem) {
          resultadoMesclado.set(chave, {
            codigo: jaTem.codigo || g.codigo,
            semestre: g.semestre || jaTem.semestre,
            nome: jaTem.nome || g.nome,
            ch: jaTem.ch || g.ch,
            periodo: jaTem.periodo || '',
            nota: jaTem.nota,
            situacao: jaTem.situacao
          });
        } else {
          resultadoMesclado.set(chave, g);
        }
      });

      disciplinasDashboard.forEach((d) => {
        const chave = (d.codigo || d.nome).toUpperCase();
        if (!resultadoMesclado.has(chave)) {
          resultadoMesclado.set(chave, d);
        }
      });

      disciplinasDashboard = Array.from(resultadoMesclado.values());
    } else {
      disciplinasDashboard = grade;
    }

    filtroDashboardAtual = 'fluxograma';
    salvarDashboardStorage();
    atualizarUIPerfil();
    fecharModalImportarGrade();
    alternarVisao('dashboard');
    exibirMensagem(
      `${grade.length} obrigatória(s) e ${optativas.length} não obrigatória(s)/optativa(s) carregadas da grade!`,
      'info',
      'Grade Carregada'
    );
  }

  function filtrarDashboard(filtro) {
    filtroDashboardAtual = filtro || 'aprovada';
    renderizarDashboard();
  }

  function removerDisciplinaDash(index) {
    if (index < 0 || index >= disciplinasDashboard.length) return;
    disciplinasDashboard.splice(index, 1);
    salvarDashboardStorage();
    atualizarUIPerfil();
    renderizarDashboard();
  }

  function alternarStatusDisciplinaDash(index) {
    const d = disciplinasDashboard[index];
    if (!d) return;
    const ordem = ['pendente', 'cursando', 'aprovada', 'reprovada'];
    const prox = ordem[(ordem.indexOf(d.situacao) + 1) % ordem.length];
    d.situacao = prox;
    salvarDashboardStorage();
    atualizarUIPerfil();
    renderizarDashboard();
  }

  function atualizarBotaoAddOptativas() {
    const btn = document.getElementById('btnConfirmarAddOptativas');
    if (!btn) return;
    const qtd = optativasSelecionadasIndices.size;
    btn.textContent = qtd > 0 ? `+ Adicionar (${qtd})` : '+ Adicionar';
  }

  function renderizarListaOptativasGrade() {
    const container = document.getElementById('listaOptativasGrade');
    if (!container) return;

    if (!optativasGrade || optativasGrade.length === 0) {
      container.innerHTML = '<span style="color: #888888; font-style: italic; font-size: 11px;">Nenhuma disciplina não obrigatória carregada. Envie o PDF da Matriz/Grade Curricular em "Carregar Grade".</span>';
      return;
    }

    const jaAdicionadas = new Set(disciplinasDashboard.map((d) => (d.codigo || d.nome).toUpperCase()));

    const disponiveis = optativasGrade
      .map((item, idx) => ({ item: item, idx: idx }))
      .filter(({ item }) => !jaAdicionadas.has((item.codigo || item.nome).toUpperCase()));

    if (disponiveis.length === 0) {
      container.innerHTML = '<span style="color: #888888; font-style: italic; font-size: 11px;">Todas as optativas da grade já foram adicionadas ao Fluxograma.</span>';
      return;
    }

    container.innerHTML = disponiveis.map(({ item, idx }) => {
      const selCls = optativasSelecionadasIndices.has(idx) ? ' selected-opt' : '';
      return `
        <button type="button" class="fluxo-card fluxo-pendente${selCls}" onclick="selecionarOptativaParaAdicionar(${idx})" title="Clique para selecionar ou desmarcar">
          <span class="fluxo-card-nome">${escapeHtml(item.nome)}</span>
          <span class="fluxo-card-meta">
            <span>${escapeHtml(item.codigo || 'OPT')}</span>
            <span style="font-weight:bold;">${item.ch ? item.ch + 'h' : '--'}</span>
          </span>
        </button>
      `;
    }).join('');
  }

  function selecionarOptativaParaAdicionar(idx) {
    if (!optativasGrade[idx]) return;
    if (optativasSelecionadasIndices.has(idx)) {
      optativasSelecionadasIndices.delete(idx);
    } else {
      optativasSelecionadasIndices.add(idx);
    }
    atualizarBotaoAddOptativas();
    renderizarListaOptativasGrade();
  }

  function adicionarOptativaRapida(idx) {
    const item = optativasGrade[idx];
    if (!item) return;
    disciplinasDashboard.push({
      codigo: item.codigo || '',
      semestre: item.semestre || null,
      nome: item.nome,
      ch: item.ch || 60,
      periodo: '',
      nota: null,
      situacao: 'pendente',
      obrigatoria: false
    });
    salvarDashboardStorage();
    atualizarUIPerfil();
    renderizarListaOptativasGrade();
    renderizarDashboard();
  }

  function abrirModalAddDisciplinaDash() {
    optativasSelecionadasIndices = new Set();
    atualizarBotaoAddOptativas();
    renderizarListaOptativasGrade();
    const modal = document.getElementById('modalAddDisciplinaDash');
    if (modal) modal.classList.remove('hidden');
  }

  function fecharModalAddDisciplinaDash() {
    const modal = document.getElementById('modalAddDisciplinaDash');
    if (modal) modal.classList.add('hidden');
  }

  function confirmarAddDisciplinaDash() {
    if (optativasSelecionadasIndices.size === 0) {
      exibirMensagem('Selecione pelo menos uma optativa na coluna para adicionar.', 'warning', 'Aviso');
      return;
    }

    const indicesOrdenados = Array.from(optativasSelecionadasIndices).sort((a, b) => a - b);
    indicesOrdenados.forEach((idx) => {
      const item = optativasGrade[idx];
      if (!item) return;
      disciplinasDashboard.push({
        codigo: item.codigo || '',
        semestre: item.semestre || null,
        nome: item.nome,
        ch: item.ch || 60,
        periodo: '',
        nota: null,
        situacao: 'pendente',
        obrigatoria: false
      });
    });

    optativasSelecionadasIndices = new Set();
    salvarDashboardStorage();
    atualizarUIPerfil();
    fecharModalAddDisciplinaDash();
    renderizarDashboard();
  }

  function limparDashboard() {
    if (disciplinasDashboard.length === 0) return;
    exibirConfirmacao('Deseja limpar todas as disciplinas do Dashboard?', 'Limpar Dashboard - Qnota', () => {
      disciplinasDashboard = [];
      dashboardMeta = { curso: '', coefRendimento: null };
      salvarDashboardStorage();
      atualizarUIPerfil();
      renderizarDashboard();
    });
  }

  function iniciarArrastoFluxo(event, idx) {
    idxArrastandoFluxo = idx;
    if (event && event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(idx));
    }
    if (event && event.currentTarget) {
      event.currentTarget.classList.add('dragging');
    }
    const lixeira = document.getElementById('fluxoTrashZone');
    if (lixeira) lixeira.classList.add('drag-active');
  }

  function finalizarArrastoFluxo() {
    idxArrastandoFluxo = null;
    document.querySelectorAll('.fluxo-card.dragging').forEach((el) => el.classList.remove('dragging'));
    const lixeira = document.getElementById('fluxoTrashZone');
    if (lixeira) {
      lixeira.classList.remove('drag-active');
      lixeira.classList.remove('drag-over');
    }
  }

  function permitirSoltarLixeira(event) {
    if (event) event.preventDefault();
    const lixeira = document.getElementById('fluxoTrashZone');
    if (lixeira) lixeira.classList.add('drag-over');
  }

  function sairLixeiraFluxo() {
    const lixeira = document.getElementById('fluxoTrashZone');
    if (lixeira) lixeira.classList.remove('drag-over');
  }

  function soltarNaLixeiraFluxo(event) {
    if (event) event.preventDefault();
    let idx = idxArrastandoFluxo;
    if ((idx === null || idx === undefined) && event && event.dataTransfer) {
      const parsed = parseInt(event.dataTransfer.getData('text/plain'), 10);
      if (!isNaN(parsed)) idx = parsed;
    }
    finalizarArrastoFluxo();
    if (typeof idx === 'number' && idx >= 0) {
      removerDisciplinaDash(idx);
    }
  }

  let idxArrastandoFluxo = null;
  let touchTimerFluxo = null;
  let touchArrastandoFluxo = false;

  function iniciarToqueFluxo(event, idx) {
    const el = event && event.currentTarget;
    if (touchTimerFluxo) clearTimeout(touchTimerFluxo);
    touchArrastandoFluxo = false;
    touchTimerFluxo = setTimeout(() => {
      touchArrastandoFluxo = true;
      idxArrastandoFluxo = idx;
      if (el) el.classList.add('dragging');
      const lixeira = document.getElementById('fluxoTrashZone');
      if (lixeira) lixeira.classList.add('drag-active');
    }, 240);
  }

  function moverToqueFluxo(event) {
    if (!touchArrastandoFluxo) {
      if (touchTimerFluxo) {
        clearTimeout(touchTimerFluxo);
        touchTimerFluxo = null;
      }
      return;
    }
    if (event) event.preventDefault();
    const touch = event && event.touches && event.touches[0];
    if (!touch) return;
    const alvo = document.elementFromPoint(touch.clientX, touch.clientY);
    const lixeira = document.getElementById('fluxoTrashZone');
    if (lixeira) {
      const sobreLixeira = alvo && (alvo === lixeira || lixeira.contains(alvo));
      lixeira.classList.toggle('drag-over', Boolean(sobreLixeira));
    }
  }

  function finalizarToqueFluxo(event) {
    if (touchTimerFluxo) {
      clearTimeout(touchTimerFluxo);
      touchTimerFluxo = null;
    }
    if (!touchArrastandoFluxo) return;
    if (event) event.preventDefault();
    touchArrastandoFluxo = false;

    const lixeira = document.getElementById('fluxoTrashZone');
    const estavaSobre = lixeira && lixeira.classList.contains('drag-over');
    const idx = idxArrastandoFluxo;
    finalizarArrastoFluxo();

    if (estavaSobre && typeof idx === 'number' && idx >= 0) {
      removerDisciplinaDash(idx);
    }
  }

  function renderizarFluxograma() {
    const fluxoContainer = document.getElementById('dashFluxogramaContainer');
    if (!fluxoContainer) return;

    if (disciplinasDashboard.length === 0) {
      fluxoContainer.innerHTML = '<span style="color: #888888; font-style: italic; font-size: 11px;">Nenhum histórico carregado. Clique em "Carregar Histórico" (PDF) ou em "Carregar Grade".</span>';
      return;
    }

    const temSemestreNumerico = disciplinasDashboard.some((d) => typeof d.semestre === 'number' && d.semestre >= 1 && d.semestre <= 12);
    const grupos = new Map();

    disciplinasDashboard.forEach((d, idx) => {
      let chaveGrupo;
      if (temSemestreNumerico) {
        chaveGrupo = (typeof d.semestre === 'number' && d.semestre >= 1 && d.semestre <= 12) ? `SEM_${d.semestre}` : 'OUTRAS';
      } else {
        chaveGrupo = (d.periodo && d.periodo.trim()) ? `PER_${d.periodo.trim()}` : 'PENDENTES';
      }
      if (!grupos.has(chaveGrupo)) grupos.set(chaveGrupo, []);
      grupos.get(chaveGrupo).push({ item: d, idx: idx });
    });

    const chavesOrdenadas = Array.from(grupos.keys()).sort((a, b) => {
      if (a === 'OUTRAS' || a === 'PENDENTES') return 1;
      if (b === 'OUTRAS' || b === 'PENDENTES') return -1;
      if (a.startsWith('SEM_') && b.startsWith('SEM_')) {
        return parseInt(a.slice(4), 10) - parseInt(b.slice(4), 10);
      }
      return a.localeCompare(b);
    });

    const statusClass = {
      aprovada: 'fluxo-aprovada',
      cursando: 'fluxo-cursando',
      pendente: 'fluxo-pendente',
      reprovada: 'fluxo-reprovada'
    };

    fluxoContainer.innerHTML = chavesOrdenadas.map((chave) => {
      let tituloCol = chave;
      if (chave.startsWith('SEM_')) tituloCol = `${chave.slice(4)}º SEMESTRE`;
      else if (chave.startsWith('PER_')) tituloCol = chave.slice(4);
      const cardsHtml = grupos.get(chave).map(({ item, idx }) => {
        const cls = statusClass[item.situacao] || 'fluxo-pendente';
        const notaTxt = typeof item.nota === 'number' ? formatarNotaBR(item.nota) : (item.ch ? `${item.ch}h` : '--');
        const checkHtml = item.situacao === 'aprovada' ? pixelIcon('check', 10) : '';
        return `
          <button type="button" class="fluxo-card ${cls}" draggable="true" ondragstart="iniciarArrastoFluxo(event, ${idx})" ondragend="finalizarArrastoFluxo()" ontouchstart="iniciarToqueFluxo(event, ${idx})" ontouchmove="moverToqueFluxo(event)" ontouchend="finalizarToqueFluxo(event)" onclick="alternarStatusDisciplinaDash(${idx})" title="Clique para alternar situação ou arraste para a lixeira (${escapeHtml(item.nome)})">
            <span class="fluxo-card-nome">${escapeHtml(item.nome)}</span>
            <span class="fluxo-card-meta">
              <span>${escapeHtml(item.codigo || (item.ch ? item.ch + 'h' : ''))}</span>
              <span style="display:inline-flex;align-items:center;gap:2px;font-weight:bold;">${checkHtml}${escapeHtml(notaTxt)}</span>
            </span>
          </button>
        `;
      }).join('');

      return `
        <div class="fluxo-col">
          <div class="fluxo-col-header">${tituloCol}</div>
          ${cardsHtml}
        </div>
      `;
    }).join('');
  }

  function renderizarDashboard() {
    if (!window.QnotaHistoricoParser) return;
    const stats = window.QnotaHistoricoParser.calcularEstatisticasDashboard(disciplinasDashboard, dashboardMeta);

    const bar = document.getElementById('dashProgressBar');
    const lblBar = document.getElementById('dashProgressLabel');
    const lblCurso = document.getElementById('dashCursoNome');
    const statAprov = document.getElementById('dashStatAprovadas');
    const statFaltam = document.getElementById('dashStatFaltam');
    const statMedia = document.getElementById('dashStatMedia');

    if (bar) bar.style.width = `${stats.percentual}%`;
    if (lblBar) lblBar.textContent = `${stats.percentual}% (${stats.chCumprida}h / ${stats.chTotal}h)`;
    if (lblCurso) lblCurso.textContent = (dashboardMeta && dashboardMeta.curso) ? dashboardMeta.curso : 'Progresso Geral';
    if (statAprov) statAprov.textContent = String(stats.aprovadas);
    if (statFaltam) statFaltam.textContent = String(stats.faltam);
    if (statMedia) statMedia.textContent = stats.mediaGeral !== null ? formatarNotaBR(stats.mediaGeral) : '--';

    const lblQtdAprov = document.getElementById('lblQtdAprovadas');
    const lblQtdFaltam = document.getElementById('lblQtdFaltam');
    const lblQtdCursando = document.getElementById('lblQtdCursando');
    const lblQtdTodas = document.getElementById('lblQtdTodas');
    if (lblQtdAprov) lblQtdAprov.textContent = String(stats.aprovadas);
    if (lblQtdFaltam) lblQtdFaltam.textContent = String(stats.faltam);
    if (lblQtdCursando) lblQtdCursando.textContent = String(stats.cursando);
    if (lblQtdTodas) lblQtdTodas.textContent = String(stats.total);

    const tabMap = {
      fluxograma: 'dashTabFluxograma',
      aprovada: 'dashTabAprovadas',
      faltam: 'dashTabFaltam',
      cursando: 'dashTabCursando',
      todas: 'dashTabTodas'
    };
    Object.keys(tabMap).forEach((k) => {
      const el = document.getElementById(tabMap[k]);
      if (el) el.classList.toggle('active', filtroDashboardAtual === k);
    });

    const fluxoWrapper = document.getElementById('dashFluxogramaWrapper');
    const container = document.getElementById('dashListaDisciplinas');
    if (filtroDashboardAtual === 'fluxograma') {
      if (fluxoWrapper) fluxoWrapper.classList.remove('hidden');
      if (container) container.classList.add('hidden');
      renderizarFluxograma();
      return;
    }

    if (fluxoWrapper) fluxoWrapper.classList.add('hidden');
    if (container) container.classList.remove('hidden');
    if (!container) return;

    const filtradas = disciplinasDashboard
      .map((d, idx) => ({ item: d, idx: idx }))
      .filter(({ item }) => {
        if (filtroDashboardAtual === 'aprovada') return item.situacao === 'aprovada';
        if (filtroDashboardAtual === 'faltam') return item.situacao === 'pendente' || item.situacao === 'reprovada';
        if (filtroDashboardAtual === 'cursando') return item.situacao === 'cursando';
        return true;
      });

    if (filtradas.length === 0) {
      const msgVazio = disciplinasDashboard.length === 0
        ? 'Nenhum histórico carregado. Clique em "Carregar Histórico" para importar seu PDF ou texto do Q-Acadêmico/SIGAA.'
        : 'Nenhuma disciplina nesta categoria.';
      container.innerHTML = `<span style="color: #888888; font-style: italic; font-size: 11px;">${msgVazio}</span>`;
      return;
    }

    const badgeInfo = {
      aprovada: { texto: 'Aprovada', cls: 'dash-badge-aprovada' },
      pendente: { texto: 'Falta', cls: 'dash-badge-pendente' },
      cursando: { texto: 'Em curso', cls: 'dash-badge-cursando' },
      reprovada: { texto: 'Reprovada', cls: 'dash-badge-reprovada' }
    };

    container.innerHTML = filtradas.map(({ item, idx }) => {
      const b = badgeInfo[item.situacao] || badgeInfo.pendente;
      const metaPartes = [];
      if (item.codigo) metaPartes.push(item.codigo);
      if (item.ch) metaPartes.push(`${item.ch}h`);
      if (item.periodo) metaPartes.push(item.periodo);
      if (typeof item.nota === 'number') metaPartes.push(`Nota: ${formatarNotaBR(item.nota)}`);

      return `
        <div class="dash-course-item">
          <div class="dash-course-main">
            <span class="dash-course-title">${escapeHtml(item.nome)}</span>
            <span class="dash-course-meta">${escapeHtml(metaPartes.join(' • ') || 'Carga horária padrão')}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
            <button type="button" class="dash-badge ${b.cls}" style="cursor: pointer;" onclick="alternarStatusDisciplinaDash(${idx})" title="Clique para alternar situação">${b.texto}</button>
            <button type="button" class="win2000-btn" style="padding: 2px 5px; font-size: 10px; color: #b00000;" onclick="removerDisciplinaDash(${idx})" title="Remover">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // Exposição controlada para handlers declarativos no HTML
  Object.assign(window, {
    abrirMenuLateral,
    fecharMenuLateral,
    alternarVisao,
    navegarViaMenu,
    abrirModalPerfil,
    fecharModalPerfil,
    selecionarAvatarTemp,
    salvarPerfil,
    abrirModalImportarHistorico,
    fecharModalImportarHistorico,
    processarArquivoHistorico,
    confirmarImportacaoHistorico,
    abrirModalImportarGrade,
    fecharModalImportarGrade,
    processarArquivoGrade,
    confirmarImportacaoGrade,
    iniciarArrastoFluxo,
    finalizarArrastoFluxo,
    permitirSoltarLixeira,
    sairLixeiraFluxo,
    soltarNaLixeiraFluxo,
    iniciarToqueFluxo,
    moverToqueFluxo,
    finalizarToqueFluxo,
    filtrarDashboard,
    removerDisciplinaDash,
    alternarStatusDisciplinaDash,
    abrirModalAddDisciplinaDash,
    fecharModalAddDisciplinaDash,
    confirmarAddDisciplinaDash,
    renderizarListaOptativasGrade,
    selecionarOptativaParaAdicionar,
    adicionarOptativaRapida,
    limparDashboard,
    desfazer,
    refazer,
    fecharJanela,
    mostrarAjuda,
    abrirModalInstituicao,
    fecharModalInst,
    selecionarInst,
    fecharModalSeClicarFora,
    abrirModalSalvarMateria,
    fecharModalSalvarMateria,
    confirmarSalvarMateria,
    abrirModalHistorico,
    fecharModalHistorico,
    limparHistorico,
    carregarMateria,
    excluirMateria,
    desvincularMateriaAtiva,
    alterarPontosExtras,
    abrirModalPontosExtras,
    fecharModalPontosExtras,
    confirmarPontosExtras,
    definirBonusRapido,
    diminuirQtdUFC,
    aumentarQtdUFC,
    diminuirQtd,
    aumentarQtd,
    alterarPesoModal,
    validarPesoModal,
    abrirModalTipoN1,
    fecharModalTipoN1,
    escolherModoN1,
    abrirModalTipoN2,
    fecharModalTipoN2,
    escolherModoN2,
    abrirEditarPeso,
    fecharModalEditarPeso,
    alterarPesoEdit,
    validarNovoPeso,
    salvarNovoPeso,
    abrirModalNota,
    abrirEditarNota,
    toggleSomenteBonus,
    alterarBonusModal,
    zerarBonusModal,
    fecharModalNota,
    confirmarNota,
    removerNota,
    limparAVF,
    limparTudo,
    fecharModalMensagem,
    acaoMsgOk,
    acaoMsgSim,
    acaoMsgNao
  });

  // Inicialização única
  function inicializarQnota() {
    hydratarIconesPixel(document);
    registrarEventos();
    carregarEstadoSalvo();
    carregarPerfilEDashboard();
    carregarUndoSession();
    atualizarBannerInst();
    atualizarTudo();
    atualizarBotoesUndoRedo();
    registrarServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarQnota);
  } else {
    inicializarQnota();
  }
})();
