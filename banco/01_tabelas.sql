-- 01 · Tabelas do banco da academia.
-- Rode no SQL Editor do Supabase, em um projeto novo, nesta ordem.

create table public.academia (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email_contato text,
  criada_em timestamptz not null default now()
);

create table public.perfil_usuario (
  id uuid primary key references auth.users(id) on delete cascade,
  papel text not null check (papel in ('aluno','professor','recepcao','gestor')),
  academia_id uuid references public.academia(id) on delete set null,
  nome text not null default ''
);

create table public.aluno (
  id uuid primary key default gen_random_uuid(),
  perfil_usuario_id uuid unique references public.perfil_usuario(id) on delete set null,
  academia_id uuid not null references public.academia(id) on delete cascade,
  professor_id uuid references public.perfil_usuario(id) on delete set null,
  nome text not null,
  situacao text not null default 'ativo' check (situacao in ('ativo','inativo')),
  cadastrado_em timestamptz not null default now()
);

create table public.ficha (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.aluno(id) on delete cascade,
  professor_id uuid not null references public.perfil_usuario(id) on delete restrict,
  nome text not null,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  ativa boolean not null default true
);
-- Só pode haver uma ficha ativa por aluno. As antigas ficam no histórico.
create unique index ficha_uma_ativa_por_aluno on public.ficha (aluno_id) where ativa;

create table public.ficha_dia (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.ficha(id) on delete cascade,
  dia_semana integer not null check (dia_semana between 0 and 6), -- 0 = segunda ... 6 = domingo
  nome text not null,
  ordem integer not null default 0
);

create table public.ficha_exercicio (
  id uuid primary key default gen_random_uuid(),
  ficha_dia_id uuid not null references public.ficha_dia(id) on delete cascade,
  nome text not null,
  equipamento text not null check (equipamento in ('barra','halter','maquina')),
  series integer not null default 3,
  repeticoes integer not null default 10,
  carga_kg numeric not null default 0,
  descanso_segundos integer not null default 60,
  ordem integer not null default 0,
  link text
);

create table public.sessao_treino (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.aluno(id) on delete cascade,
  ficha_id uuid references public.ficha(id) on delete set null,
  ficha_dia_id uuid references public.ficha_dia(id) on delete set null,
  iniciada_em timestamptz not null default now(),
  terminada_em timestamptz
);

create table public.serie_feita (
  id uuid primary key default gen_random_uuid(),
  sessao_treino_id uuid not null references public.sessao_treino(id) on delete cascade,
  exercicio_id uuid references public.ficha_exercicio(id) on delete set null,
  numero integer not null,
  repeticoes integer not null default 0,
  carga_kg numeric not null default 0,
  concluida boolean not null default false,
  descanso_real_segundos integer
);

create table public.presenca (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.aluno(id) on delete cascade,
  registrada_por uuid references public.perfil_usuario(id) on delete set null,
  data_hora timestamptz not null default now()
);

create table public.medida (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.aluno(id) on delete cascade,
  data date not null default current_date,
  peso_kg numeric,
  cintura_cm numeric,
  peito_cm numeric,
  braco_cm numeric,
  quadril_cm numeric,
  coxa_cm numeric
);

-- Dados de saúde ficam em tabela separada, com acesso restrito (ver 03_politicas.sql).
create table public.dados_saude (
  aluno_id uuid primary key references public.aluno(id) on delete cascade,
  fuma boolean not null default false,
  bebe boolean not null default false,
  cirurgia_ultimo_ano boolean not null default false,
  problema_cardiaco boolean not null default false
);

alter table public.academia enable row level security;
alter table public.perfil_usuario enable row level security;
alter table public.aluno enable row level security;
alter table public.ficha enable row level security;
alter table public.ficha_dia enable row level security;
alter table public.ficha_exercicio enable row level security;
alter table public.sessao_treino enable row level security;
alter table public.serie_feita enable row level security;
alter table public.presenca enable row level security;
alter table public.medida enable row level security;
alter table public.dados_saude enable row level security;
