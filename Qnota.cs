using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace QnotaApp
{
    public enum Instituicao
    {
        IFCE, // Instituto Federal do Ceará: MP = (2*N1 + 3*N2)/5
        UFC   // Universidade Federal do Ceará: MP = (N1 + N2)/2
    }

    public static class ResourceHelper
    {
        public static Image CarregarImagem(string nomeRecurso)
        {
            try
            {
                var asm = Assembly.GetExecutingAssembly();
                using (var stream = asm.GetManifestResourceStream(nomeRecurso))
                {
                    if (stream != null) return Image.FromStream(stream);
                }
            }
            catch { }

            if (File.Exists(nomeRecurso))
            {
                try { return Image.FromFile(nomeRecurso); } catch { }
            }
            return null;
        }

        public static Icon CarregarIcone(string nomeRecurso)
        {
            try
            {
                var asm = Assembly.GetExecutingAssembly();
                using (var stream = asm.GetManifestResourceStream(nomeRecurso))
                {
                    if (stream != null) return new Icon(stream);
                }
            }
            catch { }

            if (File.Exists(nomeRecurso))
            {
                try { return new Icon(nomeRecurso); } catch { }
            }
            return null;
        }
    }

    // Diálogo 2000's Desktop para Seleção de Instituição
    public class InstituicaoDialog2000 : Form
    {
        public Instituicao Selecionada { get; private set; }
        private RadioButton rbIFCE;
        private RadioButton rbUFC;
        private PictureBox pbIFCE;
        private PictureBox pbUFC;
        private Button btnOk;
        private Button btnCancelar;

        public InstituicaoDialog2000(Instituicao inicial)
        {
            this.Text = "Qnota - Seleção de Instituição de Ensino";
            this.Size = new Size(500, 360);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;
            this.BackColor = Color.FromArgb(236, 233, 216); // Classic Windows 2000 ButtonFace
            this.Font = new Font("Tahoma", 8.25f, FontStyle.Regular);
            this.Icon = ResourceHelper.CarregarIcone("app_icon.ico");

            // Header Banner Gradiente Clássico Windows 2000
            var pnlHeader = new Panel
            {
                Dock = DockStyle.Top,
                Height = 60,
                BackColor = Color.White
            };
            pnlHeader.Paint += (s, e) =>
            {
                using (var brush = new LinearGradientBrush(
                    new Rectangle(0, 0, pnlHeader.Width, pnlHeader.Height),
                    Color.FromArgb(10, 36, 106), // Navy Blue
                    Color.FromArgb(166, 202, 240), // Ice Blue
                    LinearGradientMode.Horizontal))
                {
                    e.Graphics.FillRectangle(brush, 0, 0, pnlHeader.Width, pnlHeader.Height);
                }
                using (var pen = new Pen(Color.FromArgb(128, 128, 128)))
                {
                    e.Graphics.DrawLine(pen, 0, pnlHeader.Height - 1, pnlHeader.Width, pnlHeader.Height - 1);
                }
            };

            var lblHeaderTitulo = new Label
            {
                Text = "Configuração de Instituição",
                Font = new Font("Tahoma", 10f, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.Transparent,
                Location = new Point(16, 12),
                AutoSize = true
            };

            var lblHeaderSub = new Label
            {
                Text = "Selecione a sua instituição para que o Qnota adapte a fórmula da média:",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                ForeColor = Color.FromArgb(230, 240, 255),
                BackColor = Color.Transparent,
                Location = new Point(18, 32),
                AutoSize = true
            };

            pnlHeader.Controls.Add(lblHeaderTitulo);
            pnlHeader.Controls.Add(lblHeaderSub);

            // Grupo de Opções com Borda 3D Clássica
            var grp = new GroupBox
            {
                Text = " Instituições Disponíveis ",
                Location = new Point(16, 75),
                Size = new Size(452, 185),
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular)
            };

            // Opção IFCE
            pbIFCE = new PictureBox
            {
                Location = new Point(20, 25),
                Size = new Size(48, 56),
                SizeMode = PictureBoxSizeMode.Zoom,
                Image = ResourceHelper.CarregarImagem("logo_ifce.png")
            };

            rbIFCE = new RadioButton
            {
                Text = "Instituto Federal do Ceará (IFCE)\nFórmula: MP = (2 × N1 + 3 × N2) / 5",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                Location = new Point(80, 28),
                Size = new Size(350, 48),
                Checked = (inicial == Instituicao.IFCE),
                Cursor = Cursors.Hand
            };

            // Opção UFC
            pbUFC = new PictureBox
            {
                Location = new Point(20, 95),
                Size = new Size(48, 56),
                SizeMode = PictureBoxSizeMode.Zoom,
                Image = ResourceHelper.CarregarImagem("logo_ufc.png")
            };

            rbUFC = new RadioButton
            {
                Text = "Universidade Federal do Ceará (UFC)\nFórmula: MP = (N1 + N2) / 2",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                Location = new Point(80, 100),
                Size = new Size(350, 48),
                Checked = (inicial == Instituicao.UFC),
                Cursor = Cursors.Hand
            };

            grp.Controls.Add(pbIFCE);
            grp.Controls.Add(rbIFCE);
            grp.Controls.Add(pbUFC);
            grp.Controls.Add(rbUFC);

            // Botões 3D
            btnOk = new Button
            {
                Text = "OK",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Location = new Point(300, 275),
                Size = new Size(80, 26),
                Cursor = Cursors.Hand
            };
            btnOk.Click += (s, e) =>
            {
                Selecionada = rbIFCE.Checked ? Instituicao.IFCE : Instituicao.UFC;
                this.DialogResult = DialogResult.OK;
                this.Close();
            };

            btnCancelar = new Button
            {
                Text = "Cancelar",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Location = new Point(388, 275),
                Size = new Size(80, 26),
                Cursor = Cursors.Hand
            };
            btnCancelar.Click += (s, e) =>
            {
                this.DialogResult = DialogResult.Cancel;
                this.Close();
            };

            this.Controls.Add(pnlHeader);
            this.Controls.Add(grp);
            this.Controls.Add(btnOk);
            this.Controls.Add(btnCancelar);
            this.AcceptButton = btnOk;
            this.CancelButton = btnCancelar;
        }
    }

    // Modal 2000's Desktop com Separação Decimal Automática
    public class AutoDecimalPrompt2000 : Form
    {
        public double NotaDigitada { get; private set; }
        private string _digitos = "";
        private Label lblVisorNota;
        private Button btnOk;
        private Button btnCancelar;

        public AutoDecimalPrompt2000(string etapaNome, int numeroProva)
        {
            this.Text = "Qnota - Inserir Nota da Avaliação";
            this.Size = new Size(380, 240);
            this.StartPosition = FormStartPosition.CenterParent;
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;
            this.BackColor = Color.FromArgb(236, 233, 216); // Classic 2000 grey
            this.Font = new Font("Tahoma", 8.25f, FontStyle.Regular);
            this.KeyPreview = true;
            this.Icon = ResourceHelper.CarregarIcone("app_icon.ico");

            var lblTitulo = new Label
            {
                Text = "Avaliação " + numeroProva + " (" + etapaNome + "):",
                Font = new Font("Tahoma", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Location = new Point(20, 15),
                AutoSize = true
            };

            var lblDica = new Label
            {
                Text = "Digite apenas os números (a vírgula é inserida automaticamente):",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Location = new Point(20, 38),
                Size = new Size(330, 16),
                ForeColor = Color.FromArgb(64, 64, 64)
            };

            // Painel com Borda Sunken (3D rebaixada estilo Windows 2000)
            var pnlVisor = new Panel
            {
                Location = new Point(20, 60),
                Size = new Size(325, 55),
                BackColor = Color.White,
                BorderStyle = BorderStyle.Fixed3D
            };

            lblVisorNota = new Label
            {
                Text = "0,0",
                Font = new Font("Tahoma", 24f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleCenter
            };
            pnlVisor.Controls.Add(lblVisorNota);

            var lblExemplos = new Label
            {
                Text = "Exemplo: digite 65 para 6,5  •  7 para 7,0  •  10 para 10,0",
                Font = new Font("Tahoma", 8f, FontStyle.Regular),
                ForeColor = Color.FromArgb(100, 100, 100),
                Location = new Point(20, 122),
                Size = new Size(325, 16),
                TextAlign = ContentAlignment.MiddleCenter
            };

            // Linha divisória 3D
            var pnlDiv = new Panel
            {
                Location = new Point(15, 148),
                Size = new Size(335, 2),
                BorderStyle = BorderStyle.Fixed3D
            };

            btnOk = new Button
            {
                Text = "OK",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Location = new Point(180, 160),
                Size = new Size(80, 26),
                Cursor = Cursors.Hand
            };
            btnOk.Click += (s, e) => Confirmar();

            btnCancelar = new Button
            {
                Text = "Cancelar",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Location = new Point(265, 160),
                Size = new Size(80, 26),
                Cursor = Cursors.Hand
            };
            btnCancelar.Click += (s, e) =>
            {
                this.DialogResult = DialogResult.Cancel;
                this.Close();
            };

            this.Controls.Add(lblTitulo);
            this.Controls.Add(lblDica);
            this.Controls.Add(pnlVisor);
            this.Controls.Add(lblExemplos);
            this.Controls.Add(pnlDiv);
            this.Controls.Add(btnOk);
            this.Controls.Add(btnCancelar);

            this.KeyDown += AutoDecimalPrompt2000_KeyDown;
        }

        private void AutoDecimalPrompt2000_KeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Enter)
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                Confirmar();
                return;
            }
            if (e.KeyCode == Keys.Escape)
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                this.DialogResult = DialogResult.Cancel;
                this.Close();
                return;
            }
            if (e.KeyCode == Keys.Back)
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                if (_digitos.Length > 0)
                {
                    _digitos = _digitos.Substring(0, _digitos.Length - 1);
                    AtualizarVisor();
                }
                return;
            }

            char c = '\0';
            if (e.KeyCode >= Keys.D0 && e.KeyCode <= Keys.D9)
            {
                c = (char)('0' + (e.KeyCode - Keys.D0));
            }
            else if (e.KeyCode >= Keys.NumPad0 && e.KeyCode <= Keys.NumPad9)
            {
                c = (char)('0' + (e.KeyCode - Keys.NumPad0));
            }

            if (c != '\0')
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                if (_digitos.Length < 3)
                {
                    _digitos += c;
                    AtualizarVisor();
                }
            }
        }

        private void AtualizarVisor()
        {
            if (string.IsNullOrEmpty(_digitos))
            {
                lblVisorNota.Text = "0,0";
                return;
            }

            if (_digitos.Length == 1)
            {
                lblVisorNota.Text = _digitos + ",0";
            }
            else if (_digitos.Length == 2)
            {
                if (_digitos == "10") lblVisorNota.Text = "10,0";
                else lblVisorNota.Text = _digitos[0] + "," + _digitos[1];
            }
            else
            {
                if (_digitos == "100") lblVisorNota.Text = "10,0";
                else lblVisorNota.Text = _digitos[0] + "," + _digitos.Substring(1);
            }
        }

        private void Confirmar()
        {
            if (string.IsNullOrEmpty(_digitos))
            {
                MessageBox.Show(this, "Por favor, digite os números da nota.", "Nota Vazia", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            double val = 0;
            if (_digitos.Length == 1)
            {
                val = double.Parse(_digitos, CultureInfo.InvariantCulture);
            }
            else if (_digitos.Length == 2)
            {
                if (_digitos == "10") val = 10.0;
                else val = double.Parse(_digitos[0] + "." + _digitos[1], CultureInfo.InvariantCulture);
            }
            else
            {
                if (_digitos == "100") val = 10.0;
                else val = double.Parse(_digitos[0] + "." + _digitos.Substring(1), CultureInfo.InvariantCulture);
            }

            if (val > 10.0)
            {
                MessageBox.Show(this, "A nota máxima permitida é 10,0.", "Nota Inválida", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                _digitos = "";
                AtualizarVisor();
                return;
            }

            NotaDigitada = val;
            this.DialogResult = DialogResult.OK;
            this.Close();
        }
    }

    public class MainForm : Form
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        private Instituicao instituicaoAtual = Instituicao.UFC;
        private List<double> notasN1 = new List<double>();
        private List<double> notasN2 = new List<double>();
        private int totalPlanejadoN2 = 2;

        // MenuStrip Clássico Anos 2000
        private MenuStrip menuStrip;

        // Banner Instituição com Imagens Fornecidas pelo Usuário
        private Panel pnlBannerInst;
        private PictureBox pbLogoInst;
        private Label lblAvisoRotulo;
        private Label lblAvisoInstEFormula;

        // Murais 2000's
        private GroupBox grpN1;
        private Button btnAddN1;
        private Label lblDicaN1;
        private FlowLayoutPanel flowN1;
        private Label lblMediaN1Badge;

        private GroupBox grpN2;
        private Button btnAddN2;
        private Label lblDicaN2;
        private FlowLayoutPanel flowN2;
        private Label lblMediaN2Badge;

        // Caixa Estilizada de Provas Planejadas
        private Panel pnlBoxQtd;
        private Label lblQtdTitulo;
        private Button btnDiminuirQtd;
        private Label lblValorQtd;
        private Button btnAumentarQtd;

        // Resultado 2000's
        private GroupBox grpResultado;
        private Panel pnlResultadoInterno;
        private Label lblStatusResultado;
        private Label lblDestaqueResultado;
        private Label lblDescricaoResultado;

        // Barra de Status Clássica
        private StatusStrip statusStrip;
        private ToolStripStatusLabel statusLblPronto;
        private ToolStripStatusLabel statusLblInst;
        private ToolStripStatusLabel statusLblMeta;

        public MainForm()
        {
            try { SetProcessDPIAware(); } catch { }

            // Diálogo inicial de escolha da instituição
            using (var dlg = new InstituicaoDialog2000(Instituicao.UFC))
            {
                if (dlg.ShowDialog() == DialogResult.OK)
                {
                    instituicaoAtual = dlg.Selecionada;
                }
            }

            InitializeComponent();
            AtualizarAvisoInstituicao();
            AtualizarTudo();
        }

        private void InitializeComponent()
        {
            this.Text = "Qnota - Sistema de Avaliação Acadêmica";
            this.Size = new Size(620, 690);
            this.MinimumSize = new Size(600, 660);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(236, 233, 216); // Classic Windows 2000 / XP Grey
            this.Font = new Font("Tahoma", 8.25f, FontStyle.Regular);
            this.ForeColor = Color.Black;
            this.Icon = ResourceHelper.CarregarIcone("app_icon.ico");

            // ================= MENU STRIP CLÁSSICO 2000 =================
            menuStrip = new MenuStrip
            {
                BackColor = Color.FromArgb(236, 233, 216),
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                RenderMode = ToolStripRenderMode.System
            };

            var menuArquivo = new ToolStripMenuItem("&Arquivo") { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            var itemExemplo = new ToolStripMenuItem("💡 Carregar &Exemplo", null, (s, e) => CarregarExemplo()) { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            var itemLimpar = new ToolStripMenuItem("🗑️ &Limpar Dados", null, (s, e) => LimparTudo()) { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            var itemSair = new ToolStripMenuItem("Sai&r", null, (s, e) => this.Close()) { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            menuArquivo.DropDownItems.AddRange(new ToolStripItem[] { itemExemplo, itemLimpar, new ToolStripSeparator(), itemSair });

            var menuInst = new ToolStripMenuItem("&Instituição") { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            var itemTrocar = new ToolStripMenuItem("🏛️ &Alterar Instituição (UFC / IFCE)...", null, (s, e) => TrocarInstituicao()) { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            menuInst.DropDownItems.Add(itemTrocar);

            var menuAjuda = new ToolStripMenuItem("A&juda") { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            var itemSobre = new ToolStripMenuItem("&Sobre o Qnota...", null, (s, e) =>
            {
                MessageBox.Show(this,
                    "Qnota v2.0 - Edição 2000's Desktop\n\nDesenvolvido para cálculo de média semestral e notas necessárias para aprovação sem prova final (MP ≥ 7.0).\n\nInstituições suportadas:\n• Universidade Federal do Ceará (UFC)\n• Instituto Federal do Ceará (IFCE)",
                    "Sobre o Qnota", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }) { Font = new Font("Tahoma", 8.25f, FontStyle.Regular) };
            menuAjuda.DropDownItems.Add(itemSobre);

            menuStrip.Items.AddRange(new ToolStripItem[] { menuArquivo, menuInst, menuAjuda });
            this.MainMenuStrip = menuStrip;
            this.Controls.Add(menuStrip);

            // Container do Corpo
            var pnlCorpo = new Panel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                Padding = new Padding(14, 8, 14, 8)
            };

            int top = 8;

            // ================= BANNER DA INSTITUIÇÃO COM AS LOGOS OFICIAIS =================
            pnlBannerInst = new Panel
            {
                Location = new Point(14, top),
                Size = new Size(575, 74),
                BackColor = Color.White,
                BorderStyle = BorderStyle.Fixed3D
            };

            pbLogoInst = new PictureBox
            {
                Location = new Point(8, 6),
                Size = new Size(60, 58),
                SizeMode = PictureBoxSizeMode.Zoom,
                BackColor = Color.Transparent
            };

            lblAvisoRotulo = new Label
            {
                Text = "Fórmula da média:",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106), // Classic Navy
                Location = new Point(78, 12),
                AutoSize = true
            };

            lblAvisoInstEFormula = new Label
            {
                Text = "",
                Font = new Font("Tahoma", 9.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(20, 20, 20),
                Location = new Point(78, 32),
                AutoSize = true
            };

            pnlBannerInst.Controls.Add(pbLogoInst);
            pnlBannerInst.Controls.Add(lblAvisoRotulo);
            pnlBannerInst.Controls.Add(lblAvisoInstEFormula);
            pnlCorpo.Controls.Add(pnlBannerInst);

            top += 84;

            // ================= MURAL: INFORMAÇÕES DA ETAPA N1 =================
            grpN1 = new GroupBox
            {
                Text = " Informações da etapa N1 ",
                Location = new Point(14, top),
                Size = new Size(575, 125),
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106)
            };

            lblMediaN1Badge = new Label
            {
                Text = "Média N1: --",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Location = new Point(440, 18),
                Size = new Size(125, 18),
                TextAlign = ContentAlignment.MiddleRight
            };

            btnAddN1 = new Button
            {
                Text = "+",
                Font = new Font("Tahoma", 10f, FontStyle.Bold),
                Location = new Point(16, 22),
                Size = new Size(28, 24),
                Cursor = Cursors.Hand
            };
            btnAddN1.Click += (s, e) => AdicionarNota("N1");

            lblDicaN1 = new Label
            {
                Text = "Clique no botão '+' para adicionar uma avaliação a essa etapa",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                ForeColor = Color.FromArgb(64, 64, 64),
                Location = new Point(52, 26),
                AutoSize = true
            };

            var pnlScrollN1 = new Panel
            {
                Location = new Point(16, 54),
                Size = new Size(542, 56),
                BackColor = Color.White,
                BorderStyle = BorderStyle.Fixed3D
            };

            flowN1 = new FlowLayoutPanel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                WrapContents = true,
                Padding = new Padding(4)
            };
            pnlScrollN1.Controls.Add(flowN1);

            grpN1.Controls.Add(lblMediaN1Badge);
            grpN1.Controls.Add(btnAddN1);
            grpN1.Controls.Add(lblDicaN1);
            grpN1.Controls.Add(pnlScrollN1);
            pnlCorpo.Controls.Add(grpN1);

            top += 135;

            // ================= MURAL: INFORMAÇÕES DA ETAPA N2 =================
            grpN2 = new GroupBox
            {
                Text = " Informações da etapa N2 ",
                Location = new Point(14, top),
                Size = new Size(575, 185),
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106)
            };

            lblMediaN2Badge = new Label
            {
                Text = "Média atual N2: --",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Location = new Point(440, 18),
                Size = new Size(125, 18),
                TextAlign = ContentAlignment.MiddleRight
            };

            btnAddN2 = new Button
            {
                Text = "+",
                Font = new Font("Tahoma", 10f, FontStyle.Bold),
                Location = new Point(16, 22),
                Size = new Size(28, 24),
                Cursor = Cursors.Hand
            };
            btnAddN2.Click += (s, e) => AdicionarNota("N2");

            lblDicaN2 = new Label
            {
                Text = "Clique no botão '+' para adicionar uma avaliação a essa etapa",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                ForeColor = Color.FromArgb(64, 64, 64),
                Location = new Point(52, 26),
                AutoSize = true
            };

            var pnlScrollN2 = new Panel
            {
                Location = new Point(16, 54),
                Size = new Size(542, 56),
                BackColor = Color.White,
                BorderStyle = BorderStyle.Fixed3D
            };

            flowN2 = new FlowLayoutPanel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                WrapContents = true,
                Padding = new Padding(4)
            };
            pnlScrollN2.Controls.Add(flowN2);

            // Caixa Estilizada Clássica 2000's de Provas Planejadas
            pnlBoxQtd = new Panel
            {
                Location = new Point(16, 120),
                Size = new Size(542, 48),
                BackColor = Color.FromArgb(245, 243, 235),
                BorderStyle = BorderStyle.Fixed3D
            };

            lblQtdTitulo = new Label
            {
                Text = "Quantidade total de avaliações planejadas na etapa N2:",
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(50, 50, 50),
                Location = new Point(12, 14),
                AutoSize = true
            };

            btnDiminuirQtd = new Button
            {
                Text = "−",
                Font = new Font("Tahoma", 9f, FontStyle.Bold),
                Location = new Point(415, 9),
                Size = new Size(30, 26),
                Cursor = Cursors.Hand
            };
            btnDiminuirQtd.Click += (s, e) =>
            {
                if (totalPlanejadoN2 > Math.Max(1, notasN2.Count))
                {
                    totalPlanejadoN2--;
                    AtualizarTudo();
                }
            };

            lblValorQtd = new Label
            {
                Text = "2",
                Font = new Font("Tahoma", 10.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Location = new Point(450, 11),
                Size = new Size(36, 22),
                TextAlign = ContentAlignment.MiddleCenter
            };

            btnAumentarQtd = new Button
            {
                Text = "+",
                Font = new Font("Tahoma", 9f, FontStyle.Bold),
                Location = new Point(490, 9),
                Size = new Size(30, 26),
                Cursor = Cursors.Hand
            };
            btnAumentarQtd.Click += (s, e) =>
            {
                if (totalPlanejadoN2 < 10)
                {
                    totalPlanejadoN2++;
                    AtualizarTudo();
                }
            };

            pnlBoxQtd.Controls.Add(lblQtdTitulo);
            pnlBoxQtd.Controls.Add(btnDiminuirQtd);
            pnlBoxQtd.Controls.Add(lblValorQtd);
            pnlBoxQtd.Controls.Add(btnAumentarQtd);

            grpN2.Controls.Add(lblMediaN2Badge);
            grpN2.Controls.Add(btnAddN2);
            grpN2.Controls.Add(lblDicaN2);
            grpN2.Controls.Add(pnlScrollN2);
            grpN2.Controls.Add(pnlBoxQtd);
            pnlCorpo.Controls.Add(grpN2);

            top += 195;

            // ================= MURAL: RESULTADO =================
            grpResultado = new GroupBox
            {
                Text = " Situação da Média e Aprovação Direta ",
                Location = new Point(14, top),
                Size = new Size(575, 125),
                Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106)
            };

            pnlResultadoInterno = new Panel
            {
                Location = new Point(16, 20),
                Size = new Size(542, 90),
                BackColor = Color.White,
                BorderStyle = BorderStyle.Fixed3D,
                Padding = new Padding(12)
            };

            lblStatusResultado = new Label
            {
                Text = "STATUS: AGUARDANDO NOTAS",
                Font = new Font("Tahoma", 7.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(100, 100, 100),
                Location = new Point(10, 8),
                AutoSize = true
            };

            lblDestaqueResultado = new Label
            {
                Text = "Adicione as avaliações para calcular",
                Font = new Font("Tahoma", 13.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(10, 36, 106),
                Location = new Point(10, 26),
                AutoSize = true
            };

            lblDescricaoResultado = new Label
            {
                Text = "O Qnota dirá quanto você precisa tirar na próxima prova para fechar com média 7.0.",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                ForeColor = Color.FromArgb(60, 60, 60),
                Location = new Point(12, 58),
                Size = new Size(515, 26)
            };

            pnlResultadoInterno.Controls.Add(lblStatusResultado);
            pnlResultadoInterno.Controls.Add(lblDestaqueResultado);
            pnlResultadoInterno.Controls.Add(lblDescricaoResultado);
            grpResultado.Controls.Add(pnlResultadoInterno);
            pnlCorpo.Controls.Add(grpResultado);

            this.Controls.Add(pnlCorpo);

            // ================= STATUS STRIP CLÁSSICO 2000 =================
            statusStrip = new StatusStrip
            {
                BackColor = Color.FromArgb(236, 233, 216),
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                RenderMode = ToolStripRenderMode.System
            };

            statusLblPronto = new ToolStripStatusLabel
            {
                Text = "Pronto",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                Spring = true,
                TextAlign = ContentAlignment.MiddleLeft,
                BorderSides = ToolStripStatusLabelBorderSides.Right,
                BorderStyle = Border3DStyle.SunkenOuter
            };

            statusLblInst = new ToolStripStatusLabel
            {
                Text = "Instituição: UFC",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                BorderSides = ToolStripStatusLabelBorderSides.Right,
                BorderStyle = Border3DStyle.SunkenOuter
            };

            statusLblMeta = new ToolStripStatusLabel
            {
                Text = "Aprovação: MP ≥ 7,0",
                Font = new Font("Tahoma", 8.25f, FontStyle.Regular),
                BorderStyle = Border3DStyle.SunkenOuter
            };

            statusStrip.Items.AddRange(new ToolStripItem[] { statusLblPronto, statusLblInst, statusLblMeta });
            this.Controls.Add(statusStrip);
        }

        private void AtualizarAvisoInstituicao()
        {
            if (instituicaoAtual == Instituicao.IFCE)
            {
                pbLogoInst.Image = ResourceHelper.CarregarImagem("logo_ifce.png");
                lblAvisoInstEFormula.Text = "Instituto Federal do Ceará (IFCE)  •  MP = (2 × N1 + 3 × N2) / 5";
                statusLblInst.Text = "Instituição: IFCE";
            }
            else
            {
                pbLogoInst.Image = ResourceHelper.CarregarImagem("logo_ufc.png");
                lblAvisoInstEFormula.Text = "Universidade Federal do Ceará (UFC)  •  MP = (N1 + N2) / 2";
                statusLblInst.Text = "Instituição: UFC";
            }
        }

        private void TrocarInstituicao()
        {
            using (var dlg = new InstituicaoDialog2000(instituicaoAtual))
            {
                if (dlg.ShowDialog(this) == DialogResult.OK)
                {
                    instituicaoAtual = dlg.Selecionada;
                    AtualizarAvisoInstituicao();
                    AtualizarTudo();
                }
            }
        }

        private void AdicionarNota(string etapa)
        {
            int proximoNumero = (etapa == "N1" ? notasN1.Count : notasN2.Count) + 1;
            using (var prompt = new AutoDecimalPrompt2000(etapa, proximoNumero))
            {
                if (prompt.ShowDialog(this) == DialogResult.OK)
                {
                    if (etapa == "N1")
                    {
                        notasN1.Add(prompt.NotaDigitada);
                    }
                    else
                    {
                        notasN2.Add(prompt.NotaDigitada);
                        if (notasN2.Count > totalPlanejadoN2)
                        {
                            totalPlanejadoN2 = notasN2.Count;
                        }
                    }
                    AtualizarTudo();
                }
            }
        }

        private void RenderizarChips(FlowLayoutPanel flow, List<double> notas, string etapa)
        {
            flow.Controls.Clear();
            if (notas.Count == 0)
            {
                var lblVazio = new Label
                {
                    Text = "(Nenhuma avaliação adicionada)",
                    Font = new Font("Tahoma", 8.25f, FontStyle.Italic),
                    ForeColor = Color.Gray,
                    AutoSize = true,
                    Margin = new Padding(4, 8, 0, 0)
                };
                flow.Controls.Add(lblVazio);
                return;
            }

            for (int i = 0; i < notas.Count; i++)
            {
                int index = i;
                double nota = notas[i];

                var chip = new Panel
                {
                    BackColor = Color.FromArgb(236, 233, 216),
                    Size = new Size(116, 26),
                    Margin = new Padding(2, 3, 6, 3),
                    BorderStyle = BorderStyle.FixedSingle
                };

                var lblNota = new Label
                {
                    Text = "P" + (index + 1) + ": " + nota.ToString("0.0#", CultureInfo.InvariantCulture),
                    Font = new Font("Tahoma", 8.25f, FontStyle.Bold),
                    ForeColor = Color.FromArgb(10, 36, 106),
                    Location = new Point(6, 5),
                    AutoSize = true
                };

                var btnRemover = new Button
                {
                    Text = "✕",
                    Font = new Font("Tahoma", 6.5f, FontStyle.Bold),
                    ForeColor = Color.DarkRed,
                    Location = new Point(91, 2),
                    Size = new Size(20, 20),
                    Cursor = Cursors.Hand
                };
                btnRemover.Click += (s, e) =>
                {
                    if (etapa == "N1") notasN1.RemoveAt(index);
                    else notasN2.RemoveAt(index);
                    AtualizarTudo();
                };

                chip.Controls.Add(lblNota);
                chip.Controls.Add(btnRemover);
                flow.Controls.Add(chip);
            }
        }

        private void AtualizarTudo()
        {
            lblValorQtd.Text = totalPlanejadoN2.ToString();

            RenderizarChips(flowN1, notasN1, "N1");
            RenderizarChips(flowN2, notasN2, "N2");

            double mediaN1 = notasN1.Count > 0 ? notasN1.Average() : 0.0;
            double mediaAtualN2 = notasN2.Count > 0 ? notasN2.Average() : 0.0;

            lblMediaN1Badge.Text = notasN1.Count > 0 ? "Média N1: " + mediaN1.ToString("F2", CultureInfo.InvariantCulture) : "Média N1: --";
            lblMediaN2Badge.Text = notasN2.Count > 0 ? "Média N2: " + mediaAtualN2.ToString("F2", CultureInfo.InvariantCulture) : "Média N2: --";

            int restantesN2 = totalPlanejadoN2 - notasN2.Count;

            if (notasN1.Count == 0 && notasN2.Count == 0)
            {
                lblStatusResultado.Text = "STATUS: AGUARDANDO DADOS";
                lblStatusResultado.ForeColor = Color.FromArgb(100, 100, 100);
                lblDestaqueResultado.ForeColor = Color.FromArgb(10, 36, 106);
                lblDestaqueResultado.Text = "Adicione as avaliações para calcular";
                lblDescricaoResultado.Text = "Clique no '+' em cada etapa para registrar as notas das provas.";
                statusLblPronto.Text = "Aguardando preenchimento das notas.";
                return;
            }

            if (notasN1.Count == 0 && notasN2.Count > 0)
            {
                lblStatusResultado.Text = "STATUS: N1 PENDENTE";
                lblStatusResultado.ForeColor = Color.FromArgb(180, 100, 0);
                lblDestaqueResultado.ForeColor = Color.FromArgb(180, 100, 0);
                lblDestaqueResultado.Text = "Adicione as notas da N1";
                lblDescricaoResultado.Text = "Para calcular a nota necessária na N2, o Qnota precisa saber a nota obtida na N1.";
                statusLblPronto.Text = "Aguardando notas da etapa N1.";
                return;
            }

            // Cálculo adaptado à Instituição Selecionada
            double n2Necessaria = 0;
            if (instituicaoAtual == Instituicao.IFCE)
            {
                // IFCE: MP = (2*N1 + 3*N2)/5 >= 7.0 => N2 >= (35 - 2*N1) / 3
                n2Necessaria = (35.0 - (2.0 * mediaN1)) / 3.0;
            }
            else
            {
                // UFC: MP = (N1 + N2)/2 >= 7.0 => N2 >= 14 - N1
                n2Necessaria = 14.0 - mediaN1;
            }

            double somaAtualN2 = notasN2.Sum();

            if (restantesN2 == 0 && notasN2.Count > 0)
            {
                double n2Final = notasN2.Average();
                double mpFinal = (instituicaoAtual == Instituicao.IFCE)
                    ? (2.0 * mediaN1 + 3.0 * n2Final) / 5.0
                    : (mediaN1 + n2Final) / 2.0;

                bool aprovado = mpFinal >= 7.0;

                lblStatusResultado.Text = aprovado ? "STATUS: PARABÉNS! APROVADO DIRETO" : "STATUS: PROVA FINAL NECESSÁRIA";
                lblStatusResultado.ForeColor = aprovado ? Color.DarkGreen : Color.DarkRed;
                lblDestaqueResultado.ForeColor = aprovado ? Color.DarkGreen : Color.DarkRed;
                lblDestaqueResultado.Text = "Média Parcial Final: " + mpFinal.ToString("F2", CultureInfo.InvariantCulture);
                lblDescricaoResultado.Text = aprovado
                    ? "Você concluiu todas as provas e atingiu a média necessária sem precisar de prova final!"
                    : "Sua MP final ficou abaixo de 7,0. Você precisará realizar a Prova Final.";
                statusLblPronto.Text = "Cálculo final concluído. MP = " + mpFinal.ToString("F2", CultureInfo.InvariantCulture);
            }
            else
            {
                double somaRestante = (totalPlanejadoN2 * n2Necessaria) - somaAtualN2;
                double mediaRestante = restantesN2 > 0 ? (somaRestante / restantesN2) : 0.0;

                if (mediaRestante <= 0.0)
                {
                    lblStatusResultado.Text = "STATUS: APROVAÇÃO JÁ GARANTIDA";
                    lblStatusResultado.ForeColor = Color.DarkGreen;
                    lblDestaqueResultado.ForeColor = Color.DarkGreen;
                    lblDestaqueResultado.Text = "Você já está aprovado (Nota 0,0)";
                    lblDescricaoResultado.Text = "Mesmo tirando 0,0 na próxima avaliação, sua média final será igual ou maior que 7,0!";
                    statusLblPronto.Text = "Aprovação garantida com nota 0,0.";
                }
                else if (mediaRestante <= 10.0)
                {
                    bool notaAlta = mediaRestante > 7.5;
                    lblStatusResultado.Text = notaAlta ? "STATUS: ATENÇÃO (ESTUDO NECESSÁRIO)" : "STATUS: META ALCANÇÁVEL";
                    lblStatusResultado.ForeColor = notaAlta ? Color.FromArgb(180, 90, 0) : Color.DarkGreen;
                    lblDestaqueResultado.ForeColor = notaAlta ? Color.FromArgb(180, 90, 0) : Color.FromArgb(10, 36, 106);

                    if (restantesN2 == 1)
                    {
                        lblDestaqueResultado.Text = "Na próxima prova tire: " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture);
                        lblDescricaoResultado.Text = "Tirando " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture) + " na próxima prova, sua média parcial fechará exatamente em 7,00 sem prova final.";
                    }
                    else
                    {
                        lblDestaqueResultado.Text = "Média necessária: " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture);
                        lblDescricaoResultado.Text = "Você precisa de média " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture) + " nas próximas " + restantesN2 + " avaliações para garantir MP ≥ 7,0.";
                    }
                    statusLblPronto.Text = "Nota necessária na próxima prova: " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture);
                }
                else
                {
                    lblStatusResultado.Text = "STATUS: PROVA FINAL NECESSÁRIA";
                    lblStatusResultado.ForeColor = Color.DarkRed;
                    lblDestaqueResultado.ForeColor = Color.DarkRed;
                    lblDestaqueResultado.Text = "Nota necessária: " + mediaRestante.ToString("0.00", CultureInfo.InvariantCulture) + " (acima de 10)";
                    lblDescricaoResultado.Text = "Como a nota necessária ultrapassa 10,0, não será possível passar direto sem a Prova Final.";
                    statusLblPronto.Text = "Meta ultrapassa 10,0. Prova final necessária.";
                }
            }
        }

        private void CarregarExemplo()
        {
            notasN1.Clear();
            notasN1.Add(6.0);
            notasN1.Add(7.0);

            notasN2.Clear();
            notasN2.Add(5.0);

            totalPlanejadoN2 = 2;
            AtualizarTudo();
        }

        private void LimparTudo()
        {
            notasN1.Clear();
            notasN2.Clear();
            totalPlanejadoN2 = 2;
            AtualizarTudo();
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
