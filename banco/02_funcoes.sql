-- 02 · Funções auxiliares e a função que salva a ficha.
-- Ficam no schema "private", que não é exposto pela API pública do Supabase.
-- Rode depois de 01_tabelas.sql.

create schema if not exists private;

create or replace function private.meu_papel()
returns text language sql stable security definer set search_path = public
as $$ select papel from public.perfil_usuario where id = auth.uid() $$;

create or replace function private.minha_academia()
returns uuid language sql stable security definer set search_path = public
as $$ select academia_id from public.perfil_usuario where id = auth.uid() $$;

create or replace function private.aluno_e_meu(aluno_uuid uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.aluno a where a.id = aluno_uuid and a.perfil_usuario_id = auth.uid()) $$;

create or replace function private.professor_do_aluno(aluno_uuid uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.aluno a where a.id = aluno_uuid and a.professor_id = auth.uid()) $$;

create or replace function private.professor_da_academia(prof_uuid uuid, academia_uuid uuid)
returns boolean language sql stable security definer set search_path = public, private
as $$ select exists (select 1 from public.perfil_usuario p where p.id = prof_uuid and p.papel = 'professor' and p.academia_id = academia_uuid) $$;

create or replace function private.recepcao_da_academia(aluno_uuid uuid)
returns boolean language sql stable security definer set search_path = public, private
as $$ select exists (select 1 from public.aluno a where a.id = aluno_uuid and a.academia_id = private.minha_academia()
    and private.meu_papel() in ('recepcao','gestor')) $$;

-- Salva uma ficha nova para o aluno e desativa a anterior (que fica no histórico).
-- p_dias segue o formato: [{ "dia_semana", "nome", "exercicios": [{ "nome", "equipamento", "series", "repeticoes", "carga_kg", "descanso_segundos", "link" }] }]
create or replace function public.salvar_ficha(p_aluno uuid, p_nome text, p_dias jsonb)
returns uuid language plpgsql set search_path = public
as $$
declare
  f_id uuid;
  dia_id uuid;
  d jsonb;
  ex jsonb;
  dord int := 0;
  eord int;
begin
  if p_nome is null or length(trim(p_nome)) < 2 then
    raise exception 'Dê um nome para a ficha.';
  end if;
  if jsonb_array_length(p_dias) = 0 then
    raise exception 'A ficha precisa de pelo menos um dia de treino.';
  end if;

  update public.ficha set ativa = false, atualizada_em = now()
    where aluno_id = p_aluno and ativa;

  insert into public.ficha (aluno_id, professor_id, nome, ativa)
    values (p_aluno, auth.uid(), trim(p_nome), true)
    returning id into f_id;

  for d in select * from jsonb_array_elements(p_dias) loop
    dord := dord + 1;
    insert into public.ficha_dia (ficha_id, dia_semana, nome, ordem)
      values (f_id, (d->>'dia_semana')::int, trim(d->>'nome'), dord)
      returning id into dia_id;

    eord := 0;
    for ex in select * from jsonb_array_elements(coalesce(d->'exercicios', '[]'::jsonb)) loop
      eord := eord + 1;
      insert into public.ficha_exercicio
        (ficha_dia_id, nome, equipamento, series, repeticoes, carga_kg, descanso_segundos, ordem, link)
      values (dia_id, trim(ex->>'nome'), ex->>'equipamento',
              (ex->>'series')::int, (ex->>'repeticoes')::int, (ex->>'carga_kg')::numeric,
              (ex->>'descanso_segundos')::int, eord, nullif(ex->>'link', ''));
    end loop;
  end loop;

  return f_id;
end;
$$;

-- Funções auxiliares usadas pelas políticas: só usuários logados podem executá-las.
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Perfil: o próprio usuário só pode alterar o nome. Papel e academia ficam com o sistema.
revoke update on public.perfil_usuario from authenticated;
grant update (nome) on public.perfil_usuario to authenticated;

-- Só usuários logados podem chamar a função de salvar ficha.
revoke execute on function public.salvar_ficha(uuid, text, jsonb) from public, anon;
grant execute on function public.salvar_ficha(uuid, text, jsonb) to authenticated;
