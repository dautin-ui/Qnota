<#
.SYNOPSIS
    Calculadora de Média Parcial (MP)
    Fórmula: MP = (2 * N1 + 3 * N2) / 5
    Meta para aprovação sem prova final: MP >= 7.0
#>

param(
    [switch]$Exemplo
)

function Parse-Nota {
    param([string]$Texto)
    $limpo = $Texto.Trim().Replace(',', '.')
    $num = 0.0
    if (-not [double]::TryParse($limpo, [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$num)) {
        throw "Valor inválido. Digite um número de 0 a 10."
    }
    if ($num -lt 0.0 -or $num -gt 10.0) {
        throw "A nota deve estar entre 0.0 e 10.0."
    }
    return $num
}

function Calcular-N2-Necessaria {
    param([double]$N1, [double]$MetaMP = 7.0)
    # MP = (2*N1 + 3*N2)/5 >= 7 => 3*N2 >= 35 - 2*N1 => N2 >= (35 - 2*N1) / 3
    return (5.0 * $MetaMP - 2.0 * $N1) / 3.0
}

function Calcular-Restante {
    param(
        [int]$TotalProvas,
        [double[]]$NotasFeitas,
        [double]$MediaAlvo
    )
    $feitas = $NotasFeitas.Count
    $restantes = $TotalProvas - $feitas
    if ($restantes -le 0) {
        return @{ SomaRestante = 0.0; MediaRestante = 0.0; Restantes = 0 }
    }

    $somaAtual = 0.0
    foreach ($n in $NotasFeitas) { $somaAtual += $n }
    $somaNecessaria = ($MediaAlvo * $TotalProvas) - $somaAtual
    $mediaRestante = $somaNecessaria / $restantes

    return @{
        SomaRestante = $somaNecessaria
        MediaRestante = $mediaRestante
        Restantes = $restantes
    }
}

function Mostrar-Status {
    param([double]$Nota)
    if ($Nota -le 0.0) {
        Write-Host ">>> STATUS: APROVADO GARANTIDO! Você já garantiu os pontos necessários mesmo tirando 0.0." -ForegroundColor Cyan
    } elseif ($Nota -le 5.0) {
        Write-Host ">>> STATUS: MUITO TRANQUILO! Nota baixa necessária." -ForegroundColor Green
    } elseif ($Nota -le 7.0) {
        Write-Host ">>> STATUS: ACESSÍVEL! Meta dentro da média padrão." -ForegroundColor Green
    } elseif ($Nota -le 10.0) {
        Write-Host ">>> STATUS: ATENÇÃO! Nota alta ($('{0:N2}' -f $Nota)), mas perfeitamente possível." -ForegroundColor Yellow
    } else {
        Write-Host ">>> STATUS: PROVA FINAL NECESSÁRIA! A nota necessária ($('{0:N2}' -f $Nota)) ultrapassa 10.0." -ForegroundColor Red
    }
}

if ($Exemplo) {
    Write-Host "`n============================================================" -ForegroundColor Cyan
    Write-Host "           DEMONSTRAÇÃO DO CASO CITADO NO EXEMPLO" -ForegroundColor White
    Write-Host "============================================================" -ForegroundColor Cyan
    $n1 = (6.0 + 7.0) / 2.0
    Write-Host "N1: 2 provas (6.0 e 7.0) -> Média N1 = $('{0:N2}' -f $n1)" -ForegroundColor Gray
    
    $n2_req = Calcular-N2-Necessaria -N1 $n1 -MetaMP 7.0
    Write-Host "`nCálculo da meta da N2:" -ForegroundColor White
    Write-Host "  MP = (2 * $('{0:N2}' -f $n1) + 3 * N2) / 5 >= 7.0"
    Write-Host "  13.00 + 3 * N2 >= 35.00  ==>  3 * N2 >= 22.00  ==>  N2 >= $('{0:N4}' -f $n2_req) (aprox. $('{0:N2}' -f $n2_req))"
    
    $total_n2 = 2
    $notas_feitas_n2 = @(5.0)
    $res = Calcular-Restante -TotalProvas $total_n2 -NotasFeitas $notas_feitas_n2 -MediaAlvo $n2_req
    
    Write-Host "`nNa N2 (Total de 2 avaliações, 1 já feita com nota 5.0):" -ForegroundColor White
    Write-Host "  (5.0 + Nota_Prova_2) / 2 >= $('{0:N4}' -f $n2_req)"
    Write-Host "  5.0 + Nota_Prova_2 >= $('{0:N4}' -f ($n2_req * 2))"
    Write-Host "  Nota_Prova_2 >= $('{0:N2}' -f $res.MediaRestante)" -ForegroundColor Yellow
    
    Write-Host "`n------------------------------------------------------------"
    Write-Host "RESPOSTA: Você deve tirar pelo menos $('{0:N2}' -f $res.MediaRestante) na próxima prova da N2!" -ForegroundColor Green
    Mostrar-Status -Nota $res.MediaRestante
    Write-Host "============================================================`n" -ForegroundColor Cyan
    exit 0
}

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "       CALCULADORA DE MÉDIA PARCIAL (MP = (2*N1 + 3*N2)/5)" -ForegroundColor White
Write-Host "                   Meta de Aprovação: MP >= 7.0" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

Write-Host "`nEm qual etapa você se encontra?"
Write-Host "  1 - Etapa N2 (N1 já finalizada, calculando quanto precisa na N2)" -ForegroundColor White
Write-Host "  2 - Etapa N1 (início do semestre, planejando notas da N1)" -ForegroundColor White
Write-Host "  3 - Ver o exemplo citado na pergunta (N1: 6 e 7 | N2: fez 1 prova tirou 5)" -ForegroundColor Yellow
Write-Host "  0 - Sair"

$opcao = Read-Host "`nEscolha uma opção (1/2/3/0)"

if ($opcao -eq '3') {
    & $PSCommandPath -Exemplo
    exit 0
}

if ($opcao -eq '1') {
    Write-Host "`n--- 1. Informações da N1 ---" -ForegroundColor Cyan
    $n1Resp = Read-Host "Deseja digitar a média da N1 diretamente? (S/N) [Padrão: S]"
    $n1 = 0.0
    if ($n1Resp -match '^[nN]') {
        $qtdN1 = [int](Read-Host "Quantas provas você fez na N1?")
        $somaN1 = 0.0
        for ($i = 1; $i -le $qtdN1; $i++) {
            $n = Parse-Nota (Read-Host "  Nota da prova $i da N1")
            $somaN1 += $n
        }
        $n1 = $somaN1 / $qtdN1
        Write-Host "-> Média da N1: $('{0:N2}' -f $n1)" -ForegroundColor Green
    } else {
        $n1 = Parse-Nota (Read-Host "Digite a nota média final da N1 (0 a 10)")
    }

    Write-Host "`n--- 2. Informações da N2 ---" -ForegroundColor Cyan
    $totalN2 = [int](Read-Host "Qual é o número total de avaliações planejadas na N2?")
    $feitasN2 = [int](Read-Host "Quantas avaliações você já realizou na N2? (0 a $totalN2)")

    $notasN2 = @()
    if ($feitasN2 -gt 0) {
        Write-Host "Digite as notas já obtidas na N2:"
        for ($i = 1; $i -le $feitasN2; $i++) {
            $n = Parse-Nota (Read-Host "  Nota da avaliação $i da N2")
            $notasN2 += $n
        }
    }

    $n2_req = Calcular-N2-Necessaria -N1 $n1 -MetaMP 7.0
    $calc = Calcular-Restante -TotalProvas $totalN2 -NotasFeitas $notasN2 -MediaAlvo $n2_req

    Write-Host "`n============================================================" -ForegroundColor Cyan
    Write-Host "                        RESULTADO" -ForegroundColor White
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Média da N1: $('{0:N2}' -f $n1)"
    Write-Host "Meta mínima necessária na N2 para MP >= 7.0: $('{0:N2}' -f [Math]::Max(0.0, $n2_req))"

    if ($calc.Restantes -eq 0) {
        $somaFinal = 0.0
        foreach ($x in $notasN2) { $somaFinal += $x }
        $n2Final = $somaFinal / $totalN2
        $mpFinal = (2.0 * $n1 + 3.0 * $n2Final) / 5.0
        Write-Host "`nTodas as provas foram feitas!"
        Write-Host "Média Final da N2: $('{0:N2}' -f $n2Final)"
        Write-Host "Média Parcial (MP): $('{0:N2}' -f $mpFinal)"
        if ($mpFinal -ge 7.0) {
            Write-Host ">>> PARABÉNS! APROVADO SEM PROVA FINAL! <<<" -ForegroundColor Green
        } else {
            Write-Host ">>> REPROVADO DIRETO / PROVA FINAL NECESSÁRIA! <<<" -ForegroundColor Red
        }
    } elseif ($calc.Restantes -eq 1) {
        Write-Host "`nFalta exatamente 1 avaliação para concluir a N2."
        Write-Host "-> VOCÊ PRECISA TIRAR: $('{0:N2}' -f $calc.MediaRestante) na próxima prova." -ForegroundColor Yellow
        Mostrar-Status -Nota $calc.MediaRestante
    } else {
        Write-Host "`nFaltam $($calc.Restantes) avaliações para concluir a N2."
        Write-Host "-> Você precisa somar pelo menos $('{0:N2}' -f [Math]::Max(0.0, $calc.SomaRestante)) pontos."
        Write-Host "-> Média necessária nas $($calc.Restantes) avaliações restantes: $('{0:N2}' -f $calc.MediaRestante)" -ForegroundColor Yellow
        Mostrar-Status -Nota $calc.MediaRestante
    }
    Write-Host "============================================================`n" -ForegroundColor Cyan
} elseif ($opcao -eq '2') {
    Write-Host "`n--- Planejamento da Etapa N1 ---" -ForegroundColor Cyan
    $totalN1 = [int](Read-Host "Quantas avaliações tem a N1 no total?")
    $feitasN1 = [int](Read-Host "Quantas já realizou? (0 a $totalN1)")
    $notasN1 = @()
    for ($i = 1; $i -le $feitasN1; $i++) {
        $notasN1 += Parse-Nota (Read-Host "  Nota da avaliação $i da N1")
    }

    Write-Host "`n============================================================" -ForegroundColor Cyan
    Write-Host "                     PROJEÇÕES PARA N1" -ForegroundColor White
    Write-Host "============================================================" -ForegroundColor Cyan
    $restantes = $totalN1 - $feitasN1
    Write-Host "Provas restantes na N1: $restantes"
    Write-Host "Como a N2 ainda não ocorreu, veja quanto precisa na N1 para diferentes notas na N2:`n"

    $cenarios = @(
        @{ Nome = "Cenário Confortável (se tirar 7.0 na N2)"; MetaN1 = 7.0 },
        @{ Nome = "Cenário Realista (se tirar 8.0 na N2)";    MetaN1 = 5.5 },
        @{ Nome = "Limite Mínimo Absoluto (se tirar 10.0 na N2)"; MetaN1 = 2.5 }
    )

    foreach ($c in $cenarios) {
        $res = Calcular-Restante -TotalProvas $totalN1 -NotasFeitas $notasN1 -MediaAlvo $c.MetaN1
        Write-Host "* $($c.Nome): Meta N1 >= $('{0:N2}' -f $c.MetaN1)" -ForegroundColor White
        if ($restantes -eq 1) {
            Write-Host "  -> Nota necessária na próxima prova: $('{0:N2}' -f [Math]::Max(0.0, $res.MediaRestante))`n" -ForegroundColor Yellow
        } elseif ($restantes -gt 1) {
            Write-Host "  -> Média necessária nas $restantes restantes: $('{0:N2}' -f [Math]::Max(0.0, $res.MediaRestante))`n" -ForegroundColor Yellow
        } else {
            Write-Host "  -> N1 já finalizada.`n"
        }
    }
    Write-Host "============================================================`n" -ForegroundColor Cyan
}
