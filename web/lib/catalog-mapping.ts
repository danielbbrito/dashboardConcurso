import "server-only";

import { DISCIPLINES_2026, topicsForDiscipline } from "@/lib/catalog";

export type AreaId = (typeof DISCIPLINES_2026)[number]["id"];
/** `null` is "Fora do edital 2026". */
type Area = AreaId | null;

/**
 * Where each 2024 discipline goes among the 2026 areas: as a whole, or topic by topic. Used only by
 * the integrated view; nothing here is written to the database. "≈" marks an approximation: the
 * 2026 edital does not use that name.
 */
const AREA_BY_2024_DISCIPLINE: Readonly<Record<number, Area | Readonly<Record<string, Area>>>> = {
  1: 11,
  2: {
    "Raciocínio lógico": 13,
    "Lógica sentencial (ou proposicional)": 13,
    "Noções de estatística": 18,
  },
  3: {
    "Administração pública: princípios básicos": 14,
    "Poderes administrativos": null,
    "Organização administrativa brasileira": null,
    "Ato administrativo": null,
    "Servidores públicos: cargo, emprego e função públicos": 14,
    "Improbidade administrativa": 14,
    "Código de Ética Profissional do Servidor Público Civil do Poder Executivo Federal (Decreto nº 1.171/1994)": 14, // ≈
    "Código de Conduta da Alta Administração Federal": 14, // ≈
    "Lei de conflito de interesses (Lei nº 11.813/2013)": 14,
    "Lei de Acesso à Informação (Lei nº 12.527/2011)": 22, // ≈
    "Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais)": 21,
  },
  4: null,
  5: {
    "Aprendizado de Máquina": 20,
    "Deep learning": 20,
    "Processamento de linguagem natural": 20,
    "Big data": 17,
    "Qualidade de Dados": 21,
    "Tipos de Aprendizado: Supervisionado, Não Supervisionado, Semi Supervisionado, Por Reforço, Por Transferência": 20,
    "Grandes Modelos de Linguagem (LLM), IA Generativa": 20,
    "Redes Neurais": 20,
    "MLOps: Gestão de código, treinamento, implantação, monitoramento e versionamento de modelos, automação do ciclo de produção": 20,
    "Governança e Ética na IA: Transparência, Responsabilidade, Explicabilidade, Privacidade, Segurança, Viés": 21,
  },
  6: {
    "Gestão de Identidades e Acesso: Autenticação e Autorização, Single Sign-On (SSO), Security Assertion Markup Language (SAML), OAuth2 e OpenId Connect": 21,
    "Privacidade e segurança por padrão": 21,
    "Principais tipos de ataques e vulnerabilidades": null,
    "Controles e testes de segurança para aplicações Web e Web Services": 21, // ≈
    "Múltiplos Fatores de Autenticação (MFA)": 21, // ≈
    "Soluções para Segurança da Informação: Firewall, Intrusion Detection System (IDS), Intrusion Prevention System (IPS), Security Information and Event Management (SIEM), Proxy, Identity Access Management (IAM), Privileged Access Management (PAM), Antivírus, Antispam": null,
    "Frameworks de segurança da informação e segurança cibernética, como, por exemplo, MITRE ATT&CK, CIS Controls e NIST CyberSecurity Framework (NIST CSF)": null,
    "Tratamento de Incidentes Cibernéticos": 21,
    "Assinatura e certificação digital, criptografia e proteção de dados em trânsito e em repouso": 21,
    "Segurança em nuvens e de contêineres": 21,
  },
  7: {
    "Arquitetura de sistemas web: protocolo HTTP, HTTP/2, gRPC, WebSockets, TLS, servidores proxy, cache, DNS, balanceamento de carga, tolerância a falhas e escalabilidade em sistemas web": null,
    "Princípios e práticas de DevOps e DevSecOps, integração e entrega contínuas (CI/CD)": 16,
    "Técnicas de desenvolvimento seguro": null,
    "Testes de software: Testes unitários, Testes de Integração, TDD, BDD": 16,
    "Arquiteturas em camadas, baseada em serviços, microsserviços (orquestração de serviços e API gateway), orientação a eventos, cliente-servidor, serverless": null,
    "Práticas de UX e UI design": null,
    "Programação assíncrona": null,
    "RESTful e GraphQL": 17,
    "Web services": 17, // ≈
    "Padrões: GoF e GRASP": null,
    "Git": 16,
    "Python e Java": 16,
    "Transações distribuídas": 15, // ≈
    "Distributed Ledger Technology (DLT)": null,
  },
  8: {
    "Conceitos de infraestrutura como código e automação de infraestrutura de TI": null,
    "Docker, Kubernetes: boas práticas para infraestrutura e orquestração de containers": 16,
    "Serviços de Rede Microsoft Windows Server: DNS, DHCP, Radius, Autenticação, Certificados, Active Directory (AD)": null,
    "Monitoração, observabilidade e análise de sistemas em produção por meio do uso de ferramentas de monitoramento e logging, como o Nagios, Prometheus, Grafana, Elasticsearch, Kibana, Application Performance Monitoring (APM), entre outras": 17, // ≈
    "Protocolos da camada de aplicação, como Simple Mail Transfer Protocol (SMTP), Hypertext Transfer Protocol (HTTP), Hypertext Transfer Protocol (HTTPS), SSL/TLS, Lightweight Directory Access Protocol (LDAP), Network File System (NFS), Server Message Block (SMB)": null,
    "Tolerância a falhas e continuidade de operação": 17,
    "Implantação e administração de serviços de nuvem (IaaS, PaaS e SaaS)": 17,
    "Administração e gerenciamento de ambientes de virtualização": null,
    "Administração e operação de sistemas operacionais Microsoft Windows Server e Linux": null,
    "Conceitos de LAN, WAN e SDN": null,
    "Conceitos e ferramentas de orquestração e automação de infraestrutura: Puppet, Ansible": null,
  },
  9: 15,
  10: {
    "Kanban": 22,
    "Scrum": 22,
    "Governança de Dados": 21,
    "ITIL v4": null,
  },
};

function mappedTopic(disciplineId: number, topic: string): Area | undefined {
  const rule = AREA_BY_2024_DISCIPLINE[disciplineId];
  if (rule === undefined || rule === null || typeof rule === "number") return rule;
  return Object.hasOwn(rule, topic) ? rule[topic] : undefined;
}

/** The area that receives more than half of the discipline's topics, if there is one. */
function majorityArea(disciplineId: number): Area {
  const topics = topicsForDiscipline(disciplineId);
  const counts = new Map<Area, number>();
  for (const [topic] of topics) {
    const area = mappedTopic(disciplineId, topic) ?? null;
    counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  return [...counts].find(([, total]) => total * 2 > topics.length)?.[0] ?? null;
}

/**
 * Area of a session. Sessions without a topic, "Simulado" and names that are not in the catalog
 * follow the discipline's majority area.
 */
export function areaFor(disciplineId: number, topic: string | null): Area {
  const own = DISCIPLINES_2026.find(({ id }) => id === disciplineId);
  if (own) return own.id;
  const mapped = mappedTopic(disciplineId, topic ?? "");
  return mapped === undefined ? majorityArea(disciplineId) : mapped;
}

/** For the tests: topics named in the mapping, to compare with the catalog. */
export function mappedTopicNames(disciplineId: number): readonly string[] | null {
  const rule = AREA_BY_2024_DISCIPLINE[disciplineId];
  return rule !== null && typeof rule === "object" ? Object.keys(rule) : null;
}
