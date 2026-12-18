/**
 * Motor puro de cálculos acadêmicos, formatação e parsing de entradas do Qnota.
 * Totalmente desacoplado do DOM para evitar duplicação e permitir testes isolados.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QnotaCalc = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function formatarNotaBR(valor, casas) {
    const dec = typeof casas === 'number' ? casas : 2;
    return Number(valor || 0).toFixed(dec).replace('.', ',');
  }

  function formatarBonus(val) {
    if (val === undefined || val === null || isNaN(val) || val === 0) return '0,0';
    const r = Math.round(val * 100) / 100;
    if (r % 1 === 0) return r.toFixed(1).replace('.', ',');
    let s = r.toFixed(2);
    if (s.endsWith('0')) s = r.toFixed(1);
    return s.replace('.', ',');
  }

  function calcularNotaAF(mediaParcial) {
    return Math.max(0, 10.0 - Number(mediaParcial || 0));
  }

  function calcularResultadoAF(mediaParcial, notaAVF) {
    const mp = Math.min(10.0, Math.max(0, Number(mediaParcial || 0)));
    const avf = Math.min(10.0, Math.max(0, Number(notaAVF || 0)));
    const mediaFinal = Math.round(((mp + avf) / 2.0) * 100) / 100;
    return {
      mediaParcial: mp,
      notaAVF: avf,
      mediaFinal: mediaFinal,
      aprovado: mediaFinal >= 5.0
    };
  }

  function calcularNotaEfetivaItem(item) {
    const nota = typeof item === 'object' ? Number(item.nota || 0) : Number(item || 0);
    const bonus = (typeof item === 'object' && item.bonus) ? Number(item.bonus) : 0;
    const somenteBonus = Boolean(typeof item === 'object' && item.somenteBonus);
    return Math.min(10.0, Math.max(0, (somenteBonus ? 0 : nota) + bonus));
  }

  function calcularMediaEtapa(lista) {
    if (!lista || lista.length === 0) return 0;
    let somaPond = 0;
    let somaPesos = 0;
    for (const item of lista) {
      const notaEfetiva = calcularNotaEfetivaItem(item);
      const peso = (typeof item === 'object' && item.peso) ? Number(item.peso) : 1;
      somaPond += notaEfetiva * peso;
      somaPesos += peso;
    }
    return somaPesos > 0 ? (somaPond / somaPesos) : 0;
  }

  /**
   * Resolve a nota base uniforme mínima x necessária nas avaliações pendentes
   * (tanto avaliações com somenteBonus quanto avaliações ainda não lançadas),
   * respeitando o teto de 10,0 em cada avaliação individual (x + bonus <= 10,0).
   */
  function resolverNotaNecessaria(doneSum, pendingBonusItems, blankRestantes, targetSum) {
    const calcSumAt = (x) => {
      let total = doneSum + blankRestantes * x;
      for (const item of pendingBonusItems) {
        total += Math.min(10.0, x + item.bonus) * item.peso;
      }
      return total;
    };

    if (calcSumAt(0) >= targetSum) {
      return 0;
    }

    const maxAchievable = calcSumAt(10.0);
    if (maxAchievable < targetSum) {
      let pendingWeight = blankRestantes;
      for (const item of pendingBonusItems) pendingWeight += item.peso;
      const excess = targetSum - maxAchievable;
      return 10.0 + (pendingWeight > 0 ? (excess / pendingWeight) : 1.0);
    }

    let low = 0.0;
    let high = 10.0;
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2.0;
      if (calcSumAt(mid) >= targetSum) {
        high = mid;
      } else {
        low = mid;
      }
    }
    return high;
  }

  function parseEntradaNotaRapida(rawVal) {
    const val = String(rawVal || '').trim();
    if (!val) {
      return {
        nota: 0.0,
        displayValue: '',
        previewText: 'Nota a ser salva: 0,0'
      };
    }

    if (val.includes('.') || val.includes(',')) {
      const norm = val.replace(',', '.');
      let parsed = parseFloat(norm);
      if (!isNaN(parsed)) {
        let displayValue = null;
        if (parsed > 10.0) {
          parsed = 10.0;
          displayValue = '10,0';
        }
        const nota = Math.round(parsed * 100) / 100;
        return {
          nota: nota,
          displayValue: displayValue,
          previewText: `Nota a ser salva: ${formatarNotaBR(nota, 2)}`
        };
      }
    }

    let digits = val.replace(/[^0-9]/g, '');
    if (digits.length > 3) digits = digits.substring(0, 3);

    if (digits.length === 0) {
      return { nota: 0.0, displayValue: '', previewText: 'Nota a ser salva: 0,0' };
    }
    if (digits.length === 1) {
      return {
        nota: parseFloat(digits),
        displayValue: digits,
        previewText: `Nota a ser salva: ${digits},0 (digite mais um número se for decimal, ex: 8 para 7,8)`
      };
    }
    if (digits.length === 2) {
      if (digits === '10') {
        return {
          nota: 10.0,
          displayValue: '10,0',
          previewText: 'Nota a ser salva: 10,0'
        };
      }
      const nota = parseFloat(digits[0] + '.' + digits[1]);
      return {
        nota: nota,
        displayValue: digits[0] + ',' + digits[1],
        previewText: `Nota a ser salva: ${formatarNotaBR(nota, 1)}`
      };
    }

    if (digits === '100') {
      return {
        nota: 10.0,
        displayValue: '10,0',
        previewText: 'Nota a ser salva: 10,0'
      };
    }
    const nota = parseFloat(digits[0] + '.' + digits.substring(1));
    return {
      nota: nota,
      displayValue: digits[0] + ',' + digits.substring(1),
      previewText: `Nota a ser salva: ${formatarNotaBR(nota, 2)}`
    };
  }

  function parseEntradaBonusRapido(rawVal, maxVal) {
    const limit = typeof maxVal === 'number' ? maxVal : 5.0;
    const limitStr = formatarBonus(limit);
    const val = String(rawVal || '').trim();
    if (!val) {
      return { bonus: 0.0, displayValue: '' };
    }

    if (val.includes('.') || val.includes(',')) {
      const norm = val.replace(',', '.');
      let parsed = parseFloat(norm);
      if (!isNaN(parsed)) {
        let displayValue = null;
        if (parsed > limit) {
          parsed = limit;
          displayValue = limitStr;
        }
        if (parsed < 0) parsed = 0;
        return {
          bonus: Math.round(parsed * 100) / 100,
          displayValue: displayValue
        };
      }
    }

    let digits = val.replace(/[^0-9]/g, '');
    if (digits.length > 3) digits = digits.substring(0, 3);

    if (digits.length === 0) {
      return { bonus: 0.0, displayValue: '' };
    }
    if (digits.length === 1) {
      let p = parseFloat(digits);
      if (p > limit) p = limit;
      return { bonus: p, displayValue: digits };
    }
    if (digits.length === 2) {
      if (limit >= 10.0 && digits === '10') {
        return { bonus: 10.0, displayValue: '10,0' };
      }
      let p = parseFloat(digits[0] + '.' + digits[1]);
      let displayValue = digits[0] + ',' + digits[1];
      if (p > limit) {
        p = limit;
        displayValue = limitStr;
      }
      return { bonus: Math.round(p * 100) / 100, displayValue: displayValue };
    }

    if (limit >= 10.0 && digits === '100') {
      return { bonus: 10.0, displayValue: '10,0' };
    }
    let p = parseFloat(digits[0] + '.' + digits.substring(1));
    let displayValue = digits[0] + ',' + digits.substring(1);
    if (p > limit) {
      p = limit;
      displayValue = limitStr;
    }
    return { bonus: Math.round(p * 100) / 100, displayValue: displayValue };
  }

  function calcularResumoUFC(notasUFC, totalPlanejadoUFC, pontosExtrasUFC) {
    const lista = Array.isArray(notasUFC) ? notasUFC : [];
    const planejado = typeof totalPlanejadoUFC === 'number' ? totalPlanejadoUFC : 3;
    const bonus = typeof pontosExtrasUFC === 'number' ? pontosExtrasUFC : 0.0;

    if (lista.length === 0) {
      return {
        badgeTexto: 'Média Parcial: --',
        mediaCardStr: '--',
        mediaParcialAtual: 0,
        statusTexto: 'AGUARDANDO DADOS',
        statusCor: '#666666',
        destaquePrefix: 'Adicione as avaliações para calcular',
        destaqueValor: '',
        destaqueTexto: 'Adicione as avaliações para calcular',
        destaqueCor: '#0a246a',
        descricaoTexto: 'Clique no botão "+ Adicionar Avaliação" para registrar as notas das provas/trabalhos da UFC.'
      };
    }

    let somaPondAtual = 0;
    let somaPondDone = 0;
    let somaPesosLista = 0;
    const pendingBonusItems = [];

    for (const item of lista) {
      const peso = (typeof item === 'object' && item.peso) ? Number(item.peso) : 1;
      const itemBonus = (typeof item === 'object' && item.bonus) ? Number(item.bonus) : 0;
      const somenteBonus = Boolean(typeof item === 'object' && item.somenteBonus);
      const notaEfetiva = calcularNotaEfetivaItem(item);

      somaPondAtual += notaEfetiva * peso;
      somaPesosLista += peso;

      if (somenteBonus) {
        pendingBonusItems.push({ peso: peso, bonus: itemBonus });
      } else {
        somaPondDone += notaEfetiva * peso;
      }
    }

    const blankRestantes = Math.max(0, planejado - lista.length);
    const totalPendingExams = blankRestantes + pendingBonusItems.length;
    const totalPesos = somaPesosLista + blankRestantes;
    const mediaUFCAcumulada = totalPesos > 0 ? (somaPondAtual / totalPesos) : 0;
    const mediaParcialAtual = Math.min(10.0, mediaUFCAcumulada + bonus);
    const txtBonus = bonus > 0 ? ` (+${formatarBonus(bonus)} bônus)` : '';

    const badgeTexto = `Média Parcial: ${formatarNotaBR(mediaParcialAtual)}${txtBonus}`;

    const mediaCardStr = formatarNotaBR(mediaParcialAtual);

    if (totalPendingExams === 0) {
      const passou = mediaParcialAtual >= 7.0;
      const valStr = formatarNotaBR(mediaParcialAtual);
      const notaAFStr = formatarNotaBR(calcularNotaAF(mediaParcialAtual));
      return {
        badgeTexto: badgeTexto,
        mediaCardStr: mediaCardStr,
        mediaParcialAtual: mediaParcialAtual,
        statusTexto: passou ? 'PARABÉNS! APROVADO DIRETO' : 'PROVA FINAL NECESSÁRIA',
        statusCor: passou ? '#006600' : '#b00000',
        precisaAF: !passou,
        mediaParcialAF: mediaParcialAtual,
        destaquePrefix: passou ? 'Média Parcial: ' : 'Avaliação Final: ',
        destaqueValor: passou ? valStr : notaAFStr,
        destaqueTexto: passou ? `Média Parcial: ${valStr}` : `Avaliação Final: ${notaAFStr}`,
        destaqueCor: passou ? '#006600' : '#b00000',
        descricaoTexto: passou
          ? 'Você concluiu todas as avaliações previstas e atingiu a média necessária sem precisar de prova final!'
          : `Você não atingiu MP ≥ 7,0 (Média Parcial: ${valStr}) e precisará realizar a Avaliação Final.`
      };
    }

    const metaAprovacao = Math.max(0, 7.0 - bonus);
    const pontosNecessarios = metaAprovacao * totalPesos;
    const mediaRestante = resolverNotaNecessaria(somaPondDone, pendingBonusItems, blankRestantes, pontosNecessarios);

    if (mediaRestante <= 0) {
      const txtAvalUFC = totalPendingExams === 1 ? 'na próxima avaliação' : `nas próximas ${totalPendingExams} avaliações`;
      const txtBonusUFC = bonus > 0 ? ` e somando +${formatarBonus(bonus)} de bônus` : '';
      const valStr = formatarNotaBR(mediaParcialAtual);
      return {
        badgeTexto: badgeTexto,
        mediaCardStr: mediaCardStr,
        mediaParcialAtual: mediaParcialAtual,
        statusTexto: 'APROVAÇÃO JÁ GARANTIDA',
        statusCor: '#006600',
        destaquePrefix: 'Aprovação Garantida! Média Atual: ',
        destaqueValor: valStr,
        destaqueTexto: `Aprovação Garantida! Média Atual: ${valStr}`,
        destaqueCor: '#006600',
        descricaoTexto: `Com as notas obtidas${txtBonusUFC}, sua Média Parcial (MP) atual já é ${valStr}! Mesmo se tirar 0,0 ${txtAvalUFC}, sua aprovação direta já está garantida sem prova final.`
      };
    }

    if (mediaRestante <= 10.0) {
      const atencao = mediaRestante > 7.5;
      const formattedNota = formatarNotaBR(mediaRestante);
      const prefix = totalPendingExams === 1 ? 'Na próxima prova tire: ' : 'Média necessária: ';
      return {
        badgeTexto: badgeTexto,
        mediaCardStr: mediaCardStr,
        mediaParcialAtual: mediaParcialAtual,
        statusTexto: atencao ? 'ATENÇÃO (ESTUDO NECESSÁRIO)' : 'META ALCANÇÁVEL',
        statusCor: atencao ? '#b46400' : '#006600',
        destaquePrefix: prefix,
        destaqueValor: formattedNota,
        destaqueTexto: prefix + formattedNota,
        destaqueCor: atencao ? '#b46400' : '#0a246a',
        descricaoTexto: totalPendingExams === 1
          ? `Tirando ${formattedNota} na próxima avaliação${bonus > 0 ? ' e somando o bônus de +' + formatarBonus(bonus) : ''}, sua média fechará em 7,00 sem prova final.`
          : `Você precisa de média ${formattedNota} nas próximas ${totalPendingExams} avaliações previstas para garantir aprovação direta (MP ≥ 7,0).`
      };
    }

    const formattedNota = formatarNotaBR(mediaRestante);
    const notaAF = calcularNotaAF(mediaParcialAtual);
    return {
      badgeTexto: badgeTexto,
      mediaCardStr: mediaCardStr,
      mediaParcialAtual: mediaParcialAtual,
      statusTexto: 'PROVA FINAL NECESSÁRIA',
      statusCor: '#b00000',
      precisaAF: true,
      mediaParcialAF: mediaParcialAtual,
      destaquePrefix: 'Nota necessária: ',
      destaqueValor: `${formattedNota} (acima de 10)`,
      destaqueTexto: `Nota necessária: ${formattedNota} (acima de 10)`,
      destaqueCor: '#b00000',
      descricaoTexto: `Como a nota necessária ultrapassa 10,0, não será possível passar direto. Com sua média atual (${formatarNotaBR(mediaParcialAtual)}), você precisará tirar ${formatarNotaBR(notaAF)} na Prova Final (AF).`
    };
  }

  function calcularResumoIFCE(params) {
    const notasN1 = Array.isArray(params.notasN1) ? params.notasN1 : [];
    const notasN2 = Array.isArray(params.notasN2) ? params.notasN2 : [];
    const n2ModoMediaDireta = Boolean(params.n2ModoMediaDireta);
    const totalPlanejadoN2 = typeof params.totalPlanejadoN2 === 'number' ? params.totalPlanejadoN2 : 2;
    const pontosExtrasN1 = typeof params.pontosExtrasN1 === 'number' ? params.pontosExtrasN1 : 0.0;
    const pontosExtrasN2 = typeof params.pontosExtrasN2 === 'number' ? params.pontosExtrasN2 : 0.0;

    const mediaN1Base = calcularMediaEtapa(notasN1);
    const mediaN1Final = Math.min(10.0, mediaN1Base + pontosExtrasN1);
    const txtBonusN1 = pontosExtrasN1 > 0 ? ` (+${formatarBonus(pontosExtrasN1)} bônus)` : '';
    const badgeN1Texto = notasN1.length > 0 ? `Média N1: ${formatarNotaBR(mediaN1Final)}${txtBonusN1}` : 'Média N1: --';

    let somaPondAtualN2 = 0;
    let somaPondDoneN2 = 0;
    let somaPesosListaN2 = 0;
    const pendingBonusItemsN2 = [];

    for (const item of notasN2) {
      const peso = (typeof item === 'object' && item.peso) ? Number(item.peso) : 1;
      const itemBonus = (typeof item === 'object' && item.bonus) ? Number(item.bonus) : 0;
      const somenteBonus = Boolean(typeof item === 'object' && item.somenteBonus);
      const notaEfetiva = calcularNotaEfetivaItem(item);

      somaPondAtualN2 += notaEfetiva * peso;
      somaPesosListaN2 += peso;

      if (somenteBonus && !n2ModoMediaDireta) {
        pendingBonusItemsN2.push({ peso: peso, bonus: itemBonus });
      } else {
        somaPondDoneN2 += notaEfetiva * peso;
      }
    }

    const blankRestantesN2 = n2ModoMediaDireta ? 0 : Math.max(0, totalPlanejadoN2 - notasN2.length);
    const totalPendingExamsN2 = n2ModoMediaDireta ? (notasN2.length === 0 ? 1 : 0) : (blankRestantesN2 + pendingBonusItemsN2.length);
    const totalPesosN2 = somaPesosListaN2 + blankRestantesN2;
    const mediaN2AcumuladaBase = totalPesosN2 > 0 ? (somaPondAtualN2 / totalPesosN2) : 0;
    const mediaN2FeitasBase = somaPesosListaN2 > 0 ? (somaPondAtualN2 / somaPesosListaN2) : 0;
    const txtBonusN2 = pontosExtrasN2 > 0 ? ` (+${formatarBonus(pontosExtrasN2)} bônus)` : '';

    let badgeN2Texto = 'Média N2: --';
    if (n2ModoMediaDireta && notasN2.length > 0) {
      const n2Val = calcularNotaEfetivaItem(notasN2[0]);
      const mediaN2Final = Math.min(10.0, n2Val + pontosExtrasN2);
      badgeN2Texto = `Média N2 Final: ${formatarNotaBR(mediaN2Final)}${txtBonusN2}`;
    } else if (notasN2.length > 0) {
      if (totalPendingExamsN2 > 0) {
        const mediaN2AcumuladaFinal = Math.min(10.0, mediaN2AcumuladaBase + pontosExtrasN2);
        const feitasComNota = notasN2.length - pendingBonusItemsN2.length;
        badgeN2Texto = `Média N2: ${formatarNotaBR(mediaN2AcumuladaFinal)}${txtBonusN2} (${feitasComNota}/${totalPlanejadoN2})`;
      } else {
        const mediaN2Final = Math.min(10.0, mediaN2FeitasBase + pontosExtrasN2);
        badgeN2Texto = `Média N2 Final: ${formatarNotaBR(mediaN2Final)}${txtBonusN2}`;
      }
    }

    let mediaCardStr = '--';
    if (n2ModoMediaDireta && notasN2.length > 0) {
      const n2Val = calcularNotaEfetivaItem(notasN2[0]);
      const m2Final = Math.min(10.0, n2Val + pontosExtrasN2);
      mediaCardStr = notasN1.length > 0
        ? formatarNotaBR(Math.min(10.0, (2 * mediaN1Final + 3 * m2Final) / 5))
        : `N2: ${formatarNotaBR(m2Final)}`;
    } else if (notasN1.length > 0 && notasN2.length > 0) {
      const m2Final = Math.min(10.0, mediaN2AcumuladaBase + pontosExtrasN2);
      mediaCardStr = formatarNotaBR(Math.min(10.0, (2 * mediaN1Final + 3 * m2Final) / 5));
    } else if (notasN1.length > 0) {
      mediaCardStr = `N1: ${formatarNotaBR(mediaN1Final)}`;
    }

    if (notasN1.length === 0 && notasN2.length === 0) {
      return {
        mediaN1Final: 0,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: 'AGUARDANDO DADOS',
        statusCor: '#666666',
        destaquePrefix: 'Adicione as avaliações para calcular',
        destaqueValor: '',
        destaqueTexto: 'Adicione as avaliações para calcular',
        destaqueCor: '#0a246a',
        descricaoTexto: 'Clique no botão "+ Adicionar" em cada etapa para registrar as notas das provas.'
      };
    }

    if (notasN1.length === 0 && notasN2.length > 0) {
      return {
        mediaN1Final: 0,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: 'N1 PENDENTE',
        statusCor: '#b46400',
        destaquePrefix: 'Adicione as notas da N1',
        destaqueValor: '',
        destaqueTexto: 'Adicione as notas da N1',
        destaqueCor: '#b46400',
        descricaoTexto: 'Para calcular a nota necessária na N2, o Qnota precisa saber a nota obtida na etapa N1.'
      };
    }

    const metaN2Final = (35.0 - (2.0 * mediaN1Final)) / 3.0;
    const metaN2Base = Math.max(0, metaN2Final - pontosExtrasN2);

    if (n2ModoMediaDireta && notasN2.length > 0) {
      const n2Val = calcularNotaEfetivaItem(notasN2[0]);
      const mediaN2Final = Math.min(10.0, n2Val + pontosExtrasN2);
      const mpFinal = Math.min(10.0, (2.0 * mediaN1Final + 3.0 * mediaN2Final) / 5.0);
      const passou = mpFinal >= 7.0;
      const valStr = formatarNotaBR(mpFinal);
      const notaAFStr = formatarNotaBR(calcularNotaAF(mpFinal));
      return {
        mediaN1Final: mediaN1Final,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: passou ? 'PARABÉNS! APROVADO DIRETO' : 'PROVA FINAL NECESSÁRIA',
        statusCor: passou ? '#006600' : '#b00000',
        precisaAF: !passou,
        mediaParcialAF: mpFinal,
        destaquePrefix: passou ? 'Média Parcial: ' : 'Avaliação Final: ',
        destaqueValor: passou ? valStr : notaAFStr,
        destaqueTexto: passou ? `Média Parcial: ${valStr}` : `Avaliação Final: ${notaAFStr}`,
        destaqueCor: passou ? '#006600' : '#b00000',
        descricaoTexto: passou
          ? 'Você concluiu ambas as etapas e atingiu a média necessária sem precisar de prova final!'
          : `Você não atingiu MP ≥ 7,0 (Média Parcial: ${valStr}) e precisará realizar a Avaliação Final.`
      };
    }

    if (!n2ModoMediaDireta && totalPendingExamsN2 === 0 && notasN2.length > 0) {
      const n2Final = Math.min(10.0, mediaN2FeitasBase + pontosExtrasN2);
      const mpFinal = Math.min(10.0, (2.0 * mediaN1Final + 3.0 * n2Final) / 5.0);
      const passou = mpFinal >= 7.0;
      const valStr = formatarNotaBR(mpFinal);
      const notaAFStr = formatarNotaBR(calcularNotaAF(mpFinal));
      return {
        mediaN1Final: mediaN1Final,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: passou ? 'PARABÉNS! APROVADO DIRETO' : 'PROVA FINAL NECESSÁRIA',
        statusCor: passou ? '#006600' : '#b00000',
        precisaAF: !passou,
        mediaParcialAF: mpFinal,
        destaquePrefix: passou ? 'Média Parcial: ' : 'Avaliação Final: ',
        destaqueValor: passou ? valStr : notaAFStr,
        destaqueTexto: passou ? `Média Parcial: ${valStr}` : `Avaliação Final: ${notaAFStr}`,
        destaqueCor: passou ? '#006600' : '#b00000',
        descricaoTexto: passou
          ? 'Você concluiu todas as provas e atingiu a média necessária sem precisar de prova final!'
          : `Você não atingiu MP ≥ 7,0 (Média Parcial: ${valStr}) e precisará realizar a Avaliação Final.`
      };
    }

    if (n2ModoMediaDireta && notasN2.length === 0) {
      if (metaN2Base <= 0) {
        return {
          mediaN1Final: mediaN1Final,
          badgeN1Texto: badgeN1Texto,
          badgeN2Texto: badgeN2Texto,
          mediaCardStr: mediaCardStr,
          statusTexto: 'APROVAÇÃO JÁ GARANTIDA',
          statusCor: '#006600',
          destaquePrefix: 'Aprovação Garantida! N2 mínima: ',
          destaqueValor: '0,0',
          destaqueTexto: 'Aprovação Garantida! N2 mínima: 0,0',
          destaqueCor: '#006600',
          descricaoTexto: `Com N1 = ${formatarNotaBR(mediaN1Final)}${pontosExtrasN2 > 0 ? ' e somando bônus de +' + formatarBonus(pontosExtrasN2) + ' na N2' : ''}, sua aprovação direta já está garantida mesmo se tirar 0,0 na média da N2!`
        };
      }
      if (metaN2Base <= 10.0) {
        const formattedNota = formatarNotaBR(metaN2Base);
        return {
          mediaN1Final: mediaN1Final,
          badgeN1Texto: badgeN1Texto,
          badgeN2Texto: badgeN2Texto,
          mediaCardStr: mediaCardStr,
          statusTexto: 'META ALCANÇÁVEL',
          statusCor: metaN2Base > 7.5 ? '#b46400' : '#006600',
          destaquePrefix: 'Média necessária na N2: ',
          destaqueValor: formattedNota,
          destaqueTexto: `Média necessária na N2: ${formattedNota}`,
          destaqueCor: metaN2Base > 7.5 ? '#b46400' : '#0a246a',
          descricaoTexto: `Com N1 = ${formatarNotaBR(mediaN1Final)}${pontosExtrasN2 > 0 ? ' e bônus de +' + formatarBonus(pontosExtrasN2) + ' na N2' : ''}, você precisa de média ${formattedNota} na N2 para garantir MP ≥ 7,0.`
        };
      }
      const valStr = formatarNotaBR(metaN2Base);
      const mpAtualIFCE = Math.min(10.0, (2.0 * mediaN1Final + 3.0 * Math.min(10.0, pontosExtrasN2)) / 5.0);
      const notaAF = calcularNotaAF(mpAtualIFCE);
      return {
        mediaN1Final: mediaN1Final,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: 'PROVA FINAL NECESSÁRIA',
        statusCor: '#b00000',
        precisaAF: true,
        mediaParcialAF: mpAtualIFCE,
        destaquePrefix: 'Média necessária na N2: ',
        destaqueValor: `${valStr} (acima de 10)`,
        destaqueTexto: `Média necessária na N2: ${valStr} (acima de 10)`,
        destaqueCor: '#b00000',
        descricaoTexto: `Como a média necessária na N2 ultrapassa 10,0, não será possível passar direto. Com sua média atual (${formatarNotaBR(mpAtualIFCE)}), você precisará tirar ${formatarNotaBR(notaAF)} na Prova Final (AF).`
      };
    }

    const pontosNecessariosN2 = metaN2Base * totalPesosN2;
    const mediaRestante = resolverNotaNecessaria(somaPondDoneN2, pendingBonusItemsN2, blankRestantesN2, pontosNecessariosN2);

    if (mediaRestante <= 0) {
      const mediaN2AcumuladaFinal = Math.min(10.0, mediaN2AcumuladaBase + pontosExtrasN2);
      const mpGarantida = Math.min(10.0, (2.0 * mediaN1Final + 3.0 * mediaN2AcumuladaFinal) / 5.0);
      const txtAval = totalPendingExamsN2 === 1 ? 'na próxima avaliação' : `nas próximas ${totalPendingExamsN2} avaliações`;
      const txtBonusN2Desc = pontosExtrasN2 > 0 ? ` (com +${formatarBonus(pontosExtrasN2)} bônus N2)` : '';
      const valStr = formatarNotaBR(mpGarantida);
      return {
        mediaN1Final: mediaN1Final,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: 'APROVAÇÃO JÁ GARANTIDA',
        statusCor: '#006600',
        destaquePrefix: 'Aprovação Garantida! Média Atual: ',
        destaqueValor: valStr,
        destaqueTexto: `Aprovação Garantida! Média Atual: ${valStr}`,
        destaqueCor: '#006600',
        descricaoTexto: `Com N1 = ${formatarNotaBR(mediaN1Final)} e N2 = ${formatarNotaBR(mediaN2AcumuladaFinal)}${txtBonusN2Desc}, sua Média Parcial (MP) atual já é ${valStr}! Mesmo se tirar 0,0 ${txtAval}, sua aprovação direta já está garantida sem prova final.`
      };
    }

    if (mediaRestante <= 10.0) {
      const atencao = mediaRestante > 7.5;
      const formattedNota = formatarNotaBR(mediaRestante);
      const prefix = totalPendingExamsN2 === 1 ? 'Na próxima prova tire: ' : 'Média necessária: ';
      return {
        mediaN1Final: mediaN1Final,
        badgeN1Texto: badgeN1Texto,
        badgeN2Texto: badgeN2Texto,
        mediaCardStr: mediaCardStr,
        statusTexto: atencao ? 'ATENÇÃO (ESTUDO NECESSÁRIO)' : 'META ALCANÇÁVEL',
        statusCor: atencao ? '#b46400' : '#006600',
        destaquePrefix: prefix,
        destaqueValor: formattedNota,
        destaqueTexto: prefix + formattedNota,
        destaqueCor: atencao ? '#b46400' : '#0a246a',
        descricaoTexto: totalPendingExamsN2 === 1
          ? `Tirando ${formattedNota} na próxima avaliação${pontosExtrasN2 > 0 ? ' e somando o bônus de +' + formatarBonus(pontosExtrasN2) + ' na N2' : ''}, sua média parcial fechará em 7,00 sem prova final.`
          : `Você precisa de média ${formattedNota} nas próximas ${totalPendingExamsN2} avaliações da N2 para garantir MP ≥ 7,0.`
      };
    }

    const formattedNota = formatarNotaBR(mediaRestante);
    const mediaN2AcumuladaFinal = Math.min(10.0, mediaN2AcumuladaBase + pontosExtrasN2);
    const mpAtualIFCE = Math.min(10.0, (2.0 * mediaN1Final + 3.0 * mediaN2AcumuladaFinal) / 5.0);
    const notaAF = calcularNotaAF(mpAtualIFCE);
    return {
      mediaN1Final: mediaN1Final,
      badgeN1Texto: badgeN1Texto,
      badgeN2Texto: badgeN2Texto,
      mediaCardStr: mediaCardStr,
      statusTexto: 'PROVA FINAL NECESSÁRIA',
      statusCor: '#b00000',
      precisaAF: true,
      mediaParcialAF: mpAtualIFCE,
      destaquePrefix: 'Nota necessária: ',
      destaqueValor: `${formattedNota} (acima de 10)`,
      destaqueTexto: `Nota necessária: ${formattedNota} (acima de 10)`,
      destaqueCor: '#b00000',
      descricaoTexto: `Como a nota necessária ultrapassa 10,0, não será possível passar direto. Com sua média atual (${formatarNotaBR(mpAtualIFCE)}), você precisará tirar ${formatarNotaBR(notaAF)} na Prova Final (AF).`
    };
  }

  return {
    formatarNotaBR: formatarNotaBR,
    formatarBonus: formatarBonus,
    calcularNotaAF: calcularNotaAF,
    calcularResultadoAF: calcularResultadoAF,
    calcularNotaEfetivaItem: calcularNotaEfetivaItem,
    calcularMediaEtapa: calcularMediaEtapa,
    parseEntradaNotaRapida: parseEntradaNotaRapida,
    parseEntradaBonusRapido: parseEntradaBonusRapido,
    calcularResumoUFC: calcularResumoUFC,
    calcularResumoIFCE: calcularResumoIFCE
  };
}));
