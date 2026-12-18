import assert from 'node:assert/strict';
import {
  calculateJornadaAnual,
  calcularVacacionesAdicionalesPorAnios,
  createDefaultInput,
  formatDecimalHours,
  formatHoursAndMinutes,
  getEstatutarioAdditionalLdDays,
} from './jornadaCalculator';

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}`);
    throw err;
  }
}

// 1. Año no bisiesto y año bisiesto
test('Año no bisiesto (2025, 2026) y bisiesto (2024)', () => {
  const r2025 = calculateJornadaAnual({ ...createDefaultInput(2025) }, '2025-06-01');
  assert.equal(r2025.diasAnio, 365);
  assert.equal(r2025.esBisiesto, false);

  const r2024 = calculateJornadaAnual({ ...createDefaultInput(2024) }, '2024-06-01');
  assert.equal(r2024.diasAnio, 366);
  assert.equal(r2024.esBisiesto, true);
});

// 2. Ejemplo 365 - 30 - 14 - 6 = 315
test('Ejemplo de referencia: 365 - 30 - 14 - 6 = 315 días disponibles para T y L', () => {
  const input = createDefaultInput(2026);
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.diasAnio, 365);
  assert.equal(r.totalVacacionesDisponibles, 30);
  assert.equal(r.festivosF.disponibles, 14);
  assert.equal(r.libreDisposicionLD.disponibles, 6);
  assert.equal(r.diasDisponiblesTyL, 315);
});

// 3. Ejemplo con 234 turnos: 81 L
test('Ejemplo con 234 turnos T: 315 - 234 = 81 L', () => {
  const input = {
    ...createDefaultInput(2026),
    turnosManana: 120,
    turnosTarde: 80,
    turnosNoche: 34,
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.diasT, 234);
  assert.equal(r.diasLResultantes, 81);
});

// 4. 42, 43 y 45 noches
test('Reducción nocturna para 42, 43 y 45 noches', () => {
  const r42 = calculateJornadaAnual({ ...createDefaultInput(2026), turnosNoche: 42 }, '2026-11-18');
  assert.equal(r42.reduccionNoches.nochesTramo1, 42);
  assert.equal(r42.reduccionNoches.nochesTramo2, 0);
  assert.equal(r42.reduccionNoches.reduccionTotal, 112.98);

  const r43 = calculateJornadaAnual({ ...createDefaultInput(2026), turnosNoche: 43 }, '2026-11-18');
  assert.equal(r43.reduccionNoches.nochesTramo1, 42);
  assert.equal(r43.reduccionNoches.nochesTramo2, 1);
  assert.equal(r43.reduccionNoches.reduccionTotal, 113.58);

  const r45 = calculateJornadaAnual({ ...createDefaultInput(2026), turnosNoche: 45 }, '2026-11-18');
  assert.equal(r45.reduccionNoches.nochesTramo1, 42);
  assert.equal(r45.reduccionNoches.reduccionTramo1, 112.98);
  assert.equal(r45.reduccionNoches.nochesTramo2, 3);
  assert.equal(r45.reduccionNoches.reduccionTramo2, 1.8);
  assert.equal(r45.reduccionNoches.reduccionTotal, 114.78);
  assert.equal(r45.horasObjetivoAjustadas, 1527.72);
});

// 5. Baja L-D de diez días (1 al 10 de marzo) con 2 L en la 1.ª semana
test('Régimen L-D: baja de 10 días con 2 L en 1.ª semana = (5×7,50) + (3×5,21) = 53,13 h', () => {
  const input = {
    ...createDefaultInput(2026, 'L-D'),
    bajas: [
      { id: 'b1', fechaInicio: '2026-03-01', fechaFin: '2026-03-10', diasLPrimeraSemana: 2 },
    ],
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.bajasDetalle[0].totalDiasNaturales, 10);
  assert.equal(r.bajasDetalle[0].diasPrimeraSemanaEnAnio, 7);
  assert.equal(r.bajasDetalle[0].diasComputablesPrimeraSemana, 5);
  assert.equal(r.bajasDetalle[0].horasPrimeraSemana, 37.5);
  assert.equal(r.bajasDetalle[0].diasDesdeOctavoEnAnio, 3);
  assert.equal(r.bajasDetalle[0].horasDesdeOctavo, 15.63);
  assert.equal(r.bajasDetalle[0].horasReconocidas, 53.13);
  assert.equal(r.horasReconocidasBajas, 53.13);
});

// 6. Dos bajas independientes L-D
test('Régimen L-D: dos bajas independientes calculan 1.ª semana (con sus L) y 8.º día por separado', () => {
  const input = {
    ...createDefaultInput(2026, 'L-D'),
    bajas: [
      { id: 'b1', fechaInicio: '2026-02-01', fechaFin: '2026-02-07', diasLPrimeraSemana: 2 }, // 5*7.5 = 37.5
      { id: 'b2', fechaInicio: '2026-04-01', fechaFin: '2026-04-10', diasLPrimeraSemana: 3 }, // 4*7.5 + 3*5.21 = 45.63
    ],
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.bajasDetalle[0].horasReconocidas, 37.5);
  assert.equal(r.bajasDetalle[1].horasReconocidas, 45.63);
  assert.equal(r.horasReconocidasBajas, 83.13);
  assert.equal(r.hayBajasSolapadas, false);
});

// 7. Baja L-D que comienza el año anterior
test('Régimen L-D: baja iniciada el año anterior cuenta 8.º día desde el inicio real y suma solo días del año seleccionado', () => {
  const input = {
    ...createDefaultInput(2026, 'L-D'),
    bajas: [
      { id: 'b1', fechaInicio: '2025-12-28', fechaFin: '2026-01-10', diasLPrimeraSemana: 1 },
    ],
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.bajasDetalle[0].totalDiasNaturales, 14);
  assert.equal(r.bajasDetalle[0].diasPrimeraSemanaEnAnio, 3);
  assert.equal(r.bajasDetalle[0].diasComputablesPrimeraSemana, 2);
  assert.equal(r.bajasDetalle[0].octavoDiaISO, '2026-01-04');
  assert.equal(r.bajasDetalle[0].diasDesdeOctavoEnAnio, 7);
  assert.equal(r.bajasDetalle[0].horasReconocidas, 51.47);
});

// 8. Baja abierta L-D
test('Baja abierta usa fecha actual o 31/12 del año seleccionado (lo que suceda antes)', () => {
  const input2026 = {
    ...createDefaultInput(2026, 'L-D'),
    bajas: [{ id: 'b1', fechaInicio: '2026-11-01', fechaFin: '', diasLPrimeraSemana: 2 }],
  };
  const r2026 = calculateJornadaAnual(input2026, '2026-11-18');
  assert.equal(r2026.bajasDetalle[0].fechaFinUtilizada, '2026-11-18');
  assert.equal(r2026.bajasDetalle[0].totalDiasNaturales, 18);
  assert.equal(r2026.bajasDetalle[0].diasComputablesPrimeraSemana, 5);
  assert.equal(r2026.bajasDetalle[0].diasDesdeOctavoEnAnio, 11);
  assert.equal(r2026.bajasDetalle[0].horasReconocidas, 94.81);
});

// 9. Régimen L-V: baja excluye sábados/domingos y computa laborables a 7,50 h
test('Régimen L-V: baja médica excluye sábados y domingos (L) y computa laborables L-V a 7,50 h', () => {
  const input = {
    ...createDefaultInput(2026, 'L-V'),
    bajas: [
      { id: 'b1', fechaInicio: '2026-03-02', fechaFin: '2026-03-13', diasLPrimeraSemana: 0 },
    ],
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.bajasDetalle[0].totalDiasNaturales, 12);
  assert.equal(r.bajasDetalle[0].diasLaborablesLVEnAnio, 10);
  assert.equal(r.bajasDetalle[0].diasFinDeSemanaEnAnio, 2);
  assert.equal(r.bajasDetalle[0].horasReconocidas, 75);
});

// 10. Régimen L-V: prolongaciones de jornada (+2,5 h/semana y +5 h/2 semanas)
test('Régimen L-V: prolongaciones de jornada suman horas físicas sin alterar días T', () => {
  const inputSemanal = {
    ...createDefaultInput(2026, 'L-V'),
    turnosManana: 220,
    prolongacionTipo: 'semanal_2_5' as const,
    numeroProlongaciones: 42,
  };
  const rSem = calculateJornadaAnual(inputSemanal, '2026-11-18');
  assert.equal(rSem.diasT, 220);
  assert.equal(rSem.horasProlongaciones, 105);
  assert.equal(rSem.horasFisicasConAjuste, 1645);
  assert.equal(rSem.saldoEstado, 'exceso');
  assert.equal(rSem.saldoAbsoluto, 2.5);
});

// 11. Tabla oficial de LD adicionales (por trienios) y V adicionales (por años trabajados)
test('Tabla oficial de antigüedad: LD adicionales por trienios y V adicionales por años trabajados', () => {
  assert.equal(getEstatutarioAdditionalLdDays(5), 0);
  assert.equal(getEstatutarioAdditionalLdDays(6), 2);
  assert.equal(getEstatutarioAdditionalLdDays(7), 2);
  assert.equal(getEstatutarioAdditionalLdDays(8), 3);
  assert.equal(getEstatutarioAdditionalLdDays(13), 8);
  assert.equal(getEstatutarioAdditionalLdDays(15), 10);
  assert.equal(getEstatutarioAdditionalLdDays(16), null);

  assert.equal(calcularVacacionesAdicionalesPorAnios(14), 0);
  assert.equal(calcularVacacionesAdicionalesPorAnios(15), 1);
  assert.equal(calcularVacacionesAdicionalesPorAnios(18), 1);
  assert.equal(calcularVacacionesAdicionalesPorAnios(20), 2);
  assert.equal(calcularVacacionesAdicionalesPorAnios(24), 2);
  assert.equal(calcularVacacionesAdicionalesPorAnios(25), 3);
  assert.equal(calcularVacacionesAdicionalesPorAnios(29), 3);
  assert.equal(calcularVacacionesAdicionalesPorAnios(30), 4);
  assert.equal(calcularVacacionesAdicionalesPorAnios(39), 4);
});

// 12. Días adicionales suman +7,50 h como equivalentes a trabajados (NO restan de horas objetivo)
test('Días adicionales de LD y Vacaciones suman +7,50 h a reconocidas y no reducen objetivo', () => {
  const input = {
    ...createDefaultInput(2026),
    turnosManana: 200, // 1400 h
    trienios: 8,
    aniosTrabajados: 24,
    ldAdicionales: { corresponden: 3, disfrutados: 1, previstos: 2 }, // 3 -> +22.5 h
    vacAdicionales: { corresponden: 2, disfrutados: 0, previstos: 2 }, // 2 -> +15.0 h
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.horasObjetivoAjustadas, 1642.5); // No se resta del objetivo
  assert.equal(r.horasLdAdicionales, 22.5);
  assert.equal(r.horasVacAdicionales, 15);
  assert.equal(r.horasAdicionalesReconocidas, 37.5);
  assert.equal(r.horasReconocidasTotales, 1437.5); // 1400 + 37.5
  assert.equal(r.totalDiasAdicionalesIncluidos, 5);
  assert.equal(r.diasDisponiblesTyL, 310); // 315 - 5
});

// 13. Reducción de jornada todo el año (40%): objetivo y V/LV/LD proporcionales, DF intacto
test('Reducción de jornada del 40% todo el año: objetivo 985,5 h, V+LV=18, LD=3,6 y DF=14', () => {
  const base = createDefaultInput(2026, 'L-D');
  const input = {
    ...base,
    reduccionJornada: {
      ...base.reduccionJornada,
      activa: true,
      porcentajeReduccion: 40,
      todoElAnio: true,
      modalidad: 'acumulada_dias' as const,
      aplicarProporcionDias: true,
    },
    turnosManana: 100, // 700 h
    turnosNoche: 30, // 300 h, reducción 30 * 2.69 = 80.70 h
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.horasObjetivoTrasReduccionJornada, 985.5); // 1642.5 * 0.6
  assert.equal(r.horasObjetivoAjustadas, 904.8); // 985.5 - 80.70
  assert.equal(r.vacacionesV.disponibles, 13.2);
  assert.equal(r.vacacionesLV.disponibles, 4.8);
  assert.equal(r.totalVacacionesDisponibles, 18);
  assert.equal(r.libreDisposicionLD.disponibles, 3.6);
  assert.equal(r.festivosF.disponibles, 14); // Se mantiene
  assert.equal(r.horasFisicasTurnos, 1000); // Acumulada en días: M=7h, N=10h
});

// 14. Reducción de jornada modalidad proporcional por turno (M/T reducidos, N enteras)
test('Reducción de jornada proporcional en turnos: M/T al 60% (4,2 h) y noches enteras (10 h)', () => {
  const base = createDefaultInput(2026, 'L-D');
  const input = {
    ...base,
    reduccionJornada: {
      ...base.reduccionJornada,
      activa: true,
      porcentajeReduccion: 40,
      todoElAnio: true,
      modalidad: 'proporcional_turnos' as const,
      porcentajeTurnosMT: 60,
      aplicarProporcionDias: true,
    },
    turnosManana: 100, // 100 * 4.2 = 420 h
    turnosTarde: 50, // 50 * 4.2 = 210 h
    turnosNoche: 20, // 20 * 10 = 200 h (noches enteras)
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.horasPorManana, 4.2);
  assert.equal(r.horasPorTarde, 4.2);
  assert.equal(r.horasPorNoche, 10);
  assert.equal(r.horasManana, 420);
  assert.equal(r.horasTarde, 210);
  assert.equal(r.horasNoche, 200);
  assert.equal(r.horasFisicasTurnos, 830);
});

// 15. Reducción de jornada por período concreto del año y baja en L-V
test('Reducción de jornada por período concreto + baja médica en L-V escala solo los días dentro del período', () => {
  const base = createDefaultInput(2026, 'L-V');
  // Reducción 50% del 1 al 10 de marzo de 2026 (10 días naturales de 365)
  // Baja del lunes 2 al viernes 13 de marzo (10 días laborables: 5 en reducción 2-6 mar, 5 fuera 9-13 mar)
  const input = {
    ...base,
    reduccionJornada: {
      ...base.reduccionJornada,
      activa: true,
      porcentajeReduccion: 50,
      todoElAnio: false,
      fechaInicio: '2026-03-01',
      fechaFin: '2026-03-10',
      modalidad: 'proporcional_turnos' as const,
      porcentajeTurnosMT: 50,
      aplicarProporcionDias: true,
    },
    bajas: [
      { id: 'b1', fechaInicio: '2026-03-02', fechaFin: '2026-03-13', diasLPrimeraSemana: 0 },
    ],
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.reduccionJornada.diasConReduccionEnAnio, 10);
  // 5 laborables en reducción (2..6 mar) * 3.75 h = 18.75 h; 5 fuera (9..13 mar) * 7.5 h = 37.5 h -> 56.25 h
  // Nota: 9 y 10 de marzo están también dentro del período 1..10 mar! -> 2..6 (5) + 9..10 (2) = 7 días en reducción, 3 días fuera (11..13 mar)!
  // 7 * 3.75 + 3 * 7.50 = 26.25 + 22.50 = 48.75 h!
  assert.equal(r.bajasDetalle[0].horasReconocidas, 48.75);
});

// 16. Permisos (en días y en horas) y huelga
test('Permisos suman horas reconocidas (7,5 h/día o por horas) sin restar objetivo; huelga resta 7,5 h/día', () => {
  const input = {
    ...createDefaultInput(2026),
    turnosManana: 100, // 700 h
    permisos: [
      { id: 'p1', descripcion: 'Formación', unidad: 'dias' as const, cantidad: 2 }, // +15 h y 2 d
      { id: 'p2', descripcion: 'Consulta médica', unidad: 'horas' as const, cantidad: 3.5 }, // +3,5 h y 0 d
    ],
    diasHuelga: 2, // −15 h objetivo y 2 d
    otrasReduccionesHoras: 10, // −10 h objetivo
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.totalDiasPermisos, 2);
  assert.equal(r.totalHorasPermisosDirectas, 3.5);
  assert.equal(r.horasReconocidasPermisos, 18.5);
  assert.equal(r.reduccionHuelga, 15);
  assert.equal(r.totalReduccionesHoras, 25); // Solo huelga (15) + otras (10), NO permisos
  assert.equal(r.horasObjetivoAjustadas, 1617.5); // 1642.5 - 25
  assert.equal(r.horasReconocidasTotales, 718.5); // 700 + 18.5
  assert.equal(r.diasDisponiblesTyL, 311); // 315 - 2 (permisos días) - 2 (huelga)
});

// 17. Modificaciones manuales
test('Modificaciones manuales sobreescriben valores calculados manteniendo referencia automática', () => {
  const input = {
    ...createDefaultInput(2026, 'L-D'),
    turnosManana: 200,
    manualOverrides: {
      horasObjetivoAjustadasManual: 1500,
      horasReconocidasBajasManual: 100,
      diasLResultantesManual: 90,
    },
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.esObjetivoManual, true);
  assert.equal(r.horasObjetivoAjustadasCalculadas, 1642.5);
  assert.equal(r.horasObjetivoAjustadas, 1500);
  assert.equal(r.esBajasManual, true);
  assert.equal(r.horasReconocidasBajas, 100);
  assert.equal(r.horasReconocidasTotales, 1500);
  assert.equal(r.saldoEstado, 'completada');
  assert.equal(r.esDiasLManual, true);
  assert.equal(r.diasLResultantes, 90);
});

// 18. Formato de horas decimales vs horas y minutos
test('Formato decimal y horas y minutos (7,5 h = 7 h 30 min)', () => {
  assert.equal(formatHoursAndMinutes(7.5), '7 h 30 min');
  assert.equal(formatHoursAndMinutes(1642.5), '1.642 h 30 min');
  assert.equal(formatDecimalHours(114.78), '114,78 h');
});

// 19. Exceso de horas del año anterior reduce el objetivo anual
test('Horas del año anterior restan directamente de las horas objetivo', () => {
  const input = {
    ...createDefaultInput(2026),
    horasAnioAnterior: 12.5,
    turnosManana: 230, // 1610 h
  };
  const r = calculateJornadaAnual(input, '2026-11-18');
  assert.equal(r.horasAnioAnterior, 12.5);
  assert.equal(r.horasObjetivoAjustadas, 1630); // 1642.5 - 12.5
  assert.equal(r.saldoHoras, 20); // 1630 - 1610
});

console.log('\nTodas las comprobaciones de la Calculadora de jornada anual han pasado correctamente.');
