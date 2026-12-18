import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { DEFAULT_ANNUAL_HOURS, DEFAULT_ORDINARY_DAYS } from '../domain/constants';
import { formatDecimalHours } from '../domain/jornadaCalculator';

interface ConfirmResetModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmResetModal: React.FC<ConfirmResetModalProps> = ({
  open,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-reset-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <h2 id="modal-reset-title" className="text-base font-semibold text-slate-900">
              ¿Limpiar todos los datos?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar aviso"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Se restablecerán todos los campos a los valores iniciales (año actual, régimen L–D, {formatDecimalHours(DEFAULT_ANNUAL_HOURS)}, 0 turnos, V={DEFAULT_ORDINARY_DAYS.vacacionesV}, LV={DEFAULT_ORDINARY_DAYS.vacacionesLV}, F={DEFAULT_ORDINARY_DAYS.festivosF}, LD={DEFAULT_ORDINARY_DAYS.libreDisposicionLD} y sin bajas ni permisos registrados). Esta acción no se puede deshacer.
        </p>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 transition-colors cursor-pointer"
          >
            Sí, limpiar datos
          </button>
        </div>
      </div>
    </div>
  );
};
