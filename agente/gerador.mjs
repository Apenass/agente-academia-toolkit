// Gerador de rascunho de ficha de treino (protótipo).
// Não salva nada no banco: devolve um rascunho para o professor revisar.

const EQUIPAMENTOS = ["barra", "halter", "maquina"];

export function montarPedido(aluno) {
  const system = [
    "Você monta rascunhos de fichas de musculação para um professor de academia revisar.",
    "Responda SOMENTE com JSON válido, sem texto fora do JSON, no formato:",
    '{"nome": string, "dias": [{"dia_semana": 0-6 (0=segunda ... 6=domingo), "nome": string,',
    '  "exercicios": [{"nome": string, "equipamento": "barra"|"halter"|"maquina",',
    '    "series": 1-10, "repeticoes": 1-60, "carga_kg": número >= 0, "descanso_segundos": 0-600}]}]}',
    "Use apenas os equipamentos listados pela academia. Se houver restrição informada pelo professor, respeite-a.",
    "A ficha é um rascunho: o professor vai revisar antes de liberar para o aluno.",
  ].join("\n");

  const user = JSON.stringify({
    objetivo: aluno.objetivo,
    nivel: aluno.nivel,
    dias_disponiveis: aluno.dias_disponiveis,
    equipamentos_academia: aluno.equipamentos,
    observacoes_do_professor: aluno.observacoes ?? "",
  });

  return { system, user };
}

/** Valida o JSON devolvido pelo modelo com as mesmas faixas do editor de ficha. */
export function validarFicha(obj) {
  const erros = [];
  if (!obj || typeof obj !== "object") return ["resposta não é um objeto"];
  if (typeof obj.nome !== "string" || !obj.nome.trim()) erros.push("nome da ficha vazio");
  if (!Array.isArray(obj.dias) || obj.dias.length === 0) erros.push("sem dias de treino");

  const vistos = new Set();
  (Array.isArray(obj.dias) ? obj.dias : []).forEach((d, i) => {
    const rot = `dia ${i + 1}`;
    if (!d || typeof d !== "object") { erros.push(`${rot}: não é um objeto`); return; }
    if (!Number.isInteger(d.dia_semana) || d.dia_semana < 0 || d.dia_semana > 6) erros.push(`${rot}: dia_semana inválido`);
    else if (vistos.has(d.dia_semana)) erros.push(`${rot}: dia_semana repetido`);
    else vistos.add(d.dia_semana);
    if (typeof d.nome !== "string" || d.nome.trim().length < 2) erros.push(`${rot}: nome vazio ou curto`);
    if (!Array.isArray(d.exercicios) || d.exercicios.length === 0) { erros.push(`${rot}: sem exercícios`); return; }
    d.exercicios.forEach((e, j) => {
      const r = `${rot}, exercício ${j + 1}`;
      if (!e || typeof e !== "object") { erros.push(`${r}: não é um objeto`); return; }
      if (typeof e.nome !== "string" || e.nome.trim().length < 2) erros.push(`${r}: nome vazio ou curto`);
      if (!EQUIPAMENTOS.includes(e.equipamento)) erros.push(`${r}: equipamento inválido`);
      if (!Number.isInteger(e.series) || e.series < 1 || e.series > 10) erros.push(`${r}: séries fora de 1-10`);
      if (!Number.isInteger(e.repeticoes) || e.repeticoes < 1 || e.repeticoes > 60) erros.push(`${r}: repetições fora de 1-60`);
      if (typeof e.carga_kg !== "number" || !Number.isFinite(e.carga_kg) || e.carga_kg < 0) erros.push(`${r}: carga inválida`);
      if (!Number.isInteger(e.descanso_segundos) || e.descanso_segundos < 0 || e.descanso_segundos > 600) erros.push(`${r}: descanso fora de 0-600`);
    });
  });
  return erros;
}

/** Extrai o JSON mesmo que o modelo tenha colocado texto ou cercas de código em volta. */
export function extrairJson(texto) {
  const ini = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (ini < 0 || fim < ini) throw new Error("resposta sem JSON");
  return JSON.parse(texto.slice(ini, fim + 1));
}

/**
 * Gera o rascunho. `chamarModelo(system, user)` deve devolver o texto da resposta.
 * Retorna { status: "rascunho", ficha } ou { status: "recusado", erros }.
 * Nunca salva: quem salva é o professor, pelo editor de ficha.
 */
export async function gerarRascunho(aluno, chamarModelo) {
  const { system, user } = montarPedido(aluno);
  const texto = await chamarModelo(system, user);
  let obj;
  try {
    obj = extrairJson(texto);
  } catch (e) {
    return { status: "recusado", erros: [`não consegui ler a resposta: ${e.message}`] };
  }
  const erros = validarFicha(obj);
  if (erros.length) return { status: "recusado", erros };
  return { status: "rascunho", ficha: obj };
}

/** Chamada real à API da Anthropic. A chave vem do ambiente (ANTHROPIC_API_KEY), nunca do código. */
export async function chamarAnthropic(system, user, modelo = "claude-sonnet-5-6") {
  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) throw new Error("defina ANTHROPIC_API_KEY no ambiente");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: modelo, max_tokens: 4000, system, messages: [{ role: "user", content: user }] }),
  });
  if (!res.ok) throw new Error(`API respondeu ${res.status}`);
  const corpo = await res.json();
  return corpo.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}
