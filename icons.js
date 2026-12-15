/**
 * Ícones Pixel Art 16x16 estilo Windows 98/2000 (crispEdges)
 * Substitui emojis modernos por gráficos pixelados independentes de plataforma.
 */
(function (global) {
  'use strict';

  const PIXEL_ICON_DEFS = {
    // Disquete clássico (Salvar / Sucesso)
    floppy: `
      <rect x="1" y="1" width="13" height="14" fill="#1b4d9e"/>
      <path d="M1 1h12l2 2v12H1V1z" fill="#1b4d9e"/>
      <path d="M0 1h1v14H0V1zm1-1h12v1H1V0zm12 1h1v1h-1V1zm1 1h1v13h-1V2zM1 15h14v1H1v-1z" fill="#0d234a"/>
      <rect x="4" y="1" width="7" height="5" fill="#d4d0c8"/>
      <rect x="5" y="1" width="5" height="4" fill="#ece9d8"/>
      <rect x="8" y="2" width="2" height="3" fill="#404040"/>
      <rect x="3" y="8" width="10" height="7" fill="#ffffff"/>
      <rect x="4" y="10" width="8" height="1" fill="#0a246a"/>
      <rect x="4" y="12" width="6" height="1" fill="#cc3333"/>
    `,

    // Pergaminho / Histórico
    history: `
      <rect x="3" y="1" width="11" height="3" fill="#e5c878"/>
      <rect x="2" y="2" width="1" height="2" fill="#8c6d32"/>
      <rect x="14" y="2" width="1" height="2" fill="#8c6d32"/>
      <rect x="3" y="1" width="11" height="1" fill="#8c6d32"/>
      <rect x="3" y="4" width="10" height="9" fill="#fff7dc"/>
      <rect x="2" y="4" width="1" height="9" fill="#8c6d32"/>
      <rect x="13" y="4" width="1" height="9" fill="#8c6d32"/>
      <rect x="1" y="12" width="11" height="3" fill="#e5c878"/>
      <rect x="1" y="12" width="11" height="1" fill="#8c6d32"/>
      <rect x="1" y="14" width="11" height="1" fill="#8c6d32"/>
      <rect x="0" y="13" width="1" height="1" fill="#8c6d32"/>
      <rect x="12" y="13" width="1" height="1" fill="#8c6d32"/>
      <rect x="5" y="6" width="6" height="1" fill="#0a246a"/>
      <rect x="5" y="8" width="6" height="1" fill="#6b5628"/>
      <rect x="5" y="10" width="4" height="1" fill="#6b5628"/>
    `,

    // Lápis clássico (Editar / Em edição)
    pencil: `
      <rect x="11" y="1" width="3" height="2" fill="#e87a90"/>
      <rect x="12" y="2" width="3" height="2" fill="#e87a90"/>
      <rect x="10" y="3" width="3" height="2" fill="#c0c0c0"/>
      <rect x="9" y="4" width="3" height="2" fill="#808080"/>
      <path d="M9 4l2 2-6 6-2-2 6-6z" fill="#f2be22"/>
      <path d="M8 5l1 1-5 5-1-1 5-5z" fill="#ffe066"/>
      <path d="M3 10l2 2-3 2 1-4z" fill="#f0cfa0"/>
      <rect x="1" y="13" width="2" height="2" fill="#222222"/>
      <rect x="1" y="14" width="1" height="1" fill="#000000"/>
    `,

    // Estrela Dourada (Bônus)
    star: `
      <rect x="7" y="1" width="2" height="2" fill="#ffd426"/>
      <rect x="6" y="3" width="4" height="2" fill="#ffd426"/>
      <rect x="1" y="5" width="14" height="2" fill="#ffd426"/>
      <rect x="2" y="7" width="12" height="2" fill="#f2b200"/>
      <rect x="4" y="9" width="8" height="2" fill="#f2b200"/>
      <rect x="3" y="11" width="4" height="2" fill="#e09100"/>
      <rect x="9" y="11" width="4" height="2" fill="#e09100"/>
      <rect x="2" y="13" width="3" height="2" fill="#c87800"/>
      <rect x="11" y="13" width="3" height="2" fill="#c87800"/>
      <rect x="7" y="2" width="1" height="3" fill="#fff4a3"/>
      <rect x="3" y="5" width="4" height="1" fill="#fff4a3"/>
    `,

    // Bloco de Notas (Inserir avaliações nota a nota)
    note: `
      <rect x="2" y="1" width="10" height="14" fill="#ffffff"/>
      <path d="M1 1h1v14H1V1zm1-1h10v1H2V0zm10 1h1v14h-1V1zM2 15h10v1H2v-1z" fill="#404040"/>
      <rect x="2" y="1" width="10" height="2" fill="#0a246a"/>
      <rect x="4" y="5" width="6" height="1" fill="#808080"/>
      <rect x="4" y="7" width="6" height="1" fill="#808080"/>
      <rect x="4" y="9" width="4" height="1" fill="#808080"/>
      <rect x="4" y="11" width="5" height="1" fill="#808080"/>
      <rect x="11" y="7" width="4" height="2" fill="#f2be22"/>
      <rect x="10" y="9" width="3" height="2" fill="#f2be22"/>
      <rect x="9" y="11" width="2" height="2" fill="#f0cfa0"/>
      <rect x="8" y="12" width="1" height="2" fill="#222222"/>
    `,

    // Alvo (Média Direta)
    target: `
      <rect x="4" y="1" width="8" height="14" fill="#d62828"/>
      <rect x="1" y="4" width="14" height="8" fill="#d62828"/>
      <rect x="2" y="2" width="12" height="12" fill="#d62828"/>
      <rect x="4" y="3" width="8" height="10" fill="#ffffff"/>
      <rect x="3" y="4" width="10" height="8" fill="#ffffff"/>
      <rect x="5" y="5" width="6" height="6" fill="#d62828"/>
      <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      <rect x="11" y="1" width="2" height="2" fill="#0a246a"/>
      <rect x="13" y="2" width="2" height="2" fill="#0a246a"/>
      <rect x="9" y="5" width="3" height="1" fill="#404040"/>
      <rect x="8" y="6" width="2" height="1" fill="#404040"/>
    `,

    // Lâmpada (Dicas rápidas)
    bulb: `
      <rect x="5" y="1" width="6" height="1" fill="#d49a00"/>
      <rect x="4" y="2" width="8" height="7" fill="#ffe14d"/>
      <rect x="3" y="3" width="10" height="5" fill="#ffe14d"/>
      <rect x="5" y="3" width="2" height="3" fill="#ffffff"/>
      <rect x="5" y="9" width="6" height="2" fill="#f5b800"/>
      <rect x="5" y="11" width="6" height="2" fill="#a0a0a0"/>
      <rect x="6" y="13" width="4" height="2" fill="#606060"/>
      <rect x="1" y="4" width="1" height="2" fill="#f5b800"/>
      <rect x="14" y="4" width="1" height="2" fill="#f5b800"/>
      <rect x="7" y="0" width="2" height="1" fill="#f5b800"/>
    `,

    // Informação (Windows 2000 Info Circle)
    info: `
      <rect x="4" y="1" width="8" height="14" fill="#0a246a"/>
      <rect x="1" y="4" width="14" height="8" fill="#0a246a"/>
      <rect x="2" y="2" width="12" height="12" fill="#0a246a"/>
      <rect x="4" y="2" width="8" height="12" fill="#2a6fdb"/>
      <rect x="2" y="4" width="12" height="8" fill="#2a6fdb"/>
      <rect x="7" y="4" width="2" height="2" fill="#ffffff"/>
      <rect x="7" y="7" width="2" height="5" fill="#ffffff"/>
      <rect x="6" y="7" width="1" height="1" fill="#ffffff"/>
      <rect x="6" y="11" width="4" height="1" fill="#ffffff"/>
    `,

    // Aviso (Triângulo Amarelo Clássico)
    warning: `
      <rect x="7" y="1" width="2" height="1" fill="#000000"/>
      <rect x="6" y="2" width="4" height="2" fill="#ffd800"/>
      <rect x="5" y="4" width="6" height="2" fill="#ffd800"/>
      <rect x="4" y="6" width="8" height="2" fill="#ffd800"/>
      <rect x="3" y="8" width="10" height="2" fill="#ffd800"/>
      <rect x="2" y="10" width="12" height="2" fill="#ffd800"/>
      <rect x="1" y="12" width="14" height="2" fill="#ffd800"/>
      <rect x="1" y="14" width="14" height="1" fill="#000000"/>
      <rect x="6" y="2" width="1" height="2" fill="#000000"/>
      <rect x="9" y="2" width="1" height="2" fill="#000000"/>
      <rect x="5" y="4" width="1" height="2" fill="#000000"/>
      <rect x="10" y="4" width="1" height="2" fill="#000000"/>
      <rect x="4" y="6" width="1" height="2" fill="#000000"/>
      <rect x="11" y="6" width="1" height="2" fill="#000000"/>
      <rect x="3" y="8" width="1" height="2" fill="#000000"/>
      <rect x="12" y="8" width="1" height="2" fill="#000000"/>
      <rect x="2" y="10" width="1" height="2" fill="#000000"/>
      <rect x="13" y="10" width="1" height="2" fill="#000000"/>
      <rect x="1" y="12" width="1" height="2" fill="#000000"/>
      <rect x="14" y="12" width="1" height="2" fill="#000000"/>
      <rect x="7" y="5" width="2" height="5" fill="#000000"/>
      <rect x="7" y="11" width="2" height="2" fill="#000000"/>
    `,

    // Erro (Círculo Vermelho com X)
    error: `
      <rect x="4" y="1" width="8" height="14" fill="#7a0000"/>
      <rect x="1" y="4" width="14" height="8" fill="#7a0000"/>
      <rect x="2" y="2" width="12" height="12" fill="#7a0000"/>
      <rect x="4" y="2" width="8" height="12" fill="#cc1111"/>
      <rect x="2" y="4" width="12" height="8" fill="#cc1111"/>
      <rect x="4" y="4" width="2" height="2" fill="#ffffff"/>
      <rect x="10" y="4" width="2" height="2" fill="#ffffff"/>
      <rect x="6" y="6" width="4" height="4" fill="#ffffff"/>
      <rect x="4" y="10" width="2" height="2" fill="#ffffff"/>
      <rect x="10" y="10" width="2" height="2" fill="#ffffff"/>
    `,

    // Pergunta (Confirmação)
    question: `
      <rect x="4" y="1" width="8" height="14" fill="#0a246a"/>
      <rect x="1" y="4" width="14" height="8" fill="#0a246a"/>
      <rect x="2" y="2" width="12" height="12" fill="#0a246a"/>
      <rect x="4" y="2" width="8" height="12" fill="#2a6fdb"/>
      <rect x="2" y="4" width="12" height="8" fill="#2a6fdb"/>
      <rect x="5" y="4" width="6" height="2" fill="#ffffff"/>
      <rect x="9" y="6" width="2" height="2" fill="#ffffff"/>
      <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      <rect x="7" y="11" width="2" height="2" fill="#ffffff"/>
    `,

    // Lixeira Retrô (Excluir)
    trash: `
      <rect x="6" y="1" width="4" height="1" fill="#404040"/>
      <rect x="2" y="2" width="12" height="2" fill="#808080"/>
      <rect x="3" y="2" width="10" height="1" fill="#c0c0c0"/>
      <rect x="3" y="4" width="10" height="11" fill="#b8b8b8"/>
      <rect x="3" y="4" width="1" height="11" fill="#404040"/>
      <rect x="12" y="4" width="1" height="11" fill="#404040"/>
      <rect x="4" y="14" width="8" height="1" fill="#404040"/>
      <rect x="5" y="6" width="1" height="7" fill="#606060"/>
      <rect x="7" y="6" width="2" height="7" fill="#606060"/>
      <rect x="10" y="6" width="1" height="7" fill="#606060"/>
    `,

    // Calendário (Data/Hora no Histórico)
    calendar: `
      <rect x="2" y="2" width="12" height="12" fill="#ffffff"/>
      <path d="M1 2h1v12H1V2zm1-1h12v1H2V1zm12 1h1v12h-1V2zM2 14h12v1H2v-1z" fill="#555555"/>
      <rect x="2" y="2" width="12" height="3" fill="#cc2222"/>
      <rect x="4" y="0" width="2" height="3" fill="#404040"/>
      <rect x="10" y="0" width="2" height="3" fill="#404040"/>
      <rect x="4" y="7" width="2" height="2" fill="#808080"/>
      <rect x="7" y="7" width="2" height="2" fill="#808080"/>
      <rect x="10" y="7" width="2" height="2" fill="#808080"/>
      <rect x="4" y="10" width="2" height="2" fill="#0a246a"/>
      <rect x="7" y="10" width="2" height="2" fill="#808080"/>
    `,

    // Chapéu de Formatura (Sobre o Qnota)
    gradcap: `
      <rect x="6" y="2" width="4" height="2" fill="#0a246a"/>
      <rect x="4" y="3" width="8" height="2" fill="#183f9e"/>
      <rect x="1" y="4" width="14" height="3" fill="#0a246a"/>
      <rect x="3" y="5" width="10" height="1" fill="#2a6fdb"/>
      <rect x="4" y="7" width="8" height="5" fill="#102d78"/>
      <rect x="4" y="11" width="8" height="1" fill="#071947"/>
      <rect x="13" y="6" width="1" height="6" fill="#f5b800"/>
      <rect x="12" y="11" width="3" height="2" fill="#ffd426"/>
    `,

    // Câmera Retrô (Instagram)
    camera: `
      <rect x="5" y="2" width="6" height="2" fill="#404040"/>
      <rect x="1" y="4" width="14" height="10" fill="#c0c0c0"/>
      <path d="M1 4h14v1H1V4zm0 9h14v1H1v-1zM1 4h1v10H1V4zm13 0h1v10h-1V4z" fill="#333333"/>
      <rect x="2" y="5" width="12" height="3" fill="#d13076"/>
      <rect x="11" y="5" width="2" height="2" fill="#ffffff"/>
      <rect x="6" y="6" width="4" height="6" fill="#1e2b4d"/>
      <rect x="5" y="7" width="6" height="4" fill="#1e2b4d"/>
      <rect x="7" y="8" width="2" height="2" fill="#63a4ff"/>
    `,

    // Ponto verde pixelado (Em Edição)
    dot: `
      <rect x="4" y="2" width="8" height="12" fill="#137333"/>
      <rect x="2" y="4" width="12" height="8" fill="#137333"/>
      <rect x="4" y="4" width="8" height="8" fill="#34a853"/>
      <rect x="5" y="5" width="2" height="2" fill="#a8e6b9"/>
    `,

    // Vassourinha / Espanador (Limpar Notas)
    broom: `
      <rect x="12" y="1" width="2" height="2" fill="#8b5a2b"/>
      <rect x="11" y="2" width="2" height="2" fill="#a6723c"/>
      <rect x="10" y="3" width="2" height="2" fill="#8b5a2b"/>
      <rect x="9" y="4" width="2" height="2" fill="#a6723c"/>
      <rect x="8" y="5" width="2" height="2" fill="#8b5a2b"/>
      <rect x="6" y="6" width="3" height="2" fill="#cc2222"/>
      <rect x="5" y="7" width="4" height="2" fill="#e09100"/>
      <rect x="3" y="8" width="5" height="2" fill="#f2c200"/>
      <rect x="2" y="10" width="6" height="2" fill="#ffe14d"/>
      <rect x="1" y="12" width="5" height="2" fill="#f2c200"/>
      <rect x="2" y="13" width="1" height="2" fill="#c88a00"/>
      <rect x="4" y="12" width="1" height="3" fill="#c88a00"/>
      <rect x="6" y="11" width="1" height="2" fill="#c88a00"/>
    `,

    // Seta Desfazer (Undo)
    undo: `
      <rect x="5" y="2" width="2" height="2" fill="#0a246a"/>
      <rect x="3" y="4" width="4" height="2" fill="#0a246a"/>
      <rect x="1" y="5" width="11" height="2" fill="#0a246a"/>
      <rect x="3" y="7" width="4" height="2" fill="#0a246a"/>
      <rect x="5" y="9" width="2" height="2" fill="#0a246a"/>
      <rect x="11" y="6" width="3" height="3" fill="#0a246a"/>
      <rect x="12" y="9" width="2" height="4" fill="#0a246a"/>
      <rect x="7" y="12" width="6" height="2" fill="#0a246a"/>
    `,

    // Seta Refazer (Redo)
    redo: `
      <rect x="9" y="2" width="2" height="2" fill="#0a246a"/>
      <rect x="9" y="4" width="4" height="2" fill="#0a246a"/>
      <rect x="4" y="5" width="11" height="2" fill="#0a246a"/>
      <rect x="9" y="7" width="4" height="2" fill="#0a246a"/>
      <rect x="9" y="9" width="2" height="2" fill="#0a246a"/>
      <rect x="2" y="6" width="3" height="3" fill="#0a246a"/>
      <rect x="2" y="9" width="2" height="4" fill="#0a246a"/>
      <rect x="3" y="12" width="6" height="2" fill="#0a246a"/>
    `,

    // Gráfico / Dashboard
    chart: `
      <rect x="1" y="13" width="14" height="2" fill="#404040"/>
      <rect x="1" y="1" width="2" height="14" fill="#404040"/>
      <rect x="4" y="8" width="2" height="5" fill="#1b4d9e"/>
      <rect x="7" y="5" width="2" height="8" fill="#008000"/>
      <rect x="10" y="3" width="2" height="10" fill="#d97706"/>
      <rect x="13" y="6" width="2" height="7" fill="#cc3333"/>
    `,

    // Importar / Upload Histórico
    upload: `
      <rect x="7" y="1" width="2" height="8" fill="#0a246a"/>
      <rect x="5" y="3" width="6" height="2" fill="#0a246a"/>
      <rect x="3" y="5" width="2" height="2" fill="#0a246a"/>
      <rect x="11" y="5" width="2" height="2" fill="#0a246a"/>
      <rect x="2" y="10" width="2" height="4" fill="#404040"/>
      <rect x="12" y="10" width="2" height="4" fill="#404040"/>
      <rect x="2" y="13" width="12" height="2" fill="#404040"/>
    `,

    // Mini Calculadora
    calc: `
      <rect x="2" y="1" width="12" height="14" fill="#d4d0c8"/>
      <path d="M2 1h12v1H2V1zm0 13h12v1H2v-1zM1 2h1v12H1V2zm13 0h1v12h-1V2z" fill="#404040"/>
      <rect x="4" y="3" width="8" height="3" fill="#99cc99"/>
      <rect x="4" y="7" width="2" height="2" fill="#0a246a"/>
      <rect x="7" y="7" width="2" height="2" fill="#0a246a"/>
      <rect x="10" y="7" width="2" height="2" fill="#cc3333"/>
      <rect x="4" y="10" width="2" height="2" fill="#0a246a"/>
      <rect x="7" y="10" width="2" height="2" fill="#0a246a"/>
      <rect x="10" y="10" width="2" height="3" fill="#006600"/>
    `,

    // Check verde (Aprovado)
    check: `
      <rect x="12" y="3" width="2" height="2" fill="#006600"/>
      <rect x="10" y="5" width="3" height="2" fill="#006600"/>
      <rect x="8" y="7" width="3" height="2" fill="#006600"/>
      <rect x="6" y="9" width="3" height="2" fill="#006600"/>
      <rect x="4" y="8" width="2" height="3" fill="#006600"/>
      <rect x="2" y="7" width="2" height="2" fill="#006600"/>
    `,

    // Avatar 1: Vírus Pixelado
    avatar_virus: `
      <rect x="4" y="4" width="8" height="8" fill="#7c3aed"/>
      <rect x="3" y="5" width="10" height="6" fill="#7c3aed"/>
      <rect x="7" y="1" width="2" height="3" fill="#5b21b6"/>
      <rect x="6" y="1" width="4" height="1" fill="#a78bfa"/>
      <rect x="7" y="12" width="2" height="3" fill="#5b21b6"/>
      <rect x="6" y="14" width="4" height="1" fill="#a78bfa"/>
      <rect x="1" y="7" width="2" height="2" fill="#5b21b6"/>
      <rect x="13" y="7" width="2" height="2" fill="#5b21b6"/>
      <rect x="2" y="2" width="2" height="2" fill="#a78bfa"/>
      <rect x="12" y="2" width="2" height="2" fill="#a78bfa"/>
      <rect x="2" y="12" width="2" height="2" fill="#a78bfa"/>
      <rect x="12" y="12" width="2" height="2" fill="#a78bfa"/>
      <rect x="5" y="6" width="2" height="2" fill="#bef264"/>
      <rect x="9" y="6" width="2" height="2" fill="#bef264"/>
      <rect x="6" y="10" width="4" height="1" fill="#2e1065"/>
    `,

    // Avatar 2: Fruta (Morango Pixelado)
    avatar_fruta: `
      <rect x="6" y="1" width="4" height="2" fill="#15803d"/>
      <rect x="4" y="2" width="8" height="2" fill="#22c55e"/>
      <rect x="3" y="4" width="10" height="4" fill="#dc2626"/>
      <rect x="4" y="8" width="8" height="3" fill="#dc2626"/>
      <rect x="5" y="11" width="6" height="2" fill="#b91c1c"/>
      <rect x="6" y="13" width="4" height="2" fill="#b91c1c"/>
      <rect x="5" y="5" width="1" height="1" fill="#fef08a"/>
      <rect x="8" y="6" width="1" height="1" fill="#fef08a"/>
      <rect x="10" y="5" width="1" height="1" fill="#fef08a"/>
      <rect x="6" y="9" width="1" height="1" fill="#fef08a"/>
      <rect x="9" y="9" width="1" height="1" fill="#fef08a"/>
      <rect x="7" y="12" width="1" height="1" fill="#fef08a"/>
    `,

    // Avatar 3: Animal (Gatinho Pixelado)
    avatar_animal: `
      <rect x="2" y="2" width="3" height="3" fill="#ea580c"/>
      <rect x="11" y="2" width="3" height="3" fill="#ea580c"/>
      <rect x="3" y="3" width="1" height="2" fill="#fda4af"/>
      <rect x="12" y="3" width="1" height="2" fill="#fda4af"/>
      <rect x="2" y="5" width="12" height="8" fill="#f97316"/>
      <rect x="3" y="13" width="10" height="1" fill="#c2410c"/>
      <rect x="4" y="7" width="2" height="2" fill="#1e293b"/>
      <rect x="10" y="7" width="2" height="2" fill="#1e293b"/>
      <rect x="6" y="9" width="4" height="3" fill="#fff7ed"/>
      <rect x="7" y="9" width="2" height="1" fill="#ec4899"/>
      <rect x="1" y="9" width="2" height="1" fill="#7c2d12"/>
      <rect x="13" y="9" width="2" height="1" fill="#7c2d12"/>
    `,

    // Avatar 4: Robô Retrô
    avatar_robo: `
      <rect x="7" y="1" width="2" height="2" fill="#ef4444"/>
      <rect x="7" y="3" width="2" height="1" fill="#64748b"/>
      <rect x="3" y="4" width="10" height="9" fill="#94a3b8"/>
      <rect x="2" y="7" width="1" height="3" fill="#475569"/>
      <rect x="13" y="7" width="1" height="3" fill="#475569"/>
      <rect x="4" y="6" width="8" height="3" fill="#0f172a"/>
      <rect x="5" y="7" width="2" height="1" fill="#38bdf8"/>
      <rect x="9" y="7" width="2" height="1" fill="#38bdf8"/>
      <rect x="5" y="11" width="6" height="1" fill="#334155"/>
      <rect x="4" y="13" width="8" height="2" fill="#64748b"/>
    `,

    // Avatar 5: Fantasma Arcade
    avatar_fantasma: `
      <rect x="5" y="2" width="6" height="2" fill="#06b6d4"/>
      <rect x="3" y="4" width="10" height="2" fill="#06b6d4"/>
      <rect x="2" y="6" width="12" height="6" fill="#06b6d4"/>
      <rect x="2" y="12" width="2" height="2" fill="#0891b2"/>
      <rect x="6" y="12" width="4" height="2" fill="#0891b2"/>
      <rect x="12" y="12" width="2" height="2" fill="#0891b2"/>
      <rect x="4" y="6" width="3" height="3" fill="#ffffff"/>
      <rect x="9" y="6" width="3" height="3" fill="#ffffff"/>
      <rect x="5" y="7" width="2" height="2" fill="#0a246a"/>
      <rect x="10" y="7" width="2" height="2" fill="#0a246a"/>
    `,

    // Avatar 6: Cogumelo Retrô
    avatar_cogumelo: `
      <rect x="5" y="2" width="6" height="2" fill="#dc2626"/>
      <rect x="3" y="4" width="10" height="2" fill="#dc2626"/>
      <rect x="2" y="6" width="12" height="3" fill="#dc2626"/>
      <rect x="7" y="3" width="2" height="2" fill="#ffffff"/>
      <rect x="3" y="6" width="2" height="2" fill="#ffffff"/>
      <rect x="11" y="6" width="2" height="2" fill="#ffffff"/>
      <rect x="4" y="9" width="8" height="5" fill="#fef3c7"/>
      <rect x="6" y="10" width="1" height="2" fill="#1e293b"/>
      <rect x="9" y="10" width="1" height="2" fill="#1e293b"/>
    `
  };

  const AVATAR_OPTIONS = [
    { id: 'avatar_virus', label: 'Vírus' },
    { id: 'avatar_fruta', label: 'Fruta' },
    { id: 'avatar_animal', label: 'Animal' },
    { id: 'avatar_robo', label: 'Robô' },
    { id: 'avatar_fantasma', label: 'Fantasma' },
    { id: 'avatar_cogumelo', label: 'Cogumelo' }
  ];

  function pixelIcon(name, size) {
    const px = size || 14;
    const def = PIXEL_ICON_DEFS[name];
    if (!def) return '';
    const compactDef = def.replace(/\s*\n\s*/g, '');
    return `<svg class="pixel-icon" viewBox="0 0 16 16" width="${px}" height="${px}" shape-rendering="crispEdges" aria-hidden="true">${compactDef}</svg>`;
  }

  function hydratarIconesPixel(root) {
    const scope = root || document;
    const slots = scope.querySelectorAll('[data-pixel-icon]');
    slots.forEach((el) => {
      const name = el.getAttribute('data-pixel-icon');
      const size = parseInt(el.getAttribute('data-size'), 10) || 14;
      el.innerHTML = pixelIcon(name, size);
      el.classList.add('pixel-icon-slot');
    });
  }

  global.pixelIcon = pixelIcon;
  global.hydratarIconesPixel = hydratarIconesPixel;
  global.AVATAR_OPTIONS = AVATAR_OPTIONS;
})(window);
