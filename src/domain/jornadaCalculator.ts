/**
 * ============================================================================
 * ORQUESTADOR DEL MOTOR DE CÁLCULO — CALCULADORA DE JORNADA ANUAL
 * ============================================================================
 * Define los tipos de entrada/salida, utilidades de fecha/formato y la función
 * principal `calculateJornadaAnual`, delegando las constantes a `./constants`
 * y todas las fórmulas matemáticas a `./calculosJornada`.
 */

import {
  aplicarModificacionManual,
  calcularBajaPeriodoLD,
  calcularBajaPeriodoLV,
  calcularBalanceDiasL,
  calcularBolsaDias,
  calcularDiasAdicionales,
  calcularDiasAdicionalesEstatutarioPorTrienios,
  calcularDiasAnio,
  calcularEsBisiesto,
  calcularHorasObjetivoAjustadas,
  calcularHorasPermiso,
  calcularHorasReconocidasYSaldo,
  calcularHorasTurnos,
  calcularProlongacionesLV,
  calcularReduccionJornadaAnual,
  calcularReduccionNoches,
  calcularReduccionesObjetivo,
  calcularTrieniosDesdeAnios,
  calcularVacacionesAdicionalesPorAnios,
  createEmptyManualOverrides,
  ManualOverrides,
  NightReductionResult,
  PermisoUnidad,
  ProlongacionTipo,
  ReduccionJornadaCalculo,
  ReduccionModalidad,
  RegimenTrabajo,
  round2,
  SaldoEstado,
} from './calculosJornada';
import {
  DEFAULT_ANNUAL_HOURS,
  DEFAULT_ORDINARY_DAYS,
  REDUCTION_MAX_PERCENT,
  REDUCTION_MIN_PERCENT,
  SICK_LEAVE_DAILY_HOURS,
  SICK_LEAVE_FIRST_WEEK_DAYS,
  SICK_LEAVE_START_DAY,
  YEAR_MAX,
  YEAR_MIN,
} from './constants';

export * from './constants';
export {
  calcularBajaPeriodoLD,
  calcularBajaPeriodoLV,
  calcularBalanceDiasL,
  calcularDiasAdicionalesEstatutarioPorTrienios,
  calcularDiasAnio as getDaysInYear,
  calcularEsBisiesto as isLeapYear,
  calcularHorasPermiso,
  calcularProlongacionesLV,
  calcularReduccionNoches as calculateNightReduction,
  calcularTrieniosDesdeAnios,
  calcularVacacionesAdicionalesPorAnios,
  createEmptyManualOverrides,
  round2,
} from './calculosJornada';
export type {
  ManualOverrides,
  NightReductionResult,
  PermisoUnidad,
  ProlongacionTipo,
  ReduccionJornadaCalculo,
  ReduccionModalidad,
  RegimenTrabajo,
  SaldoEstado,
} from './calculosJornada';

export type PersonalType = 'estatutario' | 'otro';

export interface DayAllowanceInput {
  disponibles: number;
  disfrutados: number;
}

export interface AdditionalDayInput {
  corresponden: number;
  disfrutados: number;
  previstos: number;
}

export interface BajaPeriodInput {
  id: string;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string; // YYYY-MM-DD or '' si está abierta
  /** Días L en la 1.ª semana (días 1 al 7) dentro de la planilla (solo aplica en L-D) */
  diasLPrimeraSemana: number;
}

export interface PermisoInput {
  id: string;
  descripcion: string;
  unidad?: PermisoUnidad;
  cantidad?: number;
  /** @deprecated Compatibilidad con registros anteriores en días */
  dias?: number;
}

export interface ReduccionJornadaInput {
  /** Si está activa la reducción de jornada */
  activa: boolean;
  /** Porcentaje de reducción (ej. 40 = reduce 40%, trabaja el 60%) */
  porcentajeReduccion: number;
  /** Por defecto true (todo el año); false = período concreto dentro del año */
  todoElAnio: boolean;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string; // YYYY-MM-DD
  /** acumulada_dias (normal: 7h/7h/10h) o proporcional_turnos (M/T reducidos, N enteras) */
  modalidad: ReduccionModalidad;
  /** Porcentaje aplicado a cada turno de mañana/tarde en modalidad proporcional (por defecto 100 - porcentajeReduccion) */
  porcentajeTurnosMT: number;
  /** Si aplica reducción por período y modalidad proporcional: turnos M/T a jornada completa (7 h) fuera del período */
  turnosMananaCompletos: number;
  turnosTardeCompletos: number;
  /** Si true, escala automáticamente V, LV y LD disponibles según la reducción (DF/F se mantienen) */
  aplicarProporcionDias: boolean;
}

export interface JornadaCalculatorInput {
  anio: number;
  /** Régimen de trabajo: Lunes a Domingo (L-D) o Lunes a Viernes (L-V) */
  regimen: RegimenTrabajo;
  horasObjetivoIniciales: number;
  /** Exceso de horas del año anterior que reduce el objetivo de este año */
  horasAnioAnterior: number;

  /** Configuración de reducción de jornada */
  reduccionJornada: ReduccionJornadaInput;

  // Turnos
  turnosManana: number;
  turnosTarde: number;
  turnosNoche: number;
  /** Modalidad de prolongación en régimen L-V */
  prolongacionTipo: ProlongacionTipo;
  /** Número de prolongaciones (semanas o quincenas) en régimen L-V */
  numeroProlongaciones: number;
  ajusteHorasFisicas: number;

  // Vacaciones, festivos y LD ordinarios (valores base de jornada completa)
  vacacionesV: DayAllowanceInput;
  vacacionesLV: DayAllowanceInput;
  festivosF: DayAllowanceInput;
  libreDisposicionLD: DayAllowanceInput;

  // Antigüedad, trienios y días adicionales
  tipoPersonal: PersonalType;
  aniosTrabajados: number;
  trienios: number;
  ldAdicionales: AdditionalDayInput;
  vacAdicionales: AdditionalDayInput;

  // Bajas
  bajas: BajaPeriodInput[];
  diasBajaIndependientes: number;

  // Permisos, huelga y otras reducciones
  permisos: PermisoInput[];
  diasHuelga: number;
  otrasReduccionesHoras: number;
  otrasReduccionesDescripcion: string;

  // Días L ya disfrutados
  diasLDisfrutados: number;

  // Modificaciones manuales opcionales
  manualOverrides: ManualOverrides;
}

export interface DayAllowanceResult {
  baseDisponibles: number;
  disponibles: number;
  disfrutados: number;
  pendientes: number;
  excedeDisponibles: boolean;
}

export interface AdditionalDayResult {
  corresponden: number;
  disfrutados: number;
  previstos: number;
  incluidosEnCalculo: number;
  pendientesDeDisfrutar: number;
  horasReconocidas: number;
  excedeCorresponden: boolean;
}

export interface BajaPeriodResult {
  id: string;
  index: number;
  fechaInicio: string;
  fechaFin: string;
  esAbierta: boolean;
  fechaFinUtilizada: string; // YYYY-MM-DD usado para el cálculo
  status: 'ok' | 'incomplete' | 'invalid_range' | 'future_open';
  totalDiasNaturales: number;
  diasEnAnioSeleccionado: number;

  // Desglose L-D
  diasPrimeraSemanaEnAnio: number;
  diasLPrimeraSemana: number;
  diasComputablesPrimeraSemana: number;
  horasPrimeraSemana: number;
  diasDesdeOctavoEnAnio: number;
  horasDesdeOctavo: number;

  // Desglose L-V
  diasLaborablesLVEnAnio: number;
  diasFinDeSemanaEnAnio: number;

  horasReconocidas: number;
  octavoDiaISO: string | null;
  nota?: string;
}

export interface ValidationAlert {
  id: string;
  level: 'error' | 'warning' | 'info';
  section: 'jornada' | 'reduccion' | 'vacaciones' | 'trienios' | 'bajas' | 'permisos' | 'resultado';
  message: string;
}

export interface JornadaCalculatorResult {
  anio: number;
  regimen: RegimenTrabajo;
  esBisiesto: boolean;
  diasAnio: number;

  // Reducción de jornada
  reduccionJornada: ReduccionJornadaCalculo;

  // Turnos, prolongaciones L-V y horas físicas
  turnosManana: number;
  turnosTarde: number;
  turnosMananaCompletos: number;
  turnosTardeCompletos: number;
  turnosNoche: number;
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
  prolongacionTipo: ProlongacionTipo;
  numeroProlongaciones: number;
  horasPorProlongacion: number;
  horasProlongaciones: number;
  ajusteHorasFisicas: number;
  horasFisicasConAjuste: number;

  // Horas objetivo y reducciones
  horasObjetivoIniciales: number;
  horasObjetivoTrasReduccionJornada: number;
  horasAnioAnterior: number;
  reduccionNoches: NightReductionResult;
  reduccionHuelga: number;
  otrasReduccionesHoras: number;
  totalReduccionesHoras: number;
  horasObjetivoAjustadasCalculadas: number;
  horasObjetivoAjustadas: number;
  esObjetivoManual: boolean;

  // Días adicionales y permisos reconocidos (equivalentes a trabajados)
  horasLdAdicionales: number;
  horasVacAdicionales: number;
  horasAdicionalesReconocidas: number;
  horasReconocidasPermisos: number;

  // Bajas
  bajasDetalle: BajaPeriodResult[];
  bajasValidasCount: number;
  totalDiasBajaEnAnio: number;
  totalDiasPrimeraSemanaComputables: number;
  totalHorasPrimeraSemanaBajas: number;
  totalDiasBajaDesdeOctavo: number;
  totalHorasDesdeOctavoBajas: number;
  totalDiasLaborablesLVBajas: number;
  totalDiasFinDeSemanaLVBajas: number;
  horasReconocidasBajasCalculadas: number;
  horasReconocidasBajas: number;
  esBajasManual: boolean;
  hayBajasSolapadas: boolean;
  paresBajasSolapadas: Array<[number, number]>;
  hayBajas: boolean;

  // Horas reconocidas y saldo
  horasReconocidasTotales: number;
  saldoHoras: number; // horasObjetivoAjustadas - horasReconocidasTotales
  saldoEstado: SaldoEstado;
  saldoAbsoluto: number;

  // Vacaciones, F, LD y adicionales
  vacacionesV: DayAllowanceResult;
  vacacionesLV: DayAllowanceResult;
  totalVacacionesDisponibles: number;
  totalVacacionesDisfrutadas: number;
  totalVacacionesPendientes: number;
  festivosF: DayAllowanceResult;
  libreDisposicionLD: DayAllowanceResult;
  ldAdicionales: AdditionalDayResult;
  vacAdicionales: AdditionalDayResult;
  totalDiasAdicionalesIncluidos: number;

  // Permisos, huelga y balance de días
  totalDiasPermisos: number;
  totalHorasPermisosDirectas: number;
  diasHuelga: number;
  diasBajaIndependientes: number;
  diasDisponiblesTyL: number;
  diasLResultantesCalculados: number;
  diasLResultantes: number;
  esDiasLManual: boolean;
  diasLDisfrutados: number;
  diasLPendientes: number;

  // Meta y validaciones
  esPrevisionAnual: boolean;
  alerts: ValidationAlert[];
}

const MS_PER_DAY = 86_400_000;

export function getEstatutarioAdditionalLdDays(trienios: number): number | null {
  return calcularDiasAdicionalesEstatutarioPorTrienios(trienios);
}

export function getTodayISO(referenceDate: Date = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODateToUTC(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [yStr, mStr, dStr] = iso.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

export function formatUTCToISO(utc: number): string {
  const d = new Date(utc);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatISOToSpanish(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function diffDaysInclusiveUTC(startUTC: number, endUTC: number): number {
  return Math.floor((endUTC - startUTC) / MS_PER_DAY) + 1;
}

function addDaysUTC(utc: number, days: number): number {
  return utc + days * MS_PER_DAY;
}

function countOverlapDaysUTC(
  startA: number,
  endA: number,
  intervalB: { startUTC: number; endUTC: number } | null
): number {
  if (!intervalB || endA < startA) return 0;
  const oStart = Math.max(startA, intervalB.startUTC);
  const oEnd = Math.min(endA, intervalB.endUTC);
  return oEnd >= oStart ? diffDaysInclusiveUTC(oStart, oEnd) : 0;
}

function countWeekdaysAndWeekendsWithReductionUTC(
  startUTC: number,
  endUTC: number,
  redInterval: { startUTC: number; endUTC: number } | null
): { weekdays: number; weekdaysInReduction: number; weekends: number } {
  if (endUTC < startUTC) return { weekdays: 0, weekdaysInReduction: 0, weekends: 0 };
  let weekdays = 0;
  let weekdaysInReduction = 0;
  let weekends = 0;
  for (let cur = startUTC; cur <= endUTC; cur += MS_PER_DAY) {
    const dow = new Date(cur).getUTCDay();
    if (dow === 0 || dow === 6) {
      weekends++;
    } else {
      weekdays++;
      if (redInterval && cur >= redInterval.startUTC && cur <= redInterval.endUTC) {
        weekdaysInReduction++;
      }
    }
  }
  return { weekdays, weekdaysInReduction, weekends };
}

function emptyBajaPeriodResult(
  baja: BajaPeriodInput,
  index: number,
  esAbierta: boolean,
  fechaFinUtilizada: string,
  status: BajaPeriodResult['status'],
  octavoDiaISO: string | null,
  nota: string
): BajaPeriodResult {
  return {
    id: baja.id,
    index,
    fechaInicio: baja.fechaInicio,
    fechaFin: baja.fechaFin,
    esAbierta,
    fechaFinUtilizada,
    status,
    totalDiasNaturales: 0,
    diasEnAnioSeleccionado: 0,
    diasPrimeraSemanaEnAnio: 0,
    diasLPrimeraSemana: Math.max(0, baja.diasLPrimeraSemana ?? 0),
    diasComputablesPrimeraSemana: 0,
    horasPrimeraSemana: 0,
    diasDesdeOctavoEnAnio: 0,
    horasDesdeOctavo: 0,
    diasLaborablesLVEnAnio: 0,
    diasFinDeSemanaEnAnio: 0,
    horasReconocidas: 0,
    octavoDiaISO,
    nota,
  };
}

export function createDefaultReduccionJornada(
  year: number = new Date().getFullYear()
): ReduccionJornadaInput {
  return {
    activa: false,
    porcentajeReduccion: 0,
    todoElAnio: true,
    fechaInicio: `${year}-01-01`,
    fechaFin: `${year}-12-31`,
    modalidad: 'acumulada_dias',
    porcentajeTurnosMT: 100,
    turnosMananaCompletos: 0,
    turnosTardeCompletos: 0,
    aplicarProporcionDias: true,
  };
}

export function calculateJornadaAnual(
  rawInput: JornadaCalculatorInput,
  todayISO: string = getTodayISO()
): JornadaCalculatorResult {
  const alerts: ValidationAlert[] = [];
  const regimen: RegimenTrabajo = rawInput.regimen === 'L-V' ? 'L-V' : 'L-D';
  const manualOverrides: ManualOverrides = {
    ...createEmptyManualOverrides(),
    ...rawInput.manualOverrides,
  };

  const anio = Number.isFinite(rawInput.anio) ? Math.trunc(rawInput.anio) : new Date().getFullYear();
  if (anio < YEAR_MIN || anio > YEAR_MAX) {
    alerts.push({
      id: 'anio-rango',
      level: 'warning',
      section: 'jornada',
      message: `El año seleccionado está fuera del rango habitual (${YEAR_MIN}–${YEAR_MAX}). Comprueba que sea correcto.`,
    });
  }

  const esBisiesto = calcularEsBisiesto(anio);
  const diasAnio = calcularDiasAnio(anio);
  const yearStartUTC = Date.UTC(anio, 0, 1);
  const yearEndUTC = Date.UTC(anio, 11, 31);

  if (rawInput.horasObjetivoIniciales < 0) {
    alerts.push({
      id: 'horas-objetivo-neg',
      level: 'error',
      section: 'jornada',
      message: 'Las horas objetivo anuales iniciales no pueden ser negativas.',
    });
  }
  const horasObjetivoIniciales = Math.max(0, rawInput.horasObjetivoIniciales);

  const rawHorasAnioAnterior = rawInput.horasAnioAnterior ?? 0;
  if (rawHorasAnioAnterior < 0) {
    alerts.push({
      id: 'anio-anterior-neg',
      level: 'error',
      section: 'jornada',
      message: 'Las horas de exceso del año anterior no pueden ser negativas.',
    });
  }
  const horasAnioAnterior = Math.max(0, rawHorasAnioAnterior);

  // Reducción de jornada
  const redIn: ReduccionJornadaInput = {
    ...createDefaultReduccionJornada(anio),
    ...rawInput.reduccionJornada,
  };

  if (
    redIn.activa &&
    (redIn.porcentajeReduccion < REDUCTION_MIN_PERCENT ||
      redIn.porcentajeReduccion > REDUCTION_MAX_PERCENT)
  ) {
    alerts.push({
      id: 'red-porcentaje-rango',
      level: 'error',
      section: 'reduccion',
      message: `El porcentaje de reducción debe estar entre ${REDUCTION_MIN_PERCENT}% y ${REDUCTION_MAX_PERCENT}%.`,
    });
  }

  let redIntervalInYear: { startUTC: number; endUTC: number } | null = null;
  let diasConReduccionEnAnio = 0;

  if (redIn.activa) {
    if (redIn.todoElAnio) {
      redIntervalInYear = { startUTC: yearStartUTC, endUTC: yearEndUTC };
      diasConReduccionEnAnio = diasAnio;
    } else {
      const redStartUTC = parseISODateToUTC(redIn.fechaInicio);
      const redEndUTC = parseISODateToUTC(redIn.fechaFin);

      if (redStartUTC === null || redEndUTC === null) {
        alerts.push({
          id: 'red-fechas-incompletas',
          level: 'warning',
          section: 'reduccion',
          message: 'Indica la fecha de inicio y fin del período de reducción de jornada.',
        });
      } else if (redEndUTC < redStartUTC) {
        alerts.push({
          id: 'red-fechas-invalidas',
          level: 'error',
          section: 'reduccion',
          message: `Reducción de jornada: la fecha de fin (${formatISOToSpanish(redIn.fechaFin)}) es anterior a la de inicio (${formatISOToSpanish(redIn.fechaInicio)}).`,
        });
      } else {
        const oStart = Math.max(redStartUTC, yearStartUTC);
        const oEnd = Math.min(redEndUTC, yearEndUTC);
        if (oEnd >= oStart) {
          redIntervalInYear = { startUTC: oStart, endUTC: oEnd };
          diasConReduccionEnAnio = diffDaysInclusiveUTC(oStart, oEnd);
        } else {
          alerts.push({
            id: 'red-fuera-anio',
            level: 'warning',
            section: 'reduccion',
            message: `El período de reducción indicado (${formatISOToSpanish(redIn.fechaInicio)} – ${formatISOToSpanish(redIn.fechaFin)}) no coincide con el año ${anio}.`,
          });
        }
      }
    }
  }

  const reduccionJornada = calcularReduccionJornadaAnual({
    activa: redIn.activa,
    porcentajeReduccion: redIn.porcentajeReduccion,
    todoElAnio: redIn.todoElAnio,
    diasConReduccionEnAnio,
    diasAnio,
    modalidad: redIn.modalidad,
    porcentajeTurnosMT: redIn.porcentajeTurnosMT,
    horasObjetivoIniciales,
  });

  // Turnos
  if (
    rawInput.turnosManana < 0 ||
    rawInput.turnosTarde < 0 ||
    rawInput.turnosNoche < 0 ||
    (redIn.turnosMananaCompletos ?? 0) < 0 ||
    (redIn.turnosTardeCompletos ?? 0) < 0
  ) {
    alerts.push({
      id: 'turnos-neg',
      level: 'error',
      section: 'jornada',
      message: 'El número de turnos de mañana, tarde o noche no puede ser negativo.',
    });
  }

  if (
    !Number.isInteger(rawInput.turnosManana) ||
    !Number.isInteger(rawInput.turnosTarde) ||
    !Number.isInteger(rawInput.turnosNoche)
  ) {
    alerts.push({
      id: 'turnos-decimal',
      level: 'warning',
      section: 'jornada',
      message:
        'Has introducido decimales en el número de turnos. Si necesitas ajustar la duración de algún turno, usa el campo «Ajuste de horas físicas».',
    });
  }

  if (regimen === 'L-V' && (rawInput.numeroProlongaciones ?? 0) < 0) {
    alerts.push({
      id: 'prolongaciones-neg',
      level: 'error',
      section: 'jornada',
      message: 'El número de prolongaciones de jornada no puede ser negativo.',
    });
  }

  const turnosManana = Math.max(0, rawInput.turnosManana);
  const turnosTarde = Math.max(0, rawInput.turnosTarde);
  const turnosNoche = Math.max(0, rawInput.turnosNoche);
  const esProporcionalTurnos =
    reduccionJornada.activa && reduccionJornada.modalidad === 'proporcional_turnos';
  const turnosMananaCompletos =
    esProporcionalTurnos && !reduccionJornada.todoElAnio
      ? Math.max(0, redIn.turnosMananaCompletos ?? 0)
      : 0;
  const turnosTardeCompletos =
    esProporcionalTurnos && !reduccionJornada.todoElAnio
      ? Math.max(0, redIn.turnosTardeCompletos ?? 0)
      : 0;

  const ajusteHorasFisicas = Number.isFinite(rawInput.ajusteHorasFisicas)
    ? rawInput.ajusteHorasFisicas
    : 0;

  const turnosCalc = calcularHorasTurnos({
    turnosManana,
    turnosTarde,
    turnosNoche,
    turnosMananaCompletos,
    turnosTardeCompletos,
    esProporcionalTurnos,
    porcentajeTurnosMT: reduccionJornada.porcentajeTurnosMT,
  });

  const prolongacionTipo: ProlongacionTipo = rawInput.prolongacionTipo ?? 'ninguna';
  const factorProlongacionLV = esProporcionalTurnos
    ? reduccionJornada.porcentajeTurnosMT / 100
    : 1;
  const prolongacionesCalc = calcularProlongacionesLV(
    regimen,
    prolongacionTipo,
    rawInput.numeroProlongaciones ?? 0,
    factorProlongacionLV
  );

  // Reducción por noches
  const reduccionNoches = calcularReduccionNoches(turnosNoche);

  // Vacaciones, festivos, LD (V, LV y LD proporcionales si aplica reducción; DF/F se mantienen)
  const checkNegativeAllowance = (label: string, val: DayAllowanceInput, id: string) => {
    if (val.disponibles < 0 || val.disfrutados < 0) {
      alerts.push({
        id: `neg-${id}`,
        level: 'error',
        section: 'vacaciones',
        message: `${label}: no se permiten valores negativos.`,
      });
    }
  };
  checkNegativeAllowance('Vacaciones V', rawInput.vacacionesV, 'v');
  checkNegativeAllowance('Vacaciones LV', rawInput.vacacionesLV, 'lv');
  checkNegativeAllowance('Festivos F', rawInput.festivosF, 'f');
  checkNegativeAllowance('Libre disposición LD', rawInput.libreDisposicionLD, 'ld');

  const factorDiasProporcional =
    reduccionJornada.activa && redIn.aplicarProporcionDias
      ? reduccionJornada.factorAnualEfectivo
      : 1;

  const vacacionesV = calcularBolsaDias(
    rawInput.vacacionesV.disponibles,
    rawInput.vacacionesV.disfrutados,
    factorDiasProporcional
  );
  const vacacionesLV = calcularBolsaDias(
    rawInput.vacacionesLV.disponibles,
    rawInput.vacacionesLV.disfrutados,
    factorDiasProporcional
  );
  // Los festivos (DF/F) se mantienen aunque exista reducción de jornada
  const festivosF = calcularBolsaDias(
    rawInput.festivosF.disponibles,
    rawInput.festivosF.disfrutados,
    1
  );
  const libreDisposicionLD = calcularBolsaDias(
    rawInput.libreDisposicionLD.disponibles,
    rawInput.libreDisposicionLD.disfrutados,
    factorDiasProporcional
  );

  if (vacacionesV.excedeDisponibles) {
    alerts.push({
      id: 'v-excede',
      level: 'warning',
      section: 'vacaciones',
      message: `Vacaciones V: los días disfrutados (${vacacionesV.disfrutados}) superan los disponibles (${vacacionesV.disponibles}).`,
    });
  }
  if (vacacionesLV.excedeDisponibles) {
    alerts.push({
      id: 'lv-excede',
      level: 'warning',
      section: 'vacaciones',
      message: `Vacaciones LV: los días disfrutados (${vacacionesLV.disfrutados}) superan los disponibles (${vacacionesLV.disponibles}).`,
    });
  }
  if (festivosF.excedeDisponibles) {
    alerts.push({
      id: 'f-excede',
      level: 'warning',
      section: 'vacaciones',
      message: `Festivos F: los días disfrutados (${festivosF.disfrutados}) superan los disponibles (${festivosF.disponibles}).`,
    });
  }
  if (libreDisposicionLD.excedeDisponibles) {
    alerts.push({
      id: 'ld-excede',
      level: 'warning',
      section: 'vacaciones',
      message: `Libre disposición (LD): los días disfrutados (${libreDisposicionLD.disfrutados}) superan los disponibles (${libreDisposicionLD.disponibles}).`,
    });
  }

  const totalVacacionesDisponibles = round2(vacacionesV.disponibles + vacacionesLV.disponibles);
  const totalVacacionesDisfrutadas = round2(vacacionesV.disfrutados + vacacionesLV.disfrutados);
  const totalVacacionesPendientes = round2(vacacionesV.pendientes + vacacionesLV.pendientes);

  // Trienios, años trabajados y días adicionales
  if (
    (rawInput.aniosTrabajados ?? 0) < 0 ||
    rawInput.trienios < 0 ||
    rawInput.ldAdicionales.corresponden < 0 ||
    rawInput.ldAdicionales.disfrutados < 0 ||
    rawInput.ldAdicionales.previstos < 0 ||
    rawInput.vacAdicionales.corresponden < 0 ||
    rawInput.vacAdicionales.disfrutados < 0 ||
    rawInput.vacAdicionales.previstos < 0
  ) {
    alerts.push({
      id: 'trienios-neg',
      level: 'error',
      section: 'trienios',
      message: 'Los años trabajados, trienios y días adicionales no pueden ser negativos.',
    });
  }

  const ldAdicionales = calcularDiasAdicionales(
    rawInput.ldAdicionales.corresponden,
    rawInput.ldAdicionales.disfrutados,
    rawInput.ldAdicionales.previstos
  );
  const vacAdicionales = calcularDiasAdicionales(
    rawInput.vacAdicionales.corresponden,
    rawInput.vacAdicionales.disfrutados,
    rawInput.vacAdicionales.previstos
  );

  if (ldAdicionales.disfrutados > ldAdicionales.corresponden) {
    alerts.push({
      id: 'ld-adic-disf-excede',
      level: 'warning',
      section: 'trienios',
      message: `LD adicionales: los días disfrutados (${ldAdicionales.disfrutados}) superan los que corresponden (${ldAdicionales.corresponden}).`,
    });
  } else if (ldAdicionales.incluidosEnCalculo > ldAdicionales.corresponden) {
    alerts.push({
      id: 'ld-adic-incl-excede',
      level: 'warning',
      section: 'trienios',
      message: `LD adicionales: la suma de disfrutados y previstos (${ldAdicionales.incluidosEnCalculo}) supera los que corresponden (${ldAdicionales.corresponden}). Comprueba no haber duplicado días.`,
    });
  }

  if (vacAdicionales.disfrutados > vacAdicionales.corresponden) {
    alerts.push({
      id: 'vac-adic-disf-excede',
      level: 'warning',
      section: 'trienios',
      message: `Vacaciones adicionales: los días disfrutados (${vacAdicionales.disfrutados}) superan los que corresponden (${vacAdicionales.corresponden}).`,
    });
  } else if (vacAdicionales.incluidosEnCalculo > vacAdicionales.corresponden) {
    alerts.push({
      id: 'vac-adic-incl-excede',
      level: 'warning',
      section: 'trienios',
      message: `Vacaciones adicionales: la suma de disfrutados y previstos (${vacAdicionales.incluidosEnCalculo}) supera los que corresponden (${vacAdicionales.corresponden}). Comprueba no haber duplicado días.`,
    });
  }

  const totalDiasAdicionalesIncluidos = round2(
    ldAdicionales.incluidosEnCalculo + vacAdicionales.incluidosEnCalculo
  );

  // Períodos de baja
  const todayUTC =
    parseISODateToUTC(todayISO) ??
    Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  const validIntervalsForOverlap: Array<{
    index: number;
    startUTC: number;
    endForOverlapUTC: number;
  }> = [];

  const bajasDetalle: BajaPeriodResult[] = rawInput.bajas.map((baja, idx) => {
    const index = idx + 1;
    const startUTC = parseISODateToUTC(baja.fechaInicio);
    const esAbierta = !baja.fechaFin || baja.fechaFin.trim() === '';
    const diasLPrimeraSemanaRaw = baja.diasLPrimeraSemana ?? 0;

    if (startUTC === null) {
      return emptyBajaPeriodResult(
        baja,
        index,
        esAbierta,
        '',
        'incomplete',
        null,
        'Introduce la fecha de inicio para calcular este período.'
      );
    }

    let effectiveEndUTC: number;
    let endForOverlapUTC: number;

    if (esAbierta) {
      effectiveEndUTC = Math.min(todayUTC, yearEndUTC);
      endForOverlapUTC = Number.POSITIVE_INFINITY;
    } else {
      const parsedEnd = parseISODateToUTC(baja.fechaFin);
      if (parsedEnd === null) {
        return emptyBajaPeriodResult(
          baja,
          index,
          false,
          '',
          'incomplete',
          null,
          'La fecha de fin no es válida.'
        );
      }
      effectiveEndUTC = parsedEnd;
      endForOverlapUTC = parsedEnd;
    }

    const fechaFinUtilizada = formatUTCToISO(effectiveEndUTC);

    if (!esAbierta && effectiveEndUTC < startUTC) {
      alerts.push({
        id: `baja-range-${baja.id}`,
        level: 'error',
        section: 'bajas',
        message: `Período de baja #${index}: la fecha de fin (${formatISOToSpanish(baja.fechaFin)}) es anterior a la fecha de inicio (${formatISOToSpanish(baja.fechaInicio)}).`,
      });
      return emptyBajaPeriodResult(
        baja,
        index,
        false,
        fechaFinUtilizada,
        'invalid_range',
        null,
        'La fecha de fin no puede ser anterior a la de inicio.'
      );
    }

    if (esAbierta && effectiveEndUTC < startUTC) {
      validIntervalsForOverlap.push({
        index,
        startUTC,
        endForOverlapUTC,
      });
      return emptyBajaPeriodResult(
        baja,
        index,
        true,
        fechaFinUtilizada,
        'future_open',
        formatUTCToISO(addDaysUTC(startUTC, SICK_LEAVE_START_DAY - 1)),
        `Baja abierta con inicio posterior a la fecha de referencia (${formatISOToSpanish(fechaFinUtilizada)}); todavía no acumula días.`
      );
    }

    validIntervalsForOverlap.push({
      index,
      startUTC,
      endForOverlapUTC,
    });

    const totalDiasNaturales = diffDaysInclusiveUTC(startUTC, effectiveEndUTC);
    const septimoDiaUTC = addDaysUTC(startUTC, SICK_LEAVE_FIRST_WEEK_DAYS - 1);
    const octavoDiaUTC = addDaysUTC(startUTC, SICK_LEAVE_START_DAY - 1);
    const octavoDiaISO = formatUTCToISO(octavoDiaUTC);

    const anioOverlapStart = Math.max(startUTC, yearStartUTC);
    const anioOverlapEnd = Math.min(effectiveEndUTC, yearEndUTC);
    const diasEnAnioSeleccionado =
      anioOverlapEnd >= anioOverlapStart
        ? diffDaysInclusiveUTC(anioOverlapStart, anioOverlapEnd)
        : 0;

    let bajaCalc;
    if (regimen === 'L-V') {
      const { weekdays, weekdaysInReduction, weekends } =
        countWeekdaysAndWeekendsWithReductionUTC(
          anioOverlapStart,
          anioOverlapEnd,
          redIntervalInYear
        );
      bajaCalc = calcularBajaPeriodoLV({
        diasLaborablesLVEnAnio: weekdays,
        diasLaborablesLVEnReduccion: weekdaysInReduction,
        diasFinDeSemanaEnAnio: weekends,
        factorTrabajoReduccion: reduccionJornada.factorTrabajoPeriodo,
        reduccionActiva: reduccionJornada.activa,
      });
    } else {
      const fwStart = Math.max(startUTC, yearStartUTC);
      const fwEnd = Math.min(effectiveEndUTC, septimoDiaUTC, yearEndUTC);
      const diasPrimeraSemanaEnAnio =
        fwEnd >= fwStart ? diffDaysInclusiveUTC(fwStart, fwEnd) : 0;
      const diasPrimeraSemanaEnReduccion = countOverlapDaysUTC(
        fwStart,
        fwEnd,
        redIntervalInYear
      );

      const recStart = Math.max(octavoDiaUTC, yearStartUTC);
      const recEnd = Math.min(effectiveEndUTC, yearEndUTC);
      const diasDesdeOctavoEnAnio =
        recEnd >= recStart ? diffDaysInclusiveUTC(recStart, recEnd) : 0;
      const diasDesdeOctavoEnReduccion = countOverlapDaysUTC(
        recStart,
        recEnd,
        redIntervalInYear
      );

      if (diasLPrimeraSemanaRaw < 0) {
        alerts.push({
          id: `baja-l-neg-${baja.id}`,
          level: 'error',
          section: 'bajas',
          message: `Baja #${index}: los días L de la 1.ª semana no pueden ser negativos.`,
        });
      } else if (diasLPrimeraSemanaRaw > diasPrimeraSemanaEnAnio) {
        alerts.push({
          id: `baja-l-excede-${baja.id}`,
          level: 'warning',
          section: 'bajas',
          message: `Baja #${index}: has indicado ${diasLPrimeraSemanaRaw} días L en la 1.ª semana, pero solo hay ${diasPrimeraSemanaEnAnio} días de esa semana dentro de ${anio}. Se limitan a ${diasPrimeraSemanaEnAnio}.`,
        });
      }

      bajaCalc = calcularBajaPeriodoLD({
        diasPrimeraSemanaEnAnio,
        diasPrimeraSemanaEnReduccion,
        diasLPrimeraSemana: Math.max(0, diasLPrimeraSemanaRaw),
        diasDesdeOctavoEnAnio,
        diasDesdeOctavoEnReduccion,
        factorTrabajoReduccion: reduccionJornada.factorTrabajoPeriodo,
        modalidadReduccion: reduccionJornada.modalidad,
        reduccionActiva: reduccionJornada.activa,
      });
    }

    let nota: string | undefined;
    if (startUTC < yearStartUTC) {
      nota =
        regimen === 'L-D'
          ? `Comenzó el ${formatISOToSpanish(baja.fechaInicio)} (año anterior): el 8.º día (${formatISOToSpanish(octavoDiaISO)}) se calcula desde el inicio real, sumando solo los días de ${anio}.`
          : `Comenzó el ${formatISOToSpanish(baja.fechaInicio)} (año anterior): solo se computan los días laborables (L–V) dentro de ${anio}.`;
    } else if (effectiveEndUTC > yearEndUTC) {
      nota = `Finaliza después de ${anio}: solo se suman los días dentro de ${anio}.`;
    }

    return {
      id: baja.id,
      index,
      fechaInicio: baja.fechaInicio,
      fechaFin: baja.fechaFin,
      esAbierta,
      fechaFinUtilizada,
      status: 'ok',
      totalDiasNaturales,
      diasEnAnioSeleccionado,
      ...bajaCalc,
      octavoDiaISO: regimen === 'L-D' ? octavoDiaISO : null,
      nota,
    };
  });

  // Comprobar solapamientos entre bajas
  const paresBajasSolapadas: Array<[number, number]> = [];
  for (let i = 0; i < validIntervalsForOverlap.length; i++) {
    for (let j = i + 1; j < validIntervalsForOverlap.length; j++) {
      const a = validIntervalsForOverlap[i];
      const b = validIntervalsForOverlap[j];
      if (a.startUTC <= b.endForOverlapUTC && b.startUTC <= a.endForOverlapUTC) {
        paresBajasSolapadas.push([a.index, b.index]);
      }
    }
  }

  const hayBajasSolapadas = paresBajasSolapadas.length > 0;
  if (hayBajasSolapadas) {
    const paresTexto = paresBajasSolapadas.map(([a, b]) => `#${a} y #${b}`).join(', ');
    alerts.push({
      id: 'bajas-solapadas',
      level: 'error',
      section: 'bajas',
      message: `Hay períodos de baja solapados (${paresTexto}). Corrígelos para no duplicar días ni horas reconocidas.`,
    });
  }

  const bajasValidas = bajasDetalle.filter((b) => b.status === 'ok');
  const totalDiasBajaEnAnio = bajasValidas.reduce((acc, b) => acc + b.diasEnAnioSeleccionado, 0);
  const totalDiasPrimeraSemanaComputables = bajasValidas.reduce(
    (acc, b) => acc + b.diasComputablesPrimeraSemana,
    0
  );
  const totalHorasPrimeraSemanaBajas = round2(
    bajasValidas.reduce((acc, b) => acc + b.horasPrimeraSemana, 0)
  );
  const totalDiasBajaDesdeOctavo = bajasValidas.reduce(
    (acc, b) => acc + b.diasDesdeOctavoEnAnio,
    0
  );
  const totalHorasDesdeOctavoBajas = round2(
    bajasValidas.reduce((acc, b) => acc + b.horasDesdeOctavo, 0)
  );
  const totalDiasLaborablesLVBajas = bajasValidas.reduce(
    (acc, b) => acc + b.diasLaborablesLVEnAnio,
    0
  );
  const totalDiasFinDeSemanaLVBajas = bajasValidas.reduce(
    (acc, b) => acc + b.diasFinDeSemanaEnAnio,
    0
  );

  const horasReconocidasBajasCalculadas = round2(
    bajasValidas.reduce((acc, b) => acc + b.horasReconocidas, 0)
  );
  const { valorFinal: horasReconocidasBajas, esManual: esBajasManual } = aplicarModificacionManual(
    horasReconocidasBajasCalculadas,
    manualOverrides.horasReconocidasBajasManual
  );

  const hayBajas = bajasDetalle.length > 0 || rawInput.diasBajaIndependientes > 0 || esBajasManual;

  if (rawInput.diasBajaIndependientes < 0) {
    alerts.push({
      id: 'baja-indep-neg',
      level: 'error',
      section: 'bajas',
      message: 'Los días de baja independientes en el balance no pueden ser negativos.',
    });
  }

  const diasBajaIndependientes = Math.max(0, rawInput.diasBajaIndependientes);
  if (diasBajaIndependientes > 0 && bajasValidas.length === 0) {
    alerts.push({
      id: 'baja-indep-sin-periodos',
      level: 'warning',
      section: 'bajas',
      message:
        'Has indicado días de baja independientes en el balance de días, pero no hay ningún período de baja válido registrado.',
    });
  } else if (bajasValidas.length > 0 && diasBajaIndependientes > totalDiasBajaEnAnio) {
    alerts.push({
      id: 'baja-indep-excede',
      level: 'warning',
      section: 'bajas',
      message: `Los días de baja independientes (${diasBajaIndependientes}) superan el total de días de baja en ${anio} (${totalDiasBajaEnAnio}).`,
    });
  }

  // Permisos, huelga y otras reducciones
  let totalDiasPermisos = 0;
  let totalHorasPermisosDirectas = 0;
  let horasReconocidasPermisos = 0;

  rawInput.permisos.forEach((permiso, idx) => {
    const unidad: PermisoUnidad = permiso.unidad === 'horas' ? 'horas' : 'dias';
    const cantidad =
      typeof permiso.cantidad === 'number'
        ? permiso.cantidad
        : typeof permiso.dias === 'number'
        ? permiso.dias
        : 0;

    if (cantidad < 0) {
      alerts.push({
        id: `permiso-neg-${permiso.id}`,
        level: 'error',
        section: 'permisos',
        message: `Permiso #${idx + 1}: el número de ${unidad === 'horas' ? 'horas' : 'días'} no puede ser negativo.`,
      });
    } else {
      if (unidad === 'horas') {
        totalHorasPermisosDirectas = round2(totalHorasPermisosDirectas + cantidad);
      } else {
        totalDiasPermisos = round2(totalDiasPermisos + cantidad);
      }
      horasReconocidasPermisos = round2(
        horasReconocidasPermisos + calcularHorasPermiso(unidad, cantidad)
      );
    }
  });

  if (rawInput.diasHuelga < 0) {
    alerts.push({
      id: 'huelga-neg',
      level: 'error',
      section: 'permisos',
      message: 'Los días de huelga no pueden ser negativos.',
    });
  }
  const diasHuelga = Math.max(0, rawInput.diasHuelga);

  if (rawInput.otrasReduccionesHoras < 0) {
    alerts.push({
      id: 'otras-red-neg',
      level: 'error',
      section: 'permisos',
      message: 'Otras reducciones de horas objetivo no pueden ser negativas.',
    });
  }

  // Reducciones de horas objetivo (exceso año anterior, noches, huelga, otras) — los permisos NO restan objetivo
  const reduccionesCalc = calcularReduccionesObjetivo({
    horasAnioAnterior,
    reduccionNochesTotal: reduccionNoches.reduccionTotal,
    diasHuelga,
    otrasReduccionesHoras: rawInput.otrasReduccionesHoras,
  });

  if (reduccionesCalc.totalReduccionesHoras > reduccionJornada.horasObjetivoTrasReduccion) {
    alerts.push({
      id: 'reducciones-superan-objetivo',
      level: 'warning',
      section: 'resultado',
      message: `El total de reducciones (${formatDecimalHours(reduccionesCalc.totalReduccionesHoras)}) supera las horas objetivo (${formatDecimalHours(reduccionJornada.horasObjetivoTrasReduccion)}). Revisa los datos introducidos.`,
    });
  }

  const objetivoCalc = calcularHorasObjetivoAjustadas(
    reduccionJornada.horasObjetivoTrasReduccion,
    reduccionesCalc.totalReduccionesHoras,
    manualOverrides.horasObjetivoAjustadasManual
  );

  // Horas reconocidas totales y saldo (incluyendo LD adicionales, Vacaciones adicionales y permisos)
  const saldoCalc = calcularHorasReconocidasYSaldo({
    horasFisicasTurnos: turnosCalc.horasFisicasTurnos,
    horasProlongaciones: prolongacionesCalc.horasProlongaciones,
    ajusteHorasFisicas,
    horasReconocidasBajas,
    horasLdAdicionales: ldAdicionales.horasReconocidas,
    horasVacAdicionales: vacAdicionales.horasReconocidas,
    horasReconocidasPermisos,
    horasObjetivoAjustadas: objetivoCalc.horasObjetivoAjustadas,
  });

  // Cálculo de días L
  if (rawInput.diasLDisfrutados < 0) {
    alerts.push({
      id: 'l-disf-neg',
      level: 'error',
      section: 'resultado',
      message: 'Los días L ya disfrutados no pueden ser negativos.',
    });
  }

  const balanceDiasL = calcularBalanceDiasL({
    diasAnio,
    totalVacacionesDisponibles,
    festivosDisponibles: festivosF.disponibles,
    ldDisponibles: libreDisposicionLD.disponibles,
    totalDiasAdicionalesIncluidos,
    totalDiasPermisos,
    diasHuelga,
    diasBajaIndependientes,
    diasT: turnosCalc.diasT,
    diasLDisfrutados: rawInput.diasLDisfrutados,
    diasLResultantesManual: manualOverrides.diasLResultantesManual,
  });

  if (balanceDiasL.diasDisponiblesTyL < 0) {
    alerts.push({
      id: 'dias-tyl-neg',
      level: 'error',
      section: 'resultado',
      message: `Los días disponibles para T y L son negativos (${formatNumber(balanceDiasL.diasDisponiblesTyL, 0)} días). La suma de vacaciones, festivos, LD, adicionales, permisos, huelga y bajas independientes supera los ${diasAnio} días del año.`,
    });
  } else if (balanceDiasL.diasLResultantes < 0) {
    alerts.push({
      id: 'dias-l-neg',
      level: 'error',
      section: 'resultado',
      message: `El saldo de días L es negativo (${formatNumber(balanceDiasL.diasLResultantes, 0)} días). Los turnos T (${formatNumber(turnosCalc.diasT, 0)}) superan los días disponibles para T y L (${formatNumber(balanceDiasL.diasDisponiblesTyL, 0)}). Revisa los datos.`,
    });
  }

  if (balanceDiasL.diasLDisfrutados > balanceDiasL.diasLResultantes) {
    alerts.push({
      id: 'l-disf-supera',
      level: 'warning',
      section: 'resultado',
      message: `Los días L ya disfrutados (${formatNumber(balanceDiasL.diasLDisfrutados, 0)}) superan los días L resultantes del cálculo (${formatNumber(balanceDiasL.diasLResultantes, 0)}). Revisa los datos.`,
    });
  }

  const esPrevisionAnual =
    totalVacacionesPendientes > 0 ||
    festivosF.pendientes > 0 ||
    libreDisposicionLD.pendientes > 0 ||
    ldAdicionales.previstos > 0 ||
    vacAdicionales.previstos > 0 ||
    balanceDiasL.diasLPendientes > 0;

  return {
    anio,
    regimen,
    esBisiesto,
    diasAnio,

    reduccionJornada,

    turnosManana,
    turnosTarde,
    turnosMananaCompletos,
    turnosTardeCompletos,
    turnosNoche,
    diasT: turnosCalc.diasT,
    horasPorManana: turnosCalc.horasPorManana,
    horasPorTarde: turnosCalc.horasPorTarde,
    horasPorNoche: turnosCalc.horasPorNoche,
    horasManana: turnosCalc.horasManana,
    horasTarde: turnosCalc.horasTarde,
    horasMananaCompletos: turnosCalc.horasMananaCompletos,
    horasTardeCompletos: turnosCalc.horasTardeCompletos,
    horasNoche: turnosCalc.horasNoche,
    horasFisicasTurnos: turnosCalc.horasFisicasTurnos,
    prolongacionTipo: prolongacionesCalc.prolongacionTipo,
    numeroProlongaciones: prolongacionesCalc.numeroProlongaciones,
    horasPorProlongacion: prolongacionesCalc.horasPorProlongacion,
    horasProlongaciones: prolongacionesCalc.horasProlongaciones,
    ajusteHorasFisicas,
    horasFisicasConAjuste: saldoCalc.horasFisicasConAjuste,

    horasObjetivoIniciales,
    horasObjetivoTrasReduccionJornada: reduccionJornada.horasObjetivoTrasReduccion,
    horasAnioAnterior: reduccionesCalc.reduccionAnioAnterior,
    reduccionNoches,
    reduccionHuelga: reduccionesCalc.reduccionHuelga,
    otrasReduccionesHoras: reduccionesCalc.otrasReduccionesHoras,
    totalReduccionesHoras: reduccionesCalc.totalReduccionesHoras,
    horasObjetivoAjustadasCalculadas: objetivoCalc.horasObjetivoAjustadasCalculadas,
    horasObjetivoAjustadas: objetivoCalc.horasObjetivoAjustadas,
    esObjetivoManual: objetivoCalc.esObjetivoManual,

    horasLdAdicionales: ldAdicionales.horasReconocidas,
    horasVacAdicionales: vacAdicionales.horasReconocidas,
    horasAdicionalesReconocidas: saldoCalc.horasAdicionalesReconocidas,
    horasReconocidasPermisos,

    bajasDetalle,
    bajasValidasCount: bajasValidas.length,
    totalDiasBajaEnAnio,
    totalDiasPrimeraSemanaComputables,
    totalHorasPrimeraSemanaBajas,
    totalDiasBajaDesdeOctavo,
    totalHorasDesdeOctavoBajas,
    totalDiasLaborablesLVBajas,
    totalDiasFinDeSemanaLVBajas,
    horasReconocidasBajasCalculadas,
    horasReconocidasBajas,
    esBajasManual,
    hayBajasSolapadas,
    paresBajasSolapadas,
    hayBajas,

    horasReconocidasTotales: saldoCalc.horasReconocidasTotales,
    saldoHoras: saldoCalc.saldoHoras,
    saldoEstado: saldoCalc.saldoEstado,
    saldoAbsoluto: saldoCalc.saldoAbsoluto,

    vacacionesV,
    vacacionesLV,
    totalVacacionesDisponibles,
    totalVacacionesDisfrutadas,
    totalVacacionesPendientes,
    festivosF,
    libreDisposicionLD,
    ldAdicionales,
    vacAdicionales,
    totalDiasAdicionalesIncluidos,

    totalDiasPermisos,
    totalHorasPermisosDirectas,
    diasHuelga,
    diasBajaIndependientes,
    diasDisponiblesTyL: balanceDiasL.diasDisponiblesTyL,
    diasLResultantesCalculados: balanceDiasL.diasLResultantesCalculados,
    diasLResultantes: balanceDiasL.diasLResultantes,
    esDiasLManual: balanceDiasL.esDiasLManual,
    diasLDisfrutados: balanceDiasL.diasLDisfrutados,
    diasLPendientes: balanceDiasL.diasLPendientes,

    esPrevisionAnual,
    alerts,
  };
}

export function createDefaultInput(
  currentYear: number = new Date().getFullYear(),
  regimen: RegimenTrabajo = 'L-D'
): JornadaCalculatorInput {
  return {
    anio: currentYear,
    regimen,
    horasObjetivoIniciales: DEFAULT_ANNUAL_HOURS,
    horasAnioAnterior: 0,
    reduccionJornada: createDefaultReduccionJornada(currentYear),
    turnosManana: 0,
    turnosTarde: 0,
    turnosNoche: 0,
    prolongacionTipo: 'ninguna',
    numeroProlongaciones: 0,
    ajusteHorasFisicas: 0,
    vacacionesV: { disponibles: DEFAULT_ORDINARY_DAYS.vacacionesV, disfrutados: 0 },
    vacacionesLV: { disponibles: DEFAULT_ORDINARY_DAYS.vacacionesLV, disfrutados: 0 },
    festivosF: { disponibles: DEFAULT_ORDINARY_DAYS.festivosF, disfrutados: 0 },
    libreDisposicionLD: { disponibles: DEFAULT_ORDINARY_DAYS.libreDisposicionLD, disfrutados: 0 },
    tipoPersonal: 'estatutario',
    aniosTrabajados: 0,
    trienios: 0,
    ldAdicionales: { corresponden: 0, disfrutados: 0, previstos: 0 },
    vacAdicionales: { corresponden: 0, disfrutados: 0, previstos: 0 },
    bajas: [],
    diasBajaIndependientes: 0,
    permisos: [],
    diasHuelga: 0,
    otrasReduccionesHoras: 0,
    otrasReduccionesDescripcion: '',
    diasLDisfrutados: 0,
    manualOverrides: createEmptyManualOverrides(),
  };
}

export function formatNumber(value: number, decimals: number = 2): string {
  const normalized = Math.abs(value) < 0.0001 ? 0 : value;
  const hasDecimals = decimals > 0 && Math.abs(normalized - Math.round(normalized)) > 0.0001;
  return new Intl.NumberFormat('es-ES', {
    useGrouping: true,
    minimumFractionDigits: decimals === 0 ? 0 : hasDecimals || decimals === 2 ? decimals : 0,
    maximumFractionDigits: decimals,
  }).format(normalized);
}

export function formatDecimalHours(value: number): string {
  const normalized = Math.abs(value) < 0.0001 ? 0 : value;
  return `${new Intl.NumberFormat('es-ES', {
    useGrouping: true,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(normalized)} h`;
}

export function formatHoursAndMinutes(decimalHours: number): string {
  const normalized = Math.abs(decimalHours) < 0.0001 ? 0 : decimalHours;
  const sign = normalized < 0 ? '-' : '';
  const abs = Math.abs(normalized);
  const totalMinutes = Math.round(abs * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${sign}${new Intl.NumberFormat('es-ES', {
    useGrouping: true,
  }).format(hours)} h ${String(minutes).padStart(2, '0')} min`;
}

export { SICK_LEAVE_DAILY_HOURS };
