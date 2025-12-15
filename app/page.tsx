import LotofacilGenerator from "@/components/LotofacilGenerator";

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2 text-center sm:text-left">
        <h1 className="text-3xl font-bold text-primary-foreground sm:text-4xl">
          Lotofacil Master
        </h1>
        <p className="text-sm text-slate-300 sm:text-base">
          Monte estrategias avancadas com fechamentos matematicos, desdobramentos
          sob medida e filtros inteligentes para refinar suas apostas da Lotofacil.
        </p>
      </header>
      <LotofacilGenerator />
    </div>
  );
}
