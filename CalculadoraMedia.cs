using System;
using System.Drawing;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Windows.Forms;

namespace CalculadoraMedia
{
    public class MainForm : Form
    {
        // Controles Compartilhados / Cabeçalho
        private Panel headerPanel;
        private Label lblTitulo;
        private Label lblSubtitulo;
        private Button btnExemplo;
        private TabControl tabControl;

        // --- ABA N2 ---
        private TabPage tabN2;
        private RadioButton rbN1Direta;
        private RadioButton rbN1Provas;
        private TextBox txtN1Direta;
        private TextBox txtN1Provas;
        private Label lblN1ProvasDica;
        private NumericUpDown numTotalN2;
        private NumericUpDown numFeitasN2;
        private TextBox txtNotasFeitasN2;
        private Label lblNotasN2Dica;
        private Button btnCalcularN2;
        private Panel pnlResultadoN2;
        private Label lblTituloResultadoN2;
        private Label lblNotaDestaqueN2;
        private Label lblDescricaoResultadoN2;
        private TextBox txtPassoAPassoN2;

        // --- ABA N1 ---
        private TabPage tabN1;
        private NumericUpDown numTotalN1;
        private NumericUpDown numFeitasN1;
        private TextBox txtNotasFeitasN1;
        private Button btnCalcularN1;
        private TextBox txtResultadoN1;

        public MainForm()
        {
            InitializeComponent();
        }

        private void InitializeComponent()
        {
            this.Text = "Calculadora de Média Parcial (MP ≥ 7.0)";
            this.Size = new Size(680, 750);
            this.MinimumSize = new Size(640, 700);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            this.BackColor = Color.FromArgb(248, 250, 252);
            this.ForeColor = Color.FromArgb(15, 23, 42);

            // Header Panel
            headerPanel = new Panel
            {
                Dock = DockStyle.Top,
                Height = 110,
                BackColor = Color.FromArgb(15, 23, 42),
                Padding = new Padding(20, 15, 20, 15)
            };

            lblTitulo = new Label
            {
                Text = "Calculadora de Média Parcial",
                Font = new Font("Segoe UI", 16f, FontStyle.Bold),
                ForeColor = Color.White,
                AutoSize = true,
                Location = new Point(20, 15)
            };

            lblSubtitulo = new Label
            {
                Text = "Fórmula: MP = (2 × N1 + 3 × N2) / 5  |  Meta direta: MP ≥ 7,0",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular),
                ForeColor = Color.FromArgb(148, 163, 184),
                AutoSize = true,
                Location = new Point(22, 48)
            };

            btnExemplo = new Button
            {
                Text = "💡 Carregar Caso do seu Exemplo",
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                BackColor = Color.FromArgb(37, 99, 235),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(230, 34),
                Location = new Point(410, 40),
                Cursor = Cursors.Hand
            };
            btnExemplo.FlatAppearance.BorderSize = 0;
            btnExemplo.Click += (s, e) => CarregarExemplo();

            headerPanel.Controls.Add(lblTitulo);
            headerPanel.Controls.Add(lblSubtitulo);
            headerPanel.Controls.Add(btnExemplo);

            // TabControl
            tabControl = new TabControl
            {
                Dock = DockStyle.Fill,
                Padding = new Point(14, 8),
                Font = new Font("Segoe UI", 10f, FontStyle.Bold)
            };

            tabN2 = new TabPage("📍 Etapa N2 (N1 já concluída)") { BackColor = Color.White, AutoScroll = true };
            tabN1 = new TabPage("🌱 Etapa N1 (Início do Semestre)") { BackColor = Color.White, AutoScroll = true };

            ConfigurarAbaN2();
            ConfigurarAbaN1();

            tabControl.TabPages.Add(tabN2);
            tabControl.TabPages.Add(tabN1);

            this.Controls.Add(tabControl);
            this.Controls.Add(headerPanel);
        }

        private void ConfigurarAbaN2()
        {
            int top = 15;

            // Grupo N1
            var grpN1 = new GroupBox
            {
                Text = " 1. Informações da N1 (Peso 2) ",
                Location = new Point(20, top),
                Size = new Size(620, 115),
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(30, 41, 59)
            };

            rbN1Direta = new RadioButton
            {
                Text = "Digitar Média Final da N1:",
                Location = new Point(20, 28),
                AutoSize = true,
                Checked = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            txtN1Direta = new TextBox
            {
                Location = new Point(210, 26),
                Width = 80,
                Text = "6.5",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            rbN1Provas = new RadioButton
            {
                Text = "Digitar notas das provas da N1:",
                Location = new Point(20, 65),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            txtN1Provas = new TextBox
            {
                Location = new Point(230, 63),
                Width = 150,
                Text = "6.0, 7.0",
                Enabled = false,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular)
            };

            lblN1ProvasDica = new Label
            {
                Text = "(separe as notas por vírgula ou espaço)",
                Location = new Point(390, 66),
                AutoSize = true,
                ForeColor = Color.Gray,
                Font = new Font("Segoe UI", 8.5f, FontStyle.Regular)
            };

            rbN1Direta.CheckedChanged += (s, e) =>
            {
                txtN1Direta.Enabled = rbN1Direta.Checked;
                txtN1Provas.Enabled = !rbN1Direta.Checked;
            };

            grpN1.Controls.Add(rbN1Direta);
            grpN1.Controls.Add(txtN1Direta);
            grpN1.Controls.Add(rbN1Provas);
            grpN1.Controls.Add(txtN1Provas);
            grpN1.Controls.Add(lblN1ProvasDica);
            tabN2.Controls.Add(grpN1);

            top += 125;

            // Grupo N2
            var grpN2 = new GroupBox
            {
                Text = " 2. Informações da N2 (Peso 3) ",
                Location = new Point(20, top),
                Size = new Size(620, 115),
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(30, 41, 59)
            };

            var lblTotN2 = new Label
            {
                Text = "Total de avaliações planejadas na N2:",
                Location = new Point(20, 30),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            numTotalN2 = new NumericUpDown
            {
                Location = new Point(255, 27),
                Width = 60,
                Minimum = 1,
                Maximum = 10,
                Value = 2,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            var lblFeitasN2 = new Label
            {
                Text = "Quantas já realizou?",
                Location = new Point(340, 30),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            numFeitasN2 = new NumericUpDown
            {
                Location = new Point(480, 27),
                Width = 60,
                Minimum = 0,
                Maximum = 10,
                Value = 1,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            var lblNotasFeitas = new Label
            {
                Text = "Notas já obtidas na N2:",
                Location = new Point(20, 68),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            txtNotasFeitasN2 = new TextBox
            {
                Location = new Point(175, 65),
                Width = 200,
                Text = "5.0",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular)
            };

            lblNotasN2Dica = new Label
            {
                Text = "(ex: 5.0 ou 5,0)",
                Location = new Point(385, 68),
                AutoSize = true,
                ForeColor = Color.Gray,
                Font = new Font("Segoe UI", 8.5f, FontStyle.Regular)
            };

            grpN2.Controls.Add(lblTotN2);
            grpN2.Controls.Add(numTotalN2);
            grpN2.Controls.Add(lblFeitasN2);
            grpN2.Controls.Add(numFeitasN2);
            grpN2.Controls.Add(lblNotasFeitas);
            grpN2.Controls.Add(txtNotasFeitasN2);
            grpN2.Controls.Add(lblNotasN2Dica);
            tabN2.Controls.Add(grpN2);

            top += 125;

            // Botão Calcular
            btnCalcularN2 = new Button
            {
                Text = "🎯 CALCULAR QUANTO PRECISO TIRAR NA PRÓXIMA PROVA",
                Location = new Point(20, top),
                Size = new Size(620, 42),
                BackColor = Color.FromArgb(22, 101, 192),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            btnCalcularN2.FlatAppearance.BorderSize = 0;
            btnCalcularN2.Click += (s, e) => CalcularN2();
            tabN2.Controls.Add(btnCalcularN2);

            top += 52;

            // Painel de Resultado
            pnlResultadoN2 = new Panel
            {
                Location = new Point(20, top),
                Size = new Size(620, 110),
                BackColor = Color.FromArgb(241, 245, 249),
                BorderStyle = BorderStyle.FixedSingle,
                Padding = new Padding(15)
            };

            lblTituloResultadoN2 = new Label
            {
                Text = "Resultado do Cálculo",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(71, 85, 105),
                AutoSize = true,
                Location = new Point(15, 12)
            };

            lblNotaDestaqueN2 = new Label
            {
                Text = "Tire no mínimo: --",
                Font = new Font("Segoe UI", 16f, FontStyle.Bold),
                ForeColor = Color.FromArgb(2, 132, 199),
                AutoSize = true,
                Location = new Point(15, 36)
            };

            lblDescricaoResultadoN2 = new Label
            {
                Text = "Preencha os dados e clique em calcular.",
                Font = new Font("Segoe UI", 9f, FontStyle.Regular),
                ForeColor = Color.FromArgb(100, 116, 139),
                AutoSize = true,
                Location = new Point(16, 75)
            };

            pnlResultadoN2.Controls.Add(lblTituloResultadoN2);
            pnlResultadoN2.Controls.Add(lblNotaDestaqueN2);
            pnlResultadoN2.Controls.Add(lblDescricaoResultadoN2);
            tabN2.Controls.Add(pnlResultadoN2);

            top += 120;

            // Detalhes / Passo a Passo
            var lblPasso = new Label
            {
                Text = "Demonstração e Memória de Cálculo:",
                Location = new Point(20, top),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(71, 85, 105)
            };
            tabN2.Controls.Add(lblPasso);

            top += 22;

            txtPassoAPassoN2 = new TextBox
            {
                Location = new Point(20, top),
                Size = new Size(620, 125),
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(248, 250, 252),
                Font = new Font("Consolas", 9f, FontStyle.Regular),
                ForeColor = Color.FromArgb(30, 41, 59)
            };
            tabN2.Controls.Add(txtPassoAPassoN2);
        }

        private void ConfigurarAbaN1()
        {
            int top = 15;

            var grpN1Tab = new GroupBox
            {
                Text = " Planejamento da N1 ",
                Location = new Point(20, top),
                Size = new Size(620, 120),
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(30, 41, 59)
            };

            var lblTot = new Label
            {
                Text = "Total de avaliações planejadas na N1:",
                Location = new Point(20, 30),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            numTotalN1 = new NumericUpDown
            {
                Location = new Point(255, 27),
                Width = 60,
                Minimum = 1,
                Maximum = 10,
                Value = 2,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            var lblFeitas = new Label
            {
                Text = "Quantas já realizou?",
                Location = new Point(340, 30),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            numFeitasN1 = new NumericUpDown
            {
                Location = new Point(480, 27),
                Width = 60,
                Minimum = 0,
                Maximum = 10,
                Value = 1,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            var lblNotas = new Label
            {
                Text = "Notas já obtidas na N1:",
                Location = new Point(20, 72),
                AutoSize = true,
                Font = new Font("Segoe UI", 9f, FontStyle.Regular)
            };

            txtNotasFeitasN1 = new TextBox
            {
                Location = new Point(175, 69),
                Width = 250,
                Text = "6.0",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular)
            };

            grpN1Tab.Controls.Add(lblTot);
            grpN1Tab.Controls.Add(numTotalN1);
            grpN1Tab.Controls.Add(lblFeitas);
            grpN1Tab.Controls.Add(numFeitasN1);
            grpN1Tab.Controls.Add(lblNotas);
            grpN1Tab.Controls.Add(txtNotasFeitasN1);
            tabN1.Controls.Add(grpN1Tab);

            top += 135;

            btnCalcularN1 = new Button
            {
                Text = "📊 CALCULAR METAS PARA A N1",
                Location = new Point(20, top),
                Size = new Size(620, 42),
                BackColor = Color.FromArgb(5, 150, 105),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            btnCalcularN1.FlatAppearance.BorderSize = 0;
            btnCalcularN1.Click += (s, e) => CalcularN1();
            tabN1.Controls.Add(btnCalcularN1);

            top += 55;

            txtResultadoN1 = new TextBox
            {
                Location = new Point(20, top),
                Size = new Size(620, 310),
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(248, 250, 252),
                Font = new Font("Segoe UI", 10f, FontStyle.Regular),
                ForeColor = Color.FromArgb(30, 41, 59)
            };
            tabN1.Controls.Add(txtResultadoN1);
        }

        private double[] ParseNotas(string texto)
        {
            if (string.IsNullOrWhiteSpace(texto)) return new double[0];
            var partes = texto.Split(new[] { ',', ';', ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            var lista = new System.Collections.Generic.List<double>();
            foreach (var p in partes)
            {
                string limpo = p.Trim().Replace(',', '.');
                double v;
                if (double.TryParse(limpo, NumberStyles.Float, CultureInfo.InvariantCulture, out v))
                {
                    lista.Add(Math.Max(0, Math.Min(10, v)));
                }
            }
            return lista.ToArray();
        }

        private void CalcularN2()
        {
            try
            {
                double n1 = 0;
                if (rbN1Direta.Checked)
                {
                    string limpo = txtN1Direta.Text.Trim().Replace(',', '.');
                    if (!double.TryParse(limpo, NumberStyles.Float, CultureInfo.InvariantCulture, out n1))
                    {
                        MessageBox.Show("Por favor, informe uma nota média válida para a N1 (0 a 10).", "Nota Inválida", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        return;
                    }
                }
                else
                {
                    var notasN1 = ParseNotas(txtN1Provas.Text);
                    if (notasN1.Length == 0)
                    {
                        MessageBox.Show("Por favor, informe ao menos uma nota de prova para a N1.", "Nota Inválida", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        return;
                    }
                    n1 = notasN1.Average();
                }

                int totalN2 = (int)numTotalN2.Value;
                int feitasN2 = (int)numFeitasN2.Value;
                if (feitasN2 > totalN2)
                {
                    feitasN2 = totalN2;
                    numFeitasN2.Value = totalN2;
                }

                var notasFeitasN2 = ParseNotas(txtNotasFeitasN2.Text).Take(feitasN2).ToArray();
                double somaFeitas = notasFeitasN2.Sum();
                int restantes = totalN2 - feitasN2;

                // MP = (2 * N1 + 3 * N2) / 5 >= 7.0 => N2 >= (35 - 2*N1) / 3
                double n2Necessaria = (35.0 - (2.0 * n1)) / 3.0;
                double pontosFaltamN2 = (totalN2 * n2Necessaria) - somaFeitas;
                double mediaRestante = restantes > 0 ? (pontosFaltamN2 / restantes) : 0;

                var sb = new StringBuilder();
                sb.AppendLine("1. Média N1: " + n1.ToString("F2", CultureInfo.InvariantCulture) + " (peso 2)");
                sb.AppendLine("2. Equação: (2 * " + n1.ToString("F2", CultureInfo.InvariantCulture) + " + 3 * N2) / 5 >= 7.0");
                sb.AppendLine("   " + (2 * n1).ToString("F2", CultureInfo.InvariantCulture) + " + 3 * N2 >= 35.00  ==>  N2 necessária >= " + n2Necessaria.ToString("F4", CultureInfo.InvariantCulture) + " (aprox. " + n2Necessaria.ToString("F2", CultureInfo.InvariantCulture) + ")");
                sb.AppendLine("3. Total de provas N2: " + totalN2 + " | Provas já feitas: " + feitasN2 + " | Restantes: " + restantes);
                sb.AppendLine("   Pontos já garantidos na N2: " + somaFeitas.ToString("F2", CultureInfo.InvariantCulture));
                if (restantes > 0)
                {
                    sb.AppendLine("   Pontos restantes necessários na N2: " + Math.Max(0, pontosFaltamN2).ToString("F2", CultureInfo.InvariantCulture));
                    sb.AppendLine("   Média necessária por prova restante: " + mediaRestante.ToString("F2", CultureInfo.InvariantCulture));
                }

                txtPassoAPassoN2.Text = sb.ToString();

                if (restantes == 0)
                {
                    double n2Final = totalN2 > 0 ? (somaFeitas / totalN2) : 0;
                    double mpFinal = (2.0 * n1 + 3.0 * n2Final) / 5.0;
                    bool aprovado = mpFinal >= 7.0;

                    pnlResultadoN2.BackColor = aprovado ? Color.FromArgb(236, 253, 245) : Color.FromArgb(255, 241, 242);
                    lblNotaDestaqueN2.ForeColor = aprovado ? Color.FromArgb(5, 150, 105) : Color.FromArgb(225, 29, 72);
                    lblNotaDestaqueN2.Text = aprovado ? "APROVADO DIRETO!" : "PROVA FINAL NECESSÁRIA";
                    lblDescricaoResultadoN2.Text = "Todas as provas feitas. Sua MP final foi: " + mpFinal.ToString("F2", CultureInfo.InvariantCulture);
                }
                else
                {
                    if (mediaRestante <= 0)
                    {
                        pnlResultadoN2.BackColor = Color.FromArgb(239, 246, 255);
                        lblNotaDestaqueN2.ForeColor = Color.FromArgb(37, 99, 235);
                        lblNotaDestaqueN2.Text = "Aprovação Já Garantida (Nota: 0.0)";
                        lblDescricaoResultadoN2.Text = "Sua pontuação acumulada já é suficiente para alcançar MP >= 7.0 mesmo com 0.0.";
                    }
                    else if (mediaRestante <= 10.0)
                    {
                        bool atencao = mediaRestante > 7.0;
                        pnlResultadoN2.BackColor = atencao ? Color.FromArgb(254, 252, 232) : Color.FromArgb(236, 253, 245);
                        lblNotaDestaqueN2.ForeColor = atencao ? Color.FromArgb(202, 138, 4) : Color.FromArgb(5, 150, 105);

                        string txtRotulo = restantes == 1 ? "Tire no mínimo " + mediaRestante.ToString("F2", CultureInfo.InvariantCulture) + " na próxima prova"
                                                          : "Média de " + mediaRestante.ToString("F2", CultureInfo.InvariantCulture) + " nas próximas " + restantes + " provas";
                        lblNotaDestaqueN2.Text = txtRotulo;
                        lblDescricaoResultadoN2.Text = "Com essa nota, sua N2 será " + n2Necessaria.ToString("F2", CultureInfo.InvariantCulture) + " e sua MP final será 7.0 (aprovado sem final!).";
                    }
                    else
                    {
                        pnlResultadoN2.BackColor = Color.FromArgb(255, 241, 242);
                        lblNotaDestaqueN2.ForeColor = Color.FromArgb(225, 29, 72);
                        lblNotaDestaqueN2.Text = "Prova Final Necessária (" + mediaRestante.ToString("F2", CultureInfo.InvariantCulture) + ")";
                        lblDescricaoResultadoN2.Text = "A nota necessária ultrapassa 10.0. Você precisará realizar a Prova Final da disciplina.";
                    }
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao realizar o cálculo: " + ex.Message, "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void CalcularN1()
        {
            try
            {
                int totalN1 = (int)numTotalN1.Value;
                int feitasN1 = (int)numFeitasN1.Value;
                if (feitasN1 > totalN1)
                {
                    feitasN1 = totalN1;
                    numFeitasN1.Value = totalN1;
                }

                var notasFeitas = ParseNotas(txtNotasFeitasN1.Text).Take(feitasN1).ToArray();
                double somaFeitas = notasFeitas.Sum();
                int restantes = totalN1 - feitasN1;
                double mediaAtual = feitasN1 > 0 ? (somaFeitas / feitasN1) : 0;

                var sb = new StringBuilder();
                sb.AppendLine("=== PROJEÇÕES DE NOTA PARA A ETAPA N1 ===");
                sb.AppendLine();
                sb.AppendLine("Provas planejadas: " + totalN1 + " | Realizadas: " + feitasN1 + " | Restantes: " + restantes);
                if (feitasN1 > 0)
                {
                    sb.AppendLine("Média atual das notas da N1: " + mediaAtual.ToString("F2", CultureInfo.InvariantCulture));
                }
                sb.AppendLine();
                sb.AppendLine("Como a N2 ainda não aconteceu, sua meta na N1 depende do seu desempenho futuro na N2:");
                sb.AppendLine("Fórmula: 2 * N1 + 3 * N2 >= 35.0");
                sb.AppendLine();

                // Cenários
                var cenarios = new[]
                {
                    new { Nome = "1. Cenário Padrão / Confortável (se tirar 7.0 na N2)", N2Alvo = 7.0, N1Alvo = 7.0 },
                    new { Nome = "2. Cenário Realista (se tirar 8.0 na N2)", N2Alvo = 8.0, N1Alvo = 5.5 },
                    new { Nome = "3. Cenário Limite Máximo (se gabaritar a N2 com 10.0)", N2Alvo = 10.0, N1Alvo = 2.5 }
                };

                foreach (var c in cenarios)
                {
                    sb.AppendLine("• " + c.Nome);
                    sb.AppendLine("  Meta da média final da N1: >= " + c.N1Alvo.ToString("F2", CultureInfo.InvariantCulture));
                    if (restantes > 0)
                    {
                        double pontosFaltam = (totalN1 * c.N1Alvo) - somaFeitas;
                        double notaNec = pontosFaltam / restantes;
                        if (notaNec <= 0)
                        {
                            sb.AppendLine("  -> STATUS: Meta já garantida com as notas obtidas!");
                        }
                        else if (notaNec <= 10.0)
                        {
                            sb.AppendLine("  -> Você precisa de média: " + notaNec.ToString("F2", CultureInfo.InvariantCulture) + " nas " + restantes + " prova(s) restante(s).");
                        }
                        else
                        {
                            sb.AppendLine("  -> Meta inatingível nesta hipótese (necessitaria " + notaNec.ToString("F2", CultureInfo.InvariantCulture) + ").");
                        }
                    }
                    else
                    {
                        bool ok = mediaAtual >= c.N1Alvo;
                        sb.AppendLine("  -> N1 concluída. Status: " + (ok ? "Atingido!" : "Não atingido."));
                    }
                    sb.AppendLine();
                }

                txtResultadoN1.Text = sb.ToString();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro: " + ex.Message, "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void CarregarExemplo()
        {
            tabControl.SelectedTab = tabN2;
            rbN1Provas.Checked = true;
            txtN1Provas.Text = "6.0, 7.0";
            numTotalN2.Value = 2;
            numFeitasN2.Value = 1;
            txtNotasFeitasN2.Text = "5.0";
            CalcularN2();
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
