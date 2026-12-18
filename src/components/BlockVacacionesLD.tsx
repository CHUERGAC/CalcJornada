import React, { useState } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import {
  ADDITIONAL_DAY_HOURS_RECOGNIZED,
  DEFAULT_ORDINARY_DAYS,
  STATUTORY_TRIENIOS_LD_RULES,
} from '../domain/constants';
import {
  calcularTrieniosDesdeAnios,
  calcularVacacionesAdicionalesPorAnios,
  formatDecimalHours,
  formatNumber,
  getEstatutarioAdditionalLdDays,
  JornadaCalculatorInput,
  JornadaCalculatorResult,
  PersonalType,
} from '../domain/jornadaCalculator';
import { NumericInput } from './NumericInput';

interface BlockVacacionesLDProps {
  input: JornadaCalculatorInput;
  result: JornadaCalculatorResult;
  onChange: (patch: Partial<JornadaCalculatorInput>) => void;
  isOpen?: boolean;
  onToggleOpen?: () => void;
}

const REFERENCE_SCALE = [
  { anios: '15–17', trienios: '5', ld: 0, vac: 1 },
  { anios: '18–19', trienios: '6', ld: 2, vac: 1 },
  { anios: '20–23', trienios: '6–7', ld: 2, vac: 2 },
  { anios: '24', trienios: '8', ld: 3, vac: 2 },
  { anios: '25–26', trienios: '8', ld: 3, vac: 3 },
  { anios: '27–29', trienios: '9', ld: 4, vac: 3 },
  { anios: '30–32', trienios: '10', ld: 5, vac: 4 },
  { anios: '33–35', trienios: '11', ld: 6, vac: 4 },
  { anios: '36–38', trienios: '12', ld: 7, vac: 4 },
  { anios: '39+', trienios: '13', ld: 8, vac: 4 },
] as const;

export const BlockVacacionesLD: React.FC<BlockVacacionesLDProps> = ({
  input,
  result,
  onChange,
  isOpen: controlledOpen,
  onToggleOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isSectionOpen = controlledOpen ?? internalOpen;
  const handleToggleSection = () => {
    if (onToggleOpen) {
      onToggleOpen();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  const [isTrieniosOpen, setIsTrieniosOpen] = useState(false);
  const [showScaleRef, setShowScaleRef] = useState(false);
  const [autoSyncLdPrevistos, setAutoSyncLdPrevistos] = useState(true);
  const [autoSyncVacPrevistos, setAutoSyncVacPrevistos] = useState(true);

  const isProportionalActive =
    result.reduccionJornada.activa && input.reduccionJornada.aplicarProporcionDias;

  const handlePersonalTypeChange = (tipoPersonal: PersonalType) => {
    if (tipoPersonal === 'estatutario') {
      const propLd = getEstatutarioAdditionalLdDays(input.trienios);
      const propVac = calcularVacacionesAdicionalesPorAnios(input.aniosTrabajados);
      onChange({
        tipoPersonal,
        ldAdicionales:
          propLd !== null
            ? {
                ...input.ldAdicionales,
                corresponden: propLd,
                previstos: autoSyncLdPrevistos
                  ? Math.max(0, propLd - input.ldAdicionales.disfrutados)
                  : input.ldAdicionales.previstos,
              }
            : input.ldAdicionales,
        vacAdicionales: {
          ...input.vacAdicionales,
          corresponden: propVac,
          previstos: autoSyncVacPrevistos
            ? Math.max(0, propVac - input.vacAdicionales.disfrutados)
            : input.vacAdicionales.previstos,
        },
      });
      return;
    }
    onChange({ tipoPersonal });
  };

  const handleAniosTrabajadosChange = (anios: number) => {
    const cleanAnios = Math.max(0, Math.trunc(anios));
    if (input.tipoPersonal === 'estatutario') {
      const nextTrienios = calcularTrieniosDesdeAnios(cleanAnios);
      const propLd = getEstatutarioAdditionalLdDays(nextTrienios);
      const propVac = calcularVacacionesAdicionalesPorAnios(cleanAnios);

      onChange({
        aniosTrabajados: cleanAnios,
        trienios: nextTrienios,
        ldAdicionales:
          propLd !== null
            ? {
                ...input.ldAdicionales,
                corresponden: propLd,
                previstos: autoSyncLdPrevistos
                  ? Math.max(0, propLd - input.ldAdicionales.disfrutados)
                  : input.ldAdicionales.previstos,
              }
            : input.ldAdicionales,
        vacAdicionales: {
          ...input.vacAdicionales,
          corresponden: propVac,
          previstos: autoSyncVacPrevistos
            ? Math.max(0, propVac - input.vacAdicionales.disfrutados)
            : input.vacAdicionales.previstos,
        },
      });
      return;
    }
    onChange({ aniosTrabajados: cleanAnios });
  };

  const handleTrieniosChange = (trienios: number) => {
    const cleanTrienios = Math.max(0, Math.trunc(trienios));
    if (input.tipoPersonal === 'estatutario') {
      const prop = getEstatutarioAdditionalLdDays(cleanTrienios);
      if (prop !== null) {
        const nextPrevistos = autoSyncLdPrevistos
          ? Math.max(0, prop - input.ldAdicionales.disfrutados)
          : input.ldAdicionales.previstos;
        onChange({
          trienios: cleanTrienios,
          ldAdicionales: {
            ...input.ldAdicionales,
            corresponden: prop,
            previstos: nextPrevistos,
          },
        });
        return;
      }
    }
    onChange({ trienios: cleanTrienios });
  };

  const updateLdAdicionales = (
    field: 'corresponden' | 'disfrutados' | 'previstos',
    val: number
  ) => {
    const next = { ...input.ldAdicionales, [field]: val };
    if (field === 'previstos') {
      setAutoSyncLdPrevistos(false);
    } else if (autoSyncLdPrevistos) {
      next.previstos = Math.max(0, next.corresponden - next.disfrutados);
    }
    onChange({ ldAdicionales: next });
  };

  const updateVacAdicionales = (
    field: 'corresponden' | 'disfrutados' | 'previstos',
    val: number
  ) => {
    const next = { ...input.vacAdicionales, [field]: val };
    if (field === 'previstos') {
      setAutoSyncVacPrevistos(false);
    } else if (autoSyncVacPrevistos) {
      next.previstos = Math.max(0, next.corresponden - next.disfrutados);
    }
    onChange({ vacAdicionales: next });
  };

  const proposedStatutarioLd =
    input.tipoPersonal === 'estatutario'
      ? getEstatutarioAdditionalLdDays(input.trienios)
      : null;

  const ordinaryRows = [
    {
      key: 'vacacionesV' as const,
      label: 'Vacaciones (V)',
      hint: `Base: ${DEFAULT_ORDINARY_DAYS.vacacionesV}`,
      proportional: isProportionalActive,
      inputVal: input.vacacionesV,
      resVal: result.vacacionesV,
    },
    {
      key: 'vacacionesLV' as const,
      label: 'Libres vac. (LV)',
      hint: `Base: ${DEFAULT_ORDINARY_DAYS.vacacionesLV}`,
      proportional: isProportionalActive,
      inputVal: input.vacacionesLV,
      resVal: result.vacacionesLV,
    },
    {
      key: 'festivosF' as const,
      label: 'Festivos (DF / F)',
      hint: `Base: ${DEFAULT_ORDINARY_DAYS.festivosF}`,
      proportional: false,
      inputVal: input.festivosF,
      resVal: result.festivosF,
    },
    {
      key: 'libreDisposicionLD' as const,
      label: 'Libre disp. (LD)',
      hint: `Base: ${DEFAULT_ORDINARY_DAYS.libreDisposicionLD}`,
      proportional: isProportionalActive,
      inputVal: input.libreDisposicionLD,
      resVal: result.libreDisposicionLD,
    },
  ];

  const anyOrdinaryExceeds =
    result.vacacionesV.excedeDisponibles ||
    result.vacacionesLV.excedeDisponibles ||
    result.festivosF.excedeDisponibles ||
    result.libreDisposicionLD.excedeDisponibles;

  const totalPendientesOrdinarios =
    result.vacacionesV.pendientes +
    result.vacacionesLV.pendientes +
    result.festivosF.pendientes +
    result.libreDisposicionLD.pendientes;

  return (
    <section
      id="bloque-vacaciones"
      aria-labelledby="titulo-vacaciones"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid"
    >
      <button
        type="button"
        id="toggle-bloque-vacaciones"
        aria-expanded={isSectionOpen}
        aria-controls="contenido-bloque-vacaciones"
        onClick={handleToggleSection}
        className={`flex w-full items-start justify-between gap-3 text-left cursor-pointer ${
          isSectionOpen ? 'pb-3 border-b border-slate-200' : ''
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="titulo-vacaciones" className="text-base sm:text-lg font-semibold text-slate-900">
              2. Vacaciones, festivos y libre disposición
            </h2>
            {anyOrdinaryExceeds && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Revisar</span>
              </span>
            )}
          </div>

          {!isSectionOpen ? (
            <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2.5 text-center tabular-nums">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-1.5 py-1.5">
                <div className="text-[10px] font-medium text-slate-500">V pend.</div>
                <div className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                  {formatNumber(result.vacacionesV.pendientes)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-1.5 py-1.5">
                <div className="text-[10px] font-medium text-slate-500">LV pend.</div>
                <div className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                  {formatNumber(result.vacacionesLV.pendientes)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-1.5 py-1.5">
                <div className="text-[10px] font-medium text-slate-500">DF pend.</div>
                <div className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                  {formatNumber(result.festivosF.pendientes)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-1.5 py-1.5">
                <div className="text-[10px] font-medium text-slate-500">LD pend.</div>
                <div className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                  {formatNumber(result.libreDisposicionLD.pendientes)}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-0.5 text-xs font-medium text-slate-600 tabular-nums">
              <span>V + LV: </span>
              <strong className="font-mono text-slate-900">
                {formatNumber(result.totalVacacionesDisponibles)} días
              </strong>
              <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
              <span>Pendientes de coger: </span>
              <strong className="font-mono text-teal-800">
                {formatNumber(totalPendientesOrdinarios)} d
              </strong>
            </div>
          )}

          {!isSectionOpen && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
              <span>
                Pendientes de coger:{' '}
                <strong className="font-mono text-slate-800">
                  {formatNumber(totalPendientesOrdinarios)} d
                </strong>
                {result.totalDiasAdicionalesIncluidos > 0 &&
                  ` · Adic.: +${formatNumber(result.totalDiasAdicionalesIncluidos, 0)} d`}
              </span>
              <span className="font-semibold text-teal-700">Rellenar o editar</span>
            </div>
          )}
        </div>

        <span className="no-print mt-0.5 inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 shrink-0">
          <span className="hidden sm:inline">{isSectionOpen ? 'Ocultar' : 'Editar'}</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
              isSectionOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {isSectionOpen && (
        <div id="contenido-bloque-vacaciones">
          {/* Cabecera solo en sm+ */}
          <div className="hidden sm:grid sm:grid-cols-12 sm:gap-3 pt-3 pb-1.5 border-b border-slate-200 text-xs font-medium text-slate-500">
            <div className="col-span-4">Concepto</div>
            <div className="col-span-3 text-right">
              {isProportionalActive ? 'Base (100%)' : 'Previstos'}
            </div>
            <div className="col-span-3 text-right">Disfrutados</div>
            <div className="col-span-2 text-right">Pend.</div>
          </div>

      {/* Filas adaptativas */}
      <div className="divide-y divide-slate-100">
        {ordinaryRows.map((row) => (
          <div key={row.key} className="py-3 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3">
            <div className="sm:col-span-4 flex items-baseline justify-between sm:block">
              <div>
                <span className="text-sm font-medium text-slate-900">{row.label}</span>
                <span className="ml-2 text-xs text-slate-400">{row.hint}</span>
                {row.proportional && (
                  <span className="block text-[11px] font-medium text-teal-800 tabular-nums">
                    Prop.: {formatNumber(row.resVal.disponibles)} d
                  </span>
                )}
              </div>
              <span
                className={`sm:hidden text-xs font-mono font-semibold tabular-nums ${
                  row.resVal.pendientes < 0 ? 'text-amber-700' : 'text-slate-700'
                }`}
              >
                Pend.: {formatNumber(row.resVal.pendientes)}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:mt-0 sm:col-span-6 sm:grid-cols-2 sm:gap-3">
              <div>
                <label
                  htmlFor={`input-${row.key}-disp`}
                  className="block sm:hidden text-[11px] font-medium text-slate-600 mb-1"
                >
                  {isProportionalActive && row.proportional ? 'Base (100%)' : 'Previstos / disponibles'}
                </label>
                <NumericInput
                  id={`input-${row.key}-disp`}
                  ariaLabel={`${row.label} disponibles o previstos`}
                  value={row.inputVal.disponibles}
                  allowDecimal
                  onChange={(val) =>
                    onChange({
                      [row.key]: { ...row.inputVal, disponibles: val },
                    })
                  }
                  min={0}
                />
              </div>

              <div>
                <label
                  htmlFor={`input-${row.key}-disf`}
                  className="block sm:hidden text-[11px] font-medium text-slate-600 mb-1"
                >
                  Ya disfrutados
                </label>
                <NumericInput
                  id={`input-${row.key}-disf`}
                  ariaLabel={`${row.label} ya disfrutados`}
                  value={row.inputVal.disfrutados}
                  allowDecimal
                  onChange={(val) =>
                    onChange({
                      [row.key]: { ...row.inputVal, disfrutados: val },
                    })
                  }
                  min={0}
                />
              </div>
            </div>

            <div className="hidden sm:block sm:col-span-2 text-right font-mono text-sm font-semibold tabular-nums">
              <span className={row.resVal.pendientes < 0 ? 'text-amber-700' : 'text-slate-900'}>
                {formatNumber(row.resVal.pendientes)}
              </span>
            </div>

            {row.resVal.excedeDisponibles && (
              <div className="mt-1.5 sm:col-span-12 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{row.label}: los disfrutados superan los disponibles ({formatNumber(row.resVal.disponibles)}).</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="mt-2 text-xs text-slate-500">
        En hospital abierto todo el año, los {DEFAULT_ORDINARY_DAYS.festivosF} DF se mantienen completos incluso con jornada reducida: si los trabajas, te los devuelven.
      </p>

      {/* Apartado desplegable: Antigüedad, trienios y días adicionales */}
      <div className="mt-4 pt-3 border-t border-slate-200">
        <button
          type="button"
          id="toggle-trienios"
          aria-expanded={isTrieniosOpen}
          aria-controls="panel-trienios"
          onClick={() => setIsTrieniosOpen((prev) => !prev)}
          className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-sm font-semibold text-slate-900">
              Antigüedad, trienios y días adicionales
            </span>
            <span className="ml-2 text-xs text-slate-500 tabular-nums">
              {result.totalDiasAdicionalesIncluidos > 0
                ? `${formatNumber(result.totalDiasAdicionalesIncluidos, 0)} días (+${formatDecimalHours(
                    result.horasAdicionalesReconocidas
                  )})`
                : 'Opcional'}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
              isTrieniosOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isTrieniosOpen && (
          <div id="panel-trienios" className="mt-3 space-y-4 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <span className="block text-xs font-medium text-slate-800">
                  Tipo de personal
                </span>
                <div
                  role="group"
                  aria-label="Tipo de personal"
                  className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    onClick={() => handlePersonalTypeChange('estatutario')}
                    className={`min-h-[38px] rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      input.tipoPersonal === 'estatutario'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Estatutario
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePersonalTypeChange('otro')}
                    className={`min-h-[38px] rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      input.tipoPersonal === 'otro'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Otro
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="input-anios-trabajados" className="block text-xs font-medium text-slate-800">
                  Años trabajados
                </label>
                <NumericInput
                  id="input-anios-trabajados"
                  value={input.aniosTrabajados}
                  onChange={handleAniosTrabajadosChange}
                  min={0}
                  suffix="años"
                  className="mt-1"
                />
                {input.tipoPersonal === 'estatutario' && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Vac. adic.: {calcularVacacionesAdicionalesPorAnios(input.aniosTrabajados)} d (desde 15 años).
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="input-trienios" className="block text-xs font-medium text-slate-800">
                  Número de trienios
                </label>
                <NumericInput
                  id="input-trienios"
                  value={input.trienios}
                  onChange={handleTrieniosChange}
                  min={0}
                  className="mt-1"
                />
                {input.tipoPersonal === 'estatutario' && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    {proposedStatutarioLd !== null
                      ? `LD adic.: ${proposedStatutarioLd} d (editable).`
                      : `>${STATUTORY_TRIENIOS_LD_RULES.secondTierMaxTrienios} trienios: introducir manual.`}
                  </p>
                )}
              </div>
            </div>

            {/* Escala de referencia desplegable */}
            <div>
              <button
                type="button"
                onClick={() => setShowScaleRef((prev) => !prev)}
                className="text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                {showScaleRef ? 'Ocultar baremo por años y trienios' : 'Ver baremo por años trabajados y trienios'}
              </button>
              {showScaleRef && (
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <table className="w-full text-left text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1 pr-2 font-medium">Años</th>
                        <th className="py-1 px-2 font-medium">Trienios</th>
                        <th className="py-1 px-2 font-medium text-right">LD adicional</th>
                        <th className="py-1 pl-2 font-medium text-right">V adicional</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 font-mono text-slate-700">
                      {REFERENCE_SCALE.map((row) => (
                        <tr key={row.anios}>
                          <td className="py-1 pr-2">{row.anios}</td>
                          <td className="py-1 px-2">{row.trienios}</td>
                          <td className="py-1 px-2 text-right">{row.ld}</td>
                          <td className="py-1 pl-2 text-right">{row.vac}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* LD adicionales */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h4 className="text-xs font-semibold text-slate-900">
                  LD adicionales (+{formatDecimalHours(ADDITIONAL_DAY_HOURS_RECOGNIZED)}/día equiv. trabajado)
                </h4>
                <span className="text-xs font-mono text-teal-800 tabular-nums">
                  Pend.: {formatNumber(result.ldAdicionales.pendientesDeDisfrutar, 0)} · +
                  {formatDecimalHours(result.horasLdAdicionales)}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
                <div>
                  <label htmlFor="input-ld-adic-corr" className="block text-[11px] font-medium text-slate-700">
                    Corresponden
                  </label>
                  <NumericInput
                    id="input-ld-adic-corr"
                    value={input.ldAdicionales.corresponden}
                    onChange={(val) => updateLdAdicionales('corresponden', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="input-ld-adic-disf" className="block text-[11px] font-medium text-slate-700">
                    Disfrutados
                  </label>
                  <NumericInput
                    id="input-ld-adic-disf"
                    value={input.ldAdicionales.disfrutados}
                    onChange={(val) => updateLdAdicionales('disfrutados', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-1">
                    <label htmlFor="input-ld-adic-prev" className="block text-[11px] font-medium text-slate-700">
                      Previstos
                    </label>
                    {!autoSyncLdPrevistos && (
                      <button
                        type="button"
                        onClick={() => {
                          setAutoSyncLdPrevistos(true);
                          onChange({
                            ldAdicionales: {
                              ...input.ldAdicionales,
                              previstos: Math.max(
                                0,
                                input.ldAdicionales.corresponden - input.ldAdicionales.disfrutados
                              ),
                            },
                          });
                        }}
                        className="text-[10px] font-medium text-teal-700 hover:underline cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <NumericInput
                    id="input-ld-adic-prev"
                    value={input.ldAdicionales.previstos}
                    onChange={(val) => updateLdAdicionales('previstos', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Vacaciones adicionales */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h4 className="text-xs font-semibold text-slate-900">
                  Vacaciones adicionales (+{formatDecimalHours(ADDITIONAL_DAY_HOURS_RECOGNIZED)}/día equiv. trabajado)
                </h4>
                <span className="text-xs font-mono text-teal-800 tabular-nums">
                  Pend.: {formatNumber(result.vacAdicionales.pendientesDeDisfrutar, 0)} · +
                  {formatDecimalHours(result.horasVacAdicionales)}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
                <div>
                  <label htmlFor="input-vac-adic-corr" className="block text-[11px] font-medium text-slate-700">
                    Corresponden
                  </label>
                  <NumericInput
                    id="input-vac-adic-corr"
                    value={input.vacAdicionales.corresponden}
                    onChange={(val) => updateVacAdicionales('corresponden', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="input-vac-adic-disf" className="block text-[11px] font-medium text-slate-700">
                    Disfrutadas
                  </label>
                  <NumericInput
                    id="input-vac-adic-disf"
                    value={input.vacAdicionales.disfrutados}
                    onChange={(val) => updateVacAdicionales('disfrutados', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-1">
                    <label htmlFor="input-vac-adic-prev" className="block text-[11px] font-medium text-slate-700">
                      Previstas
                    </label>
                    {!autoSyncVacPrevistos && (
                      <button
                        type="button"
                        onClick={() => {
                          setAutoSyncVacPrevistos(true);
                          onChange({
                            vacAdicionales: {
                              ...input.vacAdicionales,
                              previstos: Math.max(
                                0,
                                input.vacAdicionales.corresponden - input.vacAdicionales.disfrutados
                              ),
                            },
                          });
                        }}
                        className="text-[10px] font-medium text-teal-700 hover:underline cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <NumericInput
                    id="input-vac-adic-prev"
                    value={input.vacAdicionales.previstos}
                    onChange={(val) => updateVacAdicionales('previstos', val)}
                    min={0}
                    className="mt-1"
                  />
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Cada día adicional incluido (disfrutado + previsto sin duplicar) ocupa 1 día en el balance anual y computa +{formatDecimalHours(ADDITIONAL_DAY_HOURS_RECOGNIZED)} como día equivalente a trabajado (no resta del objetivo).
              </p>
            </div>
          </div>
        )}
        </div>
      </div>
      )}
    </section>
  );
};
