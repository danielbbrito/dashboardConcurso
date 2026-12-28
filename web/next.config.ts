import type { NextConfig } from "next";

const SECTIONS = ["registrar", "disciplinas", "horas", "revisoes", "ciclo", "materias"];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Addresses from before the two editais. The old discipline pages were all from 2024.
  async redirects() {
    return [
      { source: "/", destination: "/pos-edital", permanent: false },
      { source: "/disciplinas/:id", destination: "/pre-edital/disciplinas/:id", permanent: false },
      ...SECTIONS.map((section) => ({ source: `/${section}`, destination: `/pos-edital/${section}`, permanent: false })),
    ];
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
