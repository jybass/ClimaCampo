import { useEffect, useState, useMemo } from "react";
import {
  day,
  local,
  names,
  units,
  num,
  prior,
  summary,
  unique,
  type Row,
} from "./data";
const pretty = (s: string) => s.split("-").reverse().join("/");
const add = (s: string, n: number) =>
  new Date(Date.parse(s) + day * n).toISOString().slice(0, 10);
function split(start: string, end: string, compare: boolean, first: string) {
  const out = [];
  if (compare) {
    for (let i = 0; i <= 5; i++) {
      const a = prior(start, i),
        b = prior(end, i);
      if (a >= first) out.push({ a, b, label: a.slice(0, 4) });
    }
    return out.reverse();
  }
  const monthly = Date.parse(end) - Date.parse(start) > day * 60;
  for (let a = start; a <= end;) {
    const next = monthly
      ? new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 1))
          .toISOString()
          .slice(0, 10)
      : add(a, 1);
    const b = next > end ? end : add(next, -1);
    out.push({
      a,
      b,
      label: monthly
        ? a.slice(5, 7) + "/" + a.slice(2, 4)
        : pretty(a).slice(0, 5),
    });
    a = next;
  }
  return out;
}
export default function History({ meta, live }: { meta: any; live: Row[] }) {
  const today = local(),
    first = prior(today, 5);
  const [start, setStart] = useState(add(today, -60)),
    [end, setEnd] = useState(today),
    [i, metric] = useState(0),
    [compare, toggle] = useState(false);
  const [rows, store] = useState<Row[] | null>(null),
    [error, fail] = useState(false),
    [selected, pick] = useState(0);
  const ok = start >= first && end <= today && start <= end;
  const periods = useMemo(
    () => (ok ? split(start, end, compare, first) : []),
    [start, end, compare, first, ok],
  );
  useEffect(() => {
    let active = true;
    store(null);
    fail(false);
    pick(0);
    if (!meta || !periods.length) return;
    async function load() {
      const groups: Row[][] = [];
      const files = meta.manifest.filter(({ key }: { key: string }) =>
        periods.some(
          (p) => p.a.slice(0, 7) <= key && add(p.b, 1).slice(0, 7) >= key,
        ),
      );
      const paths = files.map(
        ({ key }: { key: string }) => "/dados/" + key + ".json",
      );
      for (
        let d = Date.parse(local(meta.last.at(-1).t).slice(0, 7) + "-01");
        d <= Date.now();
      ) {
        const key = new Date(d).toISOString().slice(0, 7);
        if (
          periods.some(
            (p) => p.a.slice(0, 7) <= key && add(p.b, 1).slice(0, 7) >= key,
          )
        )
          paths.push("/api/month?m=" + key);
        const date = new Date(d);
        date.setUTCMonth(date.getUTCMonth() + 1);
        d = date.getTime();
      }
      for (let n = 0; n < paths.length && active; n += 6) {
        groups.push(
          ...(await Promise.all(
            paths.slice(n, n + 6).map(async (path: string) => {
              const r = await fetch(path);
              if (!r.ok) throw Error();
              return r.json();
            }),
          )),
        );
      }
      if (active) store(unique([...groups.flat(), ...live]));
    }
    load().catch(() => {
      if (active) fail(true);
    });
    return () => {
      active = false;
    };
  }, [meta, periods, live]);
  const stats = useMemo(
    () => periods.map((p) => ({ ...p, ...summary(rows || [], p.a, p.b, i) })),
    [periods, rows, i],
  );
  const high = Math.max(1, ...stats.map((s) => s.result ?? 0)),
    low = Math.min(0, ...stats.map((s) => s.result ?? 0)),
    scale = 145 / (high - low),
    s = stats[selected];
  const value = (x: typeof s) =>
    x.result == null ? "—" : num(x.result) + " " + units[i];
  const status = (x: typeof s) =>
    !x.n ? "Sem dados" : x.coverage < 100 ? "Parcial" : "Completo";
  return (
    <section>
      <h1>Histórico climático</h1>
      <p>Estação A839 · Passo Fundo · INMET</p>
      <div className="box">
        <div className="filters">
          <label>
            Indicador
            <select value={i} onChange={(e) => metric(+e.target.value)}>
              {names.map((name, j) => (
                <option key={name} value={j}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            De
            <input
              type="date"
              min={first}
              max={today}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            Até
            <input
              type="date"
              min={first}
              max={today}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <button
            className={compare ? "primary" : "outline"}
            aria-pressed={compare}
            onClick={() => toggle(!compare)}
          >
            Comparar anos
          </button>
        </div>
        {!ok ? (
          <p role="alert">
            Escolha datas em ordem, entre {pretty(first)} e {pretty(today)}.
          </p>
        ) : error || !meta ? (
          <p>Histórico indisponível. Tente atualizar a página.</p>
        ) : !rows ? (
          <p>Consultando medições…</p>
        ) : (
          <>
            {compare && periods.length < 2 && (
              <p className="warning">
                Escolha um período mais recente para incluir outros anos
                completos na consulta.
              </p>
            )}
            <h2>
              {names[i]} · {units[i]}
            </h2>
            {s && (
              <p aria-live="polite">
                {pretty(s.a)} – {pretty(s.b)} · <b>{value(s)}</b> · {status(s)}{" "}
                · {s.coverage}% de cobertura
              </p>
            )}
            <div
              className="bars"
              style={{
                backgroundImage:
                  low < 0
                    ? `linear-gradient(to top, transparent ${28 - low * scale}px, #83988f ${28 - low * scale}px, transparent ${30 - low * scale}px)`
                    : "none",
              }}
            >
              {stats.map((x, j) => (
                <button
                  key={x.a}
                  onClick={() => pick(j)}
                  onFocus={() => pick(j)}
                  onMouseEnter={() => pick(j)}
                  aria-label={
                    pretty(x.a) +
                    " " +
                    value(x) +
                    " " +
                    status(x) +
                    " " +
                    x.coverage +
                    "%"
                  }
                  aria-pressed={j === selected}
                >
                  <i
                    className={
                      x.n ? (x.coverage === 100 ? "full" : "part") : "empty"
                    }
                    style={{
                      height: Math.max(2, Math.abs(x.result ?? 0) * scale),
                      marginBottom: Math.max(
                        0,
                        (Math.min(x.result ?? 0, 0) - low) * scale,
                      ),
                    }}
                  />
                  <small>
                    {j % Math.ceil(stats.length / 7) === 0 ? x.label : ""}
                  </small>
                </button>
              ))}
            </div>
            <p className="hint">
              Laranja indica leitura parcial. A cobertura considera os horários
              previstos até a última hora encerrada. Lacunas podem afetar a
              comparação.
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Período</th>
                    <th>Valor</th>
                    <th>Cobertura</th>
                    <th>Leituras</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((x, j) => (
                    <tr key={x.a} className={j === selected ? "chosen" : ""}>
                      <td>
                        {pretty(x.a)}
                        {x.a !== x.b ? " – " + pretty(x.b) : ""}
                      </td>
                      <td>{value(x)}</td>
                      <td>
                        {status(x)} · {x.coverage}%
                      </td>
                      <td>
                        {x.n} / {x.expected}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
