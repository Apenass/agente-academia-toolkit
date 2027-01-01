# agente-academia-toolkit

Ferramentas para uma versão de academia do app de treino. Uma academia tem vários alunos, cada um com um professor. A recepção faz o cadastro e o check-in. O professor monta a ficha de cada aluno, com ajuda de um gerador de rascunho que ele sempre revisa antes de liberar.

## Caso de uso

**Cenário:** a Academia Exemplo tem 3 professores e 200 alunos. Hoje, cada professor passa horas montando fichas do zero.

### Quem faz o quê

| Papel | O que faz | O que não vê |
|---|---|---|
| Aluno | Vê a própria ficha ativa e o histórico de treinos | Fichas e dados de outros alunos |
| Professor | Monta ou gera o rascunho da ficha dos próprios alunos e salva | Alunos de outros professores |
| Recepção | Cadastra alunos, escolhe o professor e faz o check-in | Fichas de treino e dados de saúde |

### Passo a passo

1. **Recepção cadastra o aluno.** Registra o nome e escolhe o professor responsável.
2. **Professor descreve o objetivo.** Informa objetivo, nível, dias disponíveis e, se precisar, uma observação do treino (por exemplo, "evitar agachamento profundo").
3. **Agente gera um rascunho.** Em segundos aparece uma ficha completa, com dias, exercícios, séries, repetições, carga sugerida e descanso. Os valores são checados contra as mesmas faixas do editor.
4. **Professor revisa e salva.** Ajusta o que quiser e só então salva. Nada é liberado sem essa aprovação.
5. **Aluno vê a ficha.** A ficha anterior fica guardada no histórico.
6. **Recepção faz o check-in** no dia do treino.

### Fluxo da ficha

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

### Quem conversa com quem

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

## Conteúdo

- `app/`: telas e componentes do app Expo (recepção, professor, editor de ficha e cliente do Supabase). Dependem dos caminhos `@/` de um projeto Expo.
- `agente/`: gerador de rascunho de ficha. Roda em Node 18+ e tem testes.
- `banco/`: scripts SQL do banco (ainda a incluir).
- `PROMPT.md`: um prompt pronto para subir o projeto com uma IA de programação.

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

Nunca coloque chave secreta (service role) ou senha no repositório.

## Privacidade

O campo de observações do professor não deve receber prontuário ou dados de saúde detalhados. Informe apenas o que afeta o treino, como uma restrição de movimento.

## Licença

Licenciado sob a [MIT License](LICENSE). Você pode usar, copiar, alterar e distribuir, inclusive em aulas e projetos, desde que mantenha o aviso de copyright.
