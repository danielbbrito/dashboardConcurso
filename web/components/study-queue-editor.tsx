"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";

import { FeedbackAlert } from "@/components/query-states";
import type { QueuePositionView } from "@/lib/queue-service";

type Action = "order" | "hours" | "completed";

const ERRORS: Record<Action, string> = {
  order: "Não foi possível salvar a ordem.",
  hours: "Não foi possível salvar as horas.",
  completed: "Não foi possível concluir a posição.",
};

function positionName({ rows }: QueuePositionView): string {
  return rows.map(({ name }) => name).join(" + ");
}

export function StudyQueueEditor({ initialPositions }: { initialPositions: QueuePositionView[] }) {
  const router = useRouter();
  const [positions, setPositions] = useState(initialPositions);
  const [pending, setPending] = useState<Action | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const completeButton = useRef<HTMLButtonElement>(null);
  const followCurrent = useRef(false);
  const currentId = positions.find(({ current }) => current)?.id;

  // The button moves to the next position, so keyboard focus goes with it.
  useEffect(() => {
    if (!followCurrent.current) return;
    followCurrent.current = false;
    completeButton.current?.focus();
  }, [currentId]);

  function move(index: number, direction: -1 | 1) {
    const next = [...positions];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    setPositions(next);
  }

  function changeHours(rowId: number, hours: number) {
    setPositions((items) => items.map((item) => ({ ...item, rows: item.rows.map((row) => row.id === rowId ? { ...row, hours } : row) })));
  }

  /** Returns the saved queue. What is on the screen stays, because it may have other changes not saved yet. */
  async function save(action: Action, value: unknown): Promise<QueuePositionView[] | null> {
    setPending(action); setMessage(null); setError(null);
    try {
      const response = await fetch("/api/study-queue", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [action]: value }) });
      const payload = await response.json() as { data?: QueuePositionView[]; error?: { message?: string } };
      if (!response.ok || !payload.data) { setError(payload.error?.message ?? ERRORS[action]); return null; }
      // Without this, the browser's back button brings the page with the previous queue.
      router.refresh();
      return payload.data;
    } catch {
      setError(ERRORS[action]);
      return null;
    } finally {
      setPending(null);
    }
  }

  async function saveOrder() {
    if (await save("order", positions.map(({ id }) => id))) setMessage("Ordem salva.");
  }

  async function saveHours() {
    if (await save("hours", Object.fromEntries(positions.flatMap(({ rows }) => rows.map(({ id, hours }) => [id, hours]))))) setMessage("Horas salvas.");
  }

  async function complete(completed: QueuePositionView) {
    const saved = await save("completed", completed.id);
    const next = saved?.find(({ current }) => current);
    if (!next) return;
    followCurrent.current = true;
    setPositions((items) => items.map((item) => ({ ...item, current: item.id === next.id })));
    setMessage(`${positionName(completed)}: posição concluída. Agora é a vez de ${positionName(next)}.`);
  }

  const schedule = positions.reduce<{ id: number; name: string; start: number; end: number }[]>((rows, item) => {
    const start = rows.at(-1)?.end ?? 0;
    return [...rows, { id: item.id, name: positionName(item), start, end: start + item.rows.reduce((sum, { hours }) => sum + hours, 0) }];
  }, []);

  return (
    <section aria-labelledby="cycle-editor-title">
      <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-3">
        <div>
          <h2 className="h5" id="cycle-editor-title">Ordem do ciclo</h2>
          <p className="small text-secondary mb-0">Use os botões para reordenar também com teclado.</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-primary" disabled={pending !== null} onClick={() => void saveOrder()} type="button">{pending === "order" ? "Salvando..." : "Salvar ordem"}</button>
          <button className="btn btn-primary" disabled={pending !== null} onClick={() => void saveHours()} type="button">{pending === "hours" ? "Salvando..." : "Salvar horas"}</button>
        </div>
      </div>
      {message ? <FeedbackAlert>{message}</FeedbackAlert> : null}
      {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}
      <ol className="list-group list-group-numbered mb-4">
        {positions.map((item, index) => {
          const label = `${positionName(item)}, posição ${index + 1}`;
          return (
            <li aria-current={item.current ? "step" : undefined} className={`list-group-item d-flex flex-column flex-lg-row gap-3 ${item.rows.length === 1 ? "align-items-lg-center" : ""} ${item.current ? "list-group-item-primary" : ""}`} key={item.id}>
              <div className="flex-grow-1 d-flex flex-column gap-3">
                {item.rows.map((row, rowIndex) => (
                  <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-3" key={row.id}>
                    <div className="flex-grow-1">
                      <strong>{row.name}</strong>
                      <span className={`d-block small ${item.current ? "" : "text-secondary"}`}>{row.detail}</span>
                    </div>
                    {rowIndex === 0 ? (
                      <Fragment>
                        {item.current ? <button className="btn btn-sm btn-primary" disabled={pending !== null} onClick={() => void complete(item)} ref={completeButton} type="button">{pending === "completed" ? "Salvando..." : "Concluir"}</button> : null}
                        <div className="btn-group" role="group">
                          <button aria-label={`Mover ${label}, para cima`} className="btn btn-sm btn-outline-secondary" disabled={index === 0} onClick={() => move(index, -1)} type="button">↑</button>
                          <button aria-label={`Mover ${label}, para baixo`} className="btn btn-sm btn-outline-secondary" disabled={index === positions.length - 1} onClick={() => move(index, 1)} type="button">↓</button>
                        </div>
                      </Fragment>
                    ) : null}
                    <label className="d-flex align-items-center gap-2">Horas<input aria-label={`Horas de ${row.name}, posição ${index + 1}`} className="form-control" max="60" min="0.01" onChange={(event) => changeHours(row.id, Number(event.target.value))} step="0.5" type="number" value={row.hours} /></label>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="fw-semibold">Total do ciclo: {(schedule.at(-1)?.end ?? 0).toFixed(2).replace(".", ",")} h</p>
      <div className="table-responsive">
        <table className="table table-sm">
          <thead><tr><th scope="col">Sequência</th><th scope="col">Disciplina</th><th scope="col">Início acumulado</th><th scope="col">Fim acumulado</th></tr></thead>
          <tbody>{schedule.map((row, index) => <tr key={row.id}><td>#{index + 1}</td><td>{row.name}</td><td>{row.start.toFixed(1)} h</td><td>{row.end.toFixed(1)} h</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}
