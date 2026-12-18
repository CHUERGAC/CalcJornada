/**
 * ============================================================================
 * FICHERO CENTRAL DE CONSTANTES DEL PROGRAMA
 * ============================================================================
 * Todas las constantes de cálculo y configuración de la aplicación están
 * agrupadas en este archivo con un código identificador único ([C01]–[C21])
 * y una descripción de su propósito.
 *
 * Modificar un valor aquí actualiza automáticamente tanto el motor de cálculo
 * (`calculosJornada.ts` / `jornadaCalculator.ts`) como todos los componentes de
 * la interfaz de usuario.
 */

/**
 * [C01] Horas objetivo anuales estándar para jornada completa en hospital.
 * Incluye de partida el descuento de 30 días de vacaciones, 14 festivos (F)
 * y 6 días de libre disposición (LD).
 */
export const DEFAULT_ANNUAL_HOURS = 1642.5;

/**
 * [C02] Límites y duración del año natural (común y bisiesto).
 */
export const YEAR_MIN = 1990;
export const YEAR_MAX = 2100;
export const DAYS_IN_COMMON_YEAR = 365;
export const DAYS_IN_LEAP_YEAR = 366;

/**
 * [C03] Duración física en horas de cada tipo de turno de trabajo a jornada completa.
 * - `manana`: Turno de mañana (7 h)
 * - `tarde`: Turno de tarde (7 h)
 * - `noche`: Turno de noche (10 h)
 */
export const SHIFT_HOURS = {
  manana: 7,
  tarde: 7,
  noche: 10,
} as const;

/**
 * [C04] Jornada semanal estándar de referencia (37,5 h/semana).
 */
export const WEEKLY_STANDARD_HOURS = 37.5;

/**
 * [C05] Horas añadidas por cada prolongación de jornada en régimen Lunes a Viernes (L-V).
 * Los trabajadores de L-V con turno fijo (7 h/día = 35 h/semana) prolongan jornada
 * para alcanzar las 37,5 h semanales:
 * - `ninguna`: 0 h (turnos rotatorios con noches o sin prolongación)
 * - `semanal_2_5`: +2,5 h por semana
 * - `quincenal_5`: +5 h cada 2 semanas
 */
export const LV_PROLONGACION_HOURS = {
  ninguna: 0,
  semanal_2_5: 2.5,
  quincenal_5: 5,
} as const;

/**
 * [C06] Coeficiente reductor por turnos nocturnos sobre las horas objetivo anuales.
 * - `NIGHT_REDUCTION_TIER1_LIMIT`: Primeras 42 noches
 * - `NIGHT_REDUCTION_TIER1_RATE`: Descuento de 2,69 h por noche en el tramo 1
 * - `NIGHT_REDUCTION_TIER2_RATE`: Descuento de 0,60 h por noche a partir de la 43.ª
 */
export const NIGHT_REDUCTION_TIER1_LIMIT = 42;
export const NIGHT_REDUCTION_TIER1_RATE = 2.69;
export const NIGHT_REDUCTION_TIER2_RATE = 0.6;

/**
 * [C07] Valor en horas reconocidas (equivalentes a trabajo realizado) por cada día
 * adicional de libre disposición (LD) o vacaciones adicionales por antigüedad.
 * No restan horas objetivo: suman 7,5 h como días equivalentes a trabajados.
 */
export const ADDITIONAL_DAY_HOURS_RECOGNIZED = 7.5;

/**
 * [C08] Valor en horas reconocidas (equivalentes a trabajo realizado) por cada día
 * completo de permiso retribuido (7,5 h/día). No resta horas objetivo; si el permiso
 * se introduce en horas concretas, se suman directamente esas horas.
 */
export const PERMISSION_DAY_HOURS_RECOGNIZED = 7.5;

/**
 * [C09] Reducción en horas objetivo por cada día de huelga.
 */
export const STRIKE_DAY_HOURS_REDUCTION = 7.5;

/**
 * [C10] Duración en días naturales de la primera semana de baja médica (días 1 al 7).
 */
export const SICK_LEAVE_FIRST_WEEK_DAYS = 7;

/**
 * [C11] Día de inicio (inclusive) a partir del cual se aplica la tarifa reducida
 * de compensación de días L en bajas para trabajadores L-D (8.º día).
 */
export const SICK_LEAVE_START_DAY = 8;

/**
 * [C12] Horas reconocidas por cada día computable (descontando los L en planilla)
 * durante la primera semana (días 1 al 7) de baja en régimen L-D.
 */
export const SICK_LEAVE_FIRST_WEEK_DAILY_HOURS = 7.5;

/**
 * [C13] Horas reconocidas por cada día natural de baja a partir del 8.º día
 * en régimen L-D (compensa implícitamente los días L dentro del período).
 */
export const SICK_LEAVE_DAILY_HOURS = 5.21;

/**
 * [C14] Horas reconocidas por cada día laborable (lunes a viernes) durante
 * una baja médica en régimen L-V (sábados y domingos son siempre L y computan 0 h).
 */
export const SICK_LEAVE_LV_DAILY_HOURS = 7.5;

/**
 * [C15] Días ordinarios por defecto al inicio del año natural (jornada completa).
 * - `vacacionesV`: 22 días de vacaciones
 * - `vacacionesLV`: 8 días libres vinculados a vacaciones
 * - `festivosF`: 14 festivos anuales (DF)
 * - `libreDisposicionLD`: 6 días de libre disposición
 */
export const DEFAULT_ORDINARY_DAYS = {
  vacacionesV: 22,
  vacacionesLV: 8,
  festivosF: 14,
  libreDisposicionLD: 6,
} as const;

/**
 * [C16] Reglas de días adicionales de libre disposición (LD) por trienios para personal estatutario.
 * Tabla oficial:
 * - Menos de 6 trienios (0–17 años): 0 días
 * - 6 o 7 trienios (18–23 años): 2 días
 * - 8 trienios (24 años): 3 días
 * - 9 trienios (27 años): 4 días
 * - 10 trienios (30 años): 5 días
 * - 11 trienios (33 años): 6 días
 * - 12 trienios (36 años): 7 días
 * - 13 trienios (39 años): 8 días
 * - De 8 a 15 trienios: `trienios - 5` días (3 a 10 días)
 * - Más de 15 trienios: no se extrapola automáticamente (introducción manual)
 */
export const STATUTORY_TRIENIOS_LD_RULES = {
  minTrieniosForFirstTier: 6,
  firstTierMaxTrienios: 7,
  firstTierDays: 2,
  secondTierMaxTrienios: 15,
  secondTierOffset: 5,
} as const;

/**
 * [C17] Reglas de días adicionales de vacaciones (V_adicional) por años trabajados.
 * Tabla oficial:
 * - 0 a 14 años: 0 días
 * - 15 a 19 años: 1 día
 * - 20 a 24 años: 2 días
 * - 25 a 29 años: 3 días
 * - 30 o más años (30, 33, 36, 39...): 4 días
 */
export const STATUTORY_YEARS_VAC_RULES = [
  { minYears: 30, days: 4 },
  { minYears: 25, days: 3 },
  { minYears: 20, days: 2 },
  { minYears: 15, days: 1 },
] as const;

/**
 * [C18] Años por trienio para proponer trienios a partir de años trabajados.
 */
export const YEARS_PER_TRIENIO = 3;

/**
 * [C19] Límites para el porcentaje de reducción de jornada (%).
 */
export const REDUCTION_MIN_PERCENT = 0;
export const REDUCTION_MAX_PERCENT = 99;

/**
 * [C20] Margen de tolerancia en horas para considerar la jornada anual completada (saldo = 0).
 */
export const BALANCE_TOLERANCE_HOURS = 0.005;

/**
 * [C21] Clave de almacenamiento local en el navegador (`localStorage`).
 */
export const STORAGE_KEY = 'calculadora_jornada_anual_piloto_v1';

/**
 * Catálogo descriptivo de códigos de constantes para consulta rápida o documentación.
 */
export const CONSTANTS_CATALOG = {
  C01: { nombre: 'DEFAULT_ANNUAL_HOURS', valor: DEFAULT_ANNUAL_HOURS, unidad: 'h' },
  C02: { nombre: 'DAYS_IN_COMMON_YEAR / LEAP', valor: `${DAYS_IN_COMMON_YEAR}/${DAYS_IN_LEAP_YEAR}`, unidad: 'días' },
  C03: { nombre: 'SHIFT_HOURS', valor: SHIFT_HOURS, unidad: 'h/turno' },
  C04: { nombre: 'WEEKLY_STANDARD_HOURS', valor: WEEKLY_STANDARD_HOURS, unidad: 'h/sem' },
  C05: { nombre: 'LV_PROLONGACION_HOURS', valor: LV_PROLONGACION_HOURS, unidad: 'h/prol' },
  C06: { nombre: 'NIGHT_REDUCTION', valor: `${NIGHT_REDUCTION_TIER1_LIMIT} / ${NIGHT_REDUCTION_TIER1_RATE} / ${NIGHT_REDUCTION_TIER2_RATE}`, unidad: 'h/noche' },
  C07: { nombre: 'ADDITIONAL_DAY_HOURS_RECOGNIZED', valor: ADDITIONAL_DAY_HOURS_RECOGNIZED, unidad: 'h/día' },
  C08: { nombre: 'PERMISSION_DAY_HOURS_RECOGNIZED', valor: PERMISSION_DAY_HOURS_RECOGNIZED, unidad: 'h/día' },
  C09: { nombre: 'STRIKE_DAY_HOURS_REDUCTION', valor: STRIKE_DAY_HOURS_REDUCTION, unidad: 'h/día' },
  C10: { nombre: 'SICK_LEAVE_FIRST_WEEK_DAYS', valor: SICK_LEAVE_FIRST_WEEK_DAYS, unidad: 'días' },
  C11: { nombre: 'SICK_LEAVE_START_DAY', valor: SICK_LEAVE_START_DAY, unidad: 'día' },
  C12: { nombre: 'SICK_LEAVE_FIRST_WEEK_DAILY_HOURS', valor: SICK_LEAVE_FIRST_WEEK_DAILY_HOURS, unidad: 'h/día' },
  C13: { nombre: 'SICK_LEAVE_DAILY_HOURS', valor: SICK_LEAVE_DAILY_HOURS, unidad: 'h/día' },
  C14: { nombre: 'SICK_LEAVE_LV_DAILY_HOURS', valor: SICK_LEAVE_LV_DAILY_HOURS, unidad: 'h/día' },
  C15: { nombre: 'DEFAULT_ORDINARY_DAYS', valor: DEFAULT_ORDINARY_DAYS, unidad: 'días' },
  C16: { nombre: 'STATUTORY_TRIENIOS_LD_RULES', valor: STATUTORY_TRIENIOS_LD_RULES, unidad: 'trienios' },
  C17: { nombre: 'STATUTORY_YEARS_VAC_RULES', valor: STATUTORY_YEARS_VAC_RULES, unidad: 'años' },
  C18: { nombre: 'YEARS_PER_TRIENIO', valor: YEARS_PER_TRIENIO, unidad: 'años' },
  C19: { nombre: 'REDUCTION_PERCENT_RANGE', valor: `${REDUCTION_MIN_PERCENT}–${REDUCTION_MAX_PERCENT}`, unidad: '%' },
  C20: { nombre: 'BALANCE_TOLERANCE_HOURS', valor: BALANCE_TOLERANCE_HOURS, unidad: 'h' },
  C21: { nombre: 'STORAGE_KEY', valor: STORAGE_KEY, unidad: 'clave' },
} as const;
