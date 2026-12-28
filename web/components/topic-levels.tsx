"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { MANUAL_STUDY_LEVELS, STUDY_LEVEL_LABELS, STUDY_LEVEL_RULES, type AutomaticLevel, type ManualStudyLevel } from "@/lib/domain";
import { formatNumber, formatPercent } from "@/lib/format";

type Levels = Record<string, ManualStudyLevel | null>;

type TopicLevelsProps = {
  automaticLevels: Record<string, AutomaticLevel>;
  disciplineId: number;
  /** Levels set by hand. The other topics follow the automatic one. */
  initialLevels: Levels;
  topics: readonly (readonly [topic: string, subtopics: readonly string[]])[];
};

type Status = { message: string; failed?: boolean };

function questionsLabel(count: number): string {
  return count === 1 ? "1 questão" : `${formatNumber(count)} questões`;
}

function progressLabel({ accuracy, attempted, level, next }: AutomaticLevel, manual: boolean): string {
  const done = accuracy === null
    ? level === "nao_estudada" ? "Nenhuma questão registrada" : "Estudada, sem questões registradas"
    : `${questionsLabel(attempted)} · ${formatPercent(accuracy)} de acerto`;
  if (!next || manual) return done;
  const missing = [
    next.missingQuestions > 0 ? `mais ${questionsLabel(next.missingQuestions)}` : null,
    next.accuracy !== null ? `acerto de ${formatPercent(next.accuracy)} ou mais` : null,
  ].filter(Boolean).join(" e ");
  return `${done} · para ${STUDY_LEVEL_LABELS[next.level]}: ${missing}`;
}

export function TopicLevels({ automaticLevels, disciplineId, initialLevels, topics }: TopicLevelsProps) {
  const router = useRouter();
  const [levels, setLevels] = useState<Levels>(initialLevels);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const savedLevels = useRef(initialLevels);
  // One request at a time, so that the last choice is also the last one written.
  const queue = useRef(Promise.resolve());

  function showStatus(topic: string, status: Status) {
    setStatuses((current) => ({ ...current, [topic]: status }));
  }

  async function save(topic: string, level: ManualStudyLevel | null) {
    let message = "Não foi possível conectar ao servidor.";
    try {
      const response = await fetch(`/api/disciplines/${disciplineId}/topic-levels`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic, level }) });
      if (response.ok) {
        savedLevels.current = { ...savedLevels.current, [topic]: level };
        showStatus(topic, { message: "Nível salvo." });
        // Without this, the browser's back button brings the page with the previous levels.
        router.refresh();
        return;
      }
      message = "Não foi possível salvar o nível.";
      const payload = await response.json() as { error?: { message?: string } };
      message = payload.error?.message ?? message;
    } catch {
      // No connection, or an answer that is not JSON: `message` already says which.
    }
    const saved = savedLevels.current[topic] ?? null;
    setLevels((current) => current[topic] === level ? { ...current, [topic]: saved } : current);
    showStatus(topic, { message, failed: true });
  }

  function change(topic: string, level: ManualStudyLevel | null) {
    setLevels((current) => ({ ...current, [topic]: level }));
    showStatus(topic, { message: "Salvando..." });
    queue.current = queue.current.then(() => save(topic, level));
  }

  const studied = topics.filter(([topic]) => levels[topic] || automaticLevels[topic].level !== "nao_estudada").length;

  return (
    <section aria-labelledby="topic-levels-title" className="card border-0 shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-2">
          <h2 className="h5 mb-0" id="topic-levels-title">Matérias do edital</h2>
          <span className="small text-secondary">Estudadas: {studied} de {topics.length}</span>
        </div>
        <details className="small text-secondary">
          <summary>Como o nível automático é calculado</summary>
          <p className="mt-2 mb-1">Vale o nível mais alto em que a matéria cumpre os dois mínimos, contando todas as questões deste edital:</p>
          <ul className="mb-1">
            <li>{STUDY_LEVEL_LABELS.basico}: qualquer questão ou estudo registrado</li>
            {STUDY_LEVEL_RULES.map((rule) => <li key={rule.level}>{STUDY_LEVEL_LABELS[rule.level]}: {questionsLabel(rule.questions)} e {formatPercent(rule.accuracy)} de acerto</li>)}
          </ul>
          <p className="mb-0">Chutes certos não contam como acerto, e questões registradas sem matéria ficam de fora.</p>
        </details>
        <ul className="list-group list-group-flush">
          {topics.map(([topic, subtopics], index) => (
            <li className="list-group-item px-0 py-3" key={topic}>
              <div className="row g-2 align-items-start">
                <div className="col-12 col-lg">
                  <label className="fw-semibold" htmlFor={`topic-level-${index}`}>{topic}</label>
                  <div className="small text-secondary">{progressLabel(automaticLevels[topic], Boolean(levels[topic]))}</div>
                  {subtopics.length > 0 ? (
                    <details className="small text-secondary mt-1">
                      <summary>{subtopics.length === 1 ? "1 subtópico" : `${subtopics.length} subtópicos`}</summary>
                      <ul className="mt-1 mb-0">{subtopics.map((subtopic) => <li key={subtopic}>{subtopic}</li>)}</ul>
                    </details>
                  ) : null}
                </div>
                <div className="col-12 col-lg-5 col-xl-4">
                  <select className="form-select" id={`topic-level-${index}`} onChange={(event) => change(topic, event.target.value ? event.target.value as ManualStudyLevel : null)} value={levels[topic] ?? ""}>
                    <option value="">Automático: {STUDY_LEVEL_LABELS[automaticLevels[topic].level]}</option>
                    {MANUAL_STUDY_LEVELS.map((level) => <option key={level} value={level}>{STUDY_LEVEL_LABELS[level]}</option>)}
                  </select>
                  <div aria-live="polite" className={`small ${statuses[topic]?.failed ? "text-danger" : "text-secondary"}`}>{statuses[topic]?.message}</div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
