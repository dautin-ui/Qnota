# Qnota — Calculadora Acadêmica & Fluxograma (UFC / IFCE)

Aplicativo web e **PWA** no estilo retrô **Windows 2000 Desktop**, desenvolvido para calcular notas necessárias para aprovação direta ($MP \ge 7,0$) e Avaliação Final (AF), além de oferecer um **Dashboard Acadêmico com Fluxograma** a partir do histórico e da matriz curricular em PDF.

---

## Funcionalidades

### Calculadora de Média (UFC & IFCE)
- **UFC:** Média ponderada das avaliações ($MP \ge 7,0$).
- **IFCE:** Etapas N1 e N2 com $MP = \frac{2 \times N_1 + 3 \times N_2}{5} \ge 7,0$ (com opção de lançar avaliações individuais ou média direta).
- **Cálculo de Avaliação Final (AF):** Quando não é mais possível atingir $MP \ge 7,0$, destaca automaticamente a nota necessária na AF.
- **Digitação rápida:** Digite `78` para `7,8`, `7` para `7,0` ou `025` para `0,25` nos bônus.
- **Bônus / Pontos extras:** Adição por avaliação individual (limitado a 10,0), avaliação somente com bônus, ou bônus na etapa/média.
- **Desfazer / Refazer:** Histórico multi-passos com atalhos `Ctrl+Z` e `Ctrl+Y` no PC e botões dedicados no celular.
- **Matérias Salvas:** Persistência local no navegador (`localStorage`) com edição contínua e histórico.

### Perfil, Histórico Escolar & Fluxograma
- **Perfil personalizável:** Menu lateral com nome editável e avatares em pixel art.
- **Importação de Histórico Escolar (PDF/TXT):** Leitura direta no navegador de históricos do Q-Acadêmico (IFCE) e SIGAA, extraindo aprovadas, em curso, reprovadas, coeficiente de rendimento e progresso por carga horária.
- **Importação de Grade / Matriz Curricular (PDF/TXT):** Separa automaticamente disciplinas obrigatórias (organizadas por semestre no **Fluxograma**) e optativas (disponíveis em standby no botão **`+ Disciplina`** com seleção múltipla).
- **Edição rápida no Fluxograma:** Clique nos blocos para alternar a situação ou arraste para a lixeira (no celular, segure e arraste) para remover.

---

## Estrutura do Projeto

- `template.html` — Estrutura HTML principal da janela, calculadora, dashboard e modais
- `styles.css` — Estilização clássica Windows 2000, responsividade mobile e fluxograma
- `assets.js` — Logos oficiais (UFC / IFCE) embutidos em Base64
- `icons.js` — Ícones e avatares em pixel art (`crispEdges`)
- `calc.js` — Motor puro de cálculo acadêmico (UFC e IFCE)
- `historico_parser.js` — Leitor de PDF/texto para Histórico Escolar e Matriz Curricular
- `app.js` — Controlador de interface, eventos, Undo/Redo, perfil e dashboard
- `sw.js` e `manifest.json` — Suporte a PWA instalável e funcionamento offline
- `build.ps1` — Compila todos os módulos em um único `index.html` autossuficiente
- `backup.ps1` — Salva snapshots locais por versão em `versoes/`
- `index.html` — Versão compilada final pronta para deploy (Netlify / GitHub Pages)

---

## Como Compilar e Publicar

Sempre que alterar algum arquivo fonte (`template.html`, `styles.css`, `*.js`), execute no PowerShell:

```powershell
.\build.ps1
```

Isso gera o arquivo único [`index.html`](index.html), que pode ser publicado diretamente no **Netlify** ou **GitHub Pages**.

---

© 2026 Qnota • Por [@adauto_rn](https://www.instagram.com/adauto_rn)
