# Banco de dados (Supabase)

Rode os arquivos **nesta ordem**, no SQL Editor do seu projeto Supabase, em um projeto novo:

1. `01_tabelas.sql`: tabelas, chaves e a regra de uma ficha ativa por aluno.
2. `02_funcoes.sql`: funções auxiliares (no schema `private`) e a função `salvar_ficha`.
3. `03_politicas.sql`: políticas de segurança (RLS) de cada tabela.

Depois disso, cadastre a primeira academia e os usuários pela própria aplicação ou pelo painel de autenticação, e crie os perfis em `perfil_usuario` com o papel certo (`recepcao`, `professor` ou `aluno`).

## Teste rápido

Com o projeto pronto, confira no SQL Editor:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
```

Todas as tabelas devem aparecer com `rowsecurity = true`.

## Importante

- Estes scripts não criam senhas nem usuários. Não coloque senhas de teste no repositório.
- A chave secreta (service role) nunca deve ir para o app. Use só a chave publicável.
- Ative a proteção contra senhas vazadas em Authentication > Sign In / Providers > Email.

## Como foi testado

Os três scripts foram rodados em um Postgres 16 local, com um esquema `auth` mínimo que imita o Supabase, com os acessos padrão de `anon` e `authenticated`. Foram testados: o professor salva e troca a ficha, a recepção não lê dados de saúde, o aluno não troca o próprio professor nem o próprio papel, e usuários anônimos não acessam as funções privadas. Isso não substitui um teste no Supabase real.
