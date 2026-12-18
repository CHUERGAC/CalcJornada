/**
 * ============================================================================
 * ARCHIVO MAESTRO DE CÁLCULOS DE JORNADA ANUAL (CON ÍNDICE Y MODIFICACIONES MANUALES)
 * ============================================================================
 *
 * Este archivo concentra TODAS las fórmulas matemáticas del programa en funciones
 * puras e independientes, utilizando las constantes codificadas de `./constants`.
 * Además, permite aplicar modificaciones manuales (`ManualOverrides`) cuando
 * un caso particular requiera sustituir el valor calculado automáticamente.
 *
 * ----------------------------------------------------------------------------
 * ÍNDICE DE CÁLCULOS
 * ----------------------------------------------------------------------------
 * [1] Calendario anual (`calcularEsBisiesto`, `calcularDiasAnio`)
 *     Determina si el año es bisiesto (366 días) o común (365 días).
 *
 * [2] Reducción de jornada (`calcularReduccionJornadaAnual`)
 *     Calcula el factor de trabajo (`1 - %/100`), la proporción del año con
 *     reducción (`todoElAnio` o rango de fechas), el factor anual efectivo,
 *     las horas objetivo proporcionales (`horasObjetivo * factorAnualEfectivo`)
 *     y los días proporcionales de V, LV y LD (manteniendo intactos los DF/F).
 *
 * [3] Turnos y horas físicas (`calcularHorasTurnos`)
 *     - Modalidad `acumulada_dias` (o jornada completa): M×7 h + T×7 h + N×10 h.
 *     - Modalidad `proporcional_turnos`: M y T reducidos a `7 h × (% M/T / 100)`
 *       (más eventuales turnos completos M/T fuera del período reducido) y
 *       noches siempre enteras a 10 h.
 *
 * [4] Prolongaciones de jornada en L-V (`calcularProlongacionesLV`)
 *     Solo en régimen Lunes a Viernes (L-V): suma `numeroProlongaciones × tasa`
 *     (+2,5 h/semana o +5 h/cada 2 semanas; proporcional si `proporcional_turnos`).
 *
 * [5] Reducción nocturna por tramos (`calcularReduccionNoches`)
 *     Tramo 1 (noches 1–42): 2,69 h/noche.
 *     Tramo 2 (desde noche 43): 0,60 h/noche.
 *     Se descuenta de las horas objetivo anuales.
 *
 * [6] Bolsas de días, trienios y años trabajados (`calcularBolsaDias`,
 *     `calcularDiasAdicionales`, `calcularDiasAdicionalesEstatutarioPorTrienios`,
 *     `calcularVacacionesAdicionalesPorAnios`)
 *     - LD adicionales según trienios (desde 6 trienios).
 *     - Vacaciones adicionales según años trabajados (desde 15 años).
 *     - IMPORTANTE: Los días adicionales de LD y Vacaciones NO restan horas
 *       objetivo; equivalen a días trabajados y SUMAN +7,50 h/día a las horas
 *       reconocidas.
 *
 * [7] Bajas médicas según régimen (`calcularBajaPeriodoLD`, `calcularBajaPeriodoLV`)
 *     - Régimen L-D:
 *       * Días 1–7 (1.ª semana): descuenta los días L declarados (`diasLPrimeraSemana`)
 *         y computa el resto a 7,50 h/día (escalado si `proporcional_turnos` en
 *         período reducido).
 *       * Desde el 8.º día: cada día natural dentro del año computa a 5,21 h/día
 *         (escalado por el factor de trabajo en los días dentro de reducción).
 *     - Régimen L-V:
 *       * Sábados y domingos son siempre L (0 h).
 *       * Cada día laborable (L–V) computa a 7,50 h/día (escalado por el factor
 *         de trabajo en los días dentro de reducción).
 *
 * [8] Reducciones de objetivo y permisos (`calcularReduccionesObjetivo`,
 *     `calcularHorasObjetivoAjustadas`, `calcularHorasPermiso`)
 *     - Descuenta sobre las horas objetivo proporcionales: exceso de horas del
 *       año anterior + noches + huelga (7,5 h/d) + otras reducciones.
 *     - Los permisos NO restan horas objetivo: computan como horas equivalentes a
 *       trabajadas (día completo a 7,50 h/día o un número concreto de horas).
 *
 * [9] Total horas reconocidas y saldo (`calcularHorasReconocidasYSaldo`)
 *     `horasReconocidasTotales = horasFisicas + prolongaciones + ajusteFisico
 *                               + bajas + horasLdAdicionales + horasVacAdicionales
 *                               + horasReconocidasPermisos`.
 *     `saldoHoras = horasObjetivoAjustadas - horasReconocidasTotales`.
 *
 * [10] Balance anual de días T y L (`calcularBalanceDiasL`)
 *      `diasDisponiblesTyL = diasAnio - V - LV - F - LD - adicionales - permisosDias - huelga - bajasIndep`.
 *      `diasLResultantes = diasDisponiblesTyL - diasT`.
 *
 * [11] Modificaciones manuales (`ManualOverrides` y `aplicarModificacionManual`)
 *      Permite sobreescribir de forma trazable los totales clave cuando sea
 *      necesario por planilla real.
 */

import {
  ADDITIONAL_DAY_HOURS_RECOGNIZED,
  BALANCE_TOLERANCE_HOURS,
  DAYS_IN_COMMON_YEAR,
  DAYS_IN_LEAP_YEAR,
  LV_PROLONGACION_HOURS,
  NIGHT_REDUCTION_TIER1_LIMIT,
  NIGHT_REDUCTION_TIER1_RATE,
  NIGHT_REDUCTION_TIER2_RATE,
  PERMISSION_DAY_HOURS_RECOGNIZED,
  REDUCTION_MAX_PERCENT,
  REDUCTION_MIN_PERCENT,
  SHIFT_HOURS,
  SICK_LEAVE_DAILY_HOURS,
  SICK_LEAVE_FIRST_WEEK_DAILY_HOURS,
  SICK_LEAVE_FIRST_WEEK_DAYS,
  SICK_LEAVE_LV_DAILY_HOURS,
  STATUTORY_TRIENIOS_LD_RULES,
  STATUTORY_YEARS_VAC_RULES,
  STRIKE_DAY_HOURS_REDUCTION,
  YEARS_PER_TRIENIO,
} from './constants';

export type RegimenTrabajo = 'L-D' | 'L-V';
export type ProlongacionTipo = keyof typeof LV_PROLONGACION_HOURS;
export type SaldoEstado = 'exceso' | 'defecto' | 'completada';
export type ReduccionModalidad = 'acumulada_dias' | 'proporcional_turnos';
export type PermisoUnidad = 'dias' | 'horas';

export interface ManualOverrides {
  /** Si no es null, sustituye las horas objetivo ajustadas calculadas */
  horasObjetivoAjustadasManual: number | null;
  /** Si no es null, sustituye el total de horas reconocidas por bajas */
  horasReconocidasBajasManual: number | null;
  /** Si no es null, sustituye los días L resultantes del balance anual */
  diasLResultantesManual: number | null;
}

export function createEmptyManualOverrides(): ManualOverrides {
  return {
    horasObjetivoAjustadasManual: null,
    horasReconocidasBajasManual: null,
    diasLResultantesManual: null,
  };
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Helper genérico para aplicar una modificación manual si se ha informado un número válido.
 */
export function aplicarModificacionManual(
  valorCalculado: number,
  valorManual: number | null | undefined
): { valorFinal: number; esManual: boolean } {
  if (typeof valorManual === 'number' && Number.isFinite(valorManual)) {
    return { valorFinal: round2(valorManual), esManual: true };
  }
  return { valorFinal: valorCalculado, esManual: false };
}

/* ============================================================================
 * [1] CALENDARIO ANUAL
 * ============================================================================ */

export function calcularEsBisiesto(year: number): boolean {
  if (!Number.isFinite(year)) return false;
  const y = Math.trunc(year);
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function calcularDiasAnio(year: number): number {
  return calcularEsBisiesto(year) ? DAYS_IN_LEAP_YEAR : DAYS_IN_COMMON_YEAR;
}

/* ============================================================================
 * [2] REDUCCIÓN DE JORNADA
 * ============================================================================ */

export interface ReduccionJornadaCalculo {
  activa: boolean;
  porcentajeReduccion: number;
  factorTrabajoPeriodo: number; // ej. 0.60 para una reducción del 40%
  todoElAnio: boolean;
  diasConReduccionEnAnio: number;
  diasSinReduccionEnAnio: number;
  fraccionAnioConReduccion: number;
  factorAnualEfectivo: number; // proporción efectiva de jornada trabajada en el año
  modalidad: ReduccionModalidad;
  porcentajeTurnosMT: number; // ej. 60 para turnos M/T al 60%
  horasObjetivoTrasReduccion: number;
}

export function calcularReduccionJornadaAnual(params: {
  activa: boolean;
  porcentajeReduccion: number;
  todoElAnio: boolean;
  diasConReduccionEnAnio: number;
  diasAnio: number;
  modalidad: ReduccionModalidad;
  porcentajeTurnosMT: number;
  horasObjetivoIniciales: number;
}): ReduccionJornadaCalculo {
  if (!params.activa) {
    return {
      activa: false,
      porcentajeReduccion: 0,
      factorTrabajoPeriodo: 1,
      todoElAnio: true,
      diasConReduccionEnAnio: 0,
      diasSinReduccionEnAnio: params.diasAnio,
      fraccionAnioConReduccion: 0,
      factorAnualEfectivo: 1,
      modalidad: params.modalidad,
      porcentajeTurnosMT: 100,
      horasObjetivoTrasReduccion: round2(params.horasObjetivoIniciales),
    };
  }

  const porcentaje = Math.min(
    REDUCTION_MAX_PERCENT,
    Math.max(REDUCTION_MIN_PERCENT, params.porcentajeReduccion)
  );
  const factorTrabajoPeriodo = Math.max(0.01, 1 - porcentaje / 100);

  const diasConReduccionEnAnio = params.todoElAnio
    ? params.diasAnio
    : Math.min(params.diasAnio, Math.max(0, params.diasConReduccionEnAnio));
  const diasSinReduccionEnAnio = Math.max(0, params.diasAnio - diasConReduccionEnAnio);
  const fraccionAnioConReduccion = params.diasAnio > 0 ? diasConReduccionEnAnio / params.diasAnio : 0;

  const factorAnualEfectivo =
    1 - (porcentaje / 100) * fraccionAnioConReduccion;

  const porcentajeMT = Math.min(
    100,
    Math.max(1, params.porcentajeTurnosMT)
  );

  const horasObjetivoTrasReduccion = round2(
    params.horasObjetivoIniciales * factorAnualEfectivo
  );

  return {
    activa: true,
    porcentajeReduccion: round2(porcentaje),
    factorTrabajoPeriodo,
    todoElAnio: params.todoElAnio,
    diasConReduccionEnAnio,
    diasSinReduccionEnAnio,
    fraccionAnioConReduccion,
    factorAnualEfectivo,
    modalidad: params.modalidad,
    porcentajeTurnosMT: round2(porcentajeMT),
    horasObjetivoTrasReduccion,
  };
}

/* ============================================================================
 * [3] TURNOS Y HORAS FÍSICAS
 * ============================================================================ */

export interface HorasTurnosCalculo {
  diasT: number;
  horasPorManana: number;
  horasPorTarde: number;
  horasPorNoche: number;
  horasManana: number;
  horasTarde: number;
  horasMananaCompletos: number;
  horasTardeCompletos: number;
  horasNoche: number;
  horasFisicasTurnos: number;
}

export function calcularHorasTurnos(params: {
  turnosManana: number;
  turnosTarde: number;
  turnosNoche: number;
  turnosMananaCompletos?: number;
  turnosTardeCompletos?: number;
  esProporcionalTurnos?: boolean;
  porcentajeTurnosMT?: number;
}): HorasTurnosCalculo {
  const m = Math.max(0, params.turnosManana);
  const t = Math.max(0, params.turnosTarde);
  const n = Math.max(0, params.turnosNoche);
  const mComp = Math.max(0, params.turnosMananaCompletos ?? 0);
  const tComp = Math.max(0, params.turnosTardeCompletos ?? 0);

  const factorMT =
    params.esProporcionalTurnos && typeof params.porcentajeTurnosMT === 'number'
      ? Math.max(0, Math.min(100, params.porcentajeTurnosMT)) / 100
      : 1;

  const horasPorManana = round2(SHIFT_HOURS.manana * factorMT);
  const horasPorTarde = round2(SHIFT_HOURS.tarde * factorMT);
  const horasPorNoche = SHIFT_HOURS.noche;

  const diasT = round2(m + t + mComp + tComp + n);
  const horasManana = round2(m * horasPorManana);
  const horasTarde = round2(t * horasPorTarde);
  const horasMananaCompletos = round2(mComp * SHIFT_HOURS.manana);
  const horasTardeCompletos = round2(tComp * SHIFT_HOURS.tarde);
  const horasNoche = round2(n * horasPorNoche);
  const horasFisicasTurnos = round2(
    horasManana + horasTarde + horasMananaCompletos + horasTardeCompletos + horasNoche
  );

  return {
    diasT,
    horasPorManana,
    horasPorTarde,
    horasPorNoche,
    horasManana,
    horasTarde,
    horasMananaCompletos,
    horasTardeCompletos,
    horasNoche,
    horasFisicasTurnos,
  };
}

/* ============================================================================
 * [4] PROLONGACIONES DE JORNADA (RÉGIMEN L-V)
 * ============================================================================ */

export interface ProlongacionesLVCalculo {
  prolongacionTipo: ProlongacionTipo;
  numeroProlongaciones: number;
  horasPorProlongacion: number;
  horasProlongaciones: number;
}

export function calcularProlongacionesLV(
  regimen: RegimenTrabajo,
  prolongacionTipo: ProlongacionTipo,
  numeroProlongaciones: number,
  factorProporcional: number = 1
): ProlongacionesLVCalculo {
  if (regimen !== 'L-V' || prolongacionTipo === 'ninguna') {
    return {
      prolongacionTipo: regimen === 'L-V' ? prolongacionTipo : 'ninguna',
      numeroProlongaciones: 0,
      horasPorProlongacion: 0,
      horasProlongaciones: 0,
    };
  }

  const count = Math.max(0, numeroProlongaciones);
  const baseRate = LV_PROLONGACION_HOURS[prolongacionTipo] ?? 0;
  const rate = round2(baseRate * factorProporcional);
  return {
    prolongacionTipo,
    numeroProlongaciones: count,
    horasPorProlongacion: rate,
    horasProlongaciones: round2(count * rate),
  };
}

/* ============================================================================
 * [5] REDUCCIÓN NOCTURNA POR TRAMOS
 * ============================================================================ */

export interface NightReductionResult {
  totalNoches: number;
  nochesTramo1: number;
  reduccionTramo1: number;
  nochesTramo2: number;
  reduccionTramo2: number;
  reduccionTotal: number;
}

export function calcularReduccionNoches(noches: number): NightReductionResult {
  const totalNoches = Math.max(0, noches);
  const nochesTramo1 = Math.min(totalNoches, NIGHT_REDUCTION_TIER1_LIMIT);
  const nochesTramo2 = Math.max(totalNoches - NIGHT_REDUCTION_TIER1_LIMIT, 0);
  const reduccionTramo1 = round2(nochesTramo1 * NIGHT_REDUCTION_TIER1_RATE);
  const reduccionTramo2 = round2(nochesTramo2 * NIGHT_REDUCTION_TIER2_RATE);
  const reduccionTotal = round2(reduccionTramo1 + reduccionTramo2);

  return {
    totalNoches,
    nochesTramo1,
    reduccionTramo1,
    nochesTramo2,
    reduccionTramo2,
    reduccionTotal,
  };
}

/* ============================================================================
 * [6] BOLSAS DE DÍAS, TRIENIOS Y AÑOS TRABAJADOS
 * ============================================================================ */

export function calcularDiasAdicionalesEstatutarioPorTrienios(trienios: number): number | null {
  const t = Math.floor(Math.max(0, trienios));
  if (t < STATUTORY_TRIENIOS_LD_RULES.minTrieniosForFirstTier) return 0;
  if (t <= STATUTORY_TRIENIOS_LD_RULES.firstTierMaxTrienios) {
    return STATUTORY_TRIENIOS_LD_RULES.firstTierDays;
  }
  if (t <= STATUTORY_TRIENIOS_LD_RULES.secondTierMaxTrienios) {
    return t - STATUTORY_TRIENIOS_LD_RULES.secondTierOffset;
  }
  return null;
}

/**
 * Días adicionales de vacaciones (V_adicional) según años trabajados:
 * - <15 años: 0 días
 * - 15–19 años: 1 día
 * - 20–24 años: 2 días
 * - 25–29 años: 3 días
 * - >=30 años: 4 días
 */
export function calcularVacacionesAdicionalesPorAnios(aniosTrabajados: number): number {
  const anios = Math.floor(Math.max(0, aniosTrabajados));
  for (const rule of STATUTORY_YEARS_VAC_RULES) {
    if (anios >= rule.minYears) {
      return rule.days;
    }
  }
  return 0;
}

export function calcularTrieniosDesdeAnios(aniosTrabajados: number): number {
  return Math.floor(Math.max(0, aniosTrabajados) / YEARS_PER_TRIENIO);
}

export function calcularBolsaDias(
  disponibles: number,
  disfrutados: number,
  factorProporcional: number = 1
) {
  const baseDisponibles = Math.max(0, disponibles);
  const dispEfectivos = round2(baseDisponibles * factorProporcional);
  const disf = Math.max(0, disfrutados);
  const pendientes = round2(dispEfectivos - disf);
  return {
    baseDisponibles,
    disponibles: dispEfectivos,
    disfrutados: disf,
    pendientes,
    excedeDisponibles: disf > dispEfectivos,
  };
}

/**
 * Días adicionales de LD o Vacaciones:
 * No reducen horas objetivo; computan como días equivalentes a trabajados (+7,50 h/día).
 */
export function calcularDiasAdicionales(
  corresponden: number,
  disfrutados: number,
  previstos: number
) {
  const corr = Math.max(0, corresponden);
  const disf = Math.max(0, disfrutados);
  const prev = Math.max(0, previstos);
  const incluidosEnCalculo = round2(disf + prev);
  const pendientesDeDisfrutar = round2(corr - disf);
  const horasReconocidas = round2(incluidosEnCalculo * ADDITIONAL_DAY_HOURS_RECOGNIZED);

  return {
    corresponden: corr,
    disfrutados: disf,
    previstos: prev,
    incluidosEnCalculo,
    pendientesDeDisfrutar,
    horasReconocidas,
    excedeCorresponden: disf > corr || incluidosEnCalculo > corr,
  };
}

/* ============================================================================
 * [7] BAJAS MÉDICAS SEGÚN RÉGIMEN (L-D vs L-V) Y REDUCCIÓN DE JORNADA
 * ============================================================================ */

export interface BajaCalculoLDParams {
  diasPrimeraSemanaEnAnio: number;
  diasPrimeraSemanaEnReduccion: number;
  diasLPrimeraSemana: number;
  diasDesdeOctavoEnAnio: number;
  diasDesdeOctavoEnReduccion: number;
  factorTrabajoReduccion: number;
  modalidadReduccion: ReduccionModalidad;
  reduccionActiva: boolean;
}

export interface BajaCalculoResultado {
  diasPrimeraSemanaEnAnio: number;
  diasLPrimeraSemana: number;
  diasComputablesPrimeraSemana: number;
  horasPrimeraSemana: number;
  diasDesdeOctavoEnAnio: number;
  horasDesdeOctavo: number;
  diasLaborablesLVEnAnio: number;
  diasFinDeSemanaEnAnio: number;
  horasReconocidas: number;
}

/**
 * Cálculo de una baja en régimen Lunes a Domingo (L-D):
 * - Días 1 al 7: descuenta los L declarados en esa semana (`diasLPrimeraSemana`).
 *   El resto computa a 7,50 h/día (si `proporcional_turnos` está activo en los días
 *   dentro de reducción, escala proporcionalmente por `factorTrabajoReduccion`).
 * - Desde el 8.º día: días naturales fuera de reducción a 5,21 h/día, y días
 *   dentro de reducción a `5,21 × factorTrabajoReduccion`.
 */
export function calcularBajaPeriodoLD(params: BajaCalculoLDParams): BajaCalculoResultado {
  const diasPrimeraSemanaEnAnio = Math.max(0, params.diasPrimeraSemanaEnAnio);
  const diasLPrimeraSemana = Math.max(0, params.diasLPrimeraSemana);
  const diasLUsados = Math.min(diasLPrimeraSemana, diasPrimeraSemanaEnAnio);
  const diasComputablesPrimeraSemana = Math.max(0, diasPrimeraSemanaEnAnio - diasLUsados);

  const factor = params.reduccionActiva ? params.factorTrabajoReduccion : 1;

  // Tasa media ponderada en 1.ª semana si aplica modalidad proporcional en un período reducido
  let tarifaPrimeraSemana = SICK_LEAVE_FIRST_WEEK_DAILY_HOURS;
  if (
    params.reduccionActiva &&
    params.modalidadReduccion === 'proporcional_turnos' &&
    diasPrimeraSemanaEnAnio > 0
  ) {
    const diasEnRed = Math.min(diasPrimeraSemanaEnAnio, Math.max(0, params.diasPrimeraSemanaEnReduccion));
    const diasSinRed = Math.max(0, diasPrimeraSemanaEnAnio - diasEnRed);
    const factorMedioSem1 = (diasSinRed * 1 + diasEnRed * factor) / diasPrimeraSemanaEnAnio;
    tarifaPrimeraSemana = SICK_LEAVE_FIRST_WEEK_DAILY_HOURS * factorMedioSem1;
  }

  const horasPrimeraSemana = round2(diasComputablesPrimeraSemana * tarifaPrimeraSemana);

  const diasDesdeOctavoEnAnio = Math.max(0, params.diasDesdeOctavoEnAnio);
  const diasDesdeOctavoEnRed = params.reduccionActiva
    ? Math.min(diasDesdeOctavoEnAnio, Math.max(0, params.diasDesdeOctavoEnReduccion))
    : 0;
  const diasDesdeOctavoSinRed = Math.max(0, diasDesdeOctavoEnAnio - diasDesdeOctavoEnRed);

  const horasDesdeOctavo = round2(
    diasDesdeOctavoSinRed * SICK_LEAVE_DAILY_HOURS +
      diasDesdeOctavoEnRed * (SICK_LEAVE_DAILY_HOURS * factor)
  );

  return {
    diasPrimeraSemanaEnAnio,
    diasLPrimeraSemana,
    diasComputablesPrimeraSemana,
    horasPrimeraSemana,
    diasDesdeOctavoEnAnio,
    horasDesdeOctavo,
    diasLaborablesLVEnAnio: 0,
    diasFinDeSemanaEnAnio: 0,
    horasReconocidas: round2(horasPrimeraSemana + horasDesdeOctavo),
  };
}

/**
 * Cálculo de una baja en régimen Lunes a Viernes (L-V):
 * - Los sábados y domingos son siempre L (0 h).
 * - Cada día laborable (L–V) en el año computa a 7,50 h/día (y a `7,50 × factor`
 *   en los días laborables incluidos en un período de reducción de jornada).
 */
export function calcularBajaPeriodoLV(params: {
  diasLaborablesLVEnAnio: number;
  diasLaborablesLVEnReduccion: number;
  diasFinDeSemanaEnAnio: number;
  factorTrabajoReduccion: number;
  reduccionActiva: boolean;
}): BajaCalculoResultado {
  const lab = Math.max(0, params.diasLaborablesLVEnAnio);
  const fds = Math.max(0, params.diasFinDeSemanaEnAnio);
  const factor = params.reduccionActiva ? params.factorTrabajoReduccion : 1;
  const labEnRed = params.reduccionActiva
    ? Math.min(lab, Math.max(0, params.diasLaborablesLVEnReduccion))
    : 0;
  const labSinRed = Math.max(0, lab - labEnRed);

  const horasReconocidas = round2(
    labSinRed * SICK_LEAVE_LV_DAILY_HOURS +
      labEnRed * (SICK_LEAVE_LV_DAILY_HOURS * factor)
  );

  return {
    diasPrimeraSemanaEnAnio: 0,
    diasLPrimeraSemana: 0,
    diasComputablesPrimeraSemana: 0,
    horasPrimeraSemana: 0,
    diasDesdeOctavoEnAnio: 0,
    horasDesdeOctavo: 0,
    diasLaborablesLVEnAnio: lab,
    diasFinDeSemanaEnAnio: fds,
    horasReconocidas,
  };
}

/* ============================================================================
 * [8] REDUCCIONES DE OBJETIVO Y CÓMPUTO DE PERMISOS
 * ============================================================================ */

/**
 * Un permiso puede corresponder a días completos (7,50 h/día) o a un número
 * concreto de horas. En ambos casos computa como horas equivalentes a trabajadas
 * y NO se resta de las horas objetivo.
 */
export function calcularHorasPermiso(unidad: PermisoUnidad, cantidad: number): number {
  const clean = Math.max(0, cantidad);
  if (unidad === 'horas') {
    return round2(clean);
  }
  return round2(clean * PERMISSION_DAY_HOURS_RECOGNIZED);
}

export interface ReduccionesInput {
  horasAnioAnterior?: number;
  reduccionNochesTotal: number;
  diasHuelga: number;
  otrasReduccionesHoras: number;
}

export function calcularReduccionesObjetivo(input: ReduccionesInput) {
  const reduccionAnioAnterior = round2(Math.max(0, input.horasAnioAnterior ?? 0));
  const reduccionHuelga = round2(
    Math.max(0, input.diasHuelga) * STRIKE_DAY_HOURS_REDUCTION
  );
  const otrasReduccionesHoras = round2(Math.max(0, input.otrasReduccionesHoras));

  const totalReduccionesHoras = round2(
    reduccionAnioAnterior +
      input.reduccionNochesTotal +
      reduccionHuelga +
      otrasReduccionesHoras
  );

  return {
    reduccionAnioAnterior,
    reduccionHuelga,
    otrasReduccionesHoras,
    totalReduccionesHoras,
  };
}

export function calcularHorasObjetivoAjustadas(
  horasObjetivoTrasReduccionJornada: number,
  totalReduccionesHoras: number,
  manualOverride?: number | null
) {
  const calculado = round2(horasObjetivoTrasReduccionJornada - totalReduccionesHoras);
  const { valorFinal, esManual } = aplicarModificacionManual(calculado, manualOverride);
  return {
    horasObjetivoAjustadasCalculadas: calculado,
    horasObjetivoAjustadas: valorFinal,
    esObjetivoManual: esManual,
  };
}

/* ============================================================================
 * [9] HORAS RECONOCIDAS TOTALES Y SALDO DE JORNADA
 * ============================================================================ */

export function calcularHorasReconocidasYSaldo(params: {
  horasFisicasTurnos: number;
  horasProlongaciones: number;
  ajusteHorasFisicas: number;
  horasReconocidasBajas: number;
  horasLdAdicionales: number;
  horasVacAdicionales: number;
  horasReconocidasPermisos?: number;
  horasObjetivoAjustadas: number;
}) {
  const horasFisicasConAjuste = round2(
    params.horasFisicasTurnos + params.horasProlongaciones + params.ajusteHorasFisicas
  );
  const horasAdicionalesReconocidas = round2(
    params.horasLdAdicionales + params.horasVacAdicionales
  );
  const horasReconocidasPermisos = round2(Math.max(0, params.horasReconocidasPermisos ?? 0));
  const horasReconocidasTotales = round2(
    horasFisicasConAjuste +
      params.horasReconocidasBajas +
      horasAdicionalesReconocidas +
      horasReconocidasPermisos
  );
  const saldoHoras = round2(params.horasObjetivoAjustadas - horasReconocidasTotales);

  let saldoEstado: SaldoEstado = 'completada';
  if (saldoHoras < -BALANCE_TOLERANCE_HOURS) {
    saldoEstado = 'exceso';
  } else if (saldoHoras > BALANCE_TOLERANCE_HOURS) {
    saldoEstado = 'defecto';
  }

  return {
    horasFisicasConAjuste,
    horasAdicionalesReconocidas,
    horasReconocidasTotales,
    saldoHoras,
    saldoEstado,
    saldoAbsoluto: round2(Math.abs(saldoHoras)),
  };
}

/* ============================================================================
 * [10] BALANCE ANUAL DE DÍAS T Y L
 * ============================================================================ */

export interface BalanceDiasLInput {
  diasAnio: number;
  totalVacacionesDisponibles: number;
  festivosDisponibles: number;
  ldDisponibles: number;
  totalDiasAdicionalesIncluidos: number;
  totalDiasPermisos: number;
  diasHuelga: number;
  diasBajaIndependientes: number;
  diasT: number;
  diasLDisfrutados: number;
  diasLResultantesManual?: number | null;
}

export function calcularBalanceDiasL(input: BalanceDiasLInput) {
  const diasDisponiblesTyL = round2(
    input.diasAnio -
      input.totalVacacionesDisponibles -
      input.festivosDisponibles -
      input.ldDisponibles -
      input.totalDiasAdicionalesIncluidos -
      input.totalDiasPermisos -
      input.diasHuelga -
      input.diasBajaIndependientes
  );

  const diasLResultantesCalculados = round2(diasDisponiblesTyL - input.diasT);
  const { valorFinal: diasLResultantes, esManual: esDiasLManual } = aplicarModificacionManual(
    diasLResultantesCalculados,
    input.diasLResultantesManual
  );

  const diasLDisfrutados = Math.max(0, input.diasLDisfrutados);
  const diasLPendientes = round2(diasLResultantes - diasLDisfrutados);

  return {
    diasDisponiblesTyL,
    diasLResultantesCalculados,
    diasLResultantes,
    esDiasLManual,
    diasLDisfrutados,
    diasLPendientes,
  };
}

export { SICK_LEAVE_FIRST_WEEK_DAYS };
