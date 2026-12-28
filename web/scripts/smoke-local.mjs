const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const sections = ["", "/registrar", "/disciplinas", "/horas", "/revisoes", "/ciclo", "/materias"];
const routes = [
  "/",
  "/registrar",
  ...["/pre-edital", "/pos-edital"].flatMap((edital) => sections.map((section) => `${edital}${section}`)),
  "/pre-edital/disciplinas/1",
  "/pos-edital/disciplinas/11",
  "/integrado",
  "/api/health",
];
const results = [];
for (const route of routes) {
  const response = await fetch(`${baseUrl}${route}`);
  results.push({ route, status: response.status });
  if (response.status >= 500) process.exitCode = 1;
}
console.log(JSON.stringify({ baseUrl, results }, null, 2));
