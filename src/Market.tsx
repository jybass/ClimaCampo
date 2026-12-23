import { useState, useEffect } from "react";
import seed from "./ceasa.json";
type Row = { date: string; id: string; prices: Record<string, number[]> };
import products from "./produtos.json";
const money = (v: number) =>
  (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (d: string) => d.split("-").reverse().join("/");
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const source = (r: Row) => "https://drive.google.com/file/d/" + r.id + "/view";
function delta(value: number, prev?: Row, index = 0) {
  if (!prev) return "Sem comparação anterior";
  const old = prev.prices[index][1];
  const pct = (((value - old) * 100) / old).toLocaleString("pt-BR", {
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });
  return (
    (value === old
      ? "Sem alteração"
      : (value > old ? "Alta " : "Queda ") + pct + "%") +
    " desde " +
    date(prev.date)
  );
}
export default function Market({
  openGuide,
}: {
  openGuide: (key: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>(seed as Row[]);
  const [q, setQ] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function update() {
      try {
        const response = await fetch(
          "https://raw.githubusercontent.com/jybass/ClimaCampo/refs/heads/main/src/ceasa.json",
          {
            signal: AbortSignal.timeout(15000),
            cache: "no-cache",
            referrerPolicy: "no-referrer",
          },
        );
        if (!response.ok) throw Error();
        const data: Row[] = await response.json();
        if (
          !Array.isArray(data) ||
          !data.length ||
          !data.every(
            (r, i) =>
              /^\d{4}-\d\d-\d\d$/.test(r.date) &&
              (!i || r.date < data[i - 1].date) &&
              /^[\w-]+$/.test(r.id) &&
              Object.keys(r.prices).length >= 30 &&
              Object.values(r.prices).every(
                (a) =>
                  Array.isArray(a) &&
                  a.length === 3 &&
                  a.every(Number.isSafeInteger) &&
                  a[0] > 0 &&
                  a[0] <= a[1] &&
                  a[1] <= a[2],
              ),
          )
        )
          throw Error();
        if (active) {
          setRows((old) => (data[0].date >= old[0].date ? data : old));
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void update();
    const timer = setInterval(update, 3600000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  const latest = rows[0];
  const [group, setGroup] = useState("Todos");
  const matches = products
    .map(({ name, unit, group }, i) => ({ name, unit, group, i }))
    .filter((item) => group === "Todos" || item.group === group)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    .filter(({ name }) =>
      clean(name + " " + (name === "Mandioca" ? "aipim" : ""))
        .replaceAll("-", " ")
        .includes(clean(q.trim()).replaceAll("-", " ")),
    );
  return (
    <>
      <h2>Hortifruti no atacado</h2>
      <p>
        Ceasa/RS · Porto Alegre · Boletim de{" "}
        <strong>{date(latest.date)}</strong>
      </p>
      <p>
        Preço mais frequente e variação desde a cotação anterior de cada
        produto. O valor recebido na propriedade pode ser diferente.
      </p>
      {(failed ||
        Date.now() - Date.parse(latest.date + "T23:59:59-03:00") >
          48 * 3600000) && (
        <p role="status" className="warning">
          {failed
            ? "Falha ao consultar o histórico atualizado."
            : "Boletim com mais de dois dias."}{" "}
          Exibindo a última cotação disponível.
        </p>
      )}
      <label>
        Buscar produto
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ex. tomate"
        />
      </label>
      <label>
        Grupo de produtos
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option>Todos</option>
          <option>Hortaliças</option>
          <option>Frutas</option>
        </select>
      </label>
      <p aria-live="polite">
        {matches.length} de {products.length} produtos
      </p>
      <div className="agGrid market">
        {matches.map(({ name, i, unit }) => {
          const list = rows.filter((r) => r.prices[i]);
          const shortcut = (
            <button
              className="cropLink"
              onClick={() => openGuide(products[i].key)}
              aria-label={"Ver pragas e doenças de " + name}
            >
              Pragas e doenças →
            </button>
          );
          if (!list.length)
            return (
              <article key={name}>
                {name} · Sem cotação{shortcut}
              </article>
            );
          const current = list[0],
            [low, value, high] = current.prices[i],
            prev = list[1];
          return (
            <article key={name}>
              <b>{name}</b>
              <h2>
                {money(value)} <small>por {unit}</small>
              </h2>
              {current !== latest && (
                <p>Última cotação em {date(current.date)}</p>
              )}
              <small>
                Faixa de {money(low)} a {money(high)}
              </small>
              <p
                className={
                  prev && value < prev.prices[i][1] ? "down" : "change"
                }
              >
                {delta(value, prev, i)}
              </p>
              <details>
                <summary>Histórico · {list.length} cotações</summary>
                <div className="series">
                  <table aria-label={"Histórico de " + name}>
                    <thead>
                      <tr>
                        <th>Boletim</th>
                        <th>Preço</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((r) => (
                        <tr key={r.date}>
                          <td>
                            <a href={source(r)}>{date(r.date)}</a>
                          </td>
                          <td>{money(r.prices[i][1])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
              {shortcut}
            </article>
          );
        })}
      </div>
      {!matches.length && (
        <p>Nenhum produto encontrado. Revise a busca ou o grupo selecionado.</p>
      )}
      <div className="agLinks">
        <a href={source(latest)}>Boletim original</a>
        <a href="https://ceasa.rs.gov.br/cotacoes-de-precos">
          Outras datas na Ceasa/RS
        </a>
        <a href="https://portaldeinformacoes.conab.gov.br/">
          Grãos e leite na Conab
        </a>
      </div>
    </>
  );
}
