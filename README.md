# Agente Academia Toolkit

> O agente gera um rascunho da ficha de treino para o professor revisar. Nada é salvo nem liberado ao aluno sem aprovação humana.

<!-- Demo: adicionar docs/demo.gif quando existir (print ou GIF do fluxo do professor). -->

## O problema

Considere uma academia com 3 professores e 200 alunos, como exemplo. Cada professor passa horas montando fichas do zero, aluno a aluno. Automatizar essa tarefa com IA traz um risco: fichas de treino envolvem segurança física e dados pessoais, então uma saída errada ou um vazamento de informação não são detalhes. A automação precisa de controle.

## A solução

O agente só gera o **rascunho**. O professor sempre revisa, ajusta e salva. Cada papel vê apenas o que precisa:

| Papel | O que faz | O que não vê |
|---|---|---|
| Aluno | Vê a própria ficha ativa e o histórico de treinos | Fichas e dados de outros alunos |
| Professor | Monta ou gera o rascunho da ficha dos próprios alunos e salva | Alunos de outros professores |
| Recepção | Cadastra alunos, escolhe o professor e faz o check-in | Fichas de treino e dados de saúde |

```mermaid
flowchart LR
    A[Professor informa objetivo] --> B[Agente gera rascunho]
    B --> C{Rascunho válido?}
    C -- Não --> D[Mostra os motivos]
    D --> A
    C -- Sim --> E[Professor revisa no editor]
    E --> F[Professor salva]
    F --> G[Ficha ativa do aluno]
    G --> H[Ficha anterior vai para o histórico]
```

### Passo a passo de uso

1. **Recepção cadastra o aluno:** registra o nome e escolhe o professor responsável.
2. **Professor descreve o objetivo:** informa objetivo, nível, dias disponíveis e, se precisar, uma observação do treino (por exemplo, "evitar agachamento profundo").
3. **Agente gera um rascunho:** aparece uma ficha com dias, exercícios, séries, repetições, carga e descanso, conferida contra as faixas do editor.
4. **Professor revisa e salva:** ajusta o que quiser e só então salva. Nada é liberado sem essa aprovação.
5. **Aluno vê a ficha:** a ficha anterior fica guardada no histórico.
6. **Recepção faz o check-in** no dia do treino.

```mermaid
sequenceDiagram
    participant R as Recepção
    participant P as Professor
    participant G as Agente
    participant S as Banco
    participant A as Aluno
    R->>S: cadastra aluno e professor
    P->>G: pede rascunho (objetivo, nível, dias)
    G-->>P: rascunho ou motivos de recusa
    P->>S: salva a ficha revisada
    A->>S: lê a ficha ativa
    R->>S: registra check-in
```

O que o agente **não** faz: não salva nada sozinho, não decide sobre saúde e não acessa dados de outros alunos.

## Destaques técnicos

- **Validação determinística da saída da IA.** O rascunho é conferido contra as mesmas faixas do editor (séries de 1 a 10, repetições de 1 a 60, descanso de 0 a 600 segundos, equipamentos permitidos). Fora da faixa, o rascunho é recusado com os motivos.
- **Privacidade no desenho do pedido.** O pedido enviado ao modelo não leva o nome do aluno, e um teste automatizado verifica esse ponto. A observação do professor serve para o treino, não para prontuário.
- **Humano no controle.** O agente não salva nada, não decide sobre saúde e não acessa dados de outros alunos.
- **Testes sem custo.** Sete verificações com respostas simuladas cobrem o caminho feliz e as recusas: resposta sem JSON, valores fora da faixa, ficha sem dias, item nulo, dia repetido e carga inválida.
- **Segredos só por variável de ambiente.** Nenhuma chave ou senha fica no repositório.

## Stack

- **Agente:** Node.js 18+ e a API da Anthropic.
- **App:** Expo / React Native, com cliente Supabase.
- **Banco:** Supabase (Postgres), com scripts de tabelas, funções e políticas de acesso por papel.

## Estrutura do repositório

```
agente/     gerador de rascunho de ficha, com testes (roda sozinho)
app/        telas e componentes do app Expo (recepção, professor, editor de ficha)
banco/      scripts SQL: tabelas, funções e políticas (README próprio)
PROMPT.md   prompt pronto para subir o projeto com uma IA de programação
```

**Status honesto:** o gerador em `agente/` roda e é testado de forma independente. As telas em `app/` dependem dos caminhos `@/` de um projeto Expo e ainda não formam um app executável sozinhas. Os scripts de `banco/` foram testados em um Postgres local, ainda não em um projeto Supabase real.

## Como testar o gerador, sem chave

```
cd agente
node teste.mjs
```

Os testes usam respostas simuladas e não gastam crédito.

## Como usar o gerador com a API real

1. Crie uma chave em console.anthropic.com (API Keys). Nunca a coloque no código.
2. Defina a variável antes de rodar:
   - PowerShell: `$env:ANTHROPIC_API_KEY = "sua-chave"`
   - Linux/macOS: `export ANTHROPIC_API_KEY="sua-chave"`
3. Chame `gerarRascunho(aluno, chamarAnthropic)` de `gerador.mjs`. O resultado é `rascunho` ou `recusado`, com os motivos.

## Variáveis de ambiente do app

- `EXPO_PUBLIC_SUPABASE_URL`: URL do seu projeto Supabase.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: chave publicável do seu projeto.

Sem essas variáveis, o cliente para com uma mensagem indicando o que falta. Nunca coloque chave secreta (service role) ou senha no repositório.

## O que aprendi construindo

1. **Saída de IA precisa de validação depois dela.** O modelo pode responder com texto fora do formato, valores impossíveis ou itens nulos. A conferência determinística é o que torna o resultado utilizável.
2. **Privacidade se resolve no desenho do pedido, e vira teste.** Decidir o que o modelo recebe antes de chamá-lo é mais seguro do que filtrar depois.
3. **Testar as recusas importa tanto quanto o caminho feliz.** Boa parte dos bugs apareceu nos casos de erro: item nulo, dia repetido, carga `NaN`.

## Próximos passos

- [ ] Completar o projeto Expo, para que `app/` rode sozinho.
- [ ] Validar o passo a passo de `banco/` em um projeto Supabase novo.
- [ ] Gravar a demonstração do fluxo do professor e adicionar em `docs/demo.gif`.
- [ ] Mostrar o histórico de versões da ficha no app do aluno.

## Licença

Licenciado sob a [MIT License](LICENSE). Você pode usar, copiar, alterar e distribuir, inclusive em aulas e projetos, desde que mantenha o aviso de copyright.
