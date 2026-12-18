import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ADDITIONAL_DAY_HOURS_RECOGNIZED,
  NIGHT_REDUCTION_TIER1_RATE,
  NIGHT_REDUCTION_TIER2_RATE,
  SHIFT_HOURS,
  SICK_LEAVE_START_DAY,
  STRIKE_DAY_HOURS_REDUCTION,
} from '../domain/constants';
import {
  formatDecimalHours,
  formatHoursAndMinutes,
  formatNumber,
  JornadaCalculatorInput,
  JornadaCalculatorResult,
  ManualOverrides,
} from '../domain/jornadaCalculator';
import { NumericInput } from './NumericInput';

interface BlockResultadoProps {
  input: JornadaCalculatorInput;
  result: JornadaCalculatorResult;
  onChange: (patch: Partial<JornadaCalculatorInput>) => void;
  justCalculated: boolean;
}

export const BlockResultado: React.FC<BlockResultadoProps> = ({
  input,
  result,
  onChange,
  justCalculated,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showManualOverrides, setShowManualOverrides] = useState(false);

  const updateManualOverride = (
    field: keyof ManualOverrides,
    val: number | null
  ) => {
    onChange({
      manualOverrides: {
        ...input.manualOverrides,
        [field]: val,
      },
    });
  };

  const hasAnyManualOverride =
    result.esObjetivoManual || result.esBajasManual || result.esDiasLManual;

  const saldoConfig = {
    exceso: {
      title: 'Exceso de jornada',
      containerClass: 'border-teal-200 bg-teal-50/70',
      textClass: 'text-teal-900',
      valueClass: 'text-teal-800',
      Icon: CheckCircle2,
    },
    defecto: {
      title: 'Horas pendientes (defecto)',
      containerClass: 'border-amber-200 bg-amber-50/70',
      textClass: 'text-amber-950',
      valueClass: 'text-amber-800',
      Icon: AlertTriangle,
    },
    completada: {
      title: 'Jornada completada',
      containerClass: 'border-emerald-200 bg-emerald-50/70',
      textClass: 'text-emerald-950',
      valueClass: 'text-emerald-800',
      Icon: CheckCircle2,
    },
  }[result.saldoEstado];

  const SaldoIcon = saldoConfig.Icon;

  const hasAdditionalDays =
    result.ldAdicionales.corresponden > 0 ||
    result.ldAdicionales.incluidosEnCalculo > 0 ||
    result.vacAdicionales.corresponden > 0 ||
    result.vacAdicionales.incluidosEnCalculo > 0;

  return (
    <section
      id="bloque-resultado"
      aria-labelledby="titulo-resultado"
      className={`rounded-xl border bg-white p-4 sm:p-6 transition-colors duration-200 ${
        justCalculated ? 'border-teal-600 ring-2 ring-teal-600/15' : 'border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
        <h2 id="titulo-resultado" className="text-base sm:text-lg font-semibold text-slate-900">
          4. Resultado
        </h2>
        <span className="text-xs text-slate-500">
          {result.esPrevisionAnual ? `Previsión anual ${result.anio}` : `Año ${result.anio}`}
          {' · '}
          <strong className="font-semibold text-slate-700">{result.regimen}</strong>
          {result.reduccionJornada.activa &&
            ` · Red. ${formatNumber(result.reduccionJornada.porcentajeReduccion)}%`}
          {result.hayBajas && ' · Con bajas'}
        </span>
      </div>

      {/* Alertas */}
      {result.alerts.length > 0 && (
        <div className="mt-3 space-y-2" aria-live="polite">
          {result.alerts.map((alert) => {
            const isError = alert.level === 'error';
            return (
              <div
                key={alert.id}
                role="alert"
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  isError
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {isError ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                )}
                <span>{alert.message}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Tarjeta principal de saldo de horas */}
      <div className={`mt-4 rounded-xl border p-3.5 sm:p-4 ${saldoConfig.containerClass}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <SaldoIcon className={`h-5 w-5 shrink-0 ${saldoConfig.valueClass}`} aria-hidden="true" />
            <span className={`text-sm font-semibold ${saldoConfig.textClass}`}>
              {saldoConfig.title}
            </span>
          </div>
          <div className="text-right shrink-0 tabular-nums">
            <div className={`font-mono text-xl font-bold ${saldoConfig.valueClass}`}>
              {result.saldoEstado === 'exceso'
                ? `+${formatDecimalHours(result.saldoAbsoluto)}`
                : result.saldoEstado === 'defecto'
                ? `−${formatDecimalHours(result.saldoAbsoluto)}`
                : '0,00 h'}
            </div>
            <div className="text-xs font-mono text-slate-600">
              {formatHoursAndMinutes(result.saldoAbsoluto)}
            </div>
          </div>
        </div>
      </div>

      {/* Resumen compacto de horas */}
      <dl className="mt-4 divide-y divide-slate-100 border-t border-b border-slate-200 text-sm tabular-nums">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-slate-600">
            Horas objetivo ajustadas
            {result.esObjetivoManual && (
              <span className="ml-1.5 text-[11px] font-semibold text-amber-700">(manual)</span>
            )}
            {result.horasAnioAnterior > 0 && (
              <span className="block text-[11px] text-slate-500">
                Descuenta −{formatDecimalHours(result.horasAnioAnterior)} del año anterior
              </span>
            )}
          </dt>
          <dd className="text-right font-mono font-semibold text-slate-900">
            {formatDecimalHours(result.horasObjetivoAjustadas)}
          </dd>
        </div>

        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-slate-600">
            Turnos ({formatNumber(result.turnosManana + result.turnosMananaCompletos, 0)}M ·{' '}
            {formatNumber(result.turnosTarde + result.turnosTardeCompletos, 0)}T ·{' '}
            {formatNumber(result.turnosNoche, 0)}N = {formatNumber(result.diasT, 0)} T)
            {result.horasProlongaciones > 0 && (
              <span className="block text-[11px] text-slate-500">
                Incluye +{formatDecimalHours(result.horasProlongaciones)} de prolongaciones L–V
              </span>
            )}
          </dt>
          <dd className="text-right font-mono font-semibold text-slate-900">
            {formatDecimalHours(result.horasFisicasConAjuste)}
          </dd>
        </div>

        {result.horasAdicionalesReconocidas > 0 && (
          <div className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-slate-600">
              Días adicionales ({formatNumber(result.totalDiasAdicionalesIncluidos, 0)} d × {formatNumber(ADDITIONAL_DAY_HOURS_RECOGNIZED)} h)
            </dt>
            <dd className="text-right font-mono font-semibold text-slate-900">
              +{formatDecimalHours(result.horasAdicionalesReconocidas)}
            </dd>
          </div>
        )}

        {result.horasReconocidasPermisos > 0 && (
          <div className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-slate-600">
              Permisos (
              {result.totalDiasPermisos > 0 && `${formatNumber(result.totalDiasPermisos)} d`}
              {result.totalDiasPermisos > 0 && result.totalHorasPermisosDirectas > 0 && ' + '}
              {result.totalHorasPermisosDirectas > 0 &&
                formatDecimalHours(result.totalHorasPermisosDirectas)}
              )
            </dt>
            <dd className="text-right font-mono font-semibold text-slate-900">
              +{formatDecimalHours(result.horasReconocidasPermisos)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-slate-600">
            Horas reconocidas por baja
            {result.esBajasManual && (
              <span className="ml-1.5 text-[11px] font-semibold text-amber-700">(manual)</span>
            )}
          </dt>
          <dd className="text-right font-mono font-semibold text-slate-900">
            {formatDecimalHours(result.horasReconocidasBajas)}
          </dd>
        </div>

        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="font-semibold text-slate-900">Total horas reconocidas</dt>
          <dd className="text-right font-mono font-bold text-slate-900">
            {formatDecimalHours(result.horasReconocidasTotales)}
          </dd>
        </div>
      </dl>

      {/* Días L */}
      <div className="mt-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 border border-slate-200/80 p-3 tabular-nums">
          <div>
            <div className="text-xs text-slate-600">
              Días L {result.hayBajas ? '(estimación)' : 'resultantes'}
              {result.esDiasLManual && (
                <span className="ml-1 text-[11px] font-semibold text-amber-700">(manual)</span>
              )}
            </div>
            <div
              className={`mt-0.5 font-mono text-xl sm:text-2xl font-bold ${
                result.diasLResultantes < 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {formatNumber(result.diasLResultantes)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-600">L pendientes</div>
            <div
              className={`mt-0.5 font-mono text-xl sm:text-2xl font-bold ${
                result.diasLPendientes < 0 ? 'text-amber-700' : 'text-teal-800'
              }`}
            >
              {formatNumber(result.diasLPendientes)}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <label htmlFor="input-l-disfrutados" className="text-xs font-medium text-slate-700">
            Días L ya disfrutados
          </label>
          <div className="w-28 shrink-0">
            <NumericInput
              id="input-l-disfrutados"
              value={input.diasLDisfrutados}
              allowDecimal
              onChange={(val) => onChange({ diasLDisfrutados: val })}
              min={0}
            />
          </div>
        </div>

        {result.regimen === 'L-V' && (
          <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span>
              En régimen L–V los días libres (L) coinciden siempre con sábados y domingos.
            </span>
          </p>
        )}

        {result.hayBajas && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span>
              Al haber bajas sin planilla diaria, los días L son una estimación y dependen del reparto en el balance.
            </span>
          </p>
        )}
      </div>

      {/* Tabla compacta V, LV, F, LD */}
      <div className="mt-4 pt-3 border-t border-slate-200">
        <table className="w-full text-left text-xs border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-1.5 pr-2 font-medium">Días</th>
              <th className="py-1.5 px-1.5 font-medium text-right">Prev.</th>
              <th className="py-1.5 px-1.5 font-medium text-right">Disf.</th>
              <th className="py-1.5 pl-1.5 font-medium text-right">Pend.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            <tr>
              <td className="py-1.5 pr-2 font-medium text-slate-800">Vacaciones (V)</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacacionesV.disponibles)}</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacacionesV.disfrutados)}</td>
              <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-slate-900">
                {formatNumber(result.vacacionesV.pendientes)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 pr-2 font-medium text-slate-800">Libres vac. (LV)</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacacionesLV.disponibles)}</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacacionesLV.disfrutados)}</td>
              <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-slate-900">
                {formatNumber(result.vacacionesLV.pendientes)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 pr-2 font-medium text-slate-800">Festivos (DF / F)</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.festivosF.disponibles)}</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.festivosF.disfrutados)}</td>
              <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-slate-900">
                {formatNumber(result.festivosF.pendientes)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 pr-2 font-medium text-slate-800">Libre disp. (LD)</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.libreDisposicionLD.disponibles)}</td>
              <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.libreDisposicionLD.disfrutados)}</td>
              <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-slate-900">
                {formatNumber(result.libreDisposicionLD.pendientes)}
              </td>
            </tr>
            {hasAdditionalDays && (
              <>
                <tr>
                  <td className="py-1.5 pr-2 font-medium text-teal-900">LD adicionales</td>
                  <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.ldAdicionales.corresponden, 0)}</td>
                  <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.ldAdicionales.disfrutados, 0)}</td>
                  <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-teal-900">
                    {formatNumber(result.ldAdicionales.pendientesDeDisfrutar, 0)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-2 font-medium text-teal-900">Vac. adicionales</td>
                  <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacAdicionales.corresponden, 0)}</td>
                  <td className="py-1.5 px-1.5 text-right font-mono">{formatNumber(result.vacAdicionales.disfrutados, 0)}</td>
                  <td className="py-1.5 pl-1.5 text-right font-mono font-semibold text-teal-900">
                    {formatNumber(result.vacAdicionales.pendientesDeDisfrutar, 0)}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Modificaciones manuales opcionales */}
      <div className="no-print mt-4 pt-3 border-t border-slate-200">
        <button
          type="button"
          id="btn-modificaciones-manuales"
          aria-expanded={showManualOverrides}
          aria-controls="panel-modificaciones-manuales"
          onClick={() => setShowManualOverrides((prev) => !prev)}
          className="flex w-full min-h-[40px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>
              Modificaciones manuales
              {hasAnyManualOverride && (
                <span className="ml-1.5 font-semibold text-amber-700">(activas)</span>
              )}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
              showManualOverrides ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showManualOverrides && (
          <div
            id="panel-modificaciones-manuales"
            className="mt-2.5 space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs"
          >
            <p className="text-[11px] text-slate-600">
              Si necesitas corregir manualmente algún resultado respecto al cálculo automático, actívalo aquí.
            </p>

            {/* Override objetivo ajustado */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={result.esObjetivoManual}
                  onChange={(e) =>
                    updateManualOverride(
                      'horasObjetivoAjustadasManual',
                      e.target.checked ? result.horasObjetivoAjustadasCalculadas : null
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Objetivo ajustado (h)</span>
              </label>
              {result.esObjetivoManual ? (
                <NumericInput
                  id="manual-objetivo"
                  value={input.manualOverrides.horasObjetivoAjustadasManual ?? result.horasObjetivoAjustadasCalculadas}
                  onChange={(val) => updateManualOverride('horasObjetivoAjustadasManual', val)}
                  allowDecimal
                  min={0}
                  suffix="h"
                  className="w-32 shrink-0"
                />
              ) : (
                <span className="font-mono text-slate-500">
                  Auto: {formatDecimalHours(result.horasObjetivoAjustadasCalculadas)}
                </span>
              )}
            </div>

            {/* Override horas por bajas */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={result.esBajasManual}
                  onChange={(e) =>
                    updateManualOverride(
                      'horasReconocidasBajasManual',
                      e.target.checked ? result.horasReconocidasBajasCalculadas : null
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Horas por bajas (h)</span>
              </label>
              {result.esBajasManual ? (
                <NumericInput
                  id="manual-bajas"
                  value={input.manualOverrides.horasReconocidasBajasManual ?? result.horasReconocidasBajasCalculadas}
                  onChange={(val) => updateManualOverride('horasReconocidasBajasManual', val)}
                  allowDecimal
                  min={0}
                  suffix="h"
                  className="w-32 shrink-0"
                />
              ) : (
                <span className="font-mono text-slate-500">
                  Auto: {formatDecimalHours(result.horasReconocidasBajasCalculadas)}
                </span>
              )}
            </div>

            {/* Override días L resultantes */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={result.esDiasLManual}
                  onChange={(e) =>
                    updateManualOverride(
                      'diasLResultantesManual',
                      e.target.checked ? result.diasLResultantesCalculados : null
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Días L resultantes</span>
              </label>
              {result.esDiasLManual ? (
                <NumericInput
                  id="manual-dias-l"
                  value={input.manualOverrides.diasLResultantesManual ?? result.diasLResultantesCalculados}
                  onChange={(val) => updateManualOverride('diasLResultantesManual', val)}
                  allowDecimal
                  allowNegative
                  suffix="d"
                  className="w-32 shrink-0"
                />
              ) : (
                <span className="font-mono text-slate-500">
                  Auto: {formatNumber(result.diasLResultantesCalculados)} d
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Botón Ver cómo se calcula */}
      <div className="mt-3 pt-3 border-t border-slate-200">
        <button
          type="button"
          id="btn-ver-calculo"
          aria-expanded={showBreakdown}
          aria-controls="desglose-calculo"
          onClick={() => setShowBreakdown((prev) => !prev)}
          className="no-print flex w-full min-h-[44px] items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Calculator className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>Ver cómo se calcula</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
              showBreakdown ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showBreakdown && (
          <div
            id="desglose-calculo"
            className="mt-3 space-y-3.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700 tabular-nums"
          >
            <div>
              <h4 className="font-semibold text-slate-900">1. Horas objetivo ajustadas</h4>
              <ul className="mt-1 space-y-1 font-mono">
                <li className="flex justify-between gap-2">
                  <span>Base inicial</span>
                  <span>{formatDecimalHours(result.horasObjetivoIniciales)}</span>
                </li>
                {result.reduccionJornada.activa && (
                  <li className="flex justify-between gap-2 text-teal-800">
                    <span>
                      × Factor reducción ({formatNumber(result.reduccionJornada.factorAnualEfectivo * 100)}%)
                    </span>
                    <span>{formatDecimalHours(result.horasObjetivoTrasReduccionJornada)}</span>
                  </li>
                )}
                {result.horasAnioAnterior > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Exceso año anterior</span>
                    <span>−{formatDecimalHours(result.horasAnioAnterior)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>
                    − Noches ({formatNumber(result.reduccionNoches.nochesTramo1, 0)}×{formatNumber(NIGHT_REDUCTION_TIER1_RATE)} + {formatNumber(result.reduccionNoches.nochesTramo2, 0)}×{formatNumber(NIGHT_REDUCTION_TIER2_RATE)})
                  </span>
                  <span>−{formatDecimalHours(result.reduccionNoches.reduccionTotal)}</span>
                </li>
                {result.reduccionHuelga > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      − Huelga ({formatNumber(result.diasHuelga, 0)}×{formatNumber(STRIKE_DAY_HOURS_REDUCTION)} h)
                    </span>
                    <span>−{formatDecimalHours(result.reduccionHuelga)}</span>
                  </li>
                )}
                {result.otrasReduccionesHoras > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Otras reducciones</span>
                    <span>−{formatDecimalHours(result.otrasReduccionesHoras)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 border-t border-slate-200 pt-1 font-semibold text-slate-900">
                  <span>
                    = Objetivo ajustado
                    {result.esObjetivoManual && ' (manual)'}
                  </span>
                  <span>{formatDecimalHours(result.horasObjetivoAjustadas)}</span>
                </li>
              </ul>
            </div>

            <div className="pt-2.5 border-t border-slate-200">
              <h4 className="font-semibold text-slate-900">2. Horas reconocidas y saldo ({result.regimen})</h4>
              <ul className="mt-1 space-y-1 font-mono">
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>Mañanas ({formatNumber(result.turnosManana, 0)}×{formatNumber(result.horasPorManana)} h)</span>
                  <span>{formatDecimalHours(result.horasManana)}</span>
                </li>
                {result.turnosMananaCompletos > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>Mañanas 100% ({formatNumber(result.turnosMananaCompletos, 0)}×{SHIFT_HOURS.manana} h)</span>
                    <span>{formatDecimalHours(result.horasMananaCompletos)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>Tardes ({formatNumber(result.turnosTarde, 0)}×{formatNumber(result.horasPorTarde)} h)</span>
                  <span>{formatDecimalHours(result.horasTarde)}</span>
                </li>
                {result.turnosTardeCompletos > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>Tardes 100% ({formatNumber(result.turnosTardeCompletos, 0)}×{SHIFT_HOURS.tarde} h)</span>
                    <span>{formatDecimalHours(result.horasTardeCompletos)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>Noches ({formatNumber(result.turnosNoche, 0)}×{SHIFT_HOURS.noche} h)</span>
                  <span>{formatDecimalHours(result.horasNoche)}</span>
                </li>
                {result.horasProlongaciones > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      Prolongaciones L–V ({formatNumber(result.numeroProlongaciones)}×{formatNumber(result.horasPorProlongacion)} h)
                    </span>
                    <span>+{formatDecimalHours(result.horasProlongaciones)}</span>
                  </li>
                )}
                {result.ajusteHorasFisicas !== 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>Ajuste físico</span>
                    <span>
                      {result.ajusteHorasFisicas >= 0 ? '+' : ''}
                      {formatDecimalHours(result.ajusteHorasFisicas)}
                    </span>
                  </li>
                )}
                {result.horasLdAdicionales > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      + LD adic. ({formatNumber(result.ldAdicionales.incluidosEnCalculo, 0)}×{formatNumber(ADDITIONAL_DAY_HOURS_RECOGNIZED)} h)
                    </span>
                    <span>+{formatDecimalHours(result.horasLdAdicionales)}</span>
                  </li>
                )}
                {result.horasVacAdicionales > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      + Vac. adic. ({formatNumber(result.vacAdicionales.incluidosEnCalculo, 0)}×{formatNumber(ADDITIONAL_DAY_HOURS_RECOGNIZED)} h)
                    </span>
                    <span>+{formatDecimalHours(result.horasVacAdicionales)}</span>
                  </li>
                )}
                {result.horasReconocidasPermisos > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      + Permisos (
                      {result.totalDiasPermisos > 0 && `${formatNumber(result.totalDiasPermisos)} d`}
                      {result.totalDiasPermisos > 0 && result.totalHorasPermisosDirectas > 0 && ' + '}
                      {result.totalHorasPermisosDirectas > 0 &&
                        formatDecimalHours(result.totalHorasPermisosDirectas)}
                      )
                    </span>
                    <span>+{formatDecimalHours(result.horasReconocidasPermisos)}</span>
                  </li>
                )}
                {result.regimen === 'L-D' && result.totalHorasPrimeraSemanaBajas > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      Bajas 1.ª sem. ({result.totalDiasPrimeraSemanaComputables} d)
                    </span>
                    <span>+{formatDecimalHours(result.totalHorasPrimeraSemanaBajas)}</span>
                  </li>
                )}
                {result.regimen === 'L-D' && result.totalHorasDesdeOctavoBajas > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      Bajas ≥{SICK_LEAVE_START_DAY}.º día ({result.totalDiasBajaDesdeOctavo} d)
                    </span>
                    <span>+{formatDecimalHours(result.totalHorasDesdeOctavoBajas)}</span>
                  </li>
                )}
                {result.regimen === 'L-V' && result.totalDiasLaborablesLVBajas > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>
                      Bajas laborables L–V ({result.totalDiasLaborablesLVBajas} d)
                    </span>
                    <span>+{formatDecimalHours(result.horasReconocidasBajasCalculadas)}</span>
                  </li>
                )}
                {result.esBajasManual && (
                  <li className="flex justify-between gap-2 text-amber-800">
                    <span>Bajas (ajuste manual aplicado)</span>
                    <span>+{formatDecimalHours(result.horasReconocidasBajas)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 border-t border-slate-200 pt-1 font-semibold text-slate-900">
                  <span>= Total reconocidas</span>
                  <span>{formatDecimalHours(result.horasReconocidasTotales)}</span>
                </li>
                <li className="flex justify-between gap-2 font-bold text-slate-900">
                  <span>Saldo (Objetivo − Reconocidas)</span>
                  <span>
                    {result.saldoHoras > 0 ? '+' : ''}
                    {formatDecimalHours(result.saldoHoras)}
                  </span>
                </li>
              </ul>
            </div>

            <div className="pt-2.5 border-t border-slate-200">
              <h4 className="font-semibold text-slate-900">3. Cálculo de días L</h4>
              <ul className="mt-1 space-y-1 font-mono">
                <li className="flex justify-between gap-2">
                  <span>Días del año {result.anio}</span>
                  <span>{result.diasAnio}</span>
                </li>
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>− Vacaciones (V+LV)</span>
                  <span>−{formatNumber(result.totalVacacionesDisponibles)}</span>
                </li>
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>− Festivos (DF / F)</span>
                  <span>−{formatNumber(result.festivosF.disponibles)}</span>
                </li>
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>− Libre disp. (LD)</span>
                  <span>−{formatNumber(result.libreDisposicionLD.disponibles)}</span>
                </li>
                {result.totalDiasAdicionalesIncluidos > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Días adicionales</span>
                    <span>−{formatNumber(result.totalDiasAdicionalesIncluidos, 0)}</span>
                  </li>
                )}
                {result.totalDiasPermisos > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Permisos</span>
                    <span>−{formatNumber(result.totalDiasPermisos, 0)}</span>
                  </li>
                )}
                {result.diasHuelga > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Huelga</span>
                    <span>−{formatNumber(result.diasHuelga, 0)}</span>
                  </li>
                )}
                {result.diasBajaIndependientes > 0 && (
                  <li className="flex justify-between gap-2 text-slate-600">
                    <span>− Bajas independientes</span>
                    <span>−{formatNumber(result.diasBajaIndependientes, 0)}</span>
                  </li>
                )}
                <li className="flex justify-between gap-2 border-t border-slate-200 pt-1 font-semibold text-slate-900">
                  <span>= Disponibles para T y L</span>
                  <span>{formatNumber(result.diasDisponiblesTyL)}</span>
                </li>
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>− Turnos (Días T)</span>
                  <span>−{formatNumber(result.diasT, 0)}</span>
                </li>
                <li className="flex justify-between gap-2 border-t border-slate-200 pt-1 font-bold text-slate-900">
                  <span>
                    = Días L resultantes
                    {result.esDiasLManual && ' (manual)'}
                  </span>
                  <span>{formatNumber(result.diasLResultantes)}</span>
                </li>
                <li className="flex justify-between gap-2 text-slate-600">
                  <span>− L ya disfrutados</span>
                  <span>−{formatNumber(result.diasLDisfrutados)}</span>
                </li>
                <li className="flex justify-between gap-2 border-t border-slate-200 pt-1 font-semibold text-teal-800">
                  <span>= L pendientes</span>
                  <span>{formatNumber(result.diasLPendientes)}</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Nota obligatoria */}
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        El resultado depende de los datos introducidos. Cuando hay bajas u otras incidencias, debe contrastarse con la programación y el registro de jornada del centro.
      </p>
    </section>
  );
};
