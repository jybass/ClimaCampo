# ClimaCampo de Passo Fundo

[Abrir o painel](https://climacampo-passo-fundo.yuribasso1201.workers.dev) · [Código no GitHub](https://github.com/jybass/ClimaCampo)

Painel de consulta em português para a Atividade Extensionista II. React e TypeScript na interface, Vite no desenvolvimento e Cloudflare Workers em produção. A previsão é regional. O projeto não fornece orientação agronômica.

## Teste rápido sem importar o histórico

Com Git, Node.js 24 e npm instalados, execute os comandos abaixo e abra o endereço exibido pelo Vite. As consultas a serviços externos precisam de internet.

```sh
git clone https://github.com/jybass/ClimaCampo.git
cd ClimaCampo
npm ci
npm run dev -- --mode cloudflare
```

## Execução local com histórico

Use Node 24 e npm. Em uma cópia nova, execute na pasta do projeto

```sh
npm ci
npm run dados
npm run dev -- --host 127.0.0.1
```

Se os CSVs já estiverem em `.dados`, execute `node scripts/importar.mjs` para reconstruir `public/dados` sem rede. Esses diretórios ficam fora do Git. O histórico de cinco anos conta a partir da data local da consulta. Repita a importação após a atualização dos [arquivos anuais do INMET](https://portal.inmet.gov.br/dadoshistoricos) para preencher lacunas e incorporar revisões da fonte.

## Medições e cobertura

- O importador lê apenas a entrada A839 dos ZIPs anuais, verifica a integridade por CRC e separa os dados por mês. O índice em public/dados/index.json guarda o instante da importação, a quantidade de registros e a contagem de valores válidos por indicador na ordem de src/data.ts.
- Na importação de 22/12/2026, foram lidas 43.317 linhas horárias entre 22/12/2021 e 30/11/2026 20h de Brasília. Havia 40.426 valores de chuva e 25.450 de radiação dentro dos limites do importador. Uma linha pode ter campos vazios. Não preencher ausência com zero.
- A data do registro é UTC. Para o histórico de Passo Fundo, usa-se UTC−3 no período coberto. Chuva, extremos e radiação são tratados como intervalos encerrados no horário do registro. Conferir essa convenção com o INMET antes de divulgar os totais. Direção usa média circular, vento passa de m/s para km/h e as demais unidades estão em src/data.ts. O dia atual considera horas encerradas. Leituras de mais de duas horas recebem aviso.
- O endpoint de estação consultado em worker.ts retornou HTTP 204. A integração com dados novos da A839 permanece sem validação. Confirmar a rota, o formato, a autenticação e os direitos de publicação com o [INMET](https://portal.inmet.gov.br/contato/telefone). O adaptador admite Bearer se confirmado pela fonte. Não colocar tokens em variáveis VITE_.
- Como complemento, o [METAR do aeroporto SBPF](https://aviationweather.gov/data/metar/?id=SBPF) fornece medições independentes. O vento é convertido de nós para km/h. Esses valores não preenchem o histórico da A839.
- O [Open-Meteo](https://open-meteo.com/en/docs) fornece previsão diária para sete dias. Respeitar [atribuição, limites e uso não comercial](https://open-meteo.com/en/terms). O mapa usa [limite do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/municipios/4314100?formato=application/vnd.geo+json&qualidade=maxima) e mosaicos © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright). Ao navegar, o serviço de mapas recebe solicitações das quadrículas visíveis. O ponto salvo fica no localStorage. A previsão recebe uma referência próxima em grade de 0,03 grau.

## Qualidade

```sh
npm test
npm run build
npx wrangler deploy --dry-run
node scripts/qa.mjs
```

O primeiro comando usa dados sintéticos sem rede. O último requer Chrome, internet e Vite na porta 5173. Ele abre o formulário sem enviar resposta, verifica telas de 1360 e 390 pixels, seleção por teclado, mapa, persistência e exclusão do ponto, previsão aproximada, tabela, comparação e datas inválidas. As capturas qa-*.png são locais. Simulação de empacotamento não comprova uma execução horária real.

## Preparação para publicação

1. Confirmar autorização, origem dos campos e uso público de cada fonte. Verificar as [cotas do plano gratuito](https://developers.cloudflare.com/workers/platform/limits/). Se a coleta falhar, manter o último dado válido.
2. Entrar com `npx wrangler login`, verificar a conta com `npx wrangler whoami`, deixar o Wrangler criar o armazenamento CLIMA no primeiro deploy e preservar o identificador que ele gravar no wrangler.jsonc. Se necessário, usar `npx wrangler secret put INMET_TOKEN` após confirmar o método de autenticação.
3. O pacote público usa dist-cloud e INMET_ENABLED=false enquanto a autorização estiver pendente. A versão local continua com histórico. Para liberar o histórico após a confirmação, revisar a configuração do modo cloudflare no Vite e na interface, habilitar o INMET no Worker e validar os dados. Executar os testes e publicar com `npm run deploy`. O Worker agenda a consulta no minuto 12 de cada hora UTC, inclusive sem visitas. Em desenvolvimento, Vite consulta as fontes ao iniciar e a cada hora enquanto estiver aberto, com cache em memória. A previsão é buscada sob demanda com cache de uma hora no Worker.
4. Conferir no link público a previsão, a primeira coleta, os horários, o histórico e as falhas de fonte. Usar `npx wrangler tail` para verificar os registros. Se não houver registros recentes, mostrar o atraso. Não declarar que a estação está atualizada com base apenas no sucesso do cron.

## Avaliação

O botão abre o [Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSdtfQCUnmFFIjE0wRDz5LimGZA1lEUUnwAnfCOQWBuakR5fGw/viewform). O endereço pode ser substituído por VITE_FORM_URL antes da compilação. Não incluir coordenadas ou identificadores. O formulário já foi criado e não precisa ser recriado. Nenhuma resposta de teste foi enviada.

Convidar produtores somente após validar o endereço público. Solicitar a escolha da região e a comparação de um intervalo entre anos. Resumir o número de participantes, as dificuldades nas tarefas, a compreensão da cobertura e as sugestões reais. Não presumir parceria ou impacto.




## Publicação de 22 de dezembro de 2026

A [versão pública](https://climacampo-passo-fundo.yuribasso1201.workers.dev) usa o Worker climacampo-passo-fundo e o KV CLIMA já provisionado. Não criar outro namespace. A implantação registrou o agendamento a cada hora no minuto 12. A coleta pública inclui SBPF. O histórico A839 permanece local e a página pública de histórico direciona ao acervo oficial. Para novas publicações usar npm run deploy.

## Guia para avaliação acadêmica

A seção Minha produção inclui 11 fichas de nove culturas. As miniaturas originais do Wikimedia Commons estão em src/fotos. A autoria, licença e origem de cada imagem constam em src/creditos.json e em cada ficha. As fotos ilustram sintomas ou organismos, sem afirmar ocorrência na região.

Os alertas meteorológicos ficam no Início, junto à previsão de sete dias e ao link para os avisos oficiais do INMET. A área Minha produção reúne preços, pragas e doenças, solo e irrigação. Consulte as fontes indicadas em cada tela.

Teste sem credenciais com Node 24, npm ci, npm test e npm run build:cloud. Para testar o painel local com histórico, siga as etapas de importação acima. O teste node scripts/qa-campo.mjs verifica as abas da produção com o servidor local ativo.

## Cotações de Porto Alegre

O [fluxo de coleta](https://github.com/jybass/ClimaCampo/actions/workflows/ceasa.yml) consulta os [boletins da Ceasa/RS](https://ceasa.rs.gov.br/cotacoes-de-precos) a cada hora, no minuto 37. O GitHub pode atrasar execuções. A publicação de novos preços depende da Ceasa. Em repositórios públicos inativos, confira se o agendamento continua habilitado.

A rotina identifica os PDFs pelo mês, data e identificador. Nos dez primeiros dias do mês também verifica o anterior. Um PDF substituído mantendo o mesmo identificador requer reimportação manual. O arquivo src/ceasa.json guarda mínimo, mais frequente e máximo em centavos. Os índices seguem a ordem do catálogo compartilhado src/produtos.json. Preserve essa ordem. O histórico começa em dezembro de 2026 e pode ter lacunas.

O painel consulta o JSON público ao abrir Preços e a cada hora. Se a consulta falhar, mantém a última cópia carregada ou os dados incluídos na compilação. A variação percentual compara os dois últimos preços mais frequentes disponíveis para o mesmo produto e unidade. Cada data no histórico leva ao PDF original.

Para reproduzir em Python 3.12 em ambiente virtual, execute na raiz do projeto

~~~sh
python -m pip install pypdf==6.21.4
python scripts/test_ceasa.py
python scripts/ceasa.py
~~~

### Seleção dos produtos

Os 40 itens incluem variedades comerciais. A seleção considera a importância regional da horticultura e da fruticultura para a agricultura familiar, além da disponibilidade de cotações na Ceasa/RS de Porto Alegre. As referências são a [Radiografia da Agropecuária Gaúcha](https://www.agricultura.rs.gov.br/upload/arquivos/202308/30084432-ebook-rag-2023.pdf#page=30) e o [Painel do Agronegócio do RS](https://dee.rs.gov.br/upload/arquivos/202509/01080503-painel-do-agronegocio-do-rio-grande-do-sul-2025-3.pdf#page=51). Os boletins informam preços de atacado, sem identificar a origem familiar dos produtos. Três valores zerados indicam ausência de cotação para o painel.

### Convite de avaliação

O painel convida o produtor após 45 segundos com a página visível. A contagem reinicia após fechar o mapa e o convite espera a saída dos campos de edição. Fechar o convite pausa novas exibições por 24 horas. Abrir o formulário pelo menu ou pelo convite pausa a exibição por 30 dias, independentemente do envio. O navegador guarda apenas o prazo da pausa na chave climacampo:convite. O nome é opcional e só é informado no Google Forms. Preserve o anonimato de quem deixar o campo vazio e não publique respostas identificadas no repositório.

Para testar o convite após a compilação, execute node scripts/qa-feedback.mjs com o Chrome instalado. O teste simula a passagem do tempo e intercepta as chamadas externas.

### Guia de pragas e doenças

Na aba Preços, cada produto tem um atalho para a ficha da cultura. O guia reúne duas doenças de referência por item comercial, com sinais para observação e links técnicos. Culturas afins e variedades podem compartilhar fichas. A seleção não mede incidência local. A confirmação depende de assistência técnica. As fotos disponíveis mantêm seus créditos e ilustram apenas os casos indicados.

Ao editar o catálogo, vincule a chave do produto em `src/doencas.json`. Execute `npm test` para conferir a cobertura e, após `npm run build:cloud`, use `node scripts/qa-culturas.mjs` com o Chrome instalado para testar navegação, filtros, fotos e largura da tela.
