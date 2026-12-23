import { useState } from "react";
import {
  CloudLightning,
  Leaf,
  CalendarDays,
  ShoppingBasket,
  Droplets,
} from "lucide-react";
import { num, format, local } from "./data";
import anual from "./zarc0.json";
import outras from "./zarc1.json";
const sections = [
  "Preços",
  "Plantio",
  "Alertas",
  "Pragas e doenças",
  "Solo e irrigação",
];
const icons = [ShoppingBasket, CalendarDays, CloudLightning, Leaf, Droplets];
const prices: [string, string, number, number, number][] = [
  ["Alface crespa", "dúzia", 12, 15, 25],
  ["Abóbora", "kg", 2.5, 4, 4.5],
  ["Abobrinha italiana", "kg", 1.5, 2, 2.35],
  ["Beterraba", "kg", 5, 5, 6.5],
  ["Cebola nacional", "kg", 5, 6, 6.5],
  ["Cenoura", "kg", 3.5, 4, 4.5],
  ["Laranja suco", "kg", 1.66, 1.94, 2.22],
  ["Mandioca", "kg", 2, 2.5, 2.75],
  ["Milho verde", "bandeja de 3", 2, 4, 4.5],
  ["Morango", "kg", 25, 30, 35],
  ["Pepino salada", "kg", 1.67, 2.22, 2.78],
  ["Repolho verde", "kg", 1.39, 1.67, 2.22],
  ["Tomate gaúcho", "kg", 7.5, 12.5, 12.5],
  ["Tomate italiano", "kg", 6, 9.5, 13.18],
  ["Tomate longa vida", "kg", 6, 9, 11],
];
const money = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function Market() {
  const [q, set] = useState("");
  const matches = prices.filter((p) => clean(p[0]).includes(clean(q)));
  return (
    <>
      <h2>Hortifruti no atacado</h2>
      <p>Ceasa/RS · Porto Alegre · Boletim de 22/12/2026 às 15h59</p>
      <p className="warning">
        Referência de uma única data, sem atualização automática. O preço
        recebido na propriedade pode ser diferente.
      </p>
      <label>
        Buscar produto
        <input
          type="search"
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder="Ex. tomate"
        />
      </label>
      <div className="agGrid">
        {matches.map(([n, u, a, b, c]) => (
          <article key={n}>
            <b>{n}</b>
            <h2>
              {money(b)} <small>por {u}</small>
            </h2>
            <small>
              Mais frequente · Faixa de {money(a)} a {money(c)}
            </small>
          </article>
        ))}
      </div>
      {!matches.length && (
        <p>Produto fora desta seleção. Consulte o boletim completo.</p>
      )}
      <div className="agLinks">
        <a href="https://drive.google.com/file/d/1Es80K2g15K7TgItcXbhqoFn3njIfOqAa/view">
          Boletim original
        </a>
        <a href="https://www.ceasa.rs.gov.br/cotacoes-de-precos">
          Outras datas na Ceasa/RS
        </a>
        <a href="https://portaldeinformacoes.conab.gov.br/">
          Grãos e leite na Conab
        </a>
      </div>
    </>
  );
}
type Z = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  number[],
];
const data = [anual, outras];
const months = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
function Calendar() {
  const [g, group] = useState(0),
    [crop, set] = useState("Feijão"),
    [index, pick] = useState(-1);
  const rows = data[g].rows as Z[],
    list = rows.filter((r) => r[0] === crop),
    r = list[index];
  return (
    <>
      <h2>Calendário de plantio · Passo Fundo</h2>
      <p>
        Zoneamento Agrícola de Risco Climático (ZARC) · MAPA · Consulta em
        22/12/2026
      </p>
      <div className="agForm">
        <label>
          Base
          <select
            value={g}
            onChange={(e) => {
              const v = +e.target.value;
              group(v);
              set(String(data[v].rows[0][0]));
              pick(-1);
            }}
          >
            <option value={0}>Safra 2026/27</option>
            <option value={1}>Perenes e hortaliças</option>
          </select>
        </label>
        <label>
          Cultura
          <select
            value={crop}
            onChange={(e) => {
              set(e.target.value);
              pick(-1);
            }}
          >
            {[...new Set(rows.map((r) => r[0]))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Condições da lavoura · códigos do MAPA
        <select value={index} onChange={(e) => pick(+e.target.value)}>
          <option value={-1}>Escolha o manejo, ciclo e solo</option>
          {list.map((a, j) => (
            <option value={j} key={j}>
              {a[4]} · Ciclo {a[1]} · Solo {a[2]}{" "}
              {a[3] !== "Não se aplica" ? a[3] : ""} {a[5]} {a[6]}
            </option>
          ))}
        </select>
      </label>
      {r && (
        <>
          <p>{r[7].replaceAll("_", " ")} · Risco por período do mês</p>
          <div className="agMonths">
            {months.map((m, i) => (
              <article key={m}>
                <b>{m}</b>
                {r[8].slice(i * 3, i * 3 + 3).map((v, j) => (
                  <small key={j}>
                    {["1–10", "11–20", "21–fim"][j]}{" "}
                    <strong>{v ? v + "%" : "—"}</strong>
                  </small>
                ))}
              </article>
            ))}
          </div>
          <p>
            O traço indica período sem faixa publicada de 20%, 30% ou 40%. Não
            significa risco zero.
          </p>
        </>
      )}
      <p>
        Confira a portaria vigente, a cultivar e os códigos de solo e ciclo
        antes de usar as datas.
      </p>
      <div className="agLinks">
        <a href="https://www.plantiocerto.cnptia.embrapa.br/">Plantio Certo</a>
        <a href={data[g].url}>Dados do MAPA · CSV grande</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">
          CC BY · Recorte municipal
        </a>
      </div>
    </>
  );
}
import credits from "./creditos.json";
const fotos = import.meta.glob("./fotos/*", {
  eager: true,
  import: "default",
}) as Record<string, string>;
const legendas = [
  "Mosca-branca adulta",
  "Traça adulta",
  "Míldio em alface",
  "Lagarta na folha",
  "Lesões nas vagens",
  "Imagem microscópica do fungo em feijão-fava",
  "Requeima nas folhas",
  "Ferrugem na folha de trigo",
  "Traça adulta",
  "Psilídeo adulto na folha",
  "Mofo-cinzento no fruto",
];
const fichas = [
  [
    "Tomate",
    "Mosca-branca",
    "Procure pequenos insetos brancos no verso das folhas. Observe se há escurecimento superficial ou folhas amareladas.",
    0,
  ],
  [
    "Tomate",
    "Traça-do-tomateiro",
    "Observe galerias nas folhas e pequenas perfurações nos frutos. Registre em qual parte da planta apareceram.",
    0,
  ],
  [
    "Alface",
    "Míldio",
    "Observe áreas amareladas delimitadas pelas nervuras e crescimento esbranquiçado no verso das folhas.",
    1,
  ],
  [
    "Milho",
    "Lagarta-do-cartucho",
    "Procure folhas raspadas ou perfuradas e resíduos no centro da planta, onde as folhas novas se enrolam.",
    2,
  ],
  [
    "Feijão",
    "Antracnose",
    "Inspecione as nervuras no verso da folha e procure lesões escuras e deprimidas nas vagens.",
    3,
  ],
  [
    "Feijão",
    "Mancha-angular",
    "Observe manchas angulares entre as nervuras. Compare as duas faces da folha e anote se há queda de folhas.",
    3,
  ],

  [
    "Batata",
    "Requeima",
    "Observe manchas irregulares escuras nas folhas. Em condições úmidas, examine o verso e as bordas das lesões.",
    4,
  ],
  [
    "Trigo",
    "Ferrugem da folha",
    "Observe pequenas pústulas alaranjadas dispersas na superfície das folhas.",
    5,
  ],
  [
    "Repolho",
    "Traça-das-crucíferas",
    "Observe pequenas áreas translúcidas e perfurações nas folhas. A foto mostra a fase adulta.",
    6,
  ],
  [
    "Citros",
    "Psilídeo-dos-citros",
    "Observe os brotos novos. Adultos podem ficar inclinados em relação à folha. A presença do inseto não confirma doença.",
    7,
  ],
  [
    "Morango",
    "Mofo-cinzento",
    "Observe áreas amolecidas com crescimento acinzentado sobre frutos e flores.",
    8,
  ],
] as const;
const links = [
  "https://www.atermaisdigital.cnptia.embrapa.br/web/tomate-de-mesa/pragas",
  "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1162770/1/Alface-Doencas-Cap12-2023.pdf#page=4",
  "https://www.embrapa.br/web/agencia-de-informacao-tecnologica/cultivos/milho/producao/pragas-e-doencas/pragas/pragas-da-fase-vegetativa-e-reprodutiva",
  "https://www.embrapa.br/web/agencia-de-informacao-tecnologica/cultivos/feijao/producao/doencas/doencas-fungicas/doencas-fungicas-da-parte-aerea",
  "https://www.embrapa.br/web/hortalicas/batata/doencas",
  "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/990828/1/ID42681CNPT.pdf#page=13",
  "https://www.infoteca.cnptia.embrapa.br/bitstream/doc/909324/1/Repolho.pdf#page=23",
  "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/656120/1/Citros31.pdf#page=2",
  "https://www.cnpuv.embrapa.br/uzum/morango/mofo_cinzento.html",
];
function Foto({ id }: { id: number }) {
  const f = credits[id],
    src = fotos["./fotos/" + f.file + (f.file === 4 ? ".png" : ".jpg")];
  return (
    <figure className="foto">
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        aria-label={"Ampliar foto de " + legendas[id]}
      >
        <img loading="lazy" src={src} alt={legendas[id]} />
      </a>
      <figcaption>
        {legendas[id]} · <a href={f.link}>{f.author}</a> ·{" "}
        <a href={f.terms}>{f.license}</a>
      </figcaption>
    </figure>
  );
}
function Pests() {
  const [crop, set] = useState("Todas");
  return (
    <>
      <h2>Guia de observação da lavoura</h2>
      <p>
        Os sinais podem ter várias causas. Estas fichas não confirmam surtos em
        Passo Fundo. Fotografe a planta e procure assistência técnica para
        confirmar a causa.
      </p>
      <label>
        Cultura
        <select value={crop} onChange={(e) => set(e.target.value)}>
          {["Todas", ...new Set(fichas.map((f) => f[0]))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="agGrid">
        {fichas
          .filter((f) => crop === "Todas" || crop === f[0])
          .map(([c, n, t, i]) => (
            <article key={n}>
              <small>{c}</small>
              <h2>{n}</h2>
              <Foto id={fichas.findIndex((f) => f[1] === n)} />
              <p>{t}</p>
              <a href={links[i]}>Consultar a Embrapa ↗</a>
            </article>
          ))}
      </div>
    </>
  );
}
export default function Campo({
  cycle,
  area,
  refPoint,
  useData,
}: {
  cycle: number;
  area: string;
  refPoint: number[];
  useData: (url: string, cycle: number) => any;
}) {
  const [i, set] = useState(0);
  const { data, error } = useData(
    i === 2 || i === 4
      ? "/api/forecast?lat=" + refPoint[0] + "&lon=" + refPoint[1]
      : "",
    cycle,
  );
  const d = data?.daily,
    c = data?.current;
  const storms: number[] =
    d?.weather_code
      .map((v: number, j: number) => (v >= 95 ? j : -1))
      .filter((x: number) => x >= 0) || [];
  return (
    <section>
      <h1>Minha produção</h1>
      <p>Passo Fundo · Agricultura familiar</p>
      <div className="agTabs">
        {sections.map((s, j) => {
          const Icon = icons[j];
          return (
            <button key={s} aria-pressed={i === j} onClick={() => set(j)}>
              <Icon size={18} />
              {s}
            </button>
          );
        })}
      </div>
      <div className="box">
        {i === 0 ? (
          <Market />
        ) : i === 1 ? (
          <Calendar />
        ) : i === 3 ? (
          <Pests />
        ) : (
          <>
            {i === 2 && (
              <>
                <h2>Avisos meteorológicos oficiais</h2>
                <p>
                  Consulte a área atingida, a gravidade e a validade no mapa do
                  INMET.
                </p>
                <a className="primary" href="https://alertas2.inmet.gov.br/">
                  Abrir avisos do INMET ↗
                </a>
                <hr />
                <h2>Trovoadas na previsão</h2>
              </>
            )}
            <p>
              {area} · <a href="#inicio">Mudar no mapa inicial</a>
            </p>
            {!data ? (
              <p role="status">
                {error
                  ? "Consulta indisponível. Tente novamente mais tarde."
                  : "Consultando previsão…"}
              </p>
            ) : (
              <>
                {(error || data.stale || d.time[0] !== local()) && (
                  <p className="warning">Previsão desatualizada</p>
                )}
                {i === 2 ? (
                  <>
                    <p>
                      Sinal do modelo para os próximos sete dias. Consulte os
                      avisos oficiais mesmo quando não houver trovoada prevista.
                    </p>
                    {storms.length ? (
                      storms.map((j) => (
                        <p key={j} className="warning">
                          {d.time[j].split("-").reverse().join("/")} ·{" "}
                          {d.weather_code[j] === 95
                            ? "Possibilidade de trovoada"
                            : "Trovoada com possibilidade de granizo"}{" "}
                          · Vento máximo {num(d.wind_speed_10m_max[j])} km/h
                        </p>
                      ))
                    ) : (
                      <p>Sem indicação de trovoadas na previsão disponível.</p>
                    )}
                  </>
                ) : (
                  <>
                    <h2>Solo e água</h2>
                    <p>
                      Estimativas regionais do modelo para{" "}
                      {c?.time?.replace("T", " ")}. A umidade indica o volume de
                      água por volume de solo.
                    </p>
                    <div className="agGrid">
                      {[
                        ["Umidade · 0 a 1 cm", c?.soil_moisture_0_to_1cm],
                        ["Umidade · 3 a 9 cm", c?.soil_moisture_3_to_9cm],
                        ["Temperatura · 6 cm", c?.soil_temperature_6cm],
                      ].map(([s, v], j) => (
                        <article key={s}>
                          {s}
                          <h2>
                            {v == null
                              ? "Sem dados"
                              : j === 2
                                ? num(v) + " °C"
                                : num(v * 100) + "%"}
                          </h2>
                        </article>
                      ))}
                    </div>
                    <p>
                      Chuva prevista e evapotranspiração de referência (ET₀) por
                      dia. A ET₀ estima a perda de água de uma superfície de
                      referência e não determina quanto irrigar.
                    </p>
                    <table>
                      <thead>
                        <tr>
                          <th>Dia</th>
                          <th>Chuva (mm)</th>
                          <th>ET₀ (mm)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.time.map((t: string, j: number) => (
                          <tr key={t}>
                            <td>{t.slice(5).split("-").reverse().join("/")}</td>
                            <td>{num(d.precipitation_sum[j])}</td>
                            <td>{num(d.et0_fao_evapotranspiration?.[j])}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
                <p className="hint">
                  <a href="https://open-meteo.com/">Open-Meteo</a> · Consulta em{" "}
                  {format(data.t)}
                </p>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
