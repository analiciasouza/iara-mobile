# Documentação — Diretrizes

Fonte da verdade das regras de documentação deste repositório. Vale para quem contribui, para o agente `docs` do Claude Code e para a sessão principal. O passo a passo derivado destas regras fica na skill `doc-writing` (§6).

## 1. Idioma

- Todo arquivo `.md` e toda a documentação do projeto são escritos em **pt-BR**.
- Identificadores de código, comandos, nomes de arquivo e rótulos de diagrama ficam em inglês, como no código.

## 2. Tamanho

1. **Máximo de 300 linhas por arquivo `.md`.** Ao se aproximar do limite, divida por assunto.
2. **Exceção:** documentos de tomada de decisão (arquitetura, ADRs) podem ultrapassar.
3. Se outro arquivo precisar passar de 300 linhas, **o usuário é avisado antes** e decide. Ninguém ultrapassa o limite em silêncio.

## 3. Onde fica cada documento

| Caminho | Conteúdo |
|---|---|
| `docs/` | Toda a documentação do projeto, um arquivo ou pasta por assunto |
| `docs/architecture/` | Documentos de arquitetura e de decisão |
| Raiz | Apenas `README.md`, `CLAUDE.md`, `TODO.md` e `LICENSE` |

- Nomes de arquivo em `kebab-case`.
- Um documento de regras novo entra no índice do topo do `CLAUDE.md`.

## 4. Conteúdo

1. **Só o que foi pedido.** Não se cria documento extra (resumo, plano, changelog, relatório de análise) por iniciativa própria.
2. **Verificável.** Toda afirmação sobre o projeto precisa poder ser conferida no repositório. Não se inventa comando, script, variável de ambiente, rota, versão ou comportamento.
3. **Existente separado de planejado.** O que ainda não foi implementado é marcado explicitamente como tal.
4. **Uma informação, um lugar.** Em vez de repetir conteúdo, use link relativo para o documento que já o contém.
5. **Lacuna não se preenche com suposição.** Informação ausente vira pendência registrada, não texto inventado.
6. **Documentação que contradiz o código é defeito.** A divergência é relatada e a documentação é corrigida; o código não é alterado para concordar com o texto.

## 5. Estilo

- Comece pelo que o leitor precisa saber; contexto e histórico vêm depois.
- Frases diretas e completas, sem enchimento nem adjetivo promocional.
- Tabelas para comparações e referências; listas numeradas para passo a passo; blocos de código com a linguagem indicada.
- Títulos numerados, tabelas e diagramas Mermaid quando ajudam, como em `docs/architecture/`.
- Documento de decisão registra: contexto, opções consideradas, decisão, consequências e estado (aberta ou fechada).

## 6. Onde ficam os procedimentos

| Arquivo | Papel |
|---|---|
| [`.claude/agents/docs.md`](../.claude/agents/docs.md) | Agente `docs` |
| `.claude/skills/doc-writing/` | Referência: criar ou atualizar um documento |

A skill de referência é pré-carregada pelo agente `docs` e não aparece no menu `/`.
