import React, { useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_ANNUAL_HOURS,
  LV_PROLONGACION_HOURS,
  NIGHT_REDUCTION_TIER1_LIMIT,
  NIGHT_REDUCTION_TIER1_RATE,
  NIGHT_REDUCTION_TIER2_RATE,
  REDUCTION_MAX_PERCENT,
  REDUCTION_MIN_PERCENT,
  SHIFT_HOURS,
  WEEKLY_STANDARD_HOURS,
  YEAR_MAX,
  YEAR_MIN,
} from '../domain/constants';
import {
  formatDecimalHours,
  formatNumber,
  JornadaCalculatorInput,
  JornadaCalculatorResult,
  ProlongacionTipo,
  RegimenTrabajo,
  round2,
} from '../domain/jornadaCalculator';
import { NumericInput } from './NumericInput';

interface BlockJornadaTurnosProps {
  input: JornadaCalculatorInput;
  result: JornadaCalculatorResult;
  onChange: (patch: Partial<JornadaCalculatorInput>) => void;
  onOpenReduccionTab?: () => void;
}

export const BlockJornadaTurnos: React.FC<BlockJornadaTurnosProps> = ({
  input,
  result,
  onChange,
  onOpenReduccionTab,
}) => {
  const [isConfigBaseOpen, setIsConfigBaseOpen] = useState(false);
  const [isNochesDetalleOpen, setIsNochesDetalleOpen] = useState(false);

  const red = input.reduccionJornada;
  const esProporcionalTurnos =
    result.reduccionJornada.activa &&
    result.reduccionJornada.modalidad === 'proporcional_turnos';

  const handleRegimenChange = (regimen: RegimenTrabajo) => {
    if (regimen === input.regimen) return;
    onChange({ regimen });
  };

  const handleToggleReduccion = (activa: boolean) => {
    const nextPct = activa && red.porcentajeReduccion === 0 ? 40 : red.porcentajeReduccion;
    onChange({
      reduccionJornada: {
        ...red,
        activa,
        porcentajeReduccion: nextPct,
        porcentajeTurnosMT: activa
          ? round2(Math.max(1, 100 - nextPct))
          : 100,
      },
    });
  };

  const handlePercentReduccionChange = (val: number) => {
    const clamped = Math.min(REDUCTION_MAX_PERCENT, Math.max(REDUCTION_MIN_PERCENT, val));
    onChange({
      reduccionJornada: {
        ...red,
        activa: true,
        porcentajeReduccion: clamped,
        porcentajeTurnosMT: round2(Math.max(1, 100 - clamped)),
      },
    });
  };

  const handleProlongacionTipoChange = (prolongacionTipo: ProlongacionTipo) => {
    onChange({
      prolongacionTipo,
      numeroProlongaciones: prolongacionTipo === 'ninguna' ? 0 : input.numeroProlongaciones,
    });
  };

  return (
    <section
      id="bloque-jornada"
      aria-labelledby="titulo-jornada"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
        <h2 id="titulo-jornada" className="text-base sm:text-lg font-semibold text-slate-900">
          1. Jornada y turnos
        </h2>
        <div className="text-xs font-medium text-slate-600 tabular-nums">
          <span>{result.anio}</span>
          <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
          <span>{result.diasAnio} días</span>
          <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
          <span>{result.esBisiesto ? 'Bisiesto' : 'No bisiesto'}</span>
        </div>
      </div>

      {/* Horas del año anterior (arriba del todo: exceso que reduce el objetivo anual) */}
      <div className="mt-3.5 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
        <div className="min-w-0">
          <label
            htmlFor="input-horas-anio-anterior"
            className="block text-xs sm:text-sm font-medium text-slate-900"
          >
            Horas del año anterior
          </label>
          <p className="text-[11px] text-slate-500">
            Exceso acumulado que resta de las horas objetivo de este año.
          </p>
        </div>
        <div className="w-28 sm:w-32 shrink-0">
          <NumericInput
            id="input-horas-anio-anterior"
            value={input.horasAnioAnterior}
            onChange={(val) => onChange({ horasAnioAnterior: val })}
            allowDecimal
            min={0}
            suffix="h"
          />
        </div>
      </div>

      {/* Switch de régimen: Lunes a Domingo (L-D) vs Lunes a Viernes (L-V) */}
      <div className="mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span id="label-regimen" className="block text-xs sm:text-sm font-medium text-slate-800">
            Régimen de trabajo
          </span>
          <span className="text-[11px] font-medium text-teal-800">
            {input.regimen === 'L-V' ? 'L siempre en sábado y domingo' : 'L variables en planilla'}
          </span>
        </div>

        <div
          role="group"
          aria-labelledby="label-regimen"
          className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            id="switch-regimen-ld"
            aria-pressed={input.regimen === 'L-D'}
            onClick={() => handleRegimenChange('L-D')}
            className={`min-h-[42px] sm:min-h-[38px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              input.regimen === 'L-D'
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lunes a Domingo (L-D)
          </button>
          <button
            type="button"
            id="switch-regimen-lv"
            aria-pressed={input.regimen === 'L-V'}
            onClick={() => handleRegimenChange('L-V')}
            className={`min-h-[42px] sm:min-h-[38px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              input.regimen === 'L-V'
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lunes a Viernes (L-V)
          </button>
        </div>

        <p className="mt-1.5 text-[11px] sm:text-xs text-slate-500">
          {input.regimen === 'L-D'
            ? '365 días con L variables. Baja ≥8.º día a 5,21 h/d (1.ª sem. descuenta L).'
            : 'L fijos en sábado/domingo. Baja solo en días laborables (L–V) a 7,50 h/d.'}
        </p>
      </div>

      {/* Opción de Reducción de Jornada en Apartado 1 */}
      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span id="label-jornada-reducida" className="block text-xs sm:text-sm font-medium text-slate-800">
            Tipo de jornada
          </span>
          {onOpenReduccionTab && (
            <button
              type="button"
              onClick={onOpenReduccionTab}
              className="no-print inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Configurar en Reducción de jornada</span>
            </button>
          )}
        </div>

        <div
          role="group"
          aria-labelledby="label-jornada-reducida"
          className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            aria-pressed={!red.activa}
            onClick={() => handleToggleReduccion(false)}
            className={`min-h-[40px] sm:min-h-[36px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              !red.activa
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jornada completa (100%)
          </button>
          <button
            type="button"
            aria-pressed={red.activa}
            onClick={() => handleToggleReduccion(true)}
            className={`min-h-[40px] sm:min-h-[36px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              red.activa
                ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jornada reducida
          </button>
        </div>

        {red.activa && (
          <div className="mt-2.5 rounded-lg border border-teal-200 bg-teal-50/50 p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-slate-700">
                <span className="font-semibold text-teal-900">
                  Reducción {formatNumber(result.reduccionJornada.porcentajeReduccion)}%
                </span>
                {' · '}
                <span>
                  {red.todoElAnio
                    ? 'Todo el año'
                    : `${result.reduccionJornada.diasConReduccionEnAnio} días del año`}
                </span>
                {' · '}
                <span>
                  {red.modalidad === 'acumulada_dias'
                    ? 'Acumulada en días'
                    : `Turnos M/T al ${formatNumber(result.reduccionJornada.porcentajeTurnosMT)}%`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="input-red-rapido" className="text-[11px] font-medium text-slate-700">
                  Reducción:
                </label>
                <NumericInput
                  id="input-red-rapido"
                  value={red.porcentajeReduccion}
                  onChange={handlePercentReduccionChange}
                  allowDecimal
                  min={REDUCTION_MIN_PERCENT}
                  max={REDUCTION_MAX_PERCENT}
                  suffix="%"
                  className="w-24"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-teal-900 font-mono tabular-nums">
              <span>
                Objetivo proporcional: {formatDecimalHours(result.horasObjetivoTrasReduccionJornada)}
              </span>
              {onOpenReduccionTab && (
                <button
                  type="button"
                  onClick={onOpenReduccionTab}
                  className="no-print font-sans font-semibold text-teal-800 hover:underline cursor-pointer"
                >
                  Editar período o modalidad →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Año, Horas Objetivo base y Ajuste físico (colapsable para acortar vista móvil) */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <button
          type="button"
          id="toggle-config-base"
          aria-expanded={isConfigBaseOpen}
          aria-controls="panel-config-base"
          onClick={() => setIsConfigBaseOpen((prev) => !prev)}
          className="flex w-full min-h-[40px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100/70 cursor-pointer"
        >
          <div className="min-w-0 truncate tabular-nums">
            <span className="font-semibold text-slate-800">Año y objetivo:</span>{' '}
            <span className="font-mono text-slate-900">{input.anio}</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
            <span className="font-mono text-slate-900">
              {formatDecimalHours(input.horasObjetivoIniciales)}
            </span>
            {input.ajusteHorasFisicas !== 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
                <span className="font-mono text-teal-800">
                  Aj. {input.ajusteHorasFisicas > 0 ? '+' : ''}
                  {formatDecimalHours(input.ajusteHorasFisicas)}
                </span>
              </>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-teal-700 shrink-0">
            <span>{isConfigBaseOpen ? 'Ocultar' : 'Editar'}</span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                isConfigBaseOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {isConfigBaseOpen && (
          <div
            id="panel-config-base"
            className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50/40 p-3"
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label htmlFor="input-anio" className="block text-xs sm:text-sm font-medium text-slate-800">
                  Año
                </label>
                <NumericInput
                  id="input-anio"
                  value={input.anio}
                  onChange={(val) => onChange({ anio: val })}
                  min={YEAR_MIN}
                  max={YEAR_MAX}
                  className="mt-1"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-1">
                  <label htmlFor="input-horas-objetivo" className="block text-xs sm:text-sm font-medium text-slate-800">
                    Objetivo anual base
                  </label>
                  {input.horasObjetivoIniciales !== DEFAULT_ANNUAL_HOURS && (
                    <button
                      type="button"
                      onClick={() => onChange({ horasObjetivoIniciales: DEFAULT_ANNUAL_HOURS })}
                      className="no-print text-[11px] font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {formatDecimalHours(DEFAULT_ANNUAL_HOURS)}
                    </button>
                  )}
                </div>
                <NumericInput
                  id="input-horas-objetivo"
                  value={input.horasObjetivoIniciales}
                  onChange={(val) => onChange({ horasObjetivoIniciales: val })}
                  allowDecimal
                  min={0}
                  suffix="h"
                  className="mt-1"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-2 border-t border-slate-200/70">
              <div>
                <label htmlFor="input-ajuste-horas" className="block text-xs font-medium text-slate-800">
                  Ajuste de horas físicas (+ / −)
                </label>
                <p className="text-[11px] text-slate-500">
                  Modifica horas físicas sin cambiar los días T.
                </p>
              </div>
              <div className="sm:w-40 shrink-0">
                <NumericInput
                  id="input-ajuste-horas"
                  value={input.ajusteHorasFisicas}
                  onChange={(val) => onChange({ ajusteHorasFisicas: val })}
                  allowDecimal
                  allowNegative
                  suffix="h"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Las {formatDecimalHours(DEFAULT_ANNUAL_HOURS)} incluyen 30 días de vacaciones, 14 F y 6 LD. Si activas jornada reducida, se aplica la proporción automáticamente.
            </p>
          </div>
        )}
      </div>

      {/* Turnos de trabajo (3 columnas alineadas también en móvil) */}
      <div className="mt-5 pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Turnos de trabajo
            {esProporcionalTurnos && !red.todoElAnio && ' (en período reducido)'}
          </h3>
          <span className="text-xs text-slate-600 tabular-nums">
            <strong className="font-mono text-slate-900">{formatNumber(result.diasT, 0)}</strong> días T
            <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
            <strong className="font-mono text-slate-900">{formatDecimalHours(result.horasFisicasTurnos)}</strong>
          </span>
        </div>

        {esProporcionalTurnos && (
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
            <div>
              <label htmlFor="turnos-pct-mt" className="block text-xs font-medium text-slate-800">
                % aplicado a Mañanas y Tardes ({SHIFT_HOURS.manana} h × %)
              </label>
              <p className="text-[11px] text-slate-500">
                M y T = {formatDecimalHours(result.horasPorManana)} · Noches enteras ({SHIFT_HOURS.noche} h).
              </p>
            </div>
            <NumericInput
              id="turnos-pct-mt"
              value={red.porcentajeTurnosMT}
              onChange={(val) =>
                onChange({
                  reduccionJornada: {
                    ...red,
                    porcentajeTurnosMT: val,
                  },
                })
              }
              allowDecimal
              min={1}
              max={100}
              suffix="%"
              className="sm:w-28 shrink-0"
            />
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-4 items-end">
          <div className="flex flex-col justify-between">
            <label htmlFor="input-mananas" className="block text-xs sm:text-sm font-medium text-slate-800">
              Mañanas{' '}
              <span className="block sm:inline text-[11px] font-normal text-slate-500">
                ({formatNumber(result.horasPorManana)} h)
              </span>
            </label>
            <NumericInput
              id="input-mananas"
              value={input.turnosManana}
              onChange={(val) => onChange({ turnosManana: val })}
              min={0}
              className="mt-1"
            />
            <p className="mt-1 text-right text-[11px] text-slate-500 font-mono tabular-nums">
              {formatDecimalHours(result.horasManana)}
            </p>
          </div>

          <div className="flex flex-col justify-between">
            <label htmlFor="input-tardes" className="block text-xs sm:text-sm font-medium text-slate-800">
              Tardes{' '}
              <span className="block sm:inline text-[11px] font-normal text-slate-500">
                ({formatNumber(result.horasPorTarde)} h)
              </span>
            </label>
            <NumericInput
              id="input-tardes"
              value={input.turnosTarde}
              onChange={(val) => onChange({ turnosTarde: val })}
              min={0}
              className="mt-1"
            />
            <p className="mt-1 text-right text-[11px] text-slate-500 font-mono tabular-nums">
              {formatDecimalHours(result.horasTarde)}
            </p>
          </div>

          <div className="flex flex-col justify-between">
            <label htmlFor="input-noches" className="block text-xs sm:text-sm font-medium text-slate-800">
              Noches{' '}
              <span className="block sm:inline text-[11px] font-normal text-slate-500">
                ({formatNumber(result.horasPorNoche, 0)} h)
              </span>
            </label>
            <NumericInput
              id="input-noches"
              value={input.turnosNoche}
              onChange={(val) => onChange({ turnosNoche: val })}
              min={0}
              className="mt-1"
            />
            <p className="mt-1 text-right text-[11px] text-slate-500 font-mono tabular-nums">
              {formatDecimalHours(result.horasNoche)}
            </p>
          </div>
        </div>

        {/* Turnos completos fuera del período reducido (solo si período parcial + modalidad proporcional) */}
        {esProporcionalTurnos && !red.todoElAnio && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-xs font-medium text-slate-800 mb-2">
              Turnos M/T a jornada completa ({SHIFT_HOURS.manana} h) fuera del período reducido
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="input-mananas-comp" className="block text-[11px] font-medium text-slate-700">
                  Mañanas completas ({SHIFT_HOURS.manana} h)
                </label>
                <NumericInput
                  id="input-mananas-comp"
                  value={red.turnosMananaCompletos}
                  onChange={(val) =>
                    onChange({
                      reduccionJornada: { ...red, turnosMananaCompletos: val },
                    })
                  }
                  min={0}
                  className="mt-1"
                />
              </div>
              <div>
                <label htmlFor="input-tardes-comp" className="block text-[11px] font-medium text-slate-700">
                  Tardes completas ({SHIFT_HOURS.tarde} h)
                </label>
                <NumericInput
                  id="input-tardes-comp"
                  value={red.turnosTardeCompletos}
                  onChange={(val) =>
                    onChange({
                      reduccionJornada: { ...red, turnosTardeCompletos: val },
                    })
                  }
                  min={0}
                  className="mt-1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Prolongaciones de jornada (solo en régimen L-V) */}
        {input.regimen === 'L-V' && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-slate-900">
                Prolongaciones de jornada (L–V)
              </span>
              <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                +{formatDecimalHours(result.horasProlongaciones)}
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600">
              El turno fijo de {SHIFT_HOURS.manana} h en L–V suma 35 h/semana y prolonga {formatDecimalHours(LV_PROLONGACION_HOURS.semanal_2_5)}/semana o {formatDecimalHours(LV_PROLONGACION_HOURS.quincenal_5)} cada 2 semanas para cumplir {formatDecimalHours(WEEKLY_STANDARD_HOURS)}/semana. Los turnos rotatorios (con noches) no suelen prolongar.
            </p>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleProlongacionTipoChange('ninguna')}
                className={`min-h-[38px] rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  input.prolongacionTipo === 'ninguna'
                    ? 'border-teal-700 bg-white text-teal-900 shadow-xs'
                    : 'border-slate-200 bg-white/60 text-slate-600 hover:text-slate-900'
                }`}
              >
                Rotatorio / sin prol. (0 h)
              </button>
              <button
                type="button"
                onClick={() => handleProlongacionTipoChange('semanal_2_5')}
                className={`min-h-[38px] rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  input.prolongacionTipo === 'semanal_2_5'
                    ? 'border-teal-700 bg-white text-teal-900 shadow-xs'
                    : 'border-slate-200 bg-white/60 text-slate-600 hover:text-slate-900'
                }`}
              >
                Turno fijo (+{formatNumber(LV_PROLONGACION_HOURS.semanal_2_5, 1)} h/sem.)
              </button>
              <button
                type="button"
                onClick={() => handleProlongacionTipoChange('quincenal_5')}
                className={`min-h-[38px] rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  input.prolongacionTipo === 'quincenal_5'
                    ? 'border-teal-700 bg-white text-teal-900 shadow-xs'
                    : 'border-slate-200 bg-white/60 text-slate-600 hover:text-slate-900'
                }`}
              >
                Turno fijo (+{formatNumber(LV_PROLONGACION_HOURS.quincenal_5, 0)} h/2 sem.)
              </button>
            </div>

            {input.prolongacionTipo !== 'ninguna' && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-1">
                <div>
                  <label htmlFor="input-num-prolongaciones" className="block text-xs font-medium text-slate-800">
                    {input.prolongacionTipo === 'semanal_2_5'
                      ? 'N.º de prolongaciones semanales'
                      : 'N.º de prolongaciones quincenales'}
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Suma {formatDecimalHours(result.horasPorProlongacion)} por cada una sin modificar los días T.
                  </p>
                </div>
                <div className="sm:w-36 shrink-0">
                  <NumericInput
                    id="input-num-prolongaciones"
                    value={input.numeroProlongaciones}
                    onChange={(val) => onChange({ numeroProlongaciones: val })}
                    min={0}
                    allowDecimal
                    suffix={input.prolongacionTipo === 'semanal_2_5' ? 'sem' : 'quin'}
                  />
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Coeficiente reductor por noches (colapsable) */}
      <div className="mt-4 pt-3 border-t border-slate-200 text-xs">
        <button
          type="button"
          aria-expanded={isNochesDetalleOpen}
          onClick={() => setIsNochesDetalleOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 py-1 text-left cursor-pointer"
        >
          <span className="font-medium text-slate-800">
            Reducción nocturna sobre horas objetivo
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-teal-800 tabular-nums">
            <span>−{formatDecimalHours(result.reduccionNoches.reduccionTotal)}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-500 transition-transform duration-200 ${
                isNochesDetalleOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {isNochesDetalleOpen && (
          result.reduccionNoches.totalNoches === 0 ? (
            <p className="mt-1.5 text-slate-500">
              Noches 1–{NIGHT_REDUCTION_TIER1_LIMIT}: −{formatDecimalHours(NIGHT_REDUCTION_TIER1_RATE)}/noche · Desde noche {NIGHT_REDUCTION_TIER1_LIMIT + 1}: −{formatDecimalHours(NIGHT_REDUCTION_TIER2_RATE)}/noche.
            </p>
          ) : (
            <div className="mt-2 space-y-1 text-slate-600 font-mono tabular-nums">
              <div className="flex justify-between gap-2">
                <span>
                  Tramo 1 ({formatNumber(result.reduccionNoches.nochesTramo1, 0)} × {formatNumber(NIGHT_REDUCTION_TIER1_RATE)} h)
                </span>
                <span>−{formatDecimalHours(result.reduccionNoches.reduccionTramo1)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>
                  Tramo 2 ({formatNumber(result.reduccionNoches.nochesTramo2, 0)} × {formatNumber(NIGHT_REDUCTION_TIER2_RATE)} h)
                </span>
                <span>−{formatDecimalHours(result.reduccionNoches.reduccionTramo2)}</span>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
};
