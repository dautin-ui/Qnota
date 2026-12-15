#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Calculadora de Média Parcial (MP)
Fórmula: MP = (2 * N1 + 3 * N2) / 5
Critério de aprovação direta (sem prova final): MP >= 7.0
"""

import sys

def parse_nota(texto: str) -> float:
    """Converte texto para float aceitando vírgula ou ponto."""
    texto_limpo = texto.strip().replace(",", ".")
    val = float(texto_limpo)
    if val < 0 or val > 10:
        raise ValueError("A nota deve estar entre 0.0 e 10.0.")
    return val

def calcular_n2_necessaria(n1: float, meta_mp: float = 7.0) -> float:
    """
    MP = (2 * N1 + 3 * N2) / 5 >= meta_mp
    2 * N1 + 3 * N2 >= 5 * meta_mp
    3 * N2 >= 5 * meta_mp - 2 * N1
    N2 >= (5 * meta_mp - 2 * N1) / 3
    """
    return (5 * meta_mp - 2 * n1) / 3.0

def calcular_nota_restante(total_avaliacoes: int, notas_feitas: list[float], media_alvo: float) -> tuple[float, float]:
    """
    Dada uma meta de média para uma etapa (N1 ou N2) com 'total_avaliacoes'
    onde cada avaliação tem o mesmo peso (média aritmética simples),
    calcula a soma restante e a média necessária nas avaliações restantes.
    Retorna: (soma_restante_necessaria, media_por_avaliacao_restante)
    """
    feitas = len(notas_feitas)
    restantes = total_avaliacoes - feitas
    if restantes <= 0:
        return 0.0, 0.0

    soma_atual = sum(notas_feitas)
    soma_necessaria = (media_alvo * total_avaliacoes) - soma_atual
    media_restante = soma_necessaria / restantes
    return soma_necessaria, media_restante

def formatar_status(nota_necessaria: float) -> str:
    if nota_necessaria <= 0:
        return "[STATUS: APROVADO GARANTIDO! Você já atingiu os pontos necessários mesmo tirando 0.0.]"
    elif nota_necessaria <= 5.0:
        return "[STATUS: MUITO TRANQUILO! Nota baixa necessária.]"
    elif nota_necessaria <= 7.0:
        return "[STATUS: ACESSÍVEL! Meta dentro da média padrão.]"
    elif nota_necessaria <= 10.0:
        return "[STATUS: ATENÇÃO! É possível, mas exigirá dedicação para alcançar a nota.]"
    else:
        return "[STATUS: PROVA FINAL NECESSÁRIA! A nota necessária ultrapassa 10.0.]"

def modo_etapa_n2():
    print("\n" + "="*60)
    print("                ETAPA ATUAL: N2")
    print("="*60)

    # 1. Obter N1
    print("\n--- 1. Informações da N1 ---")
    tipo_n1 = input("Deseja digitar a média final da N1 diretamente? (s/n) [padrão: s]: ").strip().lower()
    if tipo_n1 in ('n', 'nao', 'não'):
        qtd_n1 = int(input("Quantas provas compuseram a N1? "))
        notas_n1 = []
        for i in range(qtd_n1):
            while True:
                try:
                    nota = parse_nota(input(f"  Nota da prova {i+1} da N1: "))
                    notas_n1.append(nota)
                    break
                except ValueError as e:
                    print(f"  [Erro] {e}")
        n1 = sum(notas_n1) / len(notas_n1)
        print(f"-> Média calculada da N1: {n1:.2f}")
    else:
        while True:
            try:
                n1 = parse_nota(input("Digite a nota média da N1 (0 a 10): "))
                break
            except ValueError as e:
                print(f"[Erro] {e}")

    # 2. Obter informações da N2
    print("\n--- 2. Informações da N2 ---")
    while True:
        try:
            total_n2 = int(input("Qual é o número total de avaliações planejadas para a N2? "))
            if total_n2 < 1:
                print("O número total de avaliações deve ser pelo menos 1.")
                continue
            break
        except ValueError:
            print("Digite um número inteiro válido.")

    while True:
        try:
            feitas_n2 = int(input(f"Quantas avaliações você JÁ realizou na N2? (0 a {total_n2}): "))
            if 0 <= feitas_n2 <= total_n2:
                break
            print(f"O número de avaliações feitas deve ser entre 0 e {total_n2}.")
        except ValueError:
            print("Digite um número inteiro válido.")

    notas_n2 = []
    if feitas_n2 > 0:
        print("Digite as notas das avaliações já feitas na N2:")
        for i in range(feitas_n2):
            while True:
                try:
                    n = parse_nota(input(f"  Nota da avaliação {i+1} da N2: "))
                    notas_n2.append(n)
                    break
                except ValueError as e:
                    print(f"  [Erro] {e}")

    # 3. Cálculos
    n2_necessaria = calcular_n2_necessaria(n1, meta_mp=7.0)
    restantes = total_n2 - feitas_n2

    print("\n" + "="*60)
    print("                     RESULTADO")
    print("="*60)
    print(f"Média da N1: {n1:.2f} (peso 2)")
    print(f"Meta de Média Parcial (MP): 7.00")
    print(f"Para passar direto (sem prova final), sua média na N2 precisa ser >= {max(0.0, n2_necessaria):.2f}")

    if feitas_n2 > 0:
        media_parcial_n2 = sum(notas_n2) / len(notas_n2)
        print(f"Sua média atual nas {feitas_n2} prova(s) já feita(s) na N2 é: {media_parcial_n2:.2f}")

    if restantes == 0:
        # Já fez todas as provas da N2
        n2_final = sum(notas_n2) / total_n2
        mp_final = (2 * n1 + 3 * n2_final) / 5.0
        print(f"\nVocê já concluiu todas as avaliações!")
        print(f"Média Final da N2: {n2_final:.2f}")
        print(f"Média Parcial (MP): {mp_final:.2f}")
        if mp_final >= 7.0:
            print(">>> PARABÉNS! APROVADO SEM PROVA FINAL! <<<")
        else:
            print(">>> REPROVADO DIRETO / NECESSITARÁ DE PROVA FINAL! <<<")
    elif restantes == 1:
        _, nota_prox = calcular_nota_restante(total_n2, notas_n2, n2_necessaria)
        print(f"\nFalta exatamente 1 avaliação para concluir a N2.")
        print(f"-> VOCÊ PRECISA TIRAR: {nota_prox:.2f} na próxima prova.")
        print(formatar_status(nota_prox))
    else:
        soma_req, media_prox = calcular_nota_restante(total_n2, notas_n2, n2_necessaria)
        print(f"\nFaltam {restantes} avaliações para concluir a N2.")
        print(f"-> Você precisa somar {max(0.0, soma_req):.2f} pontos no total restante.")
        print(f"-> Média necessária por prova nas {restantes} restantes: {media_prox:.2f}")
        print(formatar_status(media_prox))

    print("="*60)

def modo_etapa_n1():
    print("\n" + "="*60)
    print("                ETAPA ATUAL: N1")
    print("="*60)

    while True:
        try:
            total_n1 = int(input("Quantas avaliações tem a N1 no total? "))
            if total_n1 < 1:
                print("Deve ser pelo menos 1.")
                continue
            break
        except ValueError:
            print("Digite um número inteiro.")

    while True:
        try:
            feitas_n1 = int(input(f"Quantas avaliações você já fez na N1? (0 a {total_n1}): "))
            if 0 <= feitas_n1 <= total_n1:
                break
            print(f"Deve ser entre 0 e {total_n1}.")
        except ValueError:
            print("Digite um número inteiro.")

    notas_n1 = []
    for i in range(feitas_n1):
        while True:
            try:
                nota = parse_nota(input(f"  Nota da avaliação {i+1} da N1: "))
                notas_n1.append(nota)
                break
            except ValueError as e:
                print(f"  [Erro] {e}")

    media_atual_n1 = (sum(notas_n1) / len(notas_n1)) if notas_n1 else 0.0
    restantes_n1 = total_n1 - feitas_n1

    print("\n" + "="*60)
    print("                     PROJEÇÕES N1")
    print("="*60)
    if feitas_n1 > 0:
        print(f"Média atual das notas informadas na N1: {media_atual_n1:.2f}")
    print(f"Provas restantes na N1: {restantes_n1}")

    print("\nComo a N2 ainda não aconteceu, a sua meta na N1 depende de quanto você planeja tirar na N2:")
    print("Lembre-se que: MP = (2 * N1 + 3 * N2) / 5 >= 7.0  ==>  2 * N1 + 3 * N2 >= 35")

    # Cenários:
    # 1. Se tirar 10 na N2: 2 * N1 + 30 >= 35 => N1 >= 2.5
    # 2. Se tirar 8 na N2: 2 * N1 + 24 >= 35 => N1 >= 5.5
    # 3. Se tirar 7 na N2: 2 * N1 + 21 >= 35 => N1 >= 7.0
    cenarios = [
        ("Cenário Confortável (se tirar 7.0 na N2)", 7.0, 7.0),
        ("Cenário Realista (se tirar 8.0 na N2)", 8.0, 5.5),
        ("Cenário Limite Máximo (se tirar 10.0 na N2)", 10.0, 2.5),
    ]

    for nome, n2_suposta, n1_alvo in cenarios:
        print(f"\n* {nome}:")
        print(f"  Média necessária ao final da N1: >= {n1_alvo:.2f}")
        if restantes_n1 > 0:
            _, media_nec = calcular_nota_restante(total_n1, notas_n1, n1_alvo)
            if restantes_n1 == 1:
                print(f"  -> Nota que precisa tirar na próxima prova da N1: {max(0.0, media_nec):.2f}")
            else:
                print(f"  -> Média necessária nas {restantes_n1} provas restantes da N1: {max(0.0, media_nec):.2f}")
        else:
            if media_atual_n1 >= n1_alvo:
                print(f"  -> Atingido! Sua N1 ({media_atual_n1:.2f}) já cumpre esse requisito.")
            else:
                print(f"  -> Sua N1 ({media_atual_n1:.2f}) ficou abaixo de {n1_alvo:.2f}.")

    print("="*60)

def main():
    if len(sys.argv) > 1 and sys.argv[1] in ("--exemplo", "-e"):
        # Executa o exemplo do usuário:
        # N1 com 2 provas: 6 e 7 (média 6.5)
        # N2: 1 prova feita tirou 5, total de 2 provas na N2
        print("="*60)
        print("    DEMONSTRAÇÃO DO EXEMPLO DO USUÁRIO")
        print("="*60)
        n1 = (6.0 + 7.0) / 2.0  # 6.5
        print(f"N1: 2 provas (6.0 e 7.0) => Média N1 = {n1:.2f}")
        n2_req = calcular_n2_necessaria(n1, 7.0)
        print(f"Média mínima necessária na N2 para passar com 7.0:")
        print(f"  MP = (2 * {n1:.1f} + 3 * N2) / 5 >= 7.0")
        print(f"  13.0 + 3 * N2 >= 35.0  ==>  3 * N2 >= 22.0  ==>  N2 >= {n2_req:.4f} (aprox. {n2_req:.2f})")
        
        total_n2 = 2
        notas_n2 = [5.0]
        soma_req, prox_nota = calcular_nota_restante(total_n2, notas_n2, n2_req)
        print(f"\nNa N2 (total de 2 provas, 1 já feita com nota 5.0):")
        print(f"  (5.0 + Nota_Prova_2) / 2 >= {n2_req:.4f}")
        print(f"  5.0 + Nota_Prova_2 >= {2 * n2_req:.4f}")
        print(f"  Nota_Prova_2 >= {prox_nota:.2f}")
        print(f"\n>>> RESPOSTA: Você deve tirar pelo menos {prox_nota:.2f} na próxima prova da N2! <<<")
        print(formatar_status(prox_nota))
        print("="*60)
        return

    print("="*60)
    print("      CALCULADORA DE MÉDIA PARCIAL (MP = (2*N1 + 3*N2)/5)")
    print("                  Meta de Aprovação: MP >= 7.0")
    print("="*60)

    while True:
        print("\nEm qual etapa você se encontra?")
        print("  1 - Etapa N1 (ainda fazendo avaliações da N1)")
        print("  2 - Etapa N2 (N1 já concluída, fazendo avaliações da N2)")
        print("  3 - Ver demonstração com o exemplo citado na pergunta")
        print("  0 - Sair")
        
        opcao = input("\nEscolha uma opção (1/2/3/0): ").strip()
        if opcao == "1":
            modo_etapa_n1()
        elif opcao == "2":
            modo_etapa_n2()
        elif opcao == "3":
            # Reexecuta exemplo
            sys.argv = [sys.argv[0], "--exemplo"]
            main()
            sys.argv = [sys.argv[0]]
        elif opcao in ("0", "sair", "exit", "q"):
            print("Até logo!")
            break
        else:
            print("Opção inválida. Tente novamente.")

if __name__ == "__main__":
    main()
