---
name: doc-writing
description: Passo a passo para criar ou atualizar um documento `.md` do projeto seguindo as diretrizes de documentação — use ao escrever, revisar ou reorganizar documentação.
user-invocable: false
---

# Skill — Escrever documentação

Regras de origem: [`docs/documentation-guidelines.md`](../../../docs/documentation-guidelines.md). Em caso de dúvida, o doc prevalece.

## 1. Antes de escrever

1. Leia `docs/documentation-guidelines.md`.
2. Liste o que já existe em `docs/` e procure o assunto (`Glob`, `Grep`). Se já estiver coberto, atualize o arquivo existente em vez de criar outro.
3. Leia no repositório tudo o que o documento vai afirmar: código em `src/`, `package.json`, `app.json`, arquivos de configuração. Cite comando ou script só depois de confirmar que ele existe.

## 2. Escrever

1. Arquivo em `docs/`, nome em `kebab-case`, texto em pt-BR.
2. Abra com um parágrafo que diz o que o documento cobre e para quem.
3. Siga o estilo da §5 das diretrizes. Em documento de decisão, use a estrutura: contexto, opções consideradas, decisão, consequências, estado.
4. O que não está implementado é marcado como planejado.
5. Para conteúdo que já existe em outro documento, use link relativo.

## 3. Conferir

1. Conte as linhas do arquivo (a numeração do `Read` basta).
2. Acima de 300 linhas e não é documento de decisão: **não entregue assim.** Pare e devolva no relato o tamanho e uma proposta de divisão por assunto, para o usuário decidir.
3. Confira que todos os links relativos apontam para arquivos que existem.
4. Se foi criado um documento de regras novo, inclua-o no índice do topo do `CLAUDE.md`.

## 4. Relato

- Arquivos criados ou alterados, com o número de linhas de cada um.
- O que foi verificado no repositório e o que **não** pôde ser verificado.
- Pendências que dependem do usuário: limite de linhas, informação ausente, divergência entre documentação e código.
