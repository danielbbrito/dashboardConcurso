import "server-only";

import type { Block } from "@/lib/domain";

export const CATALOG_VERSION = "bcb-ti-2024-edital-v1";
export const SIMULATED_TOPIC = "Simulado";

export const DISCIPLINES = [
  { id: 1, name: "Língua Portuguesa", block: "basico", examItems: 25, displayOrder: 1 },
  { id: 2, name: "Noções de Lógica e Estatística", block: "basico", examItems: 10, displayOrder: 2 },
  { id: 3, name: "Direito Administrativo", block: "basico", examItems: 5, displayOrder: 3 },
  { id: 4, name: "Fundamentos de Macro e Microeconomia", block: "basico", examItems: 10, displayOrder: 4 },
  { id: 5, name: "Ciência de Dados", block: "especifico", examItems: 14, displayOrder: 5 },
  { id: 6, name: "Segurança da Informação", block: "especifico", examItems: 7, displayOrder: 6 },
  { id: 7, name: "Engenharia de Software", block: "especifico", examItems: 24, displayOrder: 7 },
  { id: 8, name: "Infraestrutura em TI", block: "especifico", examItems: 17, displayOrder: 8 },
  { id: 9, name: "Bancos de Dados", block: "especifico", examItems: 4, displayOrder: 9 },
  { id: 10, name: "Gestão em TI", block: "especifico", examItems: 4, displayOrder: 10 },
] as const satisfies ReadonlyArray<{
  id: number;
  name: string;
  block: Block;
  examItems: number;
  displayOrder: number;
}>;

/**
 * Edital nº 1/2026, Auditor, Perfil 3. The names of disciplines, topics and subtopics are the wording
 * of the edital; only the first letter may change, to upper case. In the Perfil 3 each sentence is a
 * topic: its title when there is one before a colon, otherwise the whole sentence.
 *
 * `name` is what the screens show. `databaseName` is what `disciplinas.nome` holds: shorter names, and
 * a suffix where that column, which is UNIQUE, already has the 2024 discipline of the same name.
 */
export const DISCIPLINES_2026 = [
  { id: 11, name: "Língua Portuguesa", databaseName: "Língua Portuguesa (2026)", block: "basico", examItems: 10, displayOrder: 11 },
  { id: 12, name: "Língua Inglesa", databaseName: "Língua Inglesa", block: "basico", examItems: 8, displayOrder: 12 },
  { id: 13, name: "Raciocínio Lógico Matemático", databaseName: "Raciocínio Lógico Matemático", block: "basico", examItems: 6, displayOrder: 13 },
  { id: 14, name: "Legislação e Ética", databaseName: "Legislação e Ética", block: "basico", examItems: 6, displayOrder: 14 },
  { id: 15, name: "Fundamentos, arquitetura, modelagem e bancos de dados", databaseName: "Fundamentos e Bancos de Dados", block: "especifico", examItems: 10, displayOrder: 15 },
  { id: 16, name: "Programação e engenharia de software aplicada a dados", databaseName: "Programação e Eng. de Software", block: "especifico", examItems: 6, displayOrder: 16 },
  { id: 17, name: "Engenharia, integração e processamento de dados", databaseName: "Engenharia de Dados", block: "especifico", examItems: 8, displayOrder: 17 },
  { id: 18, name: "Probabilidade, estatística, econometria e inferência", databaseName: "Probabilidade e Estatística", block: "especifico", examItems: 10, displayOrder: 18 },
  { id: 19, name: "Análise, inteligência de negócios e visualização de dados", databaseName: "Análise, BI e Visualização", block: "especifico", examItems: 6, displayOrder: 19 },
  { id: 20, name: "Aprendizado de máquina, ciência de dados e inteligência artificial", databaseName: "Aprendizado de Máquina e IA", block: "especifico", examItems: 8, displayOrder: 20 },
  { id: 21, name: "Qualidade, governança, privacidade, segurança, ética e IA responsável", databaseName: "Governança, Privacidade e Segurança", block: "especifico", examItems: 6, displayOrder: 21 },
  { id: 22, name: "Inteligência de decisão, setor público e contexto institucional", databaseName: "Decisão e Setor Público", block: "especifico", examItems: 6, displayOrder: 22 },
] as const satisfies ReadonlyArray<{
  id: number;
  name: string;
  databaseName: string;
  block: Block;
  examItems: number;
  displayOrder: number;
}>;

type TopicEntry = readonly [topic: string, subtopics: readonly string[]];

// Both editais list exactly the same content for this discipline.
const PORTUGUESE_TOPICS: readonly TopicEntry[] = [
  ["Compreensão e interpretação de textos de gêneros variados", []],
  ["Reconhecimento de tipos e gêneros textuais", []],
  ["Domínio da ortografia oficial", []],
  ["Domínio dos mecanismos de coesão textual", [
    "Emprego de elementos de referenciação, substituição e repetição, de conectores e de outros elementos de sequenciação textual",
    "Emprego de tempos e modos verbais",
  ]],
  ["Domínio da estrutura morfossintática do período", [
    "Emprego das classes de palavras",
    "Relações de coordenação entre orações e entre termos da oração",
    "Relações de subordinação entre orações e entre termos da oração",
    "Emprego dos sinais de pontuação",
    "Concordância verbal e nominal",
    "Regência verbal e nominal",
    "Emprego do sinal indicativo de crase",
    "Colocação dos pronomes átonos",
  ]],
  ["Reescrita de frases e parágrafos do texto", [
    "Significação das palavras",
    "Substituição de palavras ou de trechos de texto",
    "Reorganização da estrutura de orações e de períodos do texto",
    "Reescrita de textos de diferentes gêneros e níveis de formalidade",
  ]],
];

export const TOPIC_CATALOG: Readonly<Record<number, readonly TopicEntry[]>> = {
  1: PORTUGUESE_TOPICS,
  2: [
    ["Raciocínio lógico", [
      "Estruturas lógicas",
      "Lógica de argumentação: analogias, inferências, deduções e conclusões",
    ]],
    ["Lógica sentencial (ou proposicional)", [
      "Proposições simples e compostas",
      "Tabelas-verdade",
      "Equivalências",
      "Leis de Morgan; problemas",
    ]],
    ["Noções de estatística", [
      "População e amostra",
      "Histogramas e curvas de frequência",
      "Medidas de posição: média, moda, mediana e separatrizes",
      "Medidas de dispersão absoluta e relativa",
      "Probabilidade condicional, independência",
      "Variável aleatória e funções de distribuição",
    ]],
  ],
  3: [
    ["Administração pública: princípios básicos", ["Administração direta e indireta"]],
    ["Poderes administrativos", [
      "Espécies de poder: hierárquico, disciplinar, regulamentar, de polícia e normativo",
      "Uso e abuso do poder",
    ]],
    ["Organização administrativa brasileira", [
      "Serviços públicos: conceito e princípios",
      "Autarquias, agências reguladoras, agências executivas, fundações públicas, empresas públicas, sociedades de economia mista",
    ]],
    ["Ato administrativo", [
      "Conceito, requisitos e atributos",
      "Comunicação dos atos administrativos",
      "Anulação, revogação e convalidação",
      "Discricionariedade e vinculação",
    ]],
    ["Servidores públicos: cargo, emprego e função públicos", [
      "Lei nº 8.112/1990 (Regime Jurídico dos Servidores Públicos Civis da União) e alterações",
      "Disposições preliminares",
      "Provimento, vacância, remoção, redistribuição e substituição",
      "Direitos e vantagens",
      "Regime disciplinar",
      "Seguridade social do servidor: aposentadoria e pensão civil",
      "Processo administrativo disciplinar",
    ]],
    ["Improbidade administrativa", []],
    ["Código de Ética Profissional do Servidor Público Civil do Poder Executivo Federal (Decreto nº 1.171/1994)", []],
    ["Código de Conduta da Alta Administração Federal", []],
    ["Lei de conflito de interesses (Lei nº 11.813/2013)", []],
    ["Lei de Acesso à Informação (Lei nº 12.527/2011)", []],
    ["Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais)", []],
  ],
  4: [
    ["Macroeconomia", [
      "Contas nacionais",
      "Agregados monetários",
      "Multiplicador monetário, criação e destruição de moeda",
      "Contas do sistema monetário",
      "Balanço de pagamentos",
    ]],
    ["Microeconomia", [
      "Estrutura de mercado",
      "Formas de organização da atividade econômica, o papel dos preços, custo de oportunidade e fronteiras das possibilidades de produção",
      "Oferta e demanda",
      "Curvas de indiferença",
      "Restrição orçamentária",
      "Equilíbrio do consumidor",
      "Efeitos preço, renda e substituição",
      "Curva de demanda",
      "Elasticidade da demanda",
    ]],
  ],
  5: [
    ["Aprendizado de Máquina", []],
    ["Deep learning", []],
    ["Processamento de linguagem natural", []],
    ["Big data", []],
    ["Qualidade de Dados", []],
    ["Tipos de Aprendizado: Supervisionado, Não Supervisionado, Semi Supervisionado, Por Reforço, Por Transferência", []],
    ["Grandes Modelos de Linguagem (LLM), IA Generativa", []],
    ["Redes Neurais", []],
    ["MLOps: Gestão de código, treinamento, implantação, monitoramento e versionamento de modelos, automação do ciclo de produção", []],
    ["Governança e Ética na IA: Transparência, Responsabilidade, Explicabilidade, Privacidade, Segurança, Viés", []],
  ],
  6: [
    ["Gestão de Identidades e Acesso: Autenticação e Autorização, Single Sign-On (SSO), Security Assertion Markup Language (SAML), OAuth2 e OpenId Connect", []],
    ["Privacidade e segurança por padrão", []],
    ["Principais tipos de ataques e vulnerabilidades", []],
    ["Controles e testes de segurança para aplicações Web e Web Services", []],
    ["Múltiplos Fatores de Autenticação (MFA)", []],
    ["Soluções para Segurança da Informação: Firewall, Intrusion Detection System (IDS), Intrusion Prevention System (IPS), Security Information and Event Management (SIEM), Proxy, Identity Access Management (IAM), Privileged Access Management (PAM), Antivírus, Antispam", []],
    ["Frameworks de segurança da informação e segurança cibernética, como, por exemplo, MITRE ATT&CK, CIS Controls e NIST CyberSecurity Framework (NIST CSF)", []],
    ["Tratamento de Incidentes Cibernéticos", []],
    ["Assinatura e certificação digital, criptografia e proteção de dados em trânsito e em repouso", []],
    ["Segurança em nuvens e de contêineres", []],
  ],
  7: [
    ["Arquitetura de sistemas web: protocolo HTTP, HTTP/2, gRPC, WebSockets, TLS, servidores proxy, cache, DNS, balanceamento de carga, tolerância a falhas e escalabilidade em sistemas web", []],
    ["Princípios e práticas de DevOps e DevSecOps, integração e entrega contínuas (CI/CD)", []],
    ["Técnicas de desenvolvimento seguro", []],
    ["Testes de software: Testes unitários, Testes de Integração, TDD, BDD", []],
    ["Arquiteturas em camadas, baseada em serviços, microsserviços (orquestração de serviços e API gateway), orientação a eventos, cliente-servidor, serverless", []],
    ["Práticas de UX e UI design", []],
    ["Programação assíncrona", []],
    ["RESTful e GraphQL", []],
    ["Web services", []],
    ["Padrões: GoF e GRASP", []],
    ["Git", []],
    ["Python e Java", []],
    ["Transações distribuídas", []],
    ["Distributed Ledger Technology (DLT)", []],
  ],
  8: [
    ["Conceitos de infraestrutura como código e automação de infraestrutura de TI", []],
    ["Docker, Kubernetes: boas práticas para infraestrutura e orquestração de containers", []],
    ["Serviços de Rede Microsoft Windows Server: DNS, DHCP, Radius, Autenticação, Certificados, Active Directory (AD)", []],
    ["Monitoração, observabilidade e análise de sistemas em produção por meio do uso de ferramentas de monitoramento e logging, como o Nagios, Prometheus, Grafana, Elasticsearch, Kibana, Application Performance Monitoring (APM), entre outras", []],
    ["Protocolos da camada de aplicação, como Simple Mail Transfer Protocol (SMTP), Hypertext Transfer Protocol (HTTP), Hypertext Transfer Protocol (HTTPS), SSL/TLS, Lightweight Directory Access Protocol (LDAP), Network File System (NFS), Server Message Block (SMB)", []],
    ["Tolerância a falhas e continuidade de operação", []],
    ["Implantação e administração de serviços de nuvem (IaaS, PaaS e SaaS)", []],
    ["Administração e gerenciamento de ambientes de virtualização", []],
    ["Administração e operação de sistemas operacionais Microsoft Windows Server e Linux", []],
    ["Conceitos de LAN, WAN e SDN", []],
    ["Conceitos e ferramentas de orquestração e automação de infraestrutura: Puppet, Ansible", []],
  ],
  9: [
    ["SGBDs SQL e NOSQL", []],
    ["Modelagens de dados: relacional, multidimensional, nosql", []],
    ["SQL (Procedural Language / Structured Query Language)", []],
    ["Arquitetura de Inteligência de Negócio: DataWarehouse, DataMart, DataLake, DataMesh", []],
  ],
  10: [["Kanban", []], ["Scrum", []], ["Governança de Dados", []], ["ITIL v4", []]],
  11: PORTUGUESE_TOPICS,
  12: [
    ["Compreensão e interpretação de textos em língua inglesa", [
      "Vocabulário e estruturas gramaticais relevantes à construção dos sentidos do texto",
      "Identificação de ideias principais e secundárias",
      "Identificação de informações explícitas e implícitas e realização de inferências",
      "Relações entre informações e ideias apresentadas em um mesmo texto ou em textos distintos",
    ]],
  ],
  13: [
    ["Lógica", [
      "Proposições",
      "Conectivos",
      "Equivalências lógicas",
      "Quantificadores e predicados",
    ]],
    ["Conjuntos e suas operações, diagramas", ["Conjuntos e suas operações", "Diagramas"]],
    ["Números inteiros, racionais e reais e suas operações, porcentagem e juros", [
      "Números inteiros, racionais e reais e suas operações",
      "Porcentagem e juros",
    ]],
    ["Proporcionalidade direta e inversa", []],
    ["Medidas de comprimento, área, volume, massa e tempo", []],
    ["Estrutura lógica de relações arbitrárias entre pessoas, lugares, objetos ou eventos fictícios; dedução de novas informações das relações fornecidas e avaliação das condições usadas para estabelecer a estrutura daquelas relações", [
      "Estrutura lógica de relações arbitrárias entre pessoas, lugares, objetos ou eventos fictícios",
      "Dedução de novas informações das relações fornecidas",
      "Avaliação das condições usadas para estabelecer a estrutura daquelas relações",
    ]],
    ["Compreensão e análise da lógica de uma situação, utilizando as funções intelectuais", [
      "Raciocínio verbal",
      "Raciocínio matemático",
      "Raciocínio sequencial",
      "Orientação espacial e temporal",
      "Formação de conceitos",
      "Discriminação de elementos",
    ]],
    ["Compreensão de dados apresentados em gráficos e tabelas", []],
    ["Raciocínio lógico envolvendo problemas aritméticos, geométricos e matriciais", []],
    ["Problemas de contagem e noções de probabilidade", []],
    ["Geometria básica", [
      "Ângulos",
      "Triângulos",
      "Polígonos",
      "Distâncias",
      "Proporcionalidade",
      "Perímetro e área",
    ]],
    ["Noções de estatística", ["Média", "Moda", "Mediana", "Desvio padrão"]],
    ["Plano cartesiano", ["Sistema de coordenadas", "Distância"]],
    ["Problemas de lógica e raciocínio", []],
  ],
  14: [
    ["Princípios Éticos da Administração Pública", [
      "Princípios constitucionais da Administração Pública",
      "Moralidade administrativa e interesse público",
      "Probidade e integridade",
      "Conflito de interesses",
    ]],
    ["Responsabilidade e Regime Funcional do Servidor Público", [
      "Deveres e vedações",
      "Responsabilização administrativa, civil e penal",
      "Processo administrativo disciplinar e sanções",
    ]],
    ["Improbidade Administrativa", [
      "Atos de improbidade administrativa",
      "Responsabilização por atos de improbidade",
      "Aplicação da legislação em situações concretas",
    ]],
    ["Responsabilização de Pessoas Jurídicas por Atos Contra a Administração Pública", [
      "Responsabilidade objetiva",
      "Atos lesivos contra a Administração Pública",
      "Acordo de leniência e programas de integridade",
    ]],
    ["Legislação", [
      "Lei nº 8.429/1992 e suas alterações (Lei de Improbidade Administrativa)",
      "Lei nº 12.846/2013 e suas alterações (Lei Anticorrupção)",
      "Lei nº 8.112/1990 e suas alterações (Institui o Regime Jurídico dos Servidores Públicos Civis da União, das autarquias, inclusive as em regime especial, e das fundações públicas federais)",
    ]],
  ],
  15: [
    ["Conceitos de dado, informação, conhecimento, evidência e inteligência; dados estruturados, semiestruturados e não estruturados; dados cadastrais, transacionais, analíticos, geoespaciais, temporais, mestres e de referência", [
      "Conceitos de dado, informação, conhecimento, evidência e inteligência",
      "Dados estruturados, semiestruturados e não estruturados",
      "Dados cadastrais, transacionais, analíticos, geoespaciais, temporais, mestres e de referência",
    ]],
    ["Ciclo de vida dos dados", [
      "Criação, aquisição, ingestão, armazenamento, processamento, uso, compartilhamento, retenção e descarte",
      "Fontes internas e externas",
      "Dados abertos, públicos e de acesso restrito",
    ]],
    ["Metadados técnicos, operacionais e de negócio; catálogo, glossário, dicionário, linhagem, proveniência, rastreabilidade e auditabilidade", [
      "Metadados técnicos, operacionais e de negócio",
      "Catálogo, glossário, dicionário, linhagem, proveniência, rastreabilidade e auditabilidade",
    ]],
    ["Arquiteturas e plataformas de dados", [
      "Data warehouse, data mart, data lake, lakehouse e data mesh",
      "Processamento transacional e analítico",
      "Arquiteturas híbridas e em nuvem",
    ]],
    ["Modelagem conceitual, lógica e física; modelo entidade-relacionamento; entidades, atributos, relacionamentos, cardinalidade, integridade referencial, normalização e desnormalização", [
      "Modelagem conceitual, lógica e física",
      "Modelo entidade-relacionamento",
      "Entidades, atributos, relacionamentos, cardinalidade, integridade referencial, normalização e desnormalização",
    ]],
    ["Modelagem dimensional", [
      "Fatos",
      "Dimensões",
      "Esquemas estrela e floco de neve",
      "Dimensões lentamente mutáveis",
      "Indicadores",
    ]],
    ["Bancos relacionais e não relacionais", [
      "Documentos, chave-valor, colunar, grafos, séries temporais, bancos distribuídos e em memória",
      "Transações, propriedades ACID, concorrência, bloqueios, recuperação, índices e particionamento",
    ]],
    ["SQL", [
      "DDL, DML, DQL e DCL",
      "Seleção, filtragem, agregação, junções, subconsultas, CTEs, operações de conjunto, funções de texto, data, conversão, agregação e janela",
      "Views, tabelas temporárias, procedimentos e funções",
      "Planos de execução e otimização de consultas",
    ]],
  ],
  16: [
    ["Lógica de programação; algoritmos e complexidade; tipos e estruturas de dados; busca, ordenação e hashing; funções, módulos, pacotes, orientação a objetos e programação funcional", [
      "Lógica de programação",
      "Algoritmos e complexidade",
      "Tipos e estruturas de dados",
      "Busca, ordenação e hashing",
      "Funções, módulos, pacotes, orientação a objetos e programação funcional",
    ]],
    ["Python aplicado à coleta, preparação, exploração, análise e modelagem de dados; NumPy, pandas, SciPy, statsmodels e scikit-learn; leitura e gravação de arquivos; consumo de APIs; automação, tratamento de exceções, depuração e otimização", [
      "Python aplicado à coleta, preparação, exploração, análise e modelagem de dados",
      "NumPy, pandas, SciPy, statsmodels e scikit-learn",
      "Leitura e gravação de arquivos",
      "Consumo de APIs",
      "Automação, tratamento de exceções, depuração e otimização",
    ]],
    ["Programação em R aplicada à coleta, preparação, exploração, análise e modelagem de dados; tidyverse (dplyr, tidyr, readr e purrr), data.table, ggplot2, Shiny, caret, tidymodels, forecast, survival e mlr3; leitura e gravação de arquivos; consumo de APIs; automação, tratamento de exceções, depuração e otimização", [
      "Programação em R aplicada à coleta, preparação, exploração, análise e modelagem de dados",
      "tidyverse (dplyr, tidyr, readr e purrr), data.table, ggplot2, Shiny, caret, tidymodels, forecast, survival e mlr3",
      "Leitura e gravação de arquivos",
      "Consumo de APIs",
      "Automação, tratamento de exceções, depuração e otimização",
    ]],
    ["Controle de versão com Git", [
      "Repositórios, commits, branches, merges, pull requests, code review e resolução de conflitos",
      "Organização e documentação de projetos",
    ]],
    ["Testes unitários, de integração, regressão e qualidade de dados; ambientes virtuais, dependências, notebooks e scripts; reprodutibilidade; noções de integração e entrega contínuas, contêineres Docker e orquestração com Kubernetes", [
      "Testes unitários, de integração, regressão e qualidade de dados",
      "Ambientes virtuais, dependências, notebooks e scripts",
      "Reprodutibilidade",
      "Noções de integração e entrega contínuas, contêineres Docker e orquestração com Kubernetes",
    ]],
  ],
  17: [
    ["ETL e ELT; extração, transformação, carga, validação, reconciliação e captura de alterações; pipelines em lote, tempo real e streaming; orquestração, agendamento e dependências, inclusive conceitos de Apache Airflow", [
      "ETL e ELT",
      "Extração, transformação, carga, validação, reconciliação e captura de alterações",
      "Pipelines em lote, tempo real e streaming",
      "Orquestração, agendamento e dependências, inclusive conceitos de Apache Airflow",
    ]],
    ["Integração por arquivos, APIs REST, mensageria e eventos; formatos CSV, JSON, XML e Parquet; filas, tópicos, publicação e assinatura; conceitos de Apache Kafka", [
      "Integração por arquivos, APIs REST, mensageria e eventos",
      "Formatos CSV, JSON, XML e Parquet",
      "Filas, tópicos, publicação e assinatura",
      "Conceitos de Apache Kafka",
    ]],
    ["Processamento distribuído e Big Data", [
      "Volume, variedade e velocidade",
      "Apache Spark, RDD, DataFrame, Spark SQL, particionamento, shuffle e avaliação preguiçosa",
      "Noções de Hadoop, HDFS, MapReduce, YARN e Hive",
    ]],
    ["Observabilidade de pipelines", [
      "Logs, métricas, alertas e rastreamento",
      "Idempotência, repetição, recuperação, escalabilidade, disponibilidade e resiliência",
      "DataOps e operação segura em escala",
    ]],
    ["Computação em nuvem", [
      "Modelos de serviço e implantação",
      "Armazenamento, bancos e serviços analíticos gerenciados",
      "Serverless, elasticidade, custos, continuidade, portabilidade e conformidade",
    ]],
  ],
  18: [
    ["População, amostra, parâmetros, estatísticas, tipos de variáveis e escalas; estatística descritiva; medidas de posição, dispersão, forma e associação; distribuições de frequência", [
      "População, amostra, parâmetros, estatísticas, tipos de variáveis e escalas",
      "Estatística descritiva",
      "Medidas de posição, dispersão, forma e associação",
      "Distribuições de frequência",
    ]],
    ["Probabilidade, probabilidade condicionada, independência, teorema de Bayes, esperança e variância; variáveis aleatórias e distribuições normal, binomial, Poisson, t de Student e qui-quadrado", [
      "Probabilidade, probabilidade condicionada, independência, teorema de Bayes, esperança e variância",
      "Variáveis aleatórias e distribuições normal, binomial, Poisson, t de Student e qui-quadrado",
    ]],
    ["Amostragem, viés e erro amostral; estimação pontual e intervalar; intervalos de confiança; testes de hipóteses paramétricos e não paramétricos; p-valor, erros tipos I e II, significância e poder", [
      "Amostragem, viés e erro amostral",
      "Estimação pontual e intervalar",
      "Intervalos de confiança",
      "Testes de hipóteses paramétricos e não paramétricos",
      "p-valor, erros tipos I e II, significância e poder",
    ]],
    ["Econometria aplicada", [
      "Regressão linear simples e múltipla, regressão logística e modelos lineares generalizados",
      "Pressupostos, resíduos, multicolinearidade e diagnóstico, dados em painel",
    ]],
    ["Séries temporais", [
      "Tendência",
      "Sazonalidade",
      "Estacionariedade",
      "Modelos ARIMA",
    ]],
    ["Análise de sobrevivência", ["Censura", "Kaplan-Meier", "Modelo de Cox"]],
    ["Inferência causal", [
      "Propensity score matching",
      "Diferenças-em-diferenças",
      "Regression discontinuity",
      "Synthetic control",
    ]],
    ["Desenho de experimentos, testes A/B, métodos de reamostragem, associação, interpretação crítica e comunicação de incertezas", [
      "Desenho de experimentos",
      "Testes A/B",
      "Métodos de reamostragem",
      "Associação, interpretação crítica e comunicação de incertezas",
    ]],
    ["Noções de teoria de valores extremos", [
      "Distribuições generalizadas de valores extremos e de Pareto",
      "Excessos acima de um limiar e escolha do limiar",
    ]],
  ],
  19: [
    ["Análise exploratória", [
      "Distribuições, relações, padrões, tendências, segmentações, anomalias e análise temporal",
      "Tratamento de valores ausentes, extremos, inválidos e duplicados",
      "Normalização e padronização",
    ]],
    ["Formulação e verificação de hipóteses analíticas; construção e validação de indicadores e KPIs de resultado, processo, risco, eficácia, eficiência e efetividade", [
      "Formulação e verificação de hipóteses analíticas",
      "Construção e validação de indicadores e KPIs de resultado, processo, risco, eficácia, eficiência e efetividade",
    ]],
    ["Princípios de percepção e representação visual; seleção de gráficos, escalas, eixos, cores, rótulos e destaques; visualizações estatísticas, temporais e geográficas; acessibilidade e prevenção de distorções", [
      "Princípios de percepção e representação visual",
      "Seleção de gráficos, escalas, eixos, cores, rótulos e destaques",
      "Visualizações estatísticas, temporais e geográficas",
      "Acessibilidade e prevenção de distorções",
    ]],
    ["Business Intelligence e Power BI", [
      "Modelagem, relacionamentos, medidas e DAX",
      "Painéis operacionais, táticos, executivos e estratégicos",
      "Interatividade, filtros e detalhamento",
    ]],
    ["Storytelling com dados; comunicação de resultados, riscos, limitações e incertezas para públicos técnicos e executivos; avaliação crítica de estudos, painéis e produtos analíticos", [
      "Storytelling com dados",
      "Comunicação de resultados, riscos, limitações e incertezas para públicos técnicos e executivos",
      "Avaliação crítica de estudos, painéis e produtos analíticos",
    ]],
  ],
  20: [
    ["Aprendizado supervisionado, não supervisionado, semissupervisionado e noções de aprendizado por reforço; problemas de classificação, regressão, agrupamento, recomendação e detecção de anomalias", [
      "Aprendizado supervisionado, não supervisionado, semissupervisionado e noções de aprendizado por reforço",
      "Problemas de classificação, regressão, agrupamento, recomendação e detecção de anomalias",
    ]],
    ["Preparação e divisão de dados; engenharia, seleção e redução de atributos; codificação, normalização e padronização; prevenção de vazamento de dados", [
      "Preparação e divisão de dados",
      "Engenharia, seleção e redução de atributos",
      "Codificação, normalização e padronização",
      "Prevenção de vazamento de dados",
    ]],
    ["Modelos", [
      "Regressão linear e logística, k-NN, naive Bayes, SVM, árvores de decisão, random forest, gradient boosting, XGBoost e LightGBM",
      "k-means, agrupamento hierárquico e DBSCAN",
      "PCA",
    ]],
    ["Treinamento, validação e teste; validação cruzada; ajuste de hiperparâmetros; regularização L1 e L2; sobreajuste, subajuste e compromisso viés-variância", [
      "Treinamento, validação e teste",
      "Validação cruzada",
      "Ajuste de hiperparâmetros",
      "Regularização L1 e L2",
      "Sobreajuste, subajuste e compromisso viés-variância",
    ]],
    ["Métricas de classificação, regressão e agrupamento", [
      "Matriz de confusão, acurácia, precisão, revocação, especificidade, F1, ROC-AUC, curva precisão-revocação e RMSE",
      "Desbalanceamento de classes",
    ]],
    ["Interpretabilidade e explicabilidade, inclusive importância de atributos e SHAP; robustez, estabilidade, generalização e mitigação de vieses", [
      "Interpretabilidade e explicabilidade, inclusive importância de atributos e SHAP",
      "Robustez, estabilidade, generalização e mitigação de vieses",
    ]],
    ["Ciclo de vida de modelos", [
      "Rastreamento de experimentos, versionamento, implantação, monitoramento, drift de dados e de conceito",
      "Conceitos de MLflow e MLOps",
    ]],
    ["Fundamentos de inteligência artificial, redes neurais e aprendizado profundo; backpropagation, funções de ativação, CNN e RNN; noções de PyTorch", [
      "Fundamentos de inteligência artificial, redes neurais e aprendizado profundo",
      "Backpropagation, funções de ativação, CNN e RNN",
      "Noções de PyTorch",
    ]],
    ["Processamento de linguagem natural", [
      "Tokenização, bag of words, TF-IDF, classificação de texto e reconhecimento de entidades",
      "Arquitetura Transformer e mecanismo de atenção",
    ]],
    ["Modelos de linguagem de grande porte, pré-treinamento, fine-tuning e alinhamento; embeddings, similaridade de cosseno, busca semântica e bancos vetoriais", [
      "Modelos de linguagem de grande porte, pré-treinamento, fine-tuning e alinhamento",
      "Embeddings, similaridade de cosseno, busca semântica e bancos vetoriais",
    ]],
    ["Geração aumentada por recuperação", [
      "Chunking, recuperação, reranking, grounding e geração fundamentada",
      "Avaliação de RAG e de sistemas generativos",
    ]],
    ["Engenharia de prompts", [
      "Aprendizado em contexto, few-shot, saídas estruturadas e critérios de verificação",
      "Agentes de IA, uso de ferramentas, memória, planejamento, orquestração e sistemas multiagentes",
    ]],
    ["IA multimodal e modelos de difusão em nível conceitual; avaliação de respostas, benchmarks e limitações de abordagens automatizadas de avaliação", [
      "IA multimodal e modelos de difusão em nível conceitual",
      "Avaliação de respostas, benchmarks e limitações de abordagens automatizadas de avaliação",
    ]],
    ["Alucinações, erros factuais, vieses, injeção de prompts, vazamento de dados, guardrails, supervisão humana, rastreabilidade e verificação independente de resultados e códigos sugeridos por IA", [
      "Alucinações, erros factuais, vieses, injeção de prompts, vazamento de dados, guardrails, supervisão humana, rastreabilidade",
      "Verificação independente de resultados e códigos sugeridos por IA",
    ]],
  ],
  21: [
    ["Dimensões da qualidade", [
      "Exatidão ou acurácia, completude, consistência, validade, unicidade, integridade, atualidade e tempestividade",
      "Perfilamento, regras, indicadores e monitoramento",
    ]],
    ["Limpeza, padronização, enriquecimento, reconciliação, detecção de anomalias, causa-raiz, gestão de incidentes, controles e trilhas de auditoria; qualidade aplicada a modelos analíticos e de IA", [
      "Limpeza, padronização, enriquecimento, reconciliação, detecção de anomalias, causa-raiz, gestão de incidentes, controles e trilhas de auditoria",
      "Qualidade aplicada a modelos analíticos e de IA",
    ]],
    ["Princípios, estruturas e modelos operacionais de governança; papéis de data owner, data steward, custodiante e usuário; políticas, padrões, comitês e mecanismos de decisão; fundamentos do DAMA-DMBOK", [
      "Princípios, estruturas e modelos operacionais de governança",
      "Papéis de data owner, data steward, custodiante e usuário",
      "Políticas, padrões, comitês e mecanismos de decisão",
      "Fundamentos do DAMA-DMBOK",
    ]],
    ["Gestão de metadados, dados mestres e de referência, catálogo, glossário, linhagem, acesso, compartilhamento, ciclo de vida e produtos de dados", [
      "Gestão de metadados, dados mestres e de referência",
      "Catálogo, glossário, linhagem, acesso, compartilhamento, ciclo de vida e produtos de dados",
    ]],
    ["Governança de modelos analíticos e de IA; risco de modelos, documentação, validação, monitoramento, prestação de contas, maturidade e geração de valor", [
      "Governança de modelos analíticos e de IA",
      "Risco de modelos, documentação, validação, monitoramento, prestação de contas, maturidade e geração de valor",
    ]],
    ["Lei nº 13.709/2018, Lei Geral de Proteção de Dados Pessoais", [
      "Princípios",
      "Bases legais",
      "Direitos dos titulares",
      "Agentes de tratamento",
      "Encarregado",
      "Compartilhamento",
      "Registro de operações",
      "Incidentes e responsabilização",
    ]],
    ["Privacidade desde a concepção e por padrão; necessidade, adequação e minimização; anonimização, pseudonimização, mascaramento e tokenização; proteção em análises, modelos e ambientes de teste", [
      "Privacidade desde a concepção e por padrão",
      "Necessidade, adequação e minimização",
      "Anonimização, pseudonimização, mascaramento e tokenização",
      "Proteção em análises, modelos e ambientes de teste",
    ]],
    ["Confidencialidade, integridade, disponibilidade, autenticidade e não repúdio; classificação da informação; criptografia, gestão de chaves e segredos; cópias de segurança, continuidade e resposta a incidentes", [
      "Confidencialidade, integridade, disponibilidade, autenticidade e não repúdio",
      "Classificação da informação",
      "Criptografia, gestão de chaves e segredos",
      "Cópias de segurança, continuidade e resposta a incidentes",
    ]],
    ["Gestão de identidades e acessos; RBAC, ABAC, privilégio mínimo e segregação de funções; segurança de APIs, bancos, pipelines, nuvem, repositórios e cadeia de suprimentos; noções de Zero Trust e ISO/IEC 27001 e 27002", [
      "Gestão de identidades e acessos",
      "RBAC, ABAC, privilégio mínimo e segregação de funções",
      "Segurança de APIs, bancos, pipelines, nuvem, repositórios e cadeia de suprimentos",
      "Noções de Zero Trust e ISO/IEC 27001 e 27002",
    ]],
    ["Ética e IA responsável", [
      "Justiça, equidade, não discriminação, transparência, explicabilidade, robustez, supervisão humana e prestação de contas",
      "Avaliação de impacto algorítmico, limites da automação e gestão de riscos durante o ciclo de vida",
    ]],
  ],
  22: [
    ["Definição, estruturação e decomposição de problemas; tradução de necessidades de negócio em perguntas analíticas; hipóteses, premissas, restrições e incertezas", [
      "Definição, estruturação e decomposição de problemas",
      "Tradução de necessidades de negócio em perguntas analíticas",
      "Hipóteses, premissas, restrições e incertezas",
    ]],
    ["Análise de cenários, sensibilidade e alternativas; análise multicritério; pesquisa operacional, otimização, simulação e análises preditiva e prescritiva; decisão sob risco e incerteza", [
      "Análise de cenários, sensibilidade e alternativas",
      "Análise multicritério",
      "Pesquisa operacional, otimização, simulação e análises preditiva e prescritiva",
      "Decisão sob risco e incerteza",
    ]],
    ["Avaliação de impacto, priorização de casos de uso, critérios de sucesso e recomendações baseadas em evidências; documentação das decisões e de suas justificativas", [
      "Avaliação de impacto, priorização de casos de uso, critérios de sucesso e recomendações baseadas em evidências",
      "Documentação das decisões e de suas justificativas",
    ]],
    ["Princípios da administração pública; transparência, prestação de contas, controle, governo digital, gestão de riscos, planejamento, gestão por resultados e geração de valor público", [
      "Princípios da administração pública",
      "Transparência, prestação de contas, controle, governo digital, gestão de riscos, planejamento, gestão por resultados e geração de valor público",
    ]],
    ["Formulação, implementação, monitoramento e avaliação de políticas públicas; uso de evidências e indicadores de eficácia, eficiência e efetividade", [
      "Formulação, implementação, monitoramento e avaliação de políticas públicas",
      "Uso de evidências e indicadores de eficácia, eficiência e efetividade",
    ]],
    ["Aplicações de dados e IA em supervisão, regulação, fiscalização, riscos, estabilidade financeira, políticas públicas e processos institucionais; cultura orientada a dados, colaboração multidisciplinar e gestão da mudança", [
      "Aplicações de dados e IA em supervisão, regulação, fiscalização, riscos, estabilidade financeira, políticas públicas e processos institucionais",
      "Cultura orientada a dados, colaboração multidisciplinar e gestão da mudança",
    ]],
    ["Métodos, Técnicas e Ferramentas de Gestão de Projetos e Gerenciamento de Processos; Planejamento Estratégico e Monitoramento de Indicadores", [
      "Métodos, Técnicas e Ferramentas de Gestão de Projetos e Gerenciamento de Processos",
      "Planejamento Estratégico e Monitoramento de Indicadores",
    ]],
  ],
};

export function topicsForDiscipline(disciplineId: number): readonly TopicEntry[] {
  return TOPIC_CATALOG[disciplineId] ?? [];
}

export function catalogForDisciplines(disciplineIds: readonly number[]): Record<string, readonly TopicEntry[]> {
  return Object.fromEntries(disciplineIds.map((id) => [id, topicsForDiscipline(id)]));
}

export function subtopicsForTopic(disciplineId: number, topic: string): readonly string[] {
  return topicsForDiscipline(disciplineId).find(([name]) => name === topic)?.[1] ?? [];
}

/** Screens show the catalog name; the database name of a 2026 discipline may differ. */
export function disciplineDisplayName(disciplineId: number, storedName: string): string {
  return DISCIPLINES_2026.find(({ id }) => id === disciplineId)?.name ?? storedName;
}

export function isCatalogTopic(disciplineId: number, topic: string): boolean {
  return topicsForDiscipline(disciplineId).some(([name]) => name === topic);
}
