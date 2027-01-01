import assert from "node:assert/strict";
import { gerarRascunho, validarFicha, montarPedido } from "./gerador.mjs";

const aluno = {
  objetivo: "hipertrofia",
  nivel: "iniciante",
  dias_disponiveis: [0, 2, 4],
  equipamentos: ["barra", "halter", "maquina"],
  observacoes: "evitar sobrecarga nos joelhos",
};

const fichaValida = {
  nome: "Ficha de teste",
  dias: [
    {
      dia_semana: 0,
      nome: "Treino A",
      exercicios: [
        { nome: "Supino reto", equipamento: "barra", series: 3, repeticoes: 10, carga_kg: 30, descanso_segundos: 90 },
        { nome: "Leg press", equipamento: "maquina", series: 3, repeticoes: 12, carga_kg: 60, descanso_segundos: 90 },
      ],
    },
  ],
};

// 1. Ficha válida vira rascunho, sem salvar nada.
{
  const r = await gerarRascunho(aluno, async () => JSON.stringify(fichaValida));
  assert.equal(r.status, "rascunho");
  assert.equal(r.ficha.dias[0].exercicios.length, 2);
  console.log("ok: ficha válida vira rascunho");
}

// 2. Resposta com texto em volta e cerca de código ainda é aceita.
{
  const texto = "Aqui está:\n```json\n" + JSON.stringify(fichaValida) + "\n```";
  const r = await gerarRascunho(aluno, async () => texto);
  assert.equal(r.status, "rascunho");
  console.log("ok: JSON com texto em volta é extraído");
}

// 3. Valores fora da faixa são recusados, com o motivo.
{
  const ruim = structuredClone(fichaValida);
  ruim.dias[0].exercicios[0].series = 15;
  ruim.dias[0].exercicios[1].equipamento = "esteira";
  const r = await gerarRascunho(aluno, async () => JSON.stringify(ruim));
  assert.equal(r.status, "recusado");
  assert.ok(r.erros.some((e) => e.includes("séries")));
  assert.ok(r.erros.some((e) => e.includes("equipamento")));
  console.log("ok: valores fora da faixa são recusados:", r.erros.join(" | "));
}

// 4. Resposta que não é JSON é recusada sem estourar erro.
{
  const r = await gerarRascunho(aluno, async () => "não consigo ajudar com isso");
  assert.equal(r.status, "recusado");
  console.log("ok: resposta sem JSON é recusada");
}

// 5. Ficha sem dias é recusada.
{
  assert.ok(validarFicha({ nome: "x", dias: [] }).length > 0);
  console.log("ok: ficha sem dias é recusada");
}

// 6. O pedido enviado ao modelo leva só os dados de treino, não o nome do aluno.
{
  const { user } = montarPedido(aluno);
  assert.ok(!user.includes("nome"), "o pedido não deve conter dados identificáveis");
  console.log("ok: pedido não leva identificação do aluno");
}


// 7. Itens nulos, dia repetido e carga NaN são recusados (antes passavam ou estouravam erro).
{
  const r1 = validarFicha({ nome: "x", dias: [null] });
  assert.ok(r1.some((e) => e.includes("não é um objeto")));
  const dup = structuredClone(fichaValida);
  dup.dias.push(structuredClone(fichaValida.dias[0]));
  assert.ok(validarFicha(dup).some((e) => e.includes("repetido")));
  const nan = structuredClone(fichaValida);
  nan.dias[0].exercicios[0].carga_kg = NaN;
  assert.ok(validarFicha(nan).some((e) => e.includes("carga")));
  console.log("ok: itens nulos, dia repetido e carga NaN são recusados");
}

console.log("\nTodos os testes passaram.");
