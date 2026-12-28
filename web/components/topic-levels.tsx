"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { DEFAULT_STUDY_LEVEL, STUDY_LEVEL_LABELS, STUDY_LEVELS, type StudyLevel } from "@/lib/domain";

type TopicLevelsProps = {
  disciplineId: number;
  initialLevels: Record<string, StudyLevel>;
  topics: readonly (readonly [topic: string, subtopics: readonly string[]])[];
};

type Status = { message: string; failed?: boolean };

export function TopicLevels({ disciplineId, initialLevels, topics }: TopicLevelsProps) {
  const router = useRouter();
  const [levels, setLevels] = useState(initialLevels);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const savedLevels = useRef(initialLevels);
  // One request at a time, so that the last choice is also the last one written.
  const queue = useRef(Promise.resolve());

  function showStatus(topic: string, status: Status) {
    setStatuses((current) => ({ ...current, [topic]: status }));
  }

  async function save(topic: string, level: StudyLevel) {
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
    const saved = savedLevels.current[topic] ?? DEFAULT_STUDY_LEVEL;
    setLevels((current) => current[topic] === level ? { ...current, [topic]: saved } : current);
    showStatus(topic, { message, failed: true });
  }

  function change(topic: string, level: StudyLevel) {
    setLevels((current) => ({ ...current, [topic]: level }));
    showStatus(topic, { message: "Salvando..." });
    queue.current = queue.current.then(() => save(topic, level));
  }

  const studied = topics.filter(([topic]) => (levels[topic] ?? DEFAULT_STUDY_LEVEL) !== DEFAULT_STUDY_LEVEL).length;

  return (
    <section aria-labelledby="topic-levels-title" className="card border-0 shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-2">
          <h2 className="h5 mb-0" id="topic-levels-title">Matérias do edital</h2>
          <span className="small text-secondary">Estudadas: {studied} de {topics.length}</span>
        </div>
        <ul className="list-group list-group-flush">
          {topics.map(([topic, subtopics], index) => (
            <li className="list-group-item px-0 py-3" key={topic}>
              <div className="row g-2 align-items-start">
                <div className="col-12 col-md">
                  <label className="fw-semibold" htmlFor={`topic-level-${index}`}>{topic}</label>
                  {subtopics.length > 0 ? (
                    <details className="small text-secondary mt-1">
                      <summary>{subtopics.length === 1 ? "1 subtópico" : `${subtopics.length} subtópicos`}</summary>
                      <ul className="mt-1 mb-0">{subtopics.map((subtopic) => <li key={subtopic}>{subtopic}</li>)}</ul>
                    </details>
                  ) : null}
                </div>
                <div className="col-12 col-md-4 col-xl-3">
                  <select className="form-select" id={`topic-level-${index}`} onChange={(event) => change(topic, event.target.value as StudyLevel)} value={levels[topic] ?? DEFAULT_STUDY_LEVEL}>
                    {STUDY_LEVELS.map((level) => <option key={level} value={level}>{STUDY_LEVEL_LABELS[level]}</option>)}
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
