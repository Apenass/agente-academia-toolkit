// Academia (versão para academias): cliente próprio do banco de teste no Supabase.
// Separado da API do Lovable de propósito: o código gerado pelo Lovable não é editado à mão.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
// Chave pública (publishable), feita para ficar no app. Não é segredo.
const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

if (!URL || !PUBLISHABLE_KEY) {
  throw new Error("Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (veja o README).");
}

export const academiaDb = createClient(URL, PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Papel = "aluno" | "professor" | "recepcao" | "gestor";

export type PerfilUsuario = {
  id: string;
  papel: Papel;
  academia_id: string | null;
  nome: string;
};

export type AlunoResumo = {
  id: string;
  nome: string;
  situacao: "ativo" | "inativo";
  professor_id: string | null;
};

/** Perfil do usuário logado, ou null se ainda não tem perfil. */
export async function meuPerfil(): Promise<PerfilUsuario | null> {
  const { data: session } = await academiaDb.auth.getSession();
  const uid = session.session?.user.id;
  if (!uid) return null;
  const { data, error } = await academiaDb.from("perfil_usuario").select("id, papel, academia_id, nome").eq("id", uid).maybeSingle();
  if (error) throw error;
  return (data as PerfilUsuario | null) ?? null;
}

/** Recepção: lista os alunos da academia (RLS já limita o que vem). */
export async function listarAlunosRecepcao(): Promise<AlunoResumo[]> {
  const { data, error } = await academiaDb
    .from("aluno")
    .select("id, nome, situacao, professor_id")
    .order("nome", { ascending: true });
  if (error) throw error;
  return (data ?? []) as AlunoResumo[];
}

/** Recepção: registra a entrada do aluno. */
export async function registrarPresenca(alunoId: string): Promise<void> {
  const { data: session } = await academiaDb.auth.getSession();
  const uid = session.session?.user.id;
  if (!uid) throw new Error("Não está logado.");
  const { error } = await academiaDb.from("presenca").insert({ aluno_id: alunoId, registrada_por: uid });
  if (error) throw error;
}

/** Professor: lista só os alunos vinculados a ele (RLS). */
export async function listarMeusAlunos(): Promise<AlunoResumo[]> {
  const { data, error } = await academiaDb
    .from("aluno")
    .select("id, nome, situacao, professor_id")
    .order("nome", { ascending: true });
  if (error) throw error;
  return (data ?? []) as AlunoResumo[];
}

export type ProfessorResumo = { id: string; nome: string };

/** Recepção: lista os professores da academia para escolher o responsável pelo aluno. */
export async function listarProfessores(): Promise<ProfessorResumo[]> {
  const { data, error } = await academiaDb.from("perfil_usuario").select("id, nome").eq("papel", "professor").order("nome", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ProfessorResumo[];
}

/** Recepção: cadastra um aluno na academia, com o professor responsável. */
export async function cadastrarAluno(nome: string, professorId: string | null, academiaId: string): Promise<void> {
  const { error } = await academiaDb.from("aluno").insert({
    nome: nome.trim(),
    professor_id: professorId,
    academia_id: academiaId,
    situacao: "ativo",
  });
  if (error) throw error;
}

export type EquipamentoFicha = "barra" | "halter" | "maquina";

export type ExercicioNovo = {
  nome: string;
  equipamento: EquipamentoFicha;
  series: number;
  repeticoes: number;
  carga_kg: number;
  descanso_segundos: number;
};

export type DiaNovo = {
  /** 0 = segunda ... 6 = domingo */
  dia_semana: number;
  nome: string;
  exercicios: ExercicioNovo[];
};

/** Professor: salva uma nova ficha para o aluno. A anterior fica no histórico. */
export async function salvarFicha(alunoId: string, nome: string, dias: DiaNovo[]): Promise<string> {
  const { data, error } = await academiaDb.rpc("salvar_ficha", {
    p_aluno: alunoId,
    p_nome: nome,
    p_dias: dias,
  });
  if (error) throw error;
  return data as string;
}
