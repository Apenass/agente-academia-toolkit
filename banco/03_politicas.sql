-- 03 · Políticas de segurança (RLS): cada pessoa vê só o que o papel dela permite.
-- Rode depois de 02_funcoes.sql.

-- academia
create policy academia_le on public.academia for select
  using (id = private.minha_academia());

-- perfil_usuario
create policy perfil_cria_proprio on public.perfil_usuario for insert
  with check (id = auth.uid() and papel = 'aluno' and academia_id is null);
create policy perfil_atualiza_proprio on public.perfil_usuario for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy perfil_le_proprio on public.perfil_usuario for select
  using (id = auth.uid());
create policy perfil_le_academia_recepcao on public.perfil_usuario for select
  using (academia_id = private.minha_academia() and private.meu_papel() in ('recepcao','gestor'));

-- aluno
create policy aluno_le on public.aluno for select
  using (perfil_usuario_id = auth.uid() or professor_id = auth.uid()
         or (academia_id = private.minha_academia() and private.meu_papel() in ('recepcao','gestor')));
create policy aluno_cadastra on public.aluno for insert
  with check (academia_id = private.minha_academia() and private.meu_papel() in ('recepcao','gestor'));
create policy aluno_cadastra_professor_valido on public.aluno for insert
  with check (professor_id is null or private.professor_da_academia(professor_id, academia_id));
create policy aluno_atualiza_recepcao on public.aluno for update
  using (academia_id = private.minha_academia() and private.meu_papel() in ('recepcao','gestor'))
  with check (academia_id = private.minha_academia()
              and (professor_id is null or private.professor_da_academia(professor_id, academia_id)));
-- Não existe política de atualização para o próprio aluno: ele não pode trocar professor ou academia.

-- ficha, ficha_dia e ficha_exercicio
create policy ficha_le on public.ficha for select
  using (private.aluno_e_meu(aluno_id) or private.professor_do_aluno(aluno_id));
create policy ficha_cria_professor on public.ficha for insert
  with check (professor_id = auth.uid() and private.professor_do_aluno(aluno_id));
-- Qualquer professor do aluno pode desativar a ficha anterior ao salvar uma nova.
create policy ficha_atualiza_professor on public.ficha for update
  using (private.professor_do_aluno(aluno_id))
  with check (private.professor_do_aluno(aluno_id));
create policy ficha_apaga_professor on public.ficha for delete
  using (professor_id = auth.uid() and private.professor_do_aluno(aluno_id));

create policy ficha_dia_le on public.ficha_dia for select
  using (exists (select 1 from public.ficha f where f.id = ficha_dia.ficha_id
         and (private.aluno_e_meu(f.aluno_id) or f.professor_id = auth.uid())));
create policy ficha_dia_escreve on public.ficha_dia for all
  using (exists (select 1 from public.ficha f where f.id = ficha_dia.ficha_id
         and f.professor_id = auth.uid() and private.professor_do_aluno(f.aluno_id)))
  with check (exists (select 1 from public.ficha f where f.id = ficha_dia.ficha_id
         and f.professor_id = auth.uid() and private.professor_do_aluno(f.aluno_id)));

create policy ficha_exercicio_le on public.ficha_exercicio for select
  using (exists (select 1 from public.ficha_dia d join public.ficha f on f.id = d.ficha_id
         where d.id = ficha_exercicio.ficha_dia_id
         and (private.aluno_e_meu(f.aluno_id) or f.professor_id = auth.uid())));
create policy ficha_exercicio_escreve on public.ficha_exercicio for all
  using (exists (select 1 from public.ficha_dia d join public.ficha f on f.id = d.ficha_id
         where d.id = ficha_exercicio.ficha_dia_id
         and f.professor_id = auth.uid() and private.professor_do_aluno(f.aluno_id)))
  with check (exists (select 1 from public.ficha_dia d join public.ficha f on f.id = d.ficha_id
         where d.id = ficha_exercicio.ficha_dia_id
         and f.professor_id = auth.uid() and private.professor_do_aluno(f.aluno_id)));

-- sessao_treino e serie_feita (o aluno registra o próprio treino)
create policy sessao_le on public.sessao_treino for select
  using (private.aluno_e_meu(aluno_id) or private.professor_do_aluno(aluno_id));
create policy sessao_escreve_aluno on public.sessao_treino for all
  using (private.aluno_e_meu(aluno_id))
  with check (private.aluno_e_meu(aluno_id)
              and (ficha_id is null or exists (select 1 from public.ficha f where f.id = ficha_id and f.aluno_id = sessao_treino.aluno_id)));

create policy serie_le on public.serie_feita for select
  using (exists (select 1 from public.sessao_treino s where s.id = serie_feita.sessao_treino_id
         and (private.aluno_e_meu(s.aluno_id) or private.professor_do_aluno(s.aluno_id))));
create policy serie_escreve_aluno on public.serie_feita for all
  using (exists (select 1 from public.sessao_treino s where s.id = serie_feita.sessao_treino_id
         and private.aluno_e_meu(s.aluno_id)))
  with check (exists (select 1 from public.sessao_treino s where s.id = serie_feita.sessao_treino_id
         and private.aluno_e_meu(s.aluno_id)));

-- presenca: a recepção registra a entrada; o professor NÃO registra
create policy presenca_le on public.presenca for select
  using (private.aluno_e_meu(aluno_id) or private.professor_do_aluno(aluno_id) or private.recepcao_da_academia(aluno_id));
create policy presenca_registra on public.presenca for insert
  with check (private.recepcao_da_academia(aluno_id) and registrada_por = auth.uid());

-- medida (o aluno escreve; o professor lê)
create policy medida_le on public.medida for select
  using (private.aluno_e_meu(aluno_id) or private.professor_do_aluno(aluno_id));
create policy medida_escreve_aluno on public.medida for all
  using (private.aluno_e_meu(aluno_id)) with check (private.aluno_e_meu(aluno_id));

-- dados_saude: só o aluno escreve; aluno e professor leem. A recepção nunca vê.
create policy saude_le on public.dados_saude for select
  using (private.aluno_e_meu(aluno_id) or private.professor_do_aluno(aluno_id));
create policy saude_escreve_aluno on public.dados_saude for all
  using (private.aluno_e_meu(aluno_id)) with check (private.aluno_e_meu(aluno_id));
