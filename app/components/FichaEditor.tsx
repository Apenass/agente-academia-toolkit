// Editor de ficha do professor: monta o treino de um aluno, dia por dia, e salva como nova ficha ativa.

import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { type DiaNovo, type EquipamentoFicha, type ExercicioNovo, salvarFicha } from "@/lib/academia-client";

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const EQUIPAMENTOS: { valor: EquipamentoFicha; rotulo: string }[] = [
  { valor: "barra", rotulo: "Barra" },
  { valor: "halter", rotulo: "Halter" },
  { valor: "maquina", rotulo: "Máquina" },
];

type ExercicioEditavel = {
  nome: string;
  equipamento: EquipamentoFicha;
  series: string;
  repeticoes: string;
  carga_kg: string;
  descanso_segundos: string;
};

type DiaEditavel = {
  dia_semana: number;
  nome: string;
  exercicios: ExercicioEditavel[];
};

const exercicioVazio = (): ExercicioEditavel => ({
  nome: "",
  equipamento: "maquina",
  series: "3",
  repeticoes: "10",
  carga_kg: "0",
  descanso_segundos: "60",
});

const campo = { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 10 } as const;

export function FichaEditor({ alunoNome, alunoId, professorId, aoVoltar }: {
  alunoNome: string;
  alunoId: string;
  professorId: string;
  aoVoltar: () => void;
}) {
  const [nomeFicha, setNomeFicha] = useState(`Ficha de ${alunoNome.split(" ")[0]}`);
  const [dias, setDias] = useState<DiaEditavel[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState(false);

  const diasUsados = new Set(dias.map((d) => d.dia_semana));

  function adicionarDia(diaSemana: number) {
    if (diasUsados.has(diaSemana)) return;
    setDias((atual) => [...atual, { dia_semana: diaSemana, nome: `Treino ${DIAS[diaSemana]}`, exercicios: [exercicioVazio()] }]);
  }

  function atualizarDia(indice: number, patch: Partial<DiaEditavel>) {
    setDias((atual) => atual.map((d, i) => (i === indice ? { ...d, ...patch } : d)));
  }

  function atualizarExercicio(indiceDia: number, indiceEx: number, patch: Partial<ExercicioEditavel>) {
    setDias((atual) =>
      atual.map((d, i) =>
        i === indiceDia ? { ...d, exercicios: d.exercicios.map((e, j) => (j === indiceEx ? { ...e, ...patch } : e)) } : d,
      ),
    );
  }

  function removerDia(indice: number) {
    setDias((atual) => atual.filter((_, i) => i !== indice));
  }

  function adicionarExercicio(indiceDia: number) {
    setDias((atual) => atual.map((d, i) => (i === indiceDia ? { ...d, exercicios: [...d.exercicios, exercicioVazio()] } : d)));
  }

  function removerExercicio(indiceDia: number, indiceEx: number) {
    setDias((atual) =>
      atual.map((d, i) => (i === indiceDia ? { ...d, exercicios: d.exercicios.filter((_, j) => j !== indiceEx) } : d)),
    );
  }

  /** Converte o que foi digitado em números e confere se está completo antes de salvar. */
  function montarDias(): DiaNovo[] | string {
    if (dias.length === 0) return "Adicione pelo menos um dia de treino.";
    const saida: DiaNovo[] = [];
    for (const d of dias) {
      if (d.nome.trim().length < 2) return "Dê um nome para cada dia de treino.";
      if (d.exercicios.length === 0) return `O ${DIAS[d.dia_semana]} precisa de pelo menos um exercício.`;
      const exercicios: ExercicioNovo[] = [];
      for (const e of d.exercicios) {
        if (e.nome.trim().length < 2) return `Dê um nome a cada exercício de ${DIAS[d.dia_semana]}.`;
        const series = Number(e.series);
        const repeticoes = Number(e.repeticoes);
        const carga = Number(e.carga_kg.replace(",", "."));
        const descanso = Number(e.descanso_segundos);
        if (!Number.isInteger(series) || series < 1 || series > 10) return `Séries de ${e.nome.trim()}: use de 1 a 10.`;
        if (!Number.isInteger(repeticoes) || repeticoes < 1 || repeticoes > 60) return `Repetições de ${e.nome.trim()}: use de 1 a 60.`;
        if (!Number.isFinite(carga) || carga < 0) return `Carga de ${e.nome.trim()} inválida.`;
        if (!Number.isInteger(descanso) || descanso < 0 || descanso > 600) return `Descanso de ${e.nome.trim()}: use de 0 a 600 segundos.`;
        exercicios.push({
          nome: e.nome.trim(),
          equipamento: e.equipamento,
          series,
          repeticoes,
          carga_kg: carga,
          descanso_segundos: descanso,
        });
      }
      saida.push({ dia_semana: d.dia_semana, nome: d.nome.trim(), exercicios });
    }
    return saida;
  }

  async function salvar() {
    setErro(null);
    setFeito(false);
    if (nomeFicha.trim().length < 2) {
      setErro("Dê um nome para a ficha.");
      return;
    }
    const resultado = montarDias();
    if (typeof resultado === "string") {
      setErro(resultado);
      return;
    }
    setSalvando(true);
    try {
      await salvarFicha(alunoId, nomeFicha, resultado);
      setFeito(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a ficha.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>Ficha de {alunoNome}</Text>
        <Pressable accessibilityRole="button" onPress={aoVoltar}>
          <Text>Voltar</Text>
        </Pressable>
      </View>
      <Text style={{ color: "#666" }}>Ao salvar, esta vira a ficha ativa. A anterior continua no histórico.</Text>

      <TextInput accessibilityLabel="Nome da ficha" placeholder="Nome da ficha" value={nomeFicha} onChangeText={setNomeFicha} style={campo} />

      <Text style={{ fontWeight: "600" }}>Dias de treino</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {DIAS.map((nome, i) => (
          <Pressable
            key={nome}
            accessibilityRole="button"
            disabled={diasUsados.has(i)}
            onPress={() => adicionarDia(i)}
            style={{ borderWidth: 1, borderColor: "#111", borderRadius: 8, padding: 8, opacity: diasUsados.has(i) ? 0.4 : 1 }}
          >
            <Text>+ {nome.slice(0, 3)}</Text>
          </Pressable>
        ))}
      </View>

      {dias.map((dia, iDia) => (
        <View key={`${dia.dia_semana}`} style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "700" }}>{DIAS[dia.dia_semana]}</Text>
            <Pressable accessibilityRole="button" onPress={() => removerDia(iDia)}>
              <Text style={{ color: "#b00020" }}>Remover dia</Text>
            </Pressable>
          </View>
          <TextInput
            accessibilityLabel={`Nome do treino de ${DIAS[dia.dia_semana]}`}
            placeholder="Nome do treino (ex.: Treino A)"
            value={dia.nome}
            onChangeText={(nome) => atualizarDia(iDia, { nome })}
            style={campo}
          />

          {dia.exercicios.map((ex, iEx) => (
            <View key={iEx} style={{ borderTopWidth: 1, borderColor: "#eee", paddingTop: 10, gap: 8 }}>
              <TextInput
                accessibilityLabel="Nome do exercício"
                placeholder="Nome do exercício"
                value={ex.nome}
                onChangeText={(nome) => atualizarExercicio(iDia, iEx, { nome })}
                style={campo}
              />
              <View style={{ flexDirection: "row", gap: 8 }}>
                {EQUIPAMENTOS.map((eq) => (
                  <Pressable
                    key={eq.valor}
                    accessibilityRole="button"
                    onPress={() => atualizarExercicio(iDia, iEx, { equipamento: eq.valor })}
                    style={{ borderWidth: 1, borderColor: "#111", borderRadius: 8, padding: 8, backgroundColor: ex.equipamento === eq.valor ? "#111" : "#fff" }}
                  >
                    <Text style={{ color: ex.equipamento === eq.valor ? "#fff" : "#111" }}>{eq.rotulo}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput accessibilityLabel="Séries" placeholder="Séries" keyboardType="number-pad" value={ex.series} onChangeText={(series) => atualizarExercicio(iDia, iEx, { series })} style={[campo, { flex: 1 }]} />
                <TextInput accessibilityLabel="Repetições" placeholder="Reps" keyboardType="number-pad" value={ex.repeticoes} onChangeText={(repeticoes) => atualizarExercicio(iDia, iEx, { repeticoes })} style={[campo, { flex: 1 }]} />
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput accessibilityLabel="Carga em kg" placeholder="Carga (kg)" keyboardType="decimal-pad" value={ex.carga_kg} onChangeText={(carga_kg) => atualizarExercicio(iDia, iEx, { carga_kg })} style={[campo, { flex: 1 }]} />
                <TextInput accessibilityLabel="Descanso em segundos" placeholder="Descanso (s)" keyboardType="number-pad" value={ex.descanso_segundos} onChangeText={(descanso_segundos) => atualizarExercicio(iDia, iEx, { descanso_segundos })} style={[campo, { flex: 1 }]} />
              </View>
              <Pressable accessibilityRole="button" onPress={() => removerExercicio(iDia, iEx)}>
                <Text style={{ color: "#b00020" }}>Remover exercício</Text>
              </Pressable>
            </View>
          ))}

          <Pressable accessibilityRole="button" onPress={() => adicionarExercicio(iDia)} style={{ alignItems: "center", padding: 8 }}>
            <Text>+ Exercício</Text>
          </Pressable>
        </View>
      ))}

      {erro ? <Text style={{ color: "#b00020" }}>{erro}</Text> : null}
      {feito ? <Text style={{ color: "#2e7d32" }}>Ficha salva. Ela já é a ficha ativa do aluno.</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={salvando}
        onPress={salvar}
        style={{ backgroundColor: "#111", borderRadius: 8, padding: 14, alignItems: "center", opacity: salvando ? 0.6 : 1 }}
      >
        <Text style={{ color: "#fff", fontWeight: "600" }}>{salvando ? "Salvando..." : "Salvar ficha"}</Text>
      </Pressable>
    </ScrollView>
  );
}
