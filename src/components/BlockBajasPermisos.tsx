import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, Plus, Trash2 } from 'lucide-react';
import {
  PERMISSION_DAY_HOURS_RECOGNIZED,
  SICK_LEAVE_DAILY_HOURS,
  SICK_LEAVE_FIRST_WEEK_DAILY_HOURS,
  SICK_LEAVE_FIRST_WEEK_DAYS,
  SICK_LEAVE_LV_DAILY_HOURS,
  SICK_LEAVE_START_DAY,
} from '../domain/constants';
import {
  BajaPeriodInput,
  calcularHorasPermiso,
  formatDecimalHours,
  formatHoursAndMinutes,
  formatISOToSpanish,
  formatNumber,
  JornadaCalculatorInput,
  JornadaCalculatorResult,
  PermisoInput,
  PermisoUnidad,
} from '../domain/jornadaCalculator';
import { NumericInput } from './NumericInput';

interface BlockBajasPermisosProps {
  input: JornadaCalculatorInput;
  result: JornadaCalculatorResult;
  onChange: (patch: Partial<JornadaCalculatorInput>) => void;
  isOpen?: boolean;
  onToggleOpen?: () => void;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const BlockBajasPermisos: React.FC<BlockBajasPermisosProps> = ({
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

  const [isBajasSubOpen, setIsBajasSubOpen] = useState(
    () => input.bajas.length > 0 || input.diasBajaIndependientes > 0
  );
  const [isPermisosSubOpen, setIsPermisosSubOpen] = useState(
    () =>
      input.permisos.length > 0 ||
      input.diasHuelga > 0 ||
      input.otrasReduccionesHoras > 0
  );

  const addBaja = () => {
    const newBaja: BajaPeriodInput = {
      id: createId('baja'),
      fechaInicio: '',
      fechaFin: '',
      diasLPrimeraSemana: 0,
    };
    setIsBajasSubOpen(true);
    onChange({ bajas: [...input.bajas, newBaja] });
  };

  const updateBaja = (id: string, patch: Partial<BajaPeriodInput>) => {
    onChange({
      bajas: input.bajas.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const removeBaja = (id: string) => {
    onChange({
      bajas: input.bajas.filter((b) => b.id !== id),
    });
  };

  const addPermiso = () => {
    const newPermiso: PermisoInput = {
      id: createId('permiso'),
      descripcion: '',
      unidad: 'dias',
      cantidad: 0,
    };
    setIsPermisosSubOpen(true);
    onChange({ permisos: [...input.permisos, newPermiso] });
  };

  const updatePermiso = (id: string, patch: Partial<PermisoInput>) => {
    onChange({
      permisos: input.permisos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const removePermiso = (id: string) => {
    onChange({
      permisos: input.permisos.filter((p) => p.id !== id),
    });
  };

  const hasBajas =
    input.bajas.length > 0 ||
    input.diasBajaIndependientes > 0 ||
    result.horasReconocidasBajas > 0 ||
    result.esBajasManual;
  const hasPermisosOrOtros =
    result.horasReconocidasPermisos > 0 ||
    result.totalDiasPermisos > 0 ||
    result.totalHorasPermisosDirectas > 0 ||
    input.permisos.length > 0 ||
    input.diasHuelga > 0 ||
    input.otrasReduccionesHoras > 0;
  const hasAnyIncidencia = hasBajas || hasPermisosOrOtros;

  const summaryParts: string[] = [];
  if (hasBajas) {
    summaryParts.push(
      `Bajas: +${formatDecimalHours(result.horasReconocidasBajas)}${
        input.bajas.length > 0 ? ` (${input.bajas.length})` : ''
      }`
    );
  }
  if (result.horasReconocidasPermisos > 0) {
    summaryParts.push(`Permisos: +${formatDecimalHours(result.horasReconocidasPermisos)}`);
  } else if (input.permisos.length > 0) {
    summaryParts.push(`Permisos: ${input.permisos.length}`);
  }
  if (input.diasHuelga > 0) {
    summaryParts.push(`Huelga: ${formatNumber(input.diasHuelga, 0)} d`);
  }
  if (input.otrasReduccionesHoras > 0) {
    summaryParts.push(`Otras red.: −${formatDecimalHours(input.otrasReduccionesHoras)}`);
  }

  return (
    <section
      id="bloque-bajas"
      aria-labelledby="titulo-bajas"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid"
    >
      <button
        type="button"
        id="toggle-bloque-bajas"
        aria-expanded={isSectionOpen}
        aria-controls="contenido-bloque-bajas"
        onClick={handleToggleSection}
        className={`flex w-full items-start justify-between gap-3 text-left cursor-pointer ${
          isSectionOpen ? 'pb-3 border-b border-slate-200' : ''
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="titulo-bajas" className="text-base sm:text-lg font-semibold text-slate-900">
              3. Bajas, permisos y otras incidencias
            </h2>
            {result.hayBajasSolapadas && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Solapadas</span>
              </span>
            )}
          </div>

          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {hasAnyIncidencia ? (
              <span className="font-mono text-slate-800">
                {summaryParts.length > 0
                  ? summaryParts.join(' · ')
                  : `Bajas: ${formatDecimalHours(result.horasReconocidasBajas)}`}
                {result.esBajasManual && (
                  <span className="ml-1 font-sans text-[11px] font-semibold text-amber-700">
                    (manual)
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-500">
                Sin bajas ni permisos registrados · Pulsa para añadir si procede
              </span>
            )}
          </div>
        </div>

        <span className="no-print mt-0.5 inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 shrink-0">
          <span className="hidden sm:inline">
            {isSectionOpen ? 'Ocultar' : hasAnyIncidencia ? 'Editar' : 'Añadir'}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
              isSectionOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {isSectionOpen && (
        <div id="contenido-bloque-bajas" className="mt-4 space-y-4">
          {/* Subapartado 3.1: Períodos de baja */}
          <div className="rounded-lg border border-slate-200/90 bg-slate-50/40 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={isBajasSubOpen}
                onClick={() => setIsBajasSubOpen((prev) => !prev)}
                className="flex flex-1 min-w-0 items-center gap-2 text-left cursor-pointer"
              >
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                    isBajasSubOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Períodos de baja
                    {input.bajas.length > 0 && (
                      <span className="ml-1.5 font-mono text-xs text-teal-800">
                        ({input.bajas.length})
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate sm:whitespace-normal">
                    {input.regimen === 'L-D'
                      ? `Días 1–${SICK_LEAVE_FIRST_WEEK_DAYS} (sin L) a ${formatDecimalHours(SICK_LEAVE_FIRST_WEEK_DAILY_HOURS)}/d · ≥${SICK_LEAVE_START_DAY}.º día: ${formatDecimalHours(SICK_LEAVE_DAILY_HOURS)}/d.`
                      : `Solo laborables (L–V) a ${formatDecimalHours(SICK_LEAVE_LV_DAILY_HOURS)}/d (sáb/dom son L).`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={addBaja}
                className="no-print inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Añadir baja</span>
              </button>
            </div>

            {result.hayBajasSolapadas && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>
                  <strong>Bajas solapadas:</strong> revisa los períodos{' '}
                  {result.paresBajasSolapadas.map(([a, b]) => `#${a} y #${b}`).join(', ')}.
                </span>
              </div>
            )}

            {isBajasSubOpen && (
              <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-3">
                {input.bajas.length > 0 && (
                  <div className="divide-y divide-slate-200 border-b border-slate-200">
                    {input.bajas.map((baja, idx) => {
                      const detalle = result.bajasDetalle[idx];
                      return (
                        <div key={baja.id} className="py-3 first:pt-0 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-800">
                              Baja #{idx + 1}
                              {detalle?.esAbierta && detalle.status === 'ok' && (
                                <span className="ml-1.5 font-normal text-slate-500">
                                  · Abierta (hasta {formatISOToSpanish(detalle.fechaFinUtilizada)})
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeBaja(baja.id)}
                              aria-label={`Eliminar baja ${idx + 1}`}
                              className="no-print inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Quitar</span>
                            </button>
                          </div>

                          <div
                            className={`grid grid-cols-1 gap-2.5 ${
                              input.regimen === 'L-D' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                            }`}
                          >
                            <div>
                              <label
                                htmlFor={`baja-inicio-${baja.id}`}
                                className="block text-[11px] font-medium text-slate-700"
                              >
                                Fecha de inicio
                              </label>
                              <input
                                id={`baja-inicio-${baja.id}`}
                                type="date"
                                value={baja.fechaInicio}
                                onChange={(e) => {
                                  const nextInicio = e.target.value;
                                  const patch: Partial<BajaPeriodInput> = {
                                    fechaInicio: nextInicio,
                                  };
                                  if (nextInicio) {
                                    const shouldSyncFin =
                                      (baja.fechaInicio === '' && baja.fechaFin === '') ||
                                      (baja.fechaFin !== '' &&
                                        (baja.fechaFin === baja.fechaInicio ||
                                          baja.fechaFin < nextInicio));
                                    if (shouldSyncFin) {
                                      patch.fechaFin = nextInicio;
                                    }
                                  }
                                  updateBaja(baja.id, patch);
                                }}
                                className="mt-1 w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base sm:text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                              />
                            </div>
                            <div>
                              <div className="flex items-baseline justify-between gap-2">
                                <label
                                  htmlFor={`baja-fin-${baja.id}`}
                                  className="block text-[11px] font-medium text-slate-700"
                                >
                                  Fecha de fin {baja.fechaFin === '' && '(abierta)'}
                                </label>
                                {baja.fechaFin !== '' && (
                                  <button
                                    type="button"
                                    onClick={() => updateBaja(baja.id, { fechaFin: '' })}
                                    className="no-print text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                                  >
                                    Dejar abierta
                                  </button>
                                )}
                              </div>
                              <input
                                id={`baja-fin-${baja.id}`}
                                type="date"
                                min={baja.fechaInicio || undefined}
                                value={baja.fechaFin}
                                onChange={(e) => updateBaja(baja.id, { fechaFin: e.target.value })}
                                className="mt-1 w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base sm:text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                              />
                            </div>

                            {input.regimen === 'L-D' && (
                              <div>
                                <label
                                  htmlFor={`baja-l-sem1-${baja.id}`}
                                  className="block text-[11px] font-medium text-slate-700"
                                >
                                  Días L en 1.ª sem. (días 1–{SICK_LEAVE_FIRST_WEEK_DAYS})
                                </label>
                                <NumericInput
                                  id={`baja-l-sem1-${baja.id}`}
                                  value={baja.diasLPrimeraSemana ?? 0}
                                  onChange={(val) => updateBaja(baja.id, { diasLPrimeraSemana: val })}
                                  min={0}
                                  max={SICK_LEAVE_FIRST_WEEK_DAYS}
                                  suffix="L"
                                  className="mt-1"
                                />
                              </div>
                            )}
                          </div>

                          {detalle && detalle.status === 'ok' && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                              {input.regimen === 'L-D' ? (
                                <span>
                                  {detalle.totalDiasNaturales} días totales · 1.ª sem:{' '}
                                  {detalle.diasComputablesPrimeraSemana} d ({formatDecimalHours(detalle.horasPrimeraSemana)})
                                  {detalle.diasDesdeOctavoEnAnio > 0 &&
                                    ` · ≥${SICK_LEAVE_START_DAY}.º: ${detalle.diasDesdeOctavoEnAnio} d (${formatDecimalHours(detalle.horasDesdeOctavo)})`}
                                </span>
                              ) : (
                                <span>
                                  {detalle.diasEnAnioSeleccionado} días en {result.anio}:{' '}
                                  {detalle.diasLaborablesLVEnAnio} laborables (L–V) ·{' '}
                                  {detalle.diasFinDeSemanaEnAnio} sáb/dom (L)
                                  {result.reduccionJornada.activa && ' · ajustado a reducción'}
                                </span>
                              )}
                              <span className="font-mono font-semibold text-teal-800">
                                +{formatDecimalHours(detalle.horasReconocidas)} ({formatHoursAndMinutes(detalle.horasReconocidas)})
                              </span>
                            </div>
                          )}

                          {detalle?.nota && (
                            <p
                              className={`text-xs ${
                                detalle.status === 'invalid_range' ? 'font-medium text-red-700' : 'text-slate-500'
                              }`}
                            >
                              {detalle.nota}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Días de baja independientes */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <label
                      htmlFor="input-baja-independientes"
                      className="block text-xs font-medium text-slate-800"
                    >
                      Días de baja independientes en el balance (opcional)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Solo si conoces los días de baja no contados en turnos, L, V, F, LD o permisos.
                    </p>
                  </div>
                  <div className="sm:w-36 shrink-0">
                    <NumericInput
                      id="input-baja-independientes"
                      value={input.diasBajaIndependientes}
                      onChange={(val) => onChange({ diasBajaIndependientes: val })}
                      min={0}
                      suffix="días"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subapartado 3.2: Permisos, huelga y otras reducciones */}
          <div className="rounded-lg border border-slate-200/90 bg-slate-50/40 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={isPermisosSubOpen}
                onClick={() => setIsPermisosSubOpen((prev) => !prev)}
                className="flex flex-1 min-w-0 items-center gap-2 text-left cursor-pointer"
              >
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                    isPermisosSubOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Permisos, huelga y otras reducciones
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate sm:whitespace-normal">
                    Equivalen a horas trabajadas: {formatDecimalHours(PERMISSION_DAY_HOURS_RECOGNIZED)}/día entero o introduce horas concretas.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={addPermiso}
                className="no-print inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Añadir permiso</span>
              </button>
            </div>

            {isPermisosSubOpen && (
              <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-3.5">
                {input.permisos.length > 0 && (
                  <div className="space-y-3">
                    {input.permisos.map((permiso, idx) => {
                      const unidad: PermisoUnidad = permiso.unidad === 'horas' ? 'horas' : 'dias';
                      const cantidad =
                        typeof permiso.cantidad === 'number'
                          ? permiso.cantidad
                          : typeof permiso.dias === 'number'
                          ? permiso.dias
                          : 0;
                      const horasPermiso = calcularHorasPermiso(unidad, cantidad);

                      return (
                        <div
                          key={permiso.id}
                          className="space-y-2 border-b border-slate-200/70 pb-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor={`permiso-desc-${permiso.id}`}
                              className="text-[11px] font-semibold text-slate-700"
                            >
                              Permiso #{idx + 1}
                              {horasPermiso > 0 && (
                                <span className="ml-2 font-mono font-semibold text-teal-800">
                                  +{formatDecimalHours(horasPermiso)}
                                </span>
                              )}
                            </label>
                            <button
                              type="button"
                              onClick={() => removePermiso(permiso.id)}
                              aria-label={`Eliminar permiso ${idx + 1}`}
                              className="no-print inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Quitar</span>
                            </button>
                          </div>

                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              id={`permiso-desc-${permiso.id}`}
                              type="text"
                              value={permiso.descripcion}
                              onChange={(e) =>
                                updatePermiso(permiso.id, { descripcion: e.target.value })
                              }
                              placeholder="Tipo de permiso (ej. médico, formación...)"
                              className="flex-1 min-w-0 min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                            />

                            <div className="flex items-center gap-2 shrink-0">
                              <div
                                role="group"
                                aria-label={`Unidad del permiso ${idx + 1}`}
                                className="inline-flex rounded-lg bg-slate-200/80 p-1"
                              >
                                <button
                                  type="button"
                                  aria-pressed={unidad === 'dias'}
                                  onClick={() => updatePermiso(permiso.id, { unidad: 'dias' })}
                                  className={`min-h-[34px] sm:min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                    unidad === 'dias'
                                      ? 'bg-white text-slate-900 shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Días
                                </button>
                                <button
                                  type="button"
                                  aria-pressed={unidad === 'horas'}
                                  onClick={() => updatePermiso(permiso.id, { unidad: 'horas' })}
                                  className={`min-h-[34px] sm:min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                    unidad === 'horas'
                                      ? 'bg-white text-slate-900 shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Horas
                                </button>
                              </div>

                              <NumericInput
                                id={`permiso-cantidad-${permiso.id}`}
                                ariaLabel={
                                  unidad === 'horas'
                                    ? `Horas del permiso ${idx + 1}`
                                    : `Días del permiso ${idx + 1}`
                                }
                                value={cantidad}
                                onChange={(val) => updatePermiso(permiso.id, { cantidad: val })}
                                allowDecimal
                                min={0}
                                suffix={unidad === 'horas' ? 'h' : 'd'}
                                className="w-28"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="input-huelga" className="block text-xs sm:text-sm font-medium text-slate-800">
                      Días de huelga
                    </label>
                    <NumericInput
                      id="input-huelga"
                      value={input.diasHuelga}
                      onChange={(val) => onChange({ diasHuelga: val })}
                      min={0}
                      suffix="días"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <label htmlFor="input-otras-red" className="block text-xs sm:text-sm font-medium text-slate-800">
                      Otras reducciones de objetivo
                    </label>
                    <div className="mt-1 flex gap-2">
                      <NumericInput
                        id="input-otras-red"
                        value={input.otrasReduccionesHoras}
                        onChange={(val) => onChange({ otrasReduccionesHoras: val })}
                        allowDecimal
                        min={0}
                        suffix="h"
                        className="w-32 shrink-0"
                      />
                      <input
                        id="input-otras-red-desc"
                        type="text"
                        aria-label="Descripción opcional de otras reducciones"
                        value={input.otrasReduccionesDescripcion}
                        onChange={(e) => onChange({ otrasReduccionesDescripcion: e.target.value })}
                        placeholder="Motivo (opcional)"
                        className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
