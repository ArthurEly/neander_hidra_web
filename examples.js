const NEANDER_EXAMPLES = {
  teste_sub: {
    nome: "Teste SUB (Complemento de 2)",
    codigo: `; Teste da instrucao SUB (0x70) em Complemento de 2
; Calcula:
;   RES1 = 10 - 3   = 7
;   RES2 = 3 - 10   = -7 (249 / 0xF9)
;   RES3 = -5 - (-8)= 3

        ORG 0
        LDA A1
        SUB B1
        STA RES1

        LDA B1
        SUB A1
        STA RES2

        LDA A2
        SUB B2
        STA RES3
        HLT

        ORG 128
A1:     DB 10
B1:     DB 3
A2:     DB -5
B2:     DB -8
RES1:   DB 0
RES2:   DB 0
RES3:   DB 0
`
  },
  matriz_sub: {
    nome: "Trabalho Final: Subtracao Matrizes 3x3",
    codigo: `; Trabalho Final - Subtracao de duas matrizes 3x3 (8 bits, C2)
; C[i] = A[i] - B[i] para i = 0..8
; Matrizes armazenadas a partir de 0x80 (128):
;   A: 128..136
;   B: 137..145
;   C: 146..154

        ORG 0
        LDA A0
        SUB B0
        STA C0

        LDA A1
        SUB B1
        STA C1

        LDA A2
        SUB B2
        STA C2

        LDA A3
        SUB B3
        STA C3

        LDA A4
        SUB B4
        STA C4

        LDA A5
        SUB B5
        STA C5

        LDA A6
        SUB B6
        STA C6

        LDA A7
        SUB B7
        STA C7

        LDA A8
        SUB B8
        STA C8
        HLT

        ORG 128
; Matriz A (3x3)
A0:     DB 10
A1:     DB 20
A2:     DB -5
A3:     DB 15
A4:     DB 0
A5:     DB -10
A6:     DB 30
A7:     DB 8
A8:     DB 100

; Matriz B (3x3)
B0:     DB 4
B1:     DB 25
B2:     DB -10
B3:     DB 15
B4:     DB 7
B5:     DB 5
B6:     DB -10
B7:     DB 12
B8:     DB 50

; Matriz Resultado C = A - B (3x3)
C0:     DB 0
C1:     DB 0
C2:     DB 0
C3:     DB 0
C4:     DB 0
C5:     DB 0
C6:     DB 0
C7:     DB 0
C8:     DB 0
`
  },
  mult_somas: {
    nome: "Trabalho Final: Multiplicacao Somas Sucessivas",
    codigo: `; Trabalho Final - Multiplicacao A x B por Somas Sucessivas
; Calcula RES = A * B (ex: 7 * 6 = 42)
; Usa SUB 1 para decrementar o contador B

        ORG 0
        LDA ZERO
        STA RES         ; RES = 0
        LDA B
        STA CONT        ; CONT = B

LOOP:   LDA CONT
        JZ FIM          ; Se CONT == 0, termina
        LDA RES
        ADD A
        STA RES         ; RES = RES + A
        LDA CONT
        SUB UM
        STA CONT        ; CONT = CONT - 1
        JMP LOOP

FIM:    HLT

        ORG 128
A:      DB 7
B:      DB 6
RES:    DB 0
CONT:   DB 0
ZERO:   DB 0
UM:     DB 1
`
  }
};
