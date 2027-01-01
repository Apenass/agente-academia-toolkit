# agente-academia-toolkit

Ferramentas para uma versão de academia do app de treino: telas de recepção e professor, editor de ficha e um gerador de rascunho de ficha com IA que o professor revisa antes de liberar.

## Conteúdo

- `app/` — telas e componentes do app Expo (recepção, professor, editor de ficha e cliente do Supabase). Foram extraídos de um projeto Expo e dependem dos caminhos `@/` dele.
- `agente/` — gerador de rascunho de ficha. Funciona sozinho em Node 18+, com testes.
- `banco/` — scripts SQL do banco (ainda a incluir).

## Como testar o gerador (sem chave)

```
cd agente
node teste.mjs
```

Os testes usam respostas simuladas e não gastam crédito.

## Como usar o gerador com a API real

1. Crie uma chave em console.anthropic.com (API Keys). Não coloque a chave no código.
2. Defina a variável no terminal antes de rodar:
   - PowerShell: `$env:ANTHROPIC_API_KEY = "sua-chave"`
   - Linux/macOS: `export ANTHROPIC_API_KEY="sua-chave"`
3. Use `gerarRascunho(aluno, chamarAnthropic)` de `gerador.mjs`. O resultado é `rascunho` ou `recusado`, com os motivos.

O gerador nunca salva nada. Quem salva é o professor, pelo editor de ficha.

## Variáveis de ambiente do app

- `EXPO_PUBLIC_SUPABASE_URL` — URL do seu projeto Supabase.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — chave publicável do seu projeto.

Nunca coloque chave secreta (service role) ou senha no repositório.

## Privacidade

O campo de observações do professor não deve receber prontuário ou dados de saúde detalhados. Informe apenas o que afeta o treino, como uma restrição de movimento.

## Licença

Defina antes de publicar uma versão de uso geral.
