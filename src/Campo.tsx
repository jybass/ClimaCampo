import { useState } from "react";
import { Leaf, ShoppingBasket, Droplets } from "lucide-react";
import { num, format, local } from "./data";
import Market from "./Market";
const sections = [
  ["Preços", ShoppingBasket],
  ["Pragas e doenças", Leaf],
  ["Solo e irrigação", Droplets],
] as const;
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
import products from "./produtos.json";
import guides from "./doencas.json";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("-", " ");
const crops = products
  .map((p) => {
    const guide = guides.find((g) => g.products.includes(p.key));
    const family = p.name.startsWith("Tomate ")
      ? "Tomate"
      : ["Laranja Suco KG", "Limao Taiti KG", "Tangerina Outras KG"].includes(
            p.key,
          )
        ? "Citros"
        : p.key === "Vagem KG"
          ? "Feijão"
          : p.key === "Batata Doce KG"
            ? "Batata-doce"
            : p.name.split(" ")[0];
    return { ...p, guide, family };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

function Pests({ initial }: { initial: string }) {
  const [key, select] = useState(initial);
  const [q, search] = useState("");
  const chosen = crops.find((c) => c.key === key);
  const visible = crops.filter((c) =>
    normalize(
      [
        c.name,
        c.family,
        c.key === "Mandioca KG" ? "aipim" : "",
        c.key === "Tempero Verde DZ" ? "salsa cebolinha" : "",
        ...(c.guide?.diseases.map((d) => d.name) ?? []),
        ...fichas.filter((f) => f[0] === c.family).map((f) => f[1]),
      ].join(" "),
    ).includes(normalize(q.trim())),
  );
  const photos = fichas
    .map((f, id) => ({ f, id }))
    .filter(({ f }) => !key || f[0] === (chosen?.family ?? key));
  const guide = chosen?.guide;
  return (
    <>
      <h2>Pragas e doenças por cultura</h2>
      <p>
        Use os sinais para orientar a observação. Eles podem ter outras causas e
        não confirmam surtos em Passo Fundo. Fotografe a planta e consulte a
        assistência técnica para confirmar o diagnóstico.
      </p>
      <label>
        Cultura
        <select
          value={key}
          onChange={(e) => {
            select(e.target.value);
            search("");
          }}
        >
          <option value="">Todas as culturas</option>
          <optgroup label="Produtos da aba Preços">
            {crops.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Outras culturas">
            <option>Feijão</option>
            <option>Trigo</option>
          </optgroup>
        </select>
      </label>
      {!key && (
        <>
          <label>
            Buscar produto, praga ou doença
            <input
              type="search"
              placeholder="Ex. aipim, tomate, míldio"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <p className="hint" aria-live="polite">
            {visible.length} de {crops.length} produtos da aba Preços
          </p>
          <div className="cropList">
            {visible.map((c) => (
              <button
                key={c.key}
                onClick={() => {
                  select(c.key);
                  document
                    .getElementById("cropGuide")
                    ?.scrollIntoView({ block: "start" });
                }}
              >
                <strong>{c.name}</strong>
                <span>{c.guide?.diseases.map((d) => d.name).join(" · ")}</span>
              </button>
            ))}
          </div>
          {!visible.length && (
            <p>
              Nenhum produto encontrado. Confira o nome ou escolha uma cultura
              na lista.
            </p>
          )}
        </>
      )}
      {key && (
        <button className="allCrops" onClick={() => select("")}>
          ← Voltar à lista de culturas
        </button>
      )}
      {chosen && guide && (
        <>
          <h3>Doenças de {chosen.name.toLocaleLowerCase("pt-BR")}</h3>
          {chosen.key === "Tempero Verde DZ" && (
            <p>
              Confira qual erva faz parte do seu maço. As orientações abaixo se
              aplicam à salsa e à cebolinha.
            </p>
          )}
          {chosen.key === "Espinafre DZ" && (
            <p>
              Estas orientações se aplicam ao espinafre-da-nova-zelândia
              (Tetragonia tetragonioides).
            </p>
          )}
          <div className="agGrid">
            {guide.diseases.map((d) => {
              const photo = photos.find((x) => x.f[1] === d.name);
              return (
                <article key={d.name}>
                  <h2>{d.name}</h2>
                  {photo && <Foto id={photo.id} />}
                  <p>{d.signs}</p>
                </article>
              );
            })}
          </div>
          <div className="agLinks">
            {guide.sources.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                Referência {i + 1} ·{" "}
                {new URL(url).hostname.replace(/^www\./, "")} ↗
              </a>
            ))}
          </div>
        </>
      )}
      {(!q || key) &&
        photos.some(
          ({ f }) => !guide?.diseases.some((d) => d.name === f[1]),
        ) && (
          <>
            <h3>
              {guide
                ? "Pragas para observar"
                : "Guia ilustrado de pragas e doenças"}
            </h3>
            <div className="agGrid">
              {photos
                .filter(
                  ({ f }) => !guide?.diseases.some((d) => d.name === f[1]),
                )
                .map(({ f: [c, n, t, i], id }) => (
                  <article key={id}>
                    <small>{c}</small>
                    <h2>{n}</h2>
                    <Foto id={id} />
                    <p>{t}</p>
                    <a href={links[i]}>Consultar a Embrapa ↗</a>
                  </article>
                ))}
            </div>
          </>
        )}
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
  const [crop, setCrop] = useState("");
  const [section, set] = useState<(typeof sections)[number][0]>("Preços");
  const { data, error } = useData(
    section === "Solo e irrigação"
      ? "/api/forecast?lat=" + refPoint[0] + "&lon=" + refPoint[1]
      : "",
    cycle,
  );
  const d = data?.daily,
    c = data?.current;
  return (
    <section>
      <h1>Minha produção</h1>
      <p>Passo Fundo · Agricultura familiar</p>
      <div className="agTabs" id="cropGuide">
        {sections.map(([s, Icon]) => {
          return (
            <button
              key={s}
              aria-pressed={section === s}
              onClick={() => {
                setCrop("");
                set(s);
              }}
            >
              <Icon size={18} />
              {s}
            </button>
          );
        })}
      </div>
      <div className="box">
        {section === "Preços" ? (
          <Market
            openGuide={(key) => {
              setCrop(key);
              set("Pragas e doenças");
              document
                .getElementById("cropGuide")
                ?.scrollIntoView({ block: "start" });
            }}
          />
        ) : section === "Pragas e doenças" ? (
          <Pests key={crop} initial={crop} />
        ) : (
          <>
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
