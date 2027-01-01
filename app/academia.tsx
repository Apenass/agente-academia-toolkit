// Área da academia: login próprio (banco de teste), e telas da recepção e do professor.
// Fica em /academia e não mexe no fluxo do app pessoal.

import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { FichaEditor } from "@/components/academia/FichaEditor";
import {
  type AlunoResumo,
  academiaDb,
  cadastrarAluno,
  listarAlunosRecepcao,
  listarMeusAlunos,
  listarProfessores,
  meuPerfil,
  type PerfilUsuario,
  type ProfessorResumo,
  registrarPresenca,
} from "@/lib/academia-client";

type Estado =
  | { tipo: "carregando" }
  | { tipo: "sem_login" }
  | { tipo: "sem_perfil" }
  | { tipo: "pronto"; perfil: PerfilUsuario };

export default function Academia() {
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [erro, setErro] = useState<string | null>(null);

  const carregarPerfil = useCallback(async () => {
    try {
      const { data: sessao } = await academiaDb.auth.getSession();
      if (!sessao.session) {
        setEstado({ tipo: "sem_login" });
        return;
      }
      const perfil = await meuPerfil();
      setEstado(perfil ? { tipo: "pronto", perfil } : { tipo: "sem_perfil" });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar o perfil.");
      setEstado({ tipo: "sem_login" });
    }
  }, []);

  useEffect(() => {
    carregarPerfil();
    const { data } = academiaDb.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") setEstado({ tipo: "sem_login" });
      if (evento === "SIGNED_IN") carregarPerfil();
    });
    return () => data.subscription.unsubscribe();
  }, [carregarPerfil]);

  if (estado.tipo === "carregando") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (estado.tipo === "sem_login") {
    return <Login erro={erro} aoEntrar={() => setErro(null)} />;
  }

  if (estado.tipo === "sem_perfil") {
    return (
      <Mensagem
        titulo="Sem perfil de academia"
        texto="Esta conta ainda não está ligada a uma academia. Peça à recepção para vincular o seu cadastro."
        aoSair={() => academiaDb.auth.signOut()}
      />
    );
  }

  const { perfil } = estado;
  if (perfil.papel === "recepcao" || perfil.papel === "gestor") {
    return <Recepcao academiaId={perfil.academia_id ?? ""} aoSair={() => academiaDb.auth.signOut()} />;
  }
  if (perfil.papel === "professor") {
    return <Professor professorId={perfil.id} aoSair={() => academiaDb.auth.signOut()} />;
  }
  return (
    <Mensagem
      titulo="Área do aluno"
      texto="Os treinos da sua ficha aparecem no app de treino. Esta tela é só para a recepção e o professor."
      aoSair={() => academiaDb.auth.signOut()}
    />
  );
}

function Login({ erro, aoEntrar }: { erro: string | null; aoEntrar: () => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mensagem, setMensagem] = useState<string | null>(erro);
  const [ocupado, setOcupado] = useState(false);

  async function entrar() {
    setOcupado(true);
    setMensagem(null);
    aoEntrar();
    const { error } = await academiaDb.auth.signInWithPassword({ email: email.trim(), password: senha });
    setOcupado(false);
    if (error) setMensagem("Não foi possível entrar. Confira o e-mail e a senha.");
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>Entrar na academia</Text>
      <TextInput
        accessibilityLabel="E-mail"
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12 }}
      />
      <TextInput
        accessibilityLabel="Senha"
        placeholder="Senha"
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
        style={{ borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12 }}
      />
      {mensagem ? <Text style={{ color: "#b00020" }}>{mensagem}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={ocupado}
        onPress={entrar}
        style={{ backgroundColor: "#111", borderRadius: 8, padding: 14, alignItems: "center", opacity: ocupado ? 0.6 : 1 }}
      >
        <Text style={{ color: "#fff", fontWeight: "600" }}>{ocupado ? "Entrando..." : "Entrar"}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Recepcao({ academiaId, aoSair }: { academiaId: string; aoSair: () => void }) {
  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [busca, setBusca] = useState("");
  const [recem, setRecem] = useState<Record<string, boolean>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [cadastrando, setCadastrando] = useState(false);
  const [professores, setProfessores] = useState<ProfessorResumo[]>([]);
  const [novoNome, setNovoNome] = useState("");
  const [novoProfessor, setNovoProfessor] = useState<string | null>(null);
  const [salvo, setSalvo] = useState<string | null>(null);

  const recarregar = useCallback(() => {
    listarAlunosRecepcao()
      .then(setAlunos)
      .catch((e) => setErro(e instanceof Error ? e.message : "Erro ao carregar alunos."));
  }, []);

  useEffect(() => {
    recarregar();
    listarProfessores()
      .then(setProfessores)
      .catch(() => setProfessores([]));
  }, [recarregar]);

  async function salvarAluno() {
    setErro(null);
    setSalvo(null);
    if (novoNome.trim().length < 2) {
      setErro("Digite o nome do aluno.");
      return;
    }
    try {
      await cadastrarAluno(novoNome, novoProfessor, academiaId);
      setSalvo(`${novoNome.trim()} cadastrado.`);
      setNovoNome("");
      setNovoProfessor(null);
      setCadastrando(false);
      recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível cadastrar o aluno.");
    }
  }

  async function entrada(alunoId: string) {
    setErro(null);
    try {
      await registrarPresenca(alunoId);
      setRecem((r) => ({ ...r, [alunoId]: true }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível registrar a entrada.");
    }
  }

  const filtrados = alunos.filter((a) => a.nome.toLowerCase().includes(busca.trim().toLowerCase()));

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>Recepção</Text>
        <Pressable accessibilityRole="button" onPress={aoSair}>
          <Text>Sair</Text>
        </Pressable>
      </View>
      <TextInput
        accessibilityLabel="Buscar aluno"
        placeholder="Buscar aluno pelo nome"
        value={busca}
        onChangeText={setBusca}
        style={{ borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12 }}
      />
      {erro ? <Text style={{ color: "#b00020" }}>{erro}</Text> : null}
      {salvo ? <Text style={{ color: "#2e7d32" }}>{salvo}</Text> : null}
      {cadastrando ? (
        <View style={{ gap: 10, borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12 }}>
          <Text style={{ fontWeight: "600" }}>Novo aluno</Text>
          <TextInput
            accessibilityLabel="Nome do aluno"
            placeholder="Nome do aluno"
            value={novoNome}
            onChangeText={setNovoNome}
            style={{ borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12 }}
          />
          <Text style={{ color: "#666" }}>Professor responsável</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {professores.map((pr) => (
              <Pressable
                key={pr.id}
                accessibilityRole="button"
                onPress={() => setNovoProfessor(pr.id)}
                style={{ borderWidth: 1, borderColor: "#111", borderRadius: 8, padding: 8, backgroundColor: novoProfessor === pr.id ? "#111" : "#fff" }}
              >
                <Text style={{ color: novoProfessor === pr.id ? "#fff" : "#111" }}>{pr.nome}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable accessibilityRole="button" onPress={salvarAluno} style={{ backgroundColor: "#111", borderRadius: 8, padding: 12 }}>
              <Text style={{ color: "#fff" }}>Salvar aluno</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setCadastrando(false)} style={{ padding: 12 }}>
              <Text>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setSalvo(null);
            setCadastrando(true);
          }}
          style={{ borderWidth: 1, borderColor: "#111", borderRadius: 8, padding: 12, alignItems: "center" }}
        >
          <Text style={{ fontWeight: "600" }}>+ Cadastrar aluno</Text>
        </Pressable>
      )}
      <FlatList
        data={filtrados}
        keyExtractor={(a) => a.id}
        ListEmptyComponent={<Text>Nenhum aluno encontrado.</Text>}
        renderItem={({ item }) => (
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderColor: "#ddd" }}>
            <View>
              <Text style={{ fontWeight: "600" }}>{item.nome}</Text>
              <Text style={{ color: "#666" }}>{item.situacao === "ativo" ? "Ativo" : "Inativo"}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => entrada(item.id)}
              style={{ backgroundColor: recem[item.id] ? "#2e7d32" : "#111", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 }}
            >
              <Text style={{ color: "#fff" }}>{recem[item.id] ? "Entrou" : "Entrada"}</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

function Professor({ professorId, aoSair }: { professorId: string; aoSair: () => void }) {
  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aberto, setAberto] = useState<AlunoResumo | null>(null);

  useEffect(() => {
    listarMeusAlunos()
      .then(setAlunos)
      .catch((e) => setErro(e instanceof Error ? e.message : "Erro ao carregar alunos."));
  }, []);

  if (aberto) {
    return (
      <FichaEditor
        alunoNome={aberto.nome}
        alunoId={aberto.id}
        professorId={professorId}
        aoVoltar={() => setAberto(null)}
      />
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>Meus alunos</Text>
        <Pressable accessibilityRole="button" onPress={aoSair}>
          <Text>Sair</Text>
        </Pressable>
      </View>
      {erro ? <Text style={{ color: "#b00020" }}>{erro}</Text> : null}
      <FlatList
        data={alunos}
        keyExtractor={(a) => a.id}
        ListEmptyComponent={<Text>Nenhum aluno vinculado a você.</Text>}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => setAberto(item)}
            style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: "#ddd" }}
          >
            <Text style={{ fontWeight: "600" }}>{item.nome}</Text>
            <Text style={{ color: "#666" }}>{item.situacao === "ativo" ? "Ativo" : "Inativo"} · tocar para montar a ficha</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

function Mensagem({ titulo, texto, aoSair }: { titulo: string; texto: string; aoSair: () => void }) {
  return (
    <View style={{ flex: 1, padding: 24, gap: 12, justifyContent: "center" }}>
      <Text style={{ fontSize: 20, fontWeight: "700" }}>{titulo}</Text>
      <Text>{texto}</Text>
      <Pressable accessibilityRole="button" onPress={aoSair}>
        <Text>Sair</Text>
      </Pressable>
    </View>
  );
}
