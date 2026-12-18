/**
 * Parser de Histórico Escolar e Matriz Curricular (Q-Acadêmico IFCE / SIGAA / Texto / PDF / JSON)
 * Extrai disciplinas concluídas, em andamento, reprovadas e pendentes com deduplicação inteligente.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QnotaHistoricoParser = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PRIORIDADE_SITUACAO = {
    aprovada: 4,
    cursando: 3,
    reprovada: 2,
    pendente: 1
  };

  // Matriz Curricular Pré-Definida: Bacharelado em Ciência da Computação (IFCE Aracati - Matriz 4068)
  const MATRIZ_CC_IFCE = [
    { codigo: '13.500.01', semestre: 1, nome: 'INTRODUÇÃO À COMPUTAÇÃO', ch: 40 },
    { codigo: '13.500.02', semestre: 1, nome: 'CÁLCULO DIFERENCIAL E INTEGRAL I', ch: 120 },
    { codigo: '13.500.03', semestre: 1, nome: 'INTRODUÇÃO À PROGRAMAÇÃO', ch: 120 },
    { codigo: '13.500.04', semestre: 1, nome: 'PORTUGUÊS INSTRUMENTAL', ch: 40 },
    { codigo: '13.500.05', semestre: 1, nome: 'MATEMÁTICA DISCRETA', ch: 80 },

    { codigo: '13.500.06', semestre: 2, nome: 'ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES', ch: 80 },
    { codigo: '13.500.07', semestre: 2, nome: 'CÁLCULO DIFERENCIAL E INTEGRAL II', ch: 80 },
    { codigo: '13.500.08', semestre: 2, nome: 'ESTRUTURA DE DADOS', ch: 80 },
    { codigo: '13.500.09', semestre: 2, nome: 'FÍSICA APLICADA', ch: 80 },
    { codigo: '13.500.10', semestre: 2, nome: 'METODOLOGIA DO TRABALHO CIENTÍFICO', ch: 40 },
    { codigo: '13.500.11', semestre: 2, nome: 'INGLÊS INSTRUMENTAL', ch: 40 },

    { codigo: '13.500.12', semestre: 3, nome: 'REDES DE COMPUTADORES I', ch: 80 },
    { codigo: '13.500.13', semestre: 3, nome: 'LINGUAGEM DE PROGRAMAÇÃO I', ch: 80 },
    { codigo: '13.500.14', semestre: 3, nome: 'BANCO DE DADOS I', ch: 80 },
    { codigo: '13.500.15', semestre: 3, nome: 'SISTEMAS OPERACIONAIS', ch: 80 },
    { codigo: '13.500.16', semestre: 3, nome: 'ÁLGEBRA LINEAR', ch: 80 },

    { codigo: '13.500.17', semestre: 4, nome: 'REDES DE COMPUTADORES II', ch: 80 },
    { codigo: '13.500.18', semestre: 4, nome: 'PROGRAMAÇÃO ORIENTADA A OBJETOS', ch: 80 },
    { codigo: '13.500.19', semestre: 4, nome: 'BANCO DE DADOS II', ch: 80 },
    { codigo: '13.500.20', semestre: 4, nome: 'CÁLCULO NUMÉRICO', ch: 80 },
    { codigo: '13.500.21', semestre: 4, nome: 'ADMINISTRAÇÃO APLICADA', ch: 40 },
    { codigo: '13.500.22', semestre: 4, nome: 'ÉTICA PROFISSIONAL', ch: 40 },

    { codigo: '13.500.23', semestre: 5, nome: 'LINGUAGENS FORMAIS E AUTÔMATOS', ch: 80 },
    { codigo: '13.500.24', semestre: 5, nome: 'LINGUAGEM DE PROGRAMAÇÃO II', ch: 80 },
    { codigo: '13.500.25', semestre: 5, nome: 'EMPREENDEDORISMO', ch: 80 },
    { codigo: '13.500.26', semestre: 5, nome: 'PROBABILIDADE E ESTATÍSTICA', ch: 80 },
    { codigo: '13.500.27', semestre: 5, nome: 'ENGENHARIA DE SOFTWARE', ch: 80 },

    { codigo: '13.500.28', semestre: 6, nome: 'CONSTRUÇÃO E ANÁLISE DE ALGORITMOS', ch: 80 },
    { codigo: '13.500.29', semestre: 6, nome: 'INTELIGÊNCIA ARTIFICIAL', ch: 80 },
    { codigo: '13.500.30', semestre: 6, nome: 'SISTEMAS DISTRIBUÍDOS', ch: 120 },
    { codigo: '13.500.31', semestre: 6, nome: 'ANÁLISE E PROJETO DE SISTEMAS', ch: 80 },
    { codigo: '13.500.32', semestre: 6, nome: 'TÓPICOS DE DIREITO PÚBLICO E PRIVADO', ch: 40 },

    { codigo: '13.500.33', semestre: 7, nome: 'DESENVOLVIMENTO WEB', ch: 120 },
    { codigo: '13.500.34', semestre: 7, nome: 'COMPILADORES', ch: 80 },
    { codigo: '13.500.35', semestre: 7, nome: 'TRABALHO DE CONCLUSÃO DE CURSO I', ch: 80 },
    { codigo: '13.500.36', semestre: 7, nome: 'COMPUTAÇÃO GRÁFICA', ch: 80 },
    { codigo: '13.500.37', semestre: 7, nome: 'GERÊNCIA DE PROJETOS', ch: 40 },

    { codigo: '13.500.38', semestre: 8, nome: 'PROJETO SOCIAL', ch: 120 },
    { codigo: '13.500.39', semestre: 8, nome: 'TRABALHO DE CONCLUSÃO DE CURSO II', ch: 80 }
  ];

  function obterMatrizPreDefinida() {
    return MATRIZ_CC_IFCE.map((d) => ({
      codigo: d.codigo,
      semestre: d.semestre,
      nome: d.nome,
      ch: d.ch,
      periodo: '',
      nota: null,
      situacao: 'pendente'
    }));
  }

  function normalizarTexto(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
  }

  function mapearSituacao(textoSit) {
    const norm = normalizarTexto(textoSit);
    if (/\b(APROVAD[AO]?|APR|DISPENSAD[AO]?|APROVEITAD[AO]?|APROV\.|ISENT[AO]?|CONCLUID[AO]?|CUMPRID[AO]?)\b/.test(norm)) {
      return 'aprovada';
    }
    if (/\b(MATRICULAD[AO]?|CURSAND[AO]?|EM CURSO|MATR\.?)\b/.test(norm)) {
      return 'cursando';
    }
    if (/\b(REPROVAD[AO]?|REPF|REPN|REP\.|TRANCAD[AO]?)\b/.test(norm)) {
      return 'reprovada';
    }
    if (/\b(NAO CURSAD[AO]?|PENDENT[EA]?|A CURSAR)\b/.test(norm)) {
      return 'pendente';
    }
    return null;
  }

  function extrairMetadados(texto) {
    const meta = {
      curso: '',
      coefRendimento: null,
      chPrevista: null,
      chCumprida: null
    };

    const mCurso = texto.match(/Curso:\s*([^\r\n]+?)(?:\s+e-MEC:|\r|\n|$)/i);
    if (mCurso) meta.curso = mCurso[1].trim();

    const mCoef = texto.match(/Coef\.\s*Rendimento:\s*(\d+[.,]\d+)/i);
    if (mCoef) {
      const val = parseFloat(mCoef[1].replace(',', '.'));
      if (!isNaN(val)) meta.coefRendimento = val;
    } else {
      const mIra = texto.match(/IRA\s*-\s*Individual:\s*(\d+[.,]\d+)/i);
      if (mIra) {
        const valIra = parseFloat(mIra[1].replace(',', '.'));
        if (!isNaN(valIra)) meta.coefRendimento = valIra;
      }
    }

    return meta;
  }

  /**
   * Parser exato para linhas do Histórico Escolar do Q-Acadêmico (IFCE).
   * Exemplos suportados:
   *  - "2024/1 1 13.500.02 OBR CÁLCULO DIFERENCIAL E INTEGRAL I 120 5,4 81 Aprovado"
   *  - "2024/1 1 13.500.02 OBR CÁLCULO DIFERENCIAL E INTEGRAL I 120 0 5,4 81 Aprovado"
   *  - "4 13.500.17 OBR REDES DE COMPUTADORES II 80 - - Não Cursada"
   *  - "2026/2 5 13.500.25 OBR EMPREENDEDORISMO 80 - 80 Cursando"
   */
  function parseLinhaQAcademicoIFCE(linhaRaw) {
    const linha = String(linhaRaw || '').replace(/\bRASCUNHO\b/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (!linha) return null;

    const regexIFCE = /^(?:(\d{4}\/\d)\s+)?(\d{1,2})\s+(\d{2}\.\d{3}\.\d{2})\s+(OBR|OPT|EST|TCC|COMP)\s+(.+?)\s+(\d{2,3})(?:\s+\d{1,3})?\s+(-|\d+(?:[.,]\d+)?)\s+(-|\d+(?:[.,]\d+)?)\s+(Aprovado|Reprovado|Cursando|N[aã]o\s+Cursada|Dispensado|Trancado|Aproveitado)\b/i;
    const m = linha.match(regexIFCE);
    if (!m) return null;

    const periodo = m[1] || '';
    const semestre = parseInt(m[2], 10) || null;
    const codigo = m[3];
    const nome = m[5].trim();
    const ch = parseInt(m[6], 10) || 60;
    const notaStr = m[7];
    const sitStr = m[9];

    const nota = notaStr === '-' ? null : Math.round(parseFloat(notaStr.replace(',', '.')) * 100) / 100;
    const situacao = mapearSituacao(sitStr) || 'pendente';

    return {
      codigo: codigo,
      semestre: semestre,
      nome: nome,
      ch: ch,
      periodo: periodo,
      nota: isNaN(nota) ? null : nota,
      situacao: situacao
    };
  }

  function extrairPeriodoGenerico(linha) {
    const m = linha.match(/\b(20\d{2}[./-][12])\b/);
    return m ? m[1].replace('-', '.').replace('/', '.') : '';
  }

  function extrairCargaHorariaGenerica(linha) {
    const mH = linha.match(/\b(\d{2,3})\s*(?:H|HR|HRS|HORAS?)\b/i);
    if (mH) {
      const val = parseInt(mH[1], 10);
      if (val >= 15 && val <= 400) return val;
    }
    return 0;
  }

  function extrairNotaGenerica(linha, ch) {
    const limpa = linha.replace(/\b20\d{2}[./-][12]\b/g, ' ');
    const matches = limpa.match(/\b(?:10(?:[.,]0{1,2})?|[0-9][.,]\d{1,2})\b/g);
    if (matches && matches.length > 0) {
      const val = parseFloat(matches[matches.length - 1].replace(',', '.'));
      if (!isNaN(val) && val >= 0 && val <= 10 && val !== ch) {
        return Math.round(val * 100) / 100;
      }
    }
    return null;
  }

  function parseLinhaGenerica(linhaRaw) {
    const linha = String(linhaRaw || '').replace(/\bRASCUNHO\b/gi, '').trim();
    if (linha.length < 4) return null;

    const linhaNorm = normalizarTexto(linha);
    if (/^(DISCIPLINA|COMPONENTE CURRICULAR|CODIGO|CARGA HORARIA|SITUACAO|MEDIA|PERIODO|HISTORICO ESCOLAR|DOCENTE:|INSTITUTO FEDERAL|UNIVERSIDADE FEDERAL|TOTAL|PER\.\s*LETIVO)/.test(linhaNorm)) {
      return null;
    }
    if (/(CNPJ|CEP:|RODOVIA|CAMPUS\s+|CH\.\s*CUMPRIDA|PREVISTA|CURSADA\s+\d|COEF\.\s*RENDIMENTO|RASCUNHO)/.test(linhaNorm)) {
      return null;
    }

    if (linha.indexOf('|') !== -1) {
      const partes = linha.split('|').map((p) => p.trim()).filter(Boolean);
      if (partes.length >= 2) {
        const sit = mapearSituacao(linhaNorm) || 'pendente';
        const ch = extrairCargaHorariaGenerica(linha) || 60;
        const nota = extrairNotaGenerica(linha, ch);
        const periodo = extrairPeriodoGenerico(linha);
        const nome = partes[0];
        if (nome.length >= 2) {
          return {
            codigo: '',
            semestre: null,
            nome: nome,
            ch: ch,
            periodo: periodo,
            nota: nota,
            situacao: sit
          };
        }
      }
    }

    const situacao = mapearSituacao(linhaNorm);
    const matchCodigo = linha.match(/\b([A-Z]{2,5}\.?\d{2,5}|\d{2}\.\d{3}\.\d{2,3})\b/);
    const codigo = matchCodigo ? matchCodigo[1] : '';
    if (!situacao && !codigo) return null;

    const periodo = extrairPeriodoGenerico(linha);
    const ch = extrairCargaHorariaGenerica(linha);
    const nota = extrairNotaGenerica(linha, ch);

    let nome = linha;
    if (codigo) nome = nome.replace(codigo, ' ');
    if (periodo) nome = nome.replace(new RegExp(periodo.replace('.', '[./-]'), 'g'), ' ');
    nome = nome
      .replace(/\b(APROVAD[AO]?|APR|DISPENSAD[AO]?|APROVEITAD[AO]?|ISENT[AO]?|CONCLUID[AO]?|CUMPRID[AO]?|MATRICULAD[AO]?|CURSAND[AO]?|EM CURSO|REPROVAD[AO]?|REPF|REPN|TRANCAD[AO]?|PENDENT[EA]?|A CURSAR|N[AÃ]O CURSAD[AO]?|OBRIGAT[ÓO]RI[AO]|OPTATIV[AO]|OBR|OPT)\b/gi, ' ')
      .replace(/\b\d{2,3}\s*(?:H|HR|HRS|HORAS?)\b/gi, ' ')
      .replace(/\b(?:10(?:[.,]0{1,2})?|[0-9][.,]\d{1,2})\b/g, ' ')
      .replace(/[|•;\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '')
      .trim();

    if (!nome || nome.length < 3 || !/[A-Za-zÀ-ÿ]{3,}/.test(nome)) return null;

    return {
      codigo: codigo,
      semestre: null,
      nome: nome,
      ch: ch > 0 ? ch : 60,
      periodo: periodo,
      nota: nota,
      situacao: situacao || 'pendente'
    };
  }

  function adicionarOuAtualizarComPrioridade(mapa, item) {
    const chave = item.codigo ? normalizarTexto(item.codigo) : normalizarTexto(item.nome);
    const existente = mapa.get(chave);
    if (!existente) {
      mapa.set(chave, item);
      return;
    }

    const prioNova = PRIORIDADE_SITUACAO[item.situacao] || 0;
    const prioAtual = PRIORIDADE_SITUACAO[existente.situacao] || 0;

    if (prioNova > prioAtual) {
      mapa.set(chave, item);
    } else if (prioNova === prioAtual && item.periodo > existente.periodo) {
      mapa.set(chave, item);
    }
  }

  function ehLinhaIgnorarSIGAA(linha) {
    if (!linha) return true;
    const norm = normalizarTexto(linha);
    if (/^(DOCENTE\(S\)|SIGAA|UFC\s*-|PROGRAD|AV\.\s+DA\s+UNIVERSIDADE|HISTORICO\s+ESCOLAR|NOME:|DADOS\s+(PESSOAIS|DO\s+CURSO|DA\s+INSTITUICAO|DO\s+DISCENTE)|ANO\/PERIODO|LETIVO|COMPONENTE\s+CURRICULAR|PAGINA|PARA\s+VERIFICAR|PREENCHA\s+O|LEGENDA:|TRANCAMENTO|MATRICULA\s+INSTITUCIONAL|EQUIVALENCIAS:|ATENCAO,|CUMPRIU\s+[A-Z]{2,4}\d{3,4}|CARGA\s+HORARIA|EXIGIDO|CURSO:|MODALIDADE:|HABILITACAO:|GRAU\s+ACADEMICO:|MUNICIPIO:|CODIGO\s+INEP:|RECONHECIMENTO|ATO\s+NORMATIVO:|ENFASE:|CURRICULO:|TURNO:|ENDERECO:|CREDENCIAMENTO|FORMA\s+DE\s+INGRESSO:|STATUS:|CONTAGEM\s+DE|TIPO\s+DE\s+SAIDA:|DATA\s+D|TRABALHO\s+DE\s+CONCLUSAO:|IRA\s*-|PRAZO\s+PARA|PARTICIPACAO\s+ENADE:|IDENTIDADE:|ORGAO\s+EMISSOR:|NACIONALIDADE:|BAIRRO:|UF:|FILIACAO|\*:)/.test(norm)) {
      return true;
    }
    if (/^\d{2}\/\d{2}\/\d{4}\s+[àa]s\s+\d{2}:\d{2}/i.test(linha)) return true;
    if (/^[0-9a-f]{8,}\.?$/i.test(linha)) return true;
    return false;
  }

  function mapearSituacaoSIGAA(sitStr) {
    const norm = normalizarTexto(sitStr);
    if (/\b(APROVAD[AO]?|DISPENSAD[AO]?|APROVEITAD[AO]?|CUMPRID[AO]?|ISENT[AO]?)\b/.test(norm)) return 'aprovada';
    if (/\b(MATRICULAD[AO]?|CURSAND[AO]?|EM CURSO)\b/.test(norm)) return 'cursando';
    if (/\b(REPROVAD[AO]?|TRANCAD[AO]?)\b/.test(norm)) return 'reprovada';
    return 'pendente';
  }

  function parseHistoricoSIGAA(linhasBrutas, textoCompleto) {
    const ehSIGAA = /SIGAA|COMPONENTES\s+CURRICULARES\s+CURSADOS\/CURSANDO|COMPONENTES\s+CURRICULARES\s+OBRIGAT[ÓO]RIOS\s+PENDENTES/i.test(textoCompleto);
    if (!ehSIGAA) return null;

    const mapa = new Map();
    let secao = 'none'; // 'cursados' | 'pendentes'
    let periodoAtual = '';
    let nomePendente = '';

    const reCursadoMetrica = /^(?:(20\d{2}[./][12])\s+)?(?:([*e&#@§])\s+)?([A-Z]{2,4}\d{3,4})\s+(?:(.+?)\s+)?(\d{1,3}(?:[.,]\d{1,2})?)\s+([0-9]{1,2}[A-Z]?|--)\s+(\d{1,3}(?:[.,]\d{1,2})?|--)\s+(\d{1,2}(?:[.,]\d{1,2})?|--)\s+(APROVADO(?:\s+M[ÉE]DIA|\s+NOTA)?|REPROVADO(?:\s+M[ÉE]DIA|\s+FALTA|\s+NOTA)?|MATRICULADO|TRANCADO|DISPENSADO|APROVEITADO|CUMPRIDO)\b/i;
    const rePendente = /^([A-Z]{2,4}\d{3,4})\s+(.+?)(?:\s+(Matriculado|Em Curso|Pendente))?\s+(\d{1,3})\s*h\b/i;

    for (let i = 0; i < linhasBrutas.length; i++) {
      const linha = linhasBrutas[i].replace(/\s{2,}/g, ' ').trim();
      if (!linha) continue;

      const norm = normalizarTexto(linha);
      if (/COMPONENTES\s+CURRICULARES\s+CURSADOS\/CURSANDO/.test(norm)) {
        secao = 'cursados';
        nomePendente = '';
        continue;
      }
      if (/COMPONENTES\s+CURRICULARES\s+OBRIGATORIOS\s+PENDENTES/.test(norm)) {
        secao = 'pendentes';
        nomePendente = '';
        continue;
      }
      if (/^(EQUIVALENCIAS:|TRANCAMENTOS|ATENCAO,|CUMPRIU\s+)/.test(norm)) {
        if (secao === 'pendentes') secao = 'none';
        nomePendente = '';
        continue;
      }

      if (secao === 'none') continue;

      if (secao === 'pendentes') {
        const mp = linha.match(rePendente);
        if (mp) {
          const cod = mp[1].toUpperCase();
          const nome = mp[2].trim();
          const sitRaw = mp[3] || '';
          const ch = parseInt(mp[4], 10) || 60;
          adicionarOuAtualizarComPrioridade(mapa, {
            codigo: cod,
            semestre: null,
            nome: nome,
            ch: ch,
            periodo: '',
            nota: null,
            situacao: /matriculado|em curso/i.test(sitRaw) ? 'cursando' : 'pendente',
            obrigatoria: true
          });
        }
        continue;
      }

      // secao === 'cursados'
      if (/^20\d{2}[./][12]$/.test(linha)) {
        periodoAtual = linha.replace('/', '.');
        continue;
      }

      if (ehLinhaIgnorarSIGAA(linha)) {
        continue;
      }

      // Remove trecho "Docente(s): ..." caso tenha sido mesclado na mesma linha pelo PDF.js
      const linhaSemDocente = linha.replace(/Docente\(s\):.*?(?=\s+\d{1,3}\.\d{2}\s+[0-9A-Z\-]+)/i, ' ').replace(/\s{2,}/g, ' ').trim();

      const mc = linhaSemDocente.match(reCursadoMetrica);
      if (mc) {
        const per = (mc[1] ? mc[1].replace('/', '.') : '') || periodoAtual;
        if (per) periodoAtual = per;
        const marcador = mc[2] || '';
        const cod = mc[3].toUpperCase();
        const nomeInline = (mc[4] || '').replace(/Docente\(s\):.*$/i, '').trim();
        const nomeFinal = (nomeInline.length >= 3 && /[A-Za-zÀ-ÿ]{3,}/.test(nomeInline))
          ? nomeInline
          : (nomePendente || cod);
        const ch = Math.round(parseFloat(mc[5].replace(',', '.'))) || 60;
        const notaRaw = mc[8];
        const nota = notaRaw === '--' ? null : Math.round(parseFloat(notaRaw.replace(',', '.')) * 100) / 100;
        const situacao = mapearSituacaoSIGAA(mc[9]);
        const obrigatoria = !/[*&#§]/.test(marcador);

        adicionarOuAtualizarComPrioridade(mapa, {
          codigo: cod,
          semestre: null,
          nome: nomeFinal,
          ch: ch,
          periodo: per,
          nota: (nota !== null && !isNaN(nota)) ? nota : null,
          situacao: situacao,
          obrigatoria: obrigatoria
        });
        nomePendente = '';
        continue;
      }

      // Linha de nome da disciplina (vem imediatamente acima da linha com código/CH/nota no SIGAA)
      if (!/\b\d{1,3}\.\d{2}\b/.test(linha) && !/^Docente/i.test(linha) && /[A-Za-zÀ-ÿ]{3,}/.test(linha) && linha.length <= 95) {
        nomePendente = linha.replace(/^(20\d{2}[./][12]\s+)?(?:[*e&#@§]\s+)?/, '').trim();
      }
    }

    return mapa.size > 0 ? mapa : null;
  }

  function parseHistoricoCompleto(conteudo) {
    const texto = String(conteudo || '').trim();
    if (!texto) return { disciplinas: [], metadata: { curso: '', coefRendimento: null } };

    const metadata = extrairMetadados(texto);

    // 1. JSON direto
    if (texto.startsWith('{') || texto.startsWith('[')) {
      try {
        const parsed = JSON.parse(texto);
        const lista = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.disciplinas) ? parsed.disciplinas : null);
        if (lista) {
          const mapaJson = new Map();
          lista
            .filter((d) => d && d.nome)
            .forEach((d) => {
              adicionarOuAtualizarComPrioridade(mapaJson, {
                codigo: String(d.codigo || ''),
                semestre: typeof d.semestre === 'number' ? d.semestre : null,
                nome: String(d.nome).trim(),
                ch: Number(d.ch) > 0 ? Number(d.ch) : 60,
                periodo: String(d.periodo || ''),
                nota: typeof d.nota === 'number' ? d.nota : null,
                situacao: ['aprovada', 'cursando', 'pendente', 'reprovada'].includes(d.situacao) ? d.situacao : 'pendente'
              });
            });
          return { disciplinas: Array.from(mapaJson.values()), metadata: metadata };
        }
      } catch (e) {
        // segue para parser textual
      }
    }

    // 2. HTML salvo
    let textoLimpo = texto;
    if (/<(table|tr|td|html|body)/i.test(texto)) {
      textoLimpo = texto
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<\/tr>/gi, '\n')
        .replace(/<\/t[dh]>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ');
    }

    const linhasBrutasRaw = textoLimpo.split(/\r?\n/).map((l) => l.replace(/\bRASCUNHO\b/gi, '').trim()).filter(Boolean);

    // 2.5 Parser dedicado para Histórico Escolar do SIGAA (UFC)
    const mapaSIGAA = parseHistoricoSIGAA(linhasBrutasRaw, textoLimpo);
    if (mapaSIGAA && mapaSIGAA.size > 0) {
      const disciplinasSIGAA = Array.from(mapaSIGAA.values()).sort((a, b) => {
        const perA = a.periodo || '9999.9';
        const perB = b.periodo || '9999.9';
        if (perA !== perB) return perA.localeCompare(perB);
        return (a.codigo || a.nome).localeCompare(b.codigo || b.nome);
      });
      return { disciplinas: disciplinasSIGAA, metadata: metadata };
    }

    const linhasBrutas = textoLimpo.split(/\r?\n/);
    // Une linhas quebradas pelo PDF.js quando o código aparece em uma linha e a situação na seguinte
    const linhas = [];
    for (let i = 0; i < linhasBrutas.length; i++) {
      let atual = linhasBrutas[i].replace(/\bRASCUNHO\b/gi, '').trim();
      if (!atual) continue;
      if (/\d{2}\.\d{3}\.\d{2}/.test(atual) && !/(Aprovado|Reprovado|Cursando|N[aã]o\s+Cursada|Dispensado|Trancado|Aproveitado)\b/i.test(atual)) {
        let j = i + 1;
        while (j < linhasBrutas.length && j <= i + 2) {
          const prox = linhasBrutas[j].replace(/\bRASCUNHO\b/gi, '').trim();
          if (!prox || /^Docente:/i.test(prox)) break;
          if (/^\d{4}\/\d\s+\d/.test(prox) || /\d{2}\.\d{3}\.\d{2}/.test(prox)) break;
          atual += ' ' + prox;
          i = j;
          if (/(Aprovado|Reprovado|Cursando|N[aã]o\s+Cursada|Dispensado|Trancado|Aproveitado)\b/i.test(atual)) break;
          j++;
        }
      }
      linhas.push(atual);
    }

    const mapaIFCE = new Map();
    const mapaGen = new Map();

    for (let i = 0; i < linhas.length; i++) {
      const itemIFCE = parseLinhaQAcademicoIFCE(linhas[i]);
      if (itemIFCE) {
        adicionarOuAtualizarComPrioridade(mapaIFCE, itemIFCE);
        continue;
      }

      if (mapaIFCE.size === 0) {
        const itemGen = parseLinhaGenerica(linhas[i]);
        if (itemGen) {
          adicionarOuAtualizarComPrioridade(mapaGen, itemGen);
        }
      }
    }

    const mapa = mapaIFCE.size > 0 ? mapaIFCE : mapaGen;

    const disciplinas = Array.from(mapa.values()).sort((a, b) => {
      const semA = a.semestre || 99;
      const semB = b.semestre || 99;
      if (semA !== semB) return semA - semB;
      return (a.codigo || a.nome).localeCompare(b.codigo || b.nome);
    });

    return { disciplinas: disciplinas, metadata: metadata };
  }

  function parseHistoricoTexto(conteudo) {
    return parseHistoricoCompleto(conteudo).disciplinas;
  }

  function calcularEstatisticasDashboard(disciplinas, meta) {
    const lista = Array.isArray(disciplinas) ? disciplinas : [];
    let aprovadas = 0;
    let cursando = 0;
    let pendentes = 0;
    let reprovadas = 0;
    let chTotal = 0;
    let chCumprida = 0;
    let somaNotas = 0;
    let qtdNotas = 0;

    for (let i = 0; i < lista.length; i++) {
      const d = lista[i];
      const ch = Number(d.ch) > 0 ? Number(d.ch) : 60;
      chTotal += ch;

      if (d.situacao === 'aprovada') {
        aprovadas += 1;
        chCumprida += ch;
        if (typeof d.nota === 'number' && !isNaN(d.nota)) {
          somaNotas += d.nota;
          qtdNotas += 1;
        }
      } else if (d.situacao === 'cursando') {
        cursando += 1;
      } else if (d.situacao === 'reprovada') {
        reprovadas += 1;
      } else {
        pendentes += 1;
      }
    }

    const total = lista.length;
    const faltam = pendentes + reprovadas;
    const percentual = chTotal > 0
      ? Math.round((chCumprida / chTotal) * 100)
      : (total > 0 ? Math.round((aprovadas / total) * 100) : 0);

    const mediaGeral = (meta && typeof meta.coefRendimento === 'number')
      ? meta.coefRendimento
      : (qtdNotas > 0 ? (somaNotas / qtdNotas) : null);

    return {
      total: total,
      aprovadas: aprovadas,
      cursando: cursando,
      pendentes: pendentes,
      reprovadas: reprovadas,
      faltam: faltam,
      chTotal: chTotal,
      chCumprida: chCumprida,
      percentual: percentual,
      mediaGeral: mediaGeral
    };
  }

  function carregarPdfJs() {
    if (typeof window !== 'undefined' && window.pdfjsLib) {
      return Promise.resolve(window.pdfjsLib);
    }
    return new Promise((resolve, reject) => {
      if (typeof document === 'undefined') {
        reject(new Error('Ambiente sem suporte a DOM para PDF.'));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('Não foi possível inicializar o leitor de PDF.'));
        }
      };
      script.onerror = () => {
        reject(new Error('Sem conexão para baixar o leitor de PDF. Você pode copiar e colar o texto do histórico diretamente.'));
      };
      document.head.appendChild(script);
    });
  }

  async function extrairTextoDePDF(file) {
    const pdfjsLib = await carregarPdfJs();
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const paginasTexto = [];

    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const linhasMap = new Map();

      content.items.forEach((item) => {
        const str = (item.str || '').trim();
        if (!str || /^RASCUNHO$/i.test(str)) return;
        const y = Math.round((item.transform && item.transform[5]) || 0);
        let chaveY = y;
        for (const existingY of linhasMap.keys()) {
          if (Math.abs(existingY - y) <= 5) {
            chaveY = existingY;
            break;
          }
        }
        if (!linhasMap.has(chaveY)) linhasMap.set(chaveY, []);
        linhasMap.get(chaveY).push({ x: (item.transform && item.transform[4]) || 0, str: str });
      });

      const ysOrdenados = Array.from(linhasMap.keys()).sort((a, b) => b - a);
      ysOrdenados.forEach((yKey) => {
        const itensLinha = linhasMap.get(yKey).sort((a, b) => a.x - b.x);
        const linhaTexto = itensLinha.map((it) => it.str).join(' ').replace(/\s{2,}/g, ' ').trim();
        if (linhaTexto) paginasTexto.push(linhaTexto);
      });
    }

    return paginasTexto.join('\n');
  }

  function detectarCabecalhoSemestre(linhaNorm) {
    const m = linhaNorm.match(/^(?:(\d{1,2})\s*[º°]?\s*(?:SEMESTRE|PERIODO|SEM\.?|PER\.?)|(?:SEMESTRE|PERIODO)\s*[:\-]?\s*(\d{1,2}))\b/);
    if (m) {
      const n = parseInt(m[1] || m[2], 10);
      if (n >= 1 && n <= 12) return n;
    }
    return null;
  }

  function detectarSecaoOptativa(linhaNorm) {
    if (/(?:^|\b)(?:DISCIPLINAS?|COMPONENTES?)?\s*(?:OPTATIVAS?|ELETIVAS?)(?:\b|$)/.test(linhaNorm) && !/\d{2}\.\d{3}\.\d{2}/.test(linhaNorm)) {
      return true;
    }
    if (/(?:^|\b)(?:DISCIPLINAS?|COMPONENTES?)?\s*OBRIGATORIAS?(?:\b|$)/.test(linhaNorm) && !/\d{2}\.\d{3}\.\d{2}/.test(linhaNorm)) {
      return false;
    }
    return null;
  }

  function parseLinhaGrade(linhaRaw, semestreAtual, secaoOptativa) {
    const linha = String(linhaRaw || '').replace(/\bRASCUNHO\b/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (linha.length < 4) return null;

    // 1. Se vier no formato de linha do histórico IFCE, reaproveita
    const itemIFCE = parseLinhaQAcademicoIFCE(linha);
    if (itemIFCE) {
      const ehOpt = secaoOptativa || /\b(OPT|COMP)\b/i.test(linha);
      itemIFCE.obrigatoria = !ehOpt;
      return itemIFCE;
    }

    const linhaNorm = normalizarTexto(linha);
    if (/^(DISCIPLINA|COMPONENTE CURRICULAR|CODIGO|CARGA HORARIA|SITUACAO|MEDIA|PERIODO|MATRIZ CURRICULAR|GRADE CURRICULAR|HISTORICO|DOCENTE:|INSTITUTO FEDERAL|UNIVERSIDADE FEDERAL|TOTAL|SUBTOTAL|PRE-REQUISITO|EQUIVALENCIA)/.test(linhaNorm)) {
      return null;
    }
    if (/(CNPJ|CEP:|RODOVIA|CAMPUS\s+|CH\.\s*CUMPRIDA|PREVISTA|COEF\.\s*RENDIMENTO|RASCUNHO|PAGINA:\s*\d+|PORTARIA|RECONHECIMENTO|ATIVIDADES?\s+COMPLEMENTAR|CREDITOS?|MINIMA|EMENTA|OBSERVA)/.test(linhaNorm)) {
      return null;
    }

    const ehOptativaLinha = Boolean(secaoOptativa) || /\b(OPT|OP|OPTATIV[AO]S?|ELETIV[AO]S?|COMP|COMPLEMENTAR)\b/.test(linhaNorm);

    // 2. Formato "1 13.500.01 [OBR|OPT] NOME DA DISCIPLINA [OBR|OPT] 80[h] ..."
    const mGradeIFCE = linha.match(/^(?:(\d{1,2}|-)\s+)?(\d{2}\.\d{3}\.\d{2})\s+(?:(OBR|OPT|OP|EST|TCC|COMP)\s+)?(.+)$/i);
    if (mGradeIFCE) {
      const semRaw = mGradeIFCE[1];
      const sem = (semRaw && semRaw !== '-') ? parseInt(semRaw, 10) : semestreAtual;
      const codigo = mGradeIFCE[2];
      const tipoToken = (mGradeIFCE[3] || '').toUpperCase();
      let resto = (mGradeIFCE[4] || '').trim();

      // Extrai CH válida (20..400) evitando créditos pequenos como 2, 4, 6
      let ch = 0;
      const numsCH = resto.match(/\b(\d{2,3})\s*(?:H|HR|HRS)?\b/gi);
      if (numsCH) {
        for (let k = 0; k < numsCH.length; k++) {
          const v = parseInt(numsCH[k], 10);
          if (v >= 20 && v <= 400) {
            ch = v;
            break;
          }
        }
      }

      let nome = resto
        .replace(/\b(OBR|OPT|OP|EST|TCC|COMP|OBRIGAT[ÓO]RI[AO]|OPTATIV[AO]|ELETIV[AO])\b/gi, ' ')
        .replace(/\b\d{1,3}\s*(?:H|HR|HRS)?\b/gi, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (nome.length >= 3 && /[A-Za-zÀ-ÿ]{3,}/.test(nome)) {
        const semZeroOuTraco = semRaw === '0' || semRaw === '-';
        const naoObr = Boolean(secaoOptativa) || semZeroOuTraco || (tipoToken && tipoToken !== 'OBR') || ehOptativaLinha;
        return {
          codigo: codigo,
          semestre: (sem >= 1 && sem <= 12) ? sem : semestreAtual,
          nome: nome,
          ch: ch > 0 ? ch : 60,
          periodo: '',
          nota: null,
          situacao: mapearSituacao(linhaNorm) || 'pendente',
          obrigatoria: !naoObr
        };
      }
    }

    // 3. Formato SIGAA/genérico com código alfanumérico ou delimitado por "|"
    if (linha.indexOf('|') !== -1) {
      const partes = linha.split('|').map((p) => p.trim()).filter(Boolean);
      if (partes.length >= 1 && partes[0].length >= 3 && /[A-Za-zÀ-ÿ]{3,}/.test(partes[0])) {
        const ch = extrairCargaHorariaGenerica(linha) || 60;
        const mSem = linhaNorm.match(/\b(\d{1,2})\s*[º°]?\s*(?:SEMESTRE|PERIODO|SEM)\b/);
        const sem = mSem ? parseInt(mSem[1], 10) : semestreAtual;
        return {
          codigo: '',
          semestre: (sem >= 1 && sem <= 12) ? sem : semestreAtual,
          nome: partes[0],
          ch: ch,
          periodo: '',
          nota: null,
          situacao: mapearSituacao(linhaNorm) || 'pendente',
          obrigatoria: !ehOptativaLinha
        };
      }
    }

    const matchCodigo = linha.match(/\b([A-Z]{2,5}\.?\d{2,5}|\d{2}\.\d{3}\.\d{2,3})\b/);
    const codigo = matchCodigo ? matchCodigo[1] : '';
    const ch = extrairCargaHorariaGenerica(linha);
    const sit = mapearSituacao(linhaNorm);

    if (!codigo && !ch && !sit) return null;

    let nome = linha;
    if (codigo) nome = nome.replace(codigo, ' ');
    nome = nome
      .replace(/\b(OBR|OPT|EST|TCC|COMP|OBRIGAT[ÓO]RI[AO]|OPTATIV[AO]|ELETIV[AO]|APROVAD[AO]?|PENDENT[EA]?|A CURSAR|N[AÃ]O CURSAD[AO]?|CURSAND[AO]?|REPROVAD[AO]?)\b/gi, ' ')
      .replace(/\b\d{2,3}\s*(?:H|HR|HRS|HORAS?)\b/gi, ' ')
      .replace(/[|•;\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '')
      .trim();

    if (!nome || nome.length < 3 || !/[A-Za-zÀ-ÿ]{3,}/.test(nome)) return null;

    return {
      codigo: codigo,
      semestre: semestreAtual,
      nome: nome,
      ch: ch > 0 ? ch : 60,
      periodo: '',
      nota: null,
      situacao: sit || 'pendente',
      obrigatoria: !ehOptativaLinha
    };
  }

  function parseLinhaMatrizIFCE(linhaRaw) {
    const linha = String(linhaRaw || '').replace(/\bRASCUNHO\b/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (!linha) return null;

    // Formato Matriz Curricular Q-Acadêmico (IFCE):
    // Ex: "1 13.500.01 INTRODUÇÃO À COMPUTAÇÃO ESP N - 2 0 40"
    // Ex: "8 13.500.48 SISTEMAS DE INFORMAÇÕES GEOGRÁFICAS 80 13.500.19 + 13.500.24 COM S - 4 0"
    const m = linha.match(/^(\d{1,2})\s+(\d{2}\.\d{3}\.\d{2})\s+(.+?)\s+(ESP|COM|DIV)\s+([SN])\s+(?:-|S|N)\s+(\d{1,2})\s+(\d{1,2})(?:\s+(\d{2,3}))?(?:\s+.*)?$/i);
    if (!m) return null;

    const semestre = parseInt(m[1], 10) || null;
    const codigo = m[2];
    let descBruta = m[3] || '';
    const optFlag = m[5].toUpperCase();
    let ch = m[8] ? parseInt(m[8], 10) : 0;

    // Se a CH (40, 80, 120) veio antes de ESP/COM/DIV por causa de quebra de coluna no PDF
    if (!ch || ch < 20 || ch > 400) {
      const mChAntes = descBruta.match(/\b(20|30|40|60|64|80|100|120|160|180|200|240)\b(?!.*\b(20|30|40|60|64|80|100|120|160|180|200|240)\b)/);
      if (mChAntes) {
        ch = parseInt(mChAntes[1], 10);
      }
    }

    // Limpa códigos de pré-requisitos/equivalentes e números de CH que possam ter ficado na descrição
    let nome = descBruta
      .replace(/\b\d{2}\.\d{3}\.\d{1,2}\b/g, ' ')
      .replace(/\bgrupo\s*\d+\b/gi, ' ')
      .replace(/\+/g, ' ')
      .replace(/\b(20|30|40|60|64|80|100|120|160|180|200|240)\b\s*$/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!nome || nome.length < 3 || !/[A-Za-zÀ-ÿ]{3,}/.test(nome)) return null;

    return {
      codigo: codigo,
      semestre: (semestre >= 1 && semestre <= 12) ? semestre : null,
      nome: nome,
      ch: (ch >= 20 && ch <= 400) ? ch : 60,
      periodo: '',
      nota: null,
      situacao: 'pendente',
      obrigatoria: optFlag !== 'S'
    };
  }

  function parseGradeCompleto(conteudo) {
    const texto = String(conteudo || '').trim();
    if (!texto) return { disciplinas: [], optativas: [], metadata: { curso: '', coefRendimento: null } };

    const metadata = extrairMetadados(texto);
    if (!metadata.curso) {
      const mCursoMatriz = texto.match(/\b\d{4,6}\s*-\s*(Bacharelado[^\r\n]+|Licenciatura[^\r\n]+|Tecnologia[^\r\n]+|Engenharia[^\r\n]+)/i);
      if (mCursoMatriz) metadata.curso = mCursoMatriz[1].trim();
    }

    let textoLimpo = texto;
    if (/<(table|tr|td|html|body)/i.test(texto)) {
      textoLimpo = texto
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<\/tr>/gi, '\n')
        .replace(/<\/t[dh]>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ');
    }

    // Pré-junção de linhas quebradas no PDF da Matriz Curricular (quando pré-requisito separa o nome de ESP/COM/DIV)
    const linhasRaw = textoLimpo.split(/\r?\n/);
    const linhas = [];
    for (let i = 0; i < linhasRaw.length; i++) {
      let atual = linhasRaw[i].replace(/\bRASCUNHO\b/gi, '').trim();
      if (!atual) continue;
      if (/^\d{1,2}\s+\d{2}\.\d{3}\.\d{2}\b/.test(atual) && !/\b(ESP|COM|DIV)\s+[SN]\b/i.test(atual)) {
        let j = i + 1;
        while (j < linhasRaw.length && j <= i + 3) {
          const prox = linhasRaw[j].replace(/\bRASCUNHO\b/gi, '').trim();
          if (!prox || /^P[áa]gina:/i.test(prox)) break;
          if (/^\d{1,2}\s+\d{2}\.\d{3}\.\d{2}\b/.test(prox)) break;
          atual += ' ' + prox;
          i = j;
          if (/\b(ESP|COM|DIV)\s+[SN]\b/i.test(atual)) break;
          j++;
        }
      }
      linhas.push(atual);
    }

    // 1. Tenta parser exato de Matriz Curricular IFCE (com coluna Opt = S/N)
    const mapaObrMatriz = new Map();
    const mapaOptMatriz = new Map();
    for (let i = 0; i < linhas.length; i++) {
      const itemMatriz = parseLinhaMatrizIFCE(linhas[i]);
      if (itemMatriz) {
        adicionarOuAtualizarComPrioridade(itemMatriz.obrigatoria ? mapaObrMatriz : mapaOptMatriz, itemMatriz);
      }
    }

    const ordenar = (a, b) => {
      const semA = a.semestre || 99;
      const semB = b.semestre || 99;
      if (semA !== semB) return semA - semB;
      return (a.codigo || a.nome).localeCompare(b.codigo || b.nome);
    };

    if ((mapaObrMatriz.size + mapaOptMatriz.size) > 0) {
      return {
        disciplinas: Array.from(mapaObrMatriz.values()).sort(ordenar),
        optativas: Array.from(mapaOptMatriz.values()).sort(ordenar),
        metadata: metadata
      };
    }

    // 2. Fallback para outros formatos de grade/texto
    const mapaObrCod = new Map();
    const mapaOptCod = new Map();
    const mapaObrGen = new Map();
    const mapaOptGen = new Map();
    let semestreAtual = null;
    let secaoOptativa = false;

    for (let i = 0; i < linhas.length; i++) {
      const linhaNorm = normalizarTexto(linhas[i].trim());
      const optDetectada = detectarSecaoOptativa(linhaNorm);
      if (optDetectada !== null) {
        secaoOptativa = optDetectada;
        continue;
      }

      const semDetectado = detectarCabecalhoSemestre(linhaNorm);
      if (semDetectado !== null) {
        semestreAtual = semDetectado;
        secaoOptativa = false;
        continue;
      }

      const item = parseLinhaGrade(linhas[i], semestreAtual, secaoOptativa);
      if (item) {
        if (item.codigo) {
          adicionarOuAtualizarComPrioridade(item.obrigatoria === false ? mapaOptCod : mapaObrCod, item);
        } else {
          adicionarOuAtualizarComPrioridade(item.obrigatoria === false ? mapaOptGen : mapaObrGen, item);
        }
      }
    }

    const temCodificadas = (mapaObrCod.size + mapaOptCod.size) > 0;
    const mapaObr = temCodificadas ? mapaObrCod : mapaObrGen;
    const mapaOpt = temCodificadas ? mapaOptCod : mapaOptGen;

    const obrigatorias = Array.from(mapaObr.values()).sort(ordenar);
    const optativas = Array.from(mapaOpt.values()).sort(ordenar);

    return { disciplinas: obrigatorias, optativas: optativas, metadata: metadata };
  }

  return {
    MATRIZ_CC_IFCE: MATRIZ_CC_IFCE,
    obterMatrizPreDefinida: obterMatrizPreDefinida,
    parseHistoricoTexto: parseHistoricoTexto,
    parseHistoricoCompleto: parseHistoricoCompleto,
    parseGradeCompleto: parseGradeCompleto,
    calcularEstatisticasDashboard: calcularEstatisticasDashboard,
    extrairTextoDePDF: extrairTextoDePDF
  };
}));
