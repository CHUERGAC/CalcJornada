# Calculadora de jornada anual — Hospital 365 días

Aplicación web (React + TypeScript + Vite) para calcular el saldo anual de horas de jornada, días libres resultantes (`L`), reducción nocturna, prolongaciones de jornada, reducción de jornada y cómputo de bajas médicas diferenciando entre régimen de **Lunes a Domingo (`L-D`)** y **Lunes a Viernes (`L-V`)**.

---

## 1. Estructura de archivos

```text
/
├── index.html                        # Punto de entrada HTML y fuentes
├── package.json                      # Dependencias y scripts npm
├── README.md                         # Esta guía técnica de arquitectura
└── src/
    ├── main.tsx                      # Montaje de React en #root
    ├── index.css                     # Estilos base Tailwind v4 y reglas @media print
    ├── App.tsx                       # Estado raíz, pestañas, localStorage y layout
    ├── domain/
    │   ├── constants.ts              # [CONSTANTES] Constantes codificadas [C01]-[C21]
    │   ├── calculosJornada.ts        # [FÓRMULAS] Motor puro con índice de cálculos y overrides
    │   ├── jornadaCalculator.ts      # [ORQUESTADOR] Tipos, fechas, validaciones y calculateJornadaAnual()
    │   └── jornadaCalculator.test.ts # Batería de pruebas unitarias del motor de cálculo
    └── components/
        ├── BlockJornadaTurnos.tsx    # Bloque 1: L-D/L-V, jornada reducida, año, turnos, prolongaciones y noches
        ├── TabReduccionJornada.tsx   # Pestaña específica para configurar la reducción de jornada
        ├── BlockVacacionesLD.tsx     # Bloque 2: V, LV, DF/F, LD, años trabajados, trienios y adicionales
        ├── BlockBajasPermisos.tsx    # Bloque 3: Bajas (L-D/L-V + reducción), permisos y huelga
        ├── BlockResultado.tsx        # Bloque 4: Saldo, días L, modificaciones manuales y desglose
        ├── ConfirmResetModal.tsx     # Diálogo de confirmación para reiniciar datos
        └── NumericInput.tsx          # Input numérico controlado con soporte decimal/negativo
```

---

## 2. Constantes del programa (`src/domain/constants.ts`)

Todas las constantes numéricas y de configuración están centralizadas en `src/domain/constants.ts` con códigos `[C01]` a `[C21]`.

| Código | Constante | Valor por defecto | Uso |
|---|---|---|---|
| `C01` | `DEFAULT_ANNUAL_HOURS` | `1642.5` | Objetivo anual estándar |
| `C02` | `DAYS_IN_COMMON_YEAR` / `DAYS_IN_LEAP_YEAR` | `365` / `366` | Duración del año natural |
| `C03` | `SHIFT_HOURS` | `{ manana: 7, tarde: 7, noche: 10 }` | Horas por turno a jornada completa |
| `C04` | `WEEKLY_STANDARD_HOURS` | `37.5` | Jornada semanal de referencia |
| `C05` | `LV_PROLONGACION_HOURS` | `{ ninguna: 0, semanal_2_5: 2.5, quincenal_5: 5 }` | Prolongaciones en L-V |
| `C06` | `NIGHT_REDUCTION_*` | `42` / `2.69` / `0.6` | Tramos de reducción nocturna |
| `C07` | `ADDITIONAL_DAY_HOURS_RECOGNIZED` | `7.5` | Horas reconocidas (+7,5 h) por cada LD o Vac. adicional |
| `C08` | `PERMISSION_DAY_HOURS_RECOGNIZED` | `7.5` | Horas reconocidas (+7,5 h/día) o directas por permiso |
| `C09` | `STRIKE_DAY_HOURS_REDUCTION` | `7.5` | Descuento de objetivo por huelga |
| `C10–C13` | `SICK_LEAVE_*` (`L-D`) | `7` d / `8.º` d / `7.5` h / `5.21` h | Reglas de baja en L-D |
| `C14` | `SICK_LEAVE_LV_DAILY_HOURS` | `7.5` | Reglas de baja laborable en L-V |
| `C15` | `DEFAULT_ORDINARY_DAYS` | `V:22, LV:8, F:14, LD:6` | Días ordinarios base |
| `C16` | `STATUTORY_TRIENIOS_LD_RULES` | `<6:0, 6-7:2, 8-15:t-5` | LD adicionales por trienios |
| `C17` | `STATUTORY_YEARS_VAC_RULES` | `15:1, 20:2, 25:3, 30+:4` | Vacaciones adicionales por años trabajados |
| `C18–C21` | `YEARS_PER_TRIENIO`, límites `%`, tolerancia, `STORAGE_KEY` | `3`, `0–99`, `0.005` | Reglas auxiliares y almacenamiento |

---

## 3. Reglas clave de cálculo (`src/domain/calculosJornada.ts`)

1. **Reducción de jornada (`TabReduccionJornada` + Bloque 1):**
   - Puede activarse para **todo el año** (por defecto) o para un **período concreto** (`fechaInicio`–`fechaFin`).
   - El objetivo anual (`1642,5 h`) y las bolsas de `V`, `LV` y `LD` se calculan proporcionalmente según el factor efectivo trabajado en el año; los festivos (`DF/F`) se mantienen íntegros.
   - Modalidad **acumulada en días** (turnos `7h / 7h / 10h`) o **proporcional por turno** (`M` y `T` duran `7h × % trabajado`, y las `N` se hacen enteras de `10h`).
   - En bajas médicas y prolongaciones `L-V`, se respeta el régimen (`L-D` vs `L-V`) y el porcentaje trabajado durante el período reducido.
2. **Días adicionales por antigüedad (`LD` y `Vacaciones`) y permisos:**
   - **No restan** horas objetivo: computan como días/horas equivalentes a trabajados sumando a las horas reconocidas (`+7,50 h/día` en adicionales y en permisos por día completo, o las horas concretas en permisos por horas).
   - `LD adicionales` se calcula por **trienios** (desde 6 trienios: 2, 2, 3, 4, 5, 6, 7, 8... hasta 15).
   - `Vacaciones adicionales` se calcula por **años trabajados** (15–19: 1, 20–24: 2, 25–29: 3, 30+: 4).
3. **Diferencia `L-D` vs `L-V` en bajas médicas:**
   - **`L-D`:** 1.ª semana (días 1–7) descuenta los `L` declarados en planilla y computa el resto a `7,50 h/día`; desde el 8.º día computa a `5,21 h/día` (escalado por reducción si aplica).
   - **`L-V`:** sábados y domingos son siempre `L` (`0 h`); cada día laborable (`L–V`) computa a `7,50 h/día` (escalado por reducción si aplica).

---

## 4. Comandos útiles

- **Desarrollo (puerto 3000):** `npm run dev`
- **Compilación de producción:** `npm run build`
- **Verificación de tipos TypeScript:** `npm run lint`
- **Tests del motor de cálculo:** `npm test`

---

## 5. Despliegue en GitHub Pages

El repositorio incluye el workflow `.github/workflows/deploy.yml` para compilar y publicar automáticamente la carpeta `dist/` en GitHub Pages al hacer push a `main`:

1. En **Settings → Pages** del repositorio en GitHub, selecciona **Source: GitHub Actions**.
2. Para usar un **dominio personalizado**, configúralo en **Settings → Pages → Custom domain** (o añade un archivo `public/CNAME` con tu dominio) y apunta los registros DNS (`CNAME` o `A`) a GitHub Pages.

