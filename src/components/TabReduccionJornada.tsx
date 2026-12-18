import React from 'react';
import { ArrowRight, Calendar, Clock, Info } from 'lucide-react';
import {
  REDUCTION_MAX_PERCENT,
  REDUCTION_MIN_PERCENT,
  SHIFT_HOURS,
} from '../domain/constants';
import {
  formatDecimalHours,
  formatNumber,
  JornadaCalculatorInput,
  JornadaCalculatorResult,
  ReduccionJornadaInput,
  ReduccionModalidad,
  RegimenTrabajo,
  round2,
} from '../domain/jornadaCalculator';
import { NumericInput } from './NumericInput';

interface TabReduccionJornadaProps {
  input: JornadaCalculatorInput;
  result: JornadaCalculatorResult;
  onChange: (patch: Partial<JornadaCalculatorInput>) => void;
  onGoToCalculo: () => void;
}

const PRESET_PERCENTS = [20, 25, 33.33, 40, 50] as const;

export const TabReduccionJornada: React.FC<TabReduccionJornadaProps> = ({
  input,
  result,
  onChange,
  onGoToCalculo,
}) => {
  const red = input.reduccionJornada;

  const updateRed = (patch: Partial<ReduccionJornadaInput>) => {
    onChange({
      reduccionJornada: {
        ...red,
        ...patch,
      },
    });
  };

  const handlePercentChange = (val: number) => {
    const clamped = Math.min(REDUCTION_MAX_PERCENT, Math.max(REDUCTION_MIN_PERCENT, val));
    updateRed({
      activa: clamped > 0 ? true : red.activa,
      porcentajeReduccion: clamped,
      porcentajeTurnosMT: round2(Math.max(1, 100 - clamped)),
    });
  };

  const handleToggleActiva = (activa: boolean) => {
    if (activa && red.porcentajeReduccion === 0) {
      updateRed({
        activa: true,
        porcentajeReduccion: 40,
        porcentajeTurnosMT: 60,
      });
    } else {
      updateRed({ activa });
    }
  };

  const handleRegimenChange = (regimen: RegimenTrabajo) => {
    if (regimen !== input.regimen) {
      onChange({ regimen });
    }
  };

  const handleModalidadChange = (modalidad: ReduccionModalidad) => {
    updateRed({
      modalidad,
      porcentajeTurnosMT:
        modalidad === 'proporcional_turnos'
          ? round2(Math.max(1, 100 - red.porcentajeReduccion))
          : red.porcentajeTurnosMT,
    });
  };

  return (
    <section
      aria-labelledby="titulo-tab-reduccion"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-5"
    >
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 id="titulo-tab-reduccion" className="text-base sm:text-lg font-semibold text-slate-900">
            Reducción de jornada ({result.anio})
          </h2>
          <p className="text-xs text-slate-500">
            Ajusta el porcentaje, el período del año y la forma de disfrutar la reducción en régimen {input.regimen}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleToggleActiva(!red.activa)}
          aria-pressed={red.activa}
          className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            red.activa
              ? 'bg-teal-700 text-white hover:bg-teal-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {red.activa ? 'Reducción activada' : 'Activar reducción'}
        </button>
      </div>

      {/* Régimen L-D vs L-V sincronizado con Apartado 1 */}
      <div>
        <span className="block text-xs font-medium text-slate-800 mb-1.5">
          Régimen de trabajo (sincronizado con apartado 1)
        </span>
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleRegimenChange('L-D')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              input.regimen === 'L-D'
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lunes a Domingo (L-D)
          </button>
          <button
            type="button"
            onClick={() => handleRegimenChange('L-V')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              input.regimen === 'L-V'
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lunes a Viernes (L-V)
          </button>
        </div>
      </div>

      {/* Porcentaje de reducción */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <label htmlFor="red-porcentaje" className="block text-xs sm:text-sm font-semibold text-slate-900">
              Porcentaje de reducción de jornada
            </label>
            <p className="text-xs text-slate-500">
              {red.activa
                ? `Reducción del ${formatNumber(result.reduccionJornada.porcentajeReduccion)}% → trabajas el ${formatNumber(
                    round2(100 - result.reduccionJornada.porcentajeReduccion)
                  )}% en ese período.`
                : 'Indica qué porcentaje de jornada reduces (ej. 40% significa trabajar el 60%).'}
            </p>
          </div>
          <div className="w-full sm:w-36 shrink-0">
            <NumericInput
              id="red-porcentaje"
              value={red.porcentajeReduccion}
              onChange={handlePercentChange}
              allowDecimal
              min={REDUCTION_MIN_PERCENT}
              max={REDUCTION_MAX_PERCENT}
              suffix="%"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_PERCENTS.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handlePercentChange(pct)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                red.activa && Math.abs(red.porcentajeReduccion - pct) < 0.01
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              −{formatNumber(pct)}%
            </button>
          ))}
        </div>
      </div>

      {/* Período de reducción */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
            Período de aplicación
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => updateRed({ todoElAnio: true })}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              red.todoElAnio
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todo el año (por defecto)
          </button>
          <button
            type="button"
            onClick={() => updateRed({ todoElAnio: false })}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              !red.todoElAnio
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Un período del año
          </button>
        </div>

        {!red.todoElAnio && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div>
              <label htmlFor="red-fecha-inicio" className="block text-[11px] font-medium text-slate-700">
                Inicio de la reducción
              </label>
              <input
                id="red-fecha-inicio"
                type="date"
                value={red.fechaInicio}
                onChange={(e) => {
                  const nextInicio = e.target.value;
                  const patch: Partial<ReduccionJornadaInput> = { fechaInicio: nextInicio };
                  if (
                    nextInicio &&
                    (!red.fechaFin || red.fechaFin < nextInicio || red.fechaFin === red.fechaInicio)
                  ) {
                    patch.fechaFin = nextInicio;
                  }
                  updateRed(patch);
                }}
                className="mt-1 w-full min-h-[42px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
            <div>
              <label htmlFor="red-fecha-fin" className="block text-[11px] font-medium text-slate-700">
                Fin de la reducción
              </label>
              <input
                id="red-fecha-fin"
                type="date"
                min={red.fechaInicio || undefined}
                value={red.fechaFin}
                onChange={(e) => updateRed({ fechaFin: e.target.value })}
                className="mt-1 w-full min-h-[42px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
            {red.activa && (
              <p className="sm:col-span-2 text-xs text-slate-600 tabular-nums">
                Días en {result.anio} con reducción:{' '}
                <strong className="font-mono text-slate-900">
                  {result.reduccionJornada.diasConReduccionEnAnio} / {result.diasAnio}
                </strong>{' '}
                (proporción anual efectiva de trabajo:{' '}
                <strong className="font-mono text-teal-800">
                  {formatNumber(result.reduccionJornada.factorAnualEfectivo * 100)}%
                </strong>
                ).
              </p>
            )}
          </div>
        )}
      </div>

      {/* Modalidad de disfrute */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
            Forma de aplicar la reducción en turnos
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleModalidadChange('acumulada_dias')}
            className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
              red.modalidad === 'acumulada_dias'
                ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700/20'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-semibold text-slate-900">
              Acumulada en días completos (habitual)
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              Los turnos trabajados mantienen su duración completa (M {SHIFT_HOURS.manana} h · T {SHIFT_HOURS.tarde} h · N {SHIFT_HOURS.noche} h) y la reducción se acumula en días libres.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleModalidadChange('proporcional_turnos')}
            className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
              red.modalidad === 'proporcional_turnos'
                ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700/20'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-semibold text-slate-900">
              Proporcional en cada turno M/T (noches enteras)
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              Mañanas y tardes duran {SHIFT_HOURS.manana} h × % trabajado (ej. {formatDecimalHours(round2(SHIFT_HOURS.manana * (red.porcentajeTurnosMT / 100)))}). Las noches se hacen enteras ({SHIFT_HOURS.noche} h).
            </p>
          </button>
        </div>

        {red.modalidad === 'proporcional_turnos' && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div>
              <label htmlFor="red-pct-mt" className="block text-xs font-medium text-slate-800">
                % de jornada que dura cada turno M y T
              </label>
              <p className="text-[11px] text-slate-500">
                Equivale a {formatDecimalHours(result.horasPorManana)} por mañana/tarde (noches: {SHIFT_HOURS.noche} h).
              </p>
            </div>
            <div className="sm:w-32 shrink-0">
              <NumericInput
                id="red-pct-mt"
                value={red.porcentajeTurnosMT}
                onChange={(val) => updateRed({ porcentajeTurnosMT: val })}
                allowDecimal
                min={1}
                max={100}
                suffix="%"
              />
            </div>
          </div>
        )}
      </div>

      {/* Proporcionalidad de días y resumen comparativo */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={red.aplicarProporcionDias}
            onChange={(e) => updateRed({ aplicarProporcionDias: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
          />
          <span className="text-xs text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">
              Calcular V, LV y LD proporcionalmente
            </strong>{' '}
            al período trabajado. Los festivos (DF/F) se mantienen completos porque, si se trabajan, se devuelven.
          </span>
        </label>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs tabular-nums">
          <div className="font-semibold text-slate-900 mb-2">
            Impacto actual ({red.activa ? 'Reducción activa' : 'Jornada completa'})
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 font-mono">
            <span className="text-slate-600">Objetivo anual:</span>
            <span className="text-right font-semibold text-slate-900">
              {formatDecimalHours(result.horasObjetivoIniciales)} →{' '}
              <span className="text-teal-800">{formatDecimalHours(result.horasObjetivoTrasReduccionJornada)}</span>
            </span>

            <span className="text-slate-600">Vacaciones (V + LV):</span>
            <span className="text-right font-semibold text-slate-900">
              {formatNumber(round2(result.vacacionesV.baseDisponibles + result.vacacionesLV.baseDisponibles), 0)} →{' '}
              <span className="text-teal-800">{formatNumber(result.totalVacacionesDisponibles)} d</span>
            </span>

            <span className="text-slate-600">Libre disposición (LD):</span>
            <span className="text-right font-semibold text-slate-900">
              {formatNumber(result.libreDisposicionLD.baseDisponibles, 0)} →{' '}
              <span className="text-teal-800">{formatNumber(result.libreDisposicionLD.disponibles)} d</span>
            </span>

            <span className="text-slate-600">Festivos (DF / F):</span>
            <span className="text-right font-semibold text-slate-900">
              {formatNumber(result.festivosF.disponibles, 0)} d (se mantienen)
            </span>
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            {input.regimen === 'L-V'
              ? 'En régimen L–V, las bajas médicas computan solo los días laborables (L–V) ajustados al % trabajado durante el período de reducción. Si hay prolongaciones proporcionales, también se escalan automáticamente.'
              : 'En régimen L–D, las bajas médicas desde el 8.º día escalan los 5,21 h/día durante el período de reducción (y en la 1.ª semana si es reducción proporcional por turno).'}
          </span>
        </p>
      </div>

      {/* Acción rápida para volver a introducir turnos */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={onGoToCalculo}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer"
        >
          <span>Ir a Turnos y Cálculo anual</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
