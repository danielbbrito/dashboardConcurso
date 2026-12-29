import type { Client } from "@libsql/client";

import { topicsForDiscipline } from "@/lib/catalog";

/**
 * Names used by the 2026 catalog until 2026-12-29, when it took the wording of the edital. Each one
 * points to the position of the same topic in `TOPIC_CATALOG`. Topics that kept their name are absent.
 */
const OLD_TOPICS: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  12: {
    "Compreensão e interpretação de textos": 0,
  },
  13: {
    "Lógica proposicional, quantificadores e predicados": 0,
    "Conjuntos e diagramas": 1,
    "Números, porcentagem e juros": 2,
    "Proporcionalidade": 3,
    "Medidas": 4,
    "Estrutura lógica de relações": 5,
    "Compreensão da lógica de uma situação": 6,
    "Gráficos e tabelas": 7,
    "Problemas aritméticos, geométricos e matriciais": 8,
    "Contagem e noções de probabilidade": 9,
  },
  14: {
    "Princípios éticos da Administração Pública": 0,
    "Responsabilidade e regime funcional do servidor": 1,
    "Improbidade administrativa": 2,
    "Responsabilização de pessoas jurídicas": 3,
  },
  15: {
    "Conceitos e tipos de dados": 0,
    "Metadados, catálogo e linhagem": 2,
    "Modelagem conceitual, lógica e física": 4,
  },
  16: {
    "Algoritmos e estruturas de dados": 0,
    "Python aplicado a dados": 1,
    "R aplicado a dados": 2,
    "Git": 3,
    "Testes, reprodutibilidade, CI/CD e contêineres": 4,
  },
  17: {
    "ETL, ELT e pipelines": 0,
    "Integração, APIs e mensageria": 1,
    "Big Data e processamento distribuído": 2,
    "Observabilidade e DataOps": 3,
  },
  18: {
    "Estatística descritiva": 0,
    "Probabilidade e variáveis aleatórias": 1,
    "Amostragem, estimação e testes de hipóteses": 2,
    "Econometria aplicada e regressão": 3,
    "Experimentos, testes A/B e reamostragem": 7,
    "Teoria de valores extremos": 8,
  },
  19: {
    "Análise exploratória e tratamento de dados": 0,
    "Hipóteses analíticas, indicadores e KPIs": 1,
    "Princípios de visualização": 2,
    "Storytelling e comunicação de resultados": 4,
  },
  20: {
    "Tipos de aprendizado e problemas": 0,
    "Preparação de dados e atributos": 1,
    "Treinamento, validação e regularização": 3,
    "Métricas": 4,
    "Interpretabilidade, robustez e vieses": 5,
    "Ciclo de vida e MLOps": 6,
    "Redes neurais e aprendizado profundo": 7,
    "PLN e Transformers": 8,
    "LLMs, embeddings e busca semântica": 9,
    "RAG": 10,
    "Engenharia de prompts e agentes": 11,
    "IA multimodal e avaliação": 12,
    "Alucinações, guardrails e riscos": 13,
  },
  21: {
    "Limpeza, reconciliação e controles": 1,
    "Governança, papéis e DAMA-DMBOK": 2,
    "Metadados e dados mestres": 3,
    "Governança e risco de modelos": 4,
    "LGPD": 5,
    "Privacidade desde a concepção e anonimização": 6,
    "Segurança da informação e criptografia": 7,
    "Identidades, acessos, Zero Trust e ISO 27001/27002": 8,
  },
  22: {
    "Estruturação de problemas": 0,
    "Cenários, multicritério e pesquisa operacional": 1,
    "Avaliação de impacto e priorização": 2,
    "Princípios da administração pública e governo digital": 3,
    "Políticas públicas e indicadores": 4,
    "Dados e IA em supervisão e regulação": 5,
    "Gestão de projetos, processos e planejamento estratégico": 6,
  },
};

const OLD_SUBTOPICS: readonly (readonly [disciplineId: number, oldName: string, newName: string])[] = [
  [14, "Lei nº 8.112/1990 e suas alterações", "Lei nº 8.112/1990 e suas alterações (Institui o Regime Jurídico dos Servidores Públicos Civis da União, das autarquias, inclusive as em regime especial, e das fundações públicas federais)"],
];

export type TopicRename = { disciplineId: number; from: string; to: string };

export const TOPIC_RENAMES: readonly TopicRename[] = Object.entries(OLD_TOPICS).flatMap(([id, names]) =>
  Object.entries(names).map(([from, position]) => {
    const to = topicsForDiscipline(Number(id))[position]?.[0];
    if (!to) throw new Error(`Discipline ${id} has no topic at position ${position}.`);
    return { disciplineId: Number(id), from, to };
  }));

export const SUBTOPIC_RENAMES: readonly TopicRename[] = OLD_SUBTOPICS.map(([disciplineId, from, to]) => ({ disciplineId, from, to }));

const TARGETS = [
  { table: "registros", column: "materia", renames: TOPIC_RENAMES },
  { table: "registros", column: "submateria", renames: SUBTOPIC_RENAMES },
  { table: "materias", column: "materia", renames: TOPIC_RENAMES },
  { table: "materias", column: "submateria", renames: SUBTOPIC_RENAMES },
  { table: "niveis_materias", column: "materia", renames: TOPIC_RENAMES },
] as const;

export type EditalNamesReport = {
  applied: boolean;
  /** Rows with an old name, by table and column, before and after this run. */
  rows: { target: string; before: number; after: number }[];
};

async function countOldNames(client: Client): Promise<number[]> {
  const results = await client.batch(TARGETS.map(({ table, column, renames }) => ({
    sql: `SELECT count(*) AS total FROM ${table} WHERE (disciplina_id, ${column}) IN (VALUES ${renames.map(() => "(?, ?)").join(", ")})`,
    args: renames.flatMap(({ disciplineId, from }) => [disciplineId, from]),
  })), "read");
  return results.map((result) => Number(result.rows[0]?.total));
}

/**
 * Gives the wording of the edital to the topics already recorded in the 2026 disciplines. Only the
 * names change. Safe to repeat. A level set by hand under the new name wins: the old row is then
 * left as it is, and no screen reads it.
 */
export async function migrateEditalNames(client: Client, options: { apply: boolean }): Promise<EditalNamesReport> {
  const before = await countOldNames(client);
  if (options.apply) {
    await client.batch(TARGETS.flatMap(({ table, column, renames }) => renames.map(({ disciplineId, from, to }) => ({
      sql: `UPDATE OR IGNORE ${table} SET ${column} = ? WHERE disciplina_id = ? AND ${column} = ?`,
      args: [to, disciplineId, from],
    }))), "write");
  }
  const after = options.apply ? await countOldNames(client) : before;
  return {
    applied: options.apply,
    rows: TARGETS.map(({ table, column }, index) => ({ target: `${table}.${column}`, before: before[index] ?? 0, after: after[index] ?? 0 })),
  };
}
