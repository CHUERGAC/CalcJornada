import { useEffect, useMemo, useState } from 'react';
import { Calculator, Printer, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { BlockBajasPermisos } from './components/BlockBajasPermisos';
import { BlockJornadaTurnos } from './components/BlockJornadaTurnos';
import { BlockResultado } from './components/BlockResultado';
import { BlockVacacionesLD } from './components/BlockVacacionesLD';
import { ConfirmResetModal } from './components/ConfirmResetModal';
import { TabReduccionJornada } from './components/TabReduccionJornada';
import {
  DAYS_IN_COMMON_YEAR,
  DAYS_IN_LEAP_YEAR,
  STORAGE_KEY,
} from './domain/constants';
import {
  calculateJornadaAnual,
  createDefaultInput,
  createDefaultReduccionJornada,
  createEmptyManualOverrides,
  formatDecimalHours,
  formatNumber,
  getTodayISO,
  JornadaCalculatorInput,
} from './domain/jornadaCalculator';

type ActiveTab = 'calculo' | 'reduccion';

function loadInitialInput(): JornadaCalculatorInput {
  const fallback = createDefaultInput();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<JornadaCalculatorInput>;
    const anio = typeof parsed.anio === 'number' ? parsed.anio : fallback.anio;
    return {
      ...fallback,
      ...parsed,
      regimen: parsed.regimen === 'L-V' ? 'L-V' : 'L-D',
      horasAnioAnterior: typeof parsed.horasAnioAnterior === 'number' ? parsed.horasAnioAnterior : 0,
      aniosTrabajados: typeof parsed.aniosTrabajados === 'number' ? parsed.aniosTrabajados : 0,
      prolongacionTipo: parsed.prolongacionTipo ?? fallback.prolongacionTipo,
      numeroProlongaciones: parsed.numeroProlongaciones ?? fallback.numeroProlongaciones,
      reduccionJornada: {
        ...createDefaultReduccionJornada(anio),
        ...parsed.reduccionJornada,
      },
      vacacionesV: { ...fallback.vacacionesV, ...parsed.vacacionesV },
      vacacionesLV: { ...fallback.vacacionesLV, ...parsed.vacacionesLV },
      festivosF: { ...fallback.festivosF, ...parsed.festivosF },
      libreDisposicionLD: { ...fallback.libreDisposicionLD, ...parsed.libreDisposicionLD },
      ldAdicionales: { ...fallback.ldAdicionales, ...parsed.ldAdicionales },
      vacAdicionales: { ...fallback.vacAdicionales, ...parsed.vacAdicionales },
      bajas: Array.isArray(parsed.bajas)
        ? parsed.bajas.map((b) => ({
            ...b,
            diasLPrimeraSemana: b.diasLPrimeraSemana ?? 0,
          }))
        : [],
      permisos: Array.isArray(parsed.permisos)
        ? parsed.permisos.map((p) => ({
            id: p.id,
            descripcion: p.descripcion ?? '',
            unidad: p.unidad === 'horas' ? ('horas' as const) : ('dias' as const),
            cantidad:
              typeof p.cantidad === 'number'
                ? p.cantidad
                : typeof p.dias === 'number'
                ? p.dias
                : 0,
          }))
        : [],
      manualOverrides: {
        ...createEmptyManualOverrides(),
        ...parsed.manualOverrides,
      },
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [input, setInput] = useState<JornadaCalculatorInput>(loadInitialInput);
  const [activeTab, setActiveTab] = useState<ActiveTab>('calculo');
  const [vacacionesOpen, setVacacionesOpen] = useState(false);
  const [bajasOpen, setBajasOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [justCalculated, setJustCalculated] = useState(false);

  const todayISO = useMemo(() => getTodayISO(), []);
  const result = useMemo(() => calculateJornadaAnual(input, todayISO), [input, todayISO]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // Ignorar errores de almacenamiento si el navegador restringe localStorage
    }
  }, [input]);

  const handlePatch = (patch: Partial<JornadaCalculatorInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const handleCalculateClick = () => {
    setJustCalculated(true);
    const resultadoEl = document.getElementById('bloque-resultado');
    if (resultadoEl) {
      resultadoEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => setJustCalculated(false), 1200);
  };

  const handleConfirmReset = () => {
    const fresh = createDefaultInput();
    setInput(fresh);
    setVacacionesOpen(false);
    setBajasOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar
    }
    setResetModalOpen(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const mobileSaldoText =
    result.saldoEstado === 'exceso'
      ? `Exceso +${formatDecimalHours(result.saldoAbsoluto)}`
      : result.saldoEstado === 'defecto'
      ? `Pend. −${formatDecimalHours(result.saldoAbsoluto)}`
      : '0,00 h';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16 lg:pb-0">
      {/* Cabecera superior con Logo CCOO encima del título */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#inicio"
            onClick={() => setActiveTab('calculo')}
            className="inline-flex w-[224px] sm:w-[258px] max-w-[calc(100vw-6.5rem)] flex-col items-stretch shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}CCOO-FSS.png`}
              alt="CCOO Federación de Sanidad y Sectores Sociosanitarios de Madrid"
              className="w-full h-auto object-contain block"
            />
            <span className="mt-1 block text-[15px] sm:text-[17.5px] font-bold tracking-tight text-slate-900 leading-tight whitespace-nowrap">
              Calculadora de jornada anual
            </span>
          </a>

          <nav
            aria-label="Secciones de la calculadora"
            className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            <a
              href="#bloque-jornada"
              onClick={() => setActiveTab('calculo')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Turnos
            </a>
            <a
              href="#bloque-vacaciones"
              onClick={() => {
                setActiveTab('calculo');
                setVacacionesOpen(true);
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Vacaciones y LD
            </a>
            <a
              href="#bloque-bajas"
              onClick={() => {
                setActiveTab('calculo');
                setBajasOpen(true);
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Bajas y permisos
            </a>
            <button
              type="button"
              onClick={() => setActiveTab('reduccion')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'reduccion' ? 'text-teal-800 font-semibold underline' : ''
              }`}
            >
              Reducción de jornada
            </button>
            <a
              href="#bloque-resultado"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Resultado
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4 text-slate-600" aria-hidden="true" />
              <span className="hidden sm:inline">Imprimir / PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Encabezado exclusivo para impresión */}
      <div className="hidden print:block border-b border-slate-300 pb-3 mb-5">
        <img
          src={`${import.meta.env.BASE_URL}CCOO-FSS.png`}
          alt="CCOO Federación de Sanidad y Sectores Sociosanitarios de Madrid"
          className="w-[258px] h-auto object-contain mb-1.5"
        />
        <h1 className="text-xl font-bold text-slate-900">
          Calculadora de jornada anual — Resumen {result.anio}
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Hospital {result.diasAnio} días · Régimen {result.regimen}
          {result.reduccionJornada.activa &&
            ` · Reducción ${formatNumber(result.reduccionJornada.porcentajeReduccion)}%`}{' '}
          · Documento orientativo sin datos personales
        </p>
      </div>

      <main id="inicio" className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8">
        {/* Barra de título, pestañas y acciones */}
        <div className="no-print mb-4 sm:mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
            <div
              role="tablist"
              aria-label="Vistas de la calculadora"
              className="inline-flex rounded-lg border border-slate-200 bg-white p-1 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'calculo'}
                onClick={() => setActiveTab('calculo')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'calculo'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cálculo anual</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'reduccion'}
                onClick={() => setActiveTab('reduccion')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'reduccion'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reducción de jornada</span>
                {result.reduccionJornada.activa && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      activeTab === 'reduccion'
                        ? 'bg-white/20 text-white'
                        : 'bg-teal-100 text-teal-800'
                    }`}
                  >
                    −{formatNumber(result.reduccionJornada.porcentajeReduccion)}%
                  </span>
                )}
              </button>
            </div>

            <p className="text-xs text-slate-600">
              <span>Hospital {DAYS_IN_COMMON_YEAR}/{DAYS_IN_LEAP_YEAR} días</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
              <span>Régimen {input.regimen}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCalculateClick}
              className="inline-flex flex-1 sm:flex-initial justify-center min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>Calcular</span>
            </button>

            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex flex-1 sm:flex-initial justify-center min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>

        {/* Estructura en 2 columnas en ordenador, apilada en móvil */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 sm:space-y-6 lg:col-span-7">
            {activeTab === 'calculo' ? (
              <>
                <BlockJornadaTurnos
                  input={input}
                  result={result}
                  onChange={handlePatch}
                  onOpenReduccionTab={() => setActiveTab('reduccion')}
                />
                <BlockVacacionesLD
                  input={input}
                  result={result}
                  onChange={handlePatch}
                  isOpen={vacacionesOpen}
                  onToggleOpen={() => setVacacionesOpen((prev) => !prev)}
                />
                <BlockBajasPermisos
                  input={input}
                  result={result}
                  onChange={handlePatch}
                  isOpen={bajasOpen}
                  onToggleOpen={() => setBajasOpen((prev) => !prev)}
                />
              </>
            ) : (
              <TabReduccionJornada
                input={input}
                result={result}
                onChange={handlePatch}
                onGoToCalculo={() => setActiveTab('calculo')}
              />
            )}
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-6 lg:max-h-[calc(100vh-2.5rem)] lg:overflow-y-auto print-full-width">
            <BlockResultado
              input={input}
              result={result}
              onChange={handlePatch}
              justCalculated={justCalculated}
            />
          </div>
        </div>
      </main>

      <footer className="no-print mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Calculadora de jornada anual · Prueba piloto sin datos personales</span>
          <span>Cálculo local en el navegador</span>
        </div>
      </footer>

      {/* Barra fija inferior solo en móvil para ver saldo al instante e ir al resultado */}
      <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-slate-200 bg-white/95 backdrop-blur px-4 flex items-center justify-between gap-3">
        <div className="min-w-0 text-xs tabular-nums">
          <div className="font-mono font-bold text-slate-900 truncate">{mobileSaldoText}</div>
          <div className="text-slate-500 font-mono">
            L: {formatNumber(result.diasLResultantes)} d · T: {formatNumber(result.diasT, 0)} d
          </div>
        </div>
        <button
          type="button"
          onClick={handleCalculateClick}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ver resultado</span>
        </button>
      </div>

      <ConfirmResetModal
        open={resetModalOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
