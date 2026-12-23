import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Sunrise,
  CloudLightning,
  CloudHail,
  CloudOff,
  Cloud,
  ShieldAlert,
  MapPin,
  CalendarDays,
  Wind,
  Droplets,
  CloudRain,
  RadioTower,
  ArrowRight,
  MessageSquareText,
  X,
  ChevronDown,
  History as Clock,
  House,
  RefreshCw,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import { type Point, inside, center, near } from "./geo";
import { Landscape, Weather } from "./Art";
import {
  num,
  format,
  local,
  hour,
  names,
  units,
  unique,
  type Row,
} from "./data";
import History from "./History";
import "./style.css";
const MapDialog = lazy(() => import("./Map"));
const form =
  import.meta.env.VITE_FORM_URL ||
  "https://docs.google.com/forms/d/e/1FAIpQLSdtfQCUnmFFIjE0wRDz5LimGZA1lEUUnwAnfCOQWBuakR5fGw/viewform";
const preview = import.meta.env.MODE === "cloudflare";
const empty: Row[] = [];
const date = (d: string, short = false) =>
  new Date(d + "T12:00:00")
    .toLocaleDateString(
      "pt-BR",
      short
        ? { weekday: "short" }
        : { weekday: "long", day: "numeric", month: "long" },
    )
    .replace(".", "");
const temp = (x: number | null) => (x == null ? "—" : Math.round(x));
function condition(n: number) {
  if (n == null) return "Sem descrição";
  if (n < 4)
    return ["Céu limpo", "Poucas nuvens", "Parcialmente nublado", "Nublado"][n];
  if (n < 50) return "Neblina";
  if (n < 60) return "Garoa";
  if (n < 70) return "Chuva";
  if (n < 80) return "Neve";
  if (n < 95) return "Pancadas de chuva";
  return n === 95 ? "Trovoadas" : "Trovoadas com granizo";
}
function useData(url: string, cycle: number) {
  const [state, set] = useState<any>({});
  useEffect(() => {
    let active = true;
    if (!url) return;
    fetch(url, { signal: AbortSignal.timeout(18000) })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (active) set({ url, data });
      })
      .catch(() => {
        if (active)
          set((s: any) => ({
            url,
            data: s.url === url ? s.data : null,
            error: true,
          }));
      });
    return () => {
      active = false;
    };
  }, [url, cycle]);
  return url === state.url ? state : {};
}
function Alerts({
  daily,
  stale = false,
}: {
  daily?: {
    time: string[];
    weather_code: number[];
    wind_speed_10m_max: number[];
  };
  stale?: boolean;
}) {
  const storms = stale
    ? []
    : (daily?.time.flatMap((day, i) => {
        const code = daily.weather_code[i];
        return [95, 96, 99].includes(code)
          ? [{ day, hail: code !== 95, wind: daily.wind_speed_10m_max[i] }]
          : [];
      }) ?? []);
  const when = (day: string) =>
    day === local() ? "hoje" : day.slice(5).split("-").reverse().join("/");
  const first = storms[0];
  const hail = storms.find((s) => s.hail);
  const StatusIcon = !daily ? CloudOff : stale ? Clock : Cloud;
  return (
    <section className="weatherAlerts" aria-label="Alertas meteorológicos">
      <details>
        <summary>
          <span className="riskSummary">
            {first ? (
              <>
                <span>
                  <CloudLightning size={19} aria-hidden="true" />
                  Possível trovoada {when(first.day)}
                </span>
                {hail && (
                  <span>
                    <CloudHail size={19} aria-hidden="true" />
                    Risco de granizo {when(hail.day)}
                  </span>
                )}
              </>
            ) : (
              <span>
                <StatusIcon size={19} aria-hidden="true" />
                {!daily
                  ? "Previsão indisponível"
                  : stale
                    ? "Previsão desatualizada"
                    : "Sem trovoadas previstas em 7 dias"}
              </span>
            )}
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="alertList">
          {storms.map(({ day, hail, wind }) => (
            <div className="alertDay" key={day}>
              <strong>{date(day)}</strong>
              <span>
                <CloudLightning size={17} aria-hidden="true" />
                Possibilidade de raios e trovões
              </span>
              {hail && (
                <span>
                  <CloudHail size={17} aria-hidden="true" />
                  Pode cair granizo
                </span>
              )}
              {Number.isFinite(wind) && (
                <span>
                  <Wind size={17} aria-hidden="true" />
                  Vento máximo previsto de {num(wind)} km/h
                </span>
              )}
            </div>
          ))}
          <p>
            Consulte os avisos oficiais do INMET para conferir outros riscos,
            áreas atingidas e prazos de validade.
          </p>
        </div>
      </details>
      <a
        href="https://alertas2.inmet.gov.br/"
        target="_blank"
        rel="noreferrer"
        aria-label="Ver avisos oficiais do INMET em outra aba"
      >
        <ShieldAlert size={16} aria-hidden="true" />
        INMET ↗
      </a>
    </section>
  );
}
function Forecast({
  refPoint,
  cycle,
  retry,
}: {
  refPoint: Point;
  cycle: number;
  retry: () => void;
}) {
  const { data, error } = useData(
    "/api/forecast?lat=" + refPoint[0] + "&lon=" + refPoint[1],
    cycle,
  );
  const [k, choose] = useState(0);
  const d = data?.daily;
  if (!d)
    return (
      <>
        <div className="box" role="status">
          {error ? "Previsão indisponível." : "Consultando a previsão…"}{" "}
          {error && <button onClick={retry}>Tentar novamente</button>}
        </div>
        <Alerts />
      </>
    );
  const code = d.weather_code[k];
  return (
    <>
      {(data.stale || error || d.time[0] !== local()) && (
        <p className="warning">Previsão desatualizada · {format(data.t)}</p>
      )}
      <div className="hero">
        <Landscape rain={code >= 50} />
        <div className="weather">
          <div className="eyebrow">
            {d.time[k] === local() ? "Hoje · " : ""}
            {date(d.time[k])}
          </div>
          <div className="temps">
            <strong>{temp(d.temperature_2m_max[k])}°</strong>
            <span>/ {temp(d.temperature_2m_min[k])}°</span>
          </div>
          <h2>{condition(code)}</h2>
          <div className="metrics">
            <span title="Probabilidade máxima de precipitação">
              <Droplets /> {num(d.precipitation_probability_max[k])}%
            </span>
            <span title="Precipitação estimada">
              <CloudRain /> {num(d.precipitation_sum[k])} mm
            </span>
            <span title="Velocidade máxima do vento">
              <Wind /> {num(d.wind_speed_10m_max[k])} km/h
            </span>
          </div>
        </div>
      </div>
      <div className="line title">
        <h2>
          <CalendarDays /> Previsão de 7 dias
        </h2>
        <small>Máx. / Mín. em °C</small>
      </div>
      <div className="week">
        {d.time.map((t: string, j: number) => (
          <button
            key={t}
            aria-pressed={j === k}
            onClick={() => choose(j)}
            title={condition(d.weather_code[j])}
          >
            <b>{t === local() ? "Hoje" : date(t, true) + " " + t.slice(-2)}</b>
            {d.weather_code[j] != null ? (
              <Weather code={d.weather_code[j]} />
            ) : (
              <span>—</span>
            )}
            <div>
              {temp(d.temperature_2m_max[j])}°{" "}
              <span>{temp(d.temperature_2m_min[j])}°</span>
            </div>
            <small>
              <Droplets size={14} />
              {num(d.precipitation_probability_max[j])}%
            </small>
          </button>
        ))}
      </div>
      <div className="source">
        Previsão regional ·{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>{" "}
        · Consulta em {format(data.t)}
      </div>
      <Alerts
        daily={d}
        stale={Boolean(data.stale || error || d.time[0] !== local())}
      />
    </>
  );
}
function Measures({ meta, live }: { meta: any; live: any }) {
  const rows = unique([
    ...(meta?.last || []),
    ...(live?.last?.rows || []),
  ]).reverse();
  const last = rows.find((r) => r.v.some((x) => x != null));
  const air = live?.air ?? meta?.airport;
  return (
    <section id="medicoes">
      <div className="line title">
        <h2>
          <RadioTower /> Medições locais
        </h2>
        <a href="#historico">
          Ver histórico <ArrowRight size={16} />
        </a>
      </div>
      {air && (
        <div className="box air">
          <div>
            <b>Aeroporto de Passo Fundo · SBPF</b>
            <small>
              {format(air.t)}{" "}
              {Date.now() - air.t > 2 * hour ? "· Dados em atraso" : ""} ·{" "}
              <a href="https://aviationweather.gov/data/metar/?id=SBPF">
                METAR
              </a>
            </small>
          </div>
          <span>
            Temperatura<b>{num(air.temp)} °C</b>
          </span>
          <span>
            Vento<b>{num(air.wind)} km/h</b>
          </span>
          <span>
            Orvalho<b>{num(air.dew)} °C</b>
          </span>
        </div>
      )}
      {preview ? (
        !air && (
          <p role="status">Medição do aeroporto indisponível no momento.</p>
        )
      ) : (
        <div className="box">
          <div className="line">
            <b>Passo Fundo · A839 · INMET</b>
            <small>{last ? format(last.t) : "Sem dados"}</small>
          </div>
          {last && (
            <small>
              Importação com dados ·{" "}
              {format(live?.last?.rows?.length ? live.last.t : meta.generated)}
            </small>
          )}
          {last && Date.now() - last.t > 2 * hour && (
            <p className="warning">
              Dados em atraso. Última medição disponível em {format(last.t)}.
            </p>
          )}
          <div className="readings">
            {names.map((name, i) => {
              const r = rows.find((x) => x.v[i] != null);
              return (
                <span key={name}>
                  {i === 0
                    ? "Chuva (1h)"
                    : i === 1
                      ? "Temperatura do ar"
                      : i < 4 || i === 7
                        ? name + " (1h)"
                        : name}
                  <b>
                    {num(r?.v[i])} {r && units[i]}
                  </b>
                  {r && r.t !== last?.t && (
                    <small>{format(r.t)} · em atraso</small>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
function saved() {
  try {
    const p = JSON.parse(localStorage.getItem("area") || "null");
    return Array.isArray(p) &&
      p.length === 2 &&
      p.every(Number.isFinite) &&
      inside(p as Point)
      ? (p as Point)
      : null;
  } catch {
    return null;
  }
}
import { Sprout } from "lucide-react";
const Campo = lazy(() => import("./Campo"));
function App() {
  const evaluation = useRef<HTMLDialogElement>(null);
  const quietUntil = useRef(0);
  function postpone(days: number) {
    quietUntil.current = Date.now() + days * 24 * hour;
    try {
      localStorage.setItem("climacampo:convite", String(quietUntil.current));
    } catch {
      // Sem armazenamento, a pausa vale apenas nesta página.
    }
    evaluation.current?.close();
  }
  const [campo, setCampo] = useState(location.hash === "#producao");
  const [point, set] = useState(saved),
    [map, show] = useState(false),
    [notice, msg] = useState("");
  const [history, tab] = useState(location.hash === "#historico"),
    [cycle, tick] = useState(0);
  const meta = useData(preview ? "" : "/dados/index.json", 0),
    live = useData("/api/live", cycle);
  const retry = () => tick((x) => x + 1);
  useEffect(() => {
    if (map || !form) return;
    let seconds = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      let until = quietUntil.current;
      try {
        until = Math.max(
          until,
          Number(localStorage.getItem("climacampo:convite")) || 0,
        );
      } catch {
        // O navegador pode bloquear a leitura do armazenamento.
      }
      if (Date.now() < until) {
        clearInterval(timer);
        return;
      }
      if (
        ++seconds < 45 ||
        document.querySelector("dialog[open]") ||
        document.activeElement?.matches(
          "input,select,textarea,[contenteditable=true]",
        )
      )
        return;
      clearInterval(timer);
      evaluation.current?.showModal();
    }, 1000);
    return () => clearInterval(timer);
  }, [map]);
  useEffect(() => {
    function route() {
      tab(location.hash === "#historico");
      setCampo(location.hash === "#producao");
      window.scrollTo(0, 0);
    }
    addEventListener("hashchange", route);
    const timer = setInterval(retry, hour);
    return () => {
      removeEventListener("hashchange", route);
      clearInterval(timer);
    };
  }, []);
  function save(p: Point | null) {
    set(p);
    show(false);
    msg("");
    try {
      if (p) localStorage.setItem("area", JSON.stringify(p));
      else localStorage.removeItem("area");
    } catch {
      msg("Não foi possível alterar o armazenamento neste navegador.");
    }
  }
  return (
    <>
      <header>
        <nav>
          <a href="#inicio" className="brand">
            <Sunrise />
            ClimaCampo
          </a>
          <a href="#inicio" className={!history && !campo ? "active" : ""}>
            <House />
            Início
          </a>
          <a href="#historico" className={history ? "active" : ""}>
            <Clock />
            Histórico
          </a>
          <a href="#producao" className={campo ? "active" : ""}>
            <Sprout />
            Minha produção
          </a>
          {form && (
            <a
              className="outline"
              href={form}
              target="_blank"
              rel="noreferrer"
              onClick={() => postpone(30)}
            >
              <MessageSquareText />
              Avaliar o painel
            </a>
          )}
        </nav>
      </header>
      <main>
        {notice && <p role="alert">{notice}</p>}
        {campo ? (
          <Suspense fallback={<p>Carregando…</p>}>
            <Campo
              cycle={cycle}
              area={point ? "Área salva" : "Ponto de referência"}
              refPoint={point ? near(point) : center}
              useData={useData}
            />
          </Suspense>
        ) : history && preview ? (
          <section>
            <h1>Histórico climático</h1>
            <p>
              Os dados da estação A839 estarão disponíveis após a confirmação
              das condições de uso pelo INMET.
            </p>
            <a href="https://portal.inmet.gov.br/dadoshistoricos">
              Consultar o acervo oficial do INMET
            </a>
          </section>
        ) : history && !meta.data && !meta.error ? (
          <p>Carregando histórico…</p>
        ) : history ? (
          <History meta={meta.data} live={live.data?.last?.rows || empty} />
        ) : (
          <>
            <div className="line place">
              <div>
                <h1>
                  Passo Fundo<span>, RS</span>
                </h1>
                <small>
                  <MapPin />
                  {point
                    ? "Área salva · Localização aproximada"
                    : "Ponto de referência"}
                </small>
              </div>
              <button className="outline" onClick={() => show(true)}>
                <MapPin />
                {point ? "Alterar local" : "Escolher no mapa"}
                <ChevronDown />
              </button>
            </div>
            <Forecast
              refPoint={point ? near(point) : center}
              key={String(point)}
              cycle={cycle}
              retry={retry}
            />
            <Measures meta={meta.data} live={live.data} />
          </>
        )}
        {(live.error || meta.error) && (
          <p role="alert">
            Falha na consulta das medições.{" "}
            <button onClick={() => location.reload()}>
              <RefreshCw /> Recarregar
            </button>
          </p>
        )}
        <footer>
          <span>ClimaCampo · Passo Fundo, RS · Horário de Brasília</span>
          <a href="https://portal.inmet.gov.br/dadoshistoricos">
            Dados históricos do INMET
          </a>
        </footer>
        <p className="hint">
          Dados para consulta. A previsão regional pode variar na propriedade.
          Não constitui orientação agronômica.
        </p>
      </main>
      <dialog
        className="feedback"
        ref={evaluation}
        aria-labelledby="feedback-title"
        aria-describedby="feedback-description"
        onCancel={() => postpone(1)}
      >
        <div className="feedback-top">
          <span>
            <MessageSquareText size={20} /> Avaliação · 3 minutos
          </span>
          <button aria-label="Fechar convite" onClick={() => postpone(1)}>
            <X size={20} />
          </button>
        </div>
        <h2 id="feedback-title">O ClimaCampo ajudou você?</h2>
        <p id="feedback-description">
          Conte o que foi útil e o que podemos melhorar para o trabalho no
          campo. No formulário, você pode informar seu nome ou deixar o campo em
          branco para responder anonimamente.
        </p>
        <a
          className="primary"
          href={form}
          target="_blank"
          rel="noreferrer"
          onClick={() => postpone(30)}
        >
          Avaliar o painel <ArrowRight size={18} />
        </a>
        <button className="later" onClick={() => postpone(1)}>
          Agora não
        </button>
        <small>O Google Forms abre em outra aba.</small>
      </dialog>
      {map && (
        <Suspense fallback={<p>Carregando mapa…</p>}>
          <MapDialog saved={point} done={save} close={() => show(false)} />
        </Suspense>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
