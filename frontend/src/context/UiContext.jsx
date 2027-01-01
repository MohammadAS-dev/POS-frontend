import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from '../components/Modal';
import Icon from '../components/Icon';

// Toast messages and a promise-based confirm dialog, shared by the whole app.
const UiContext = createContext(null);

const toastStyles = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  info: 'border-slate-200 bg-white text-slate-800',
};

export function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolver.current = resolve;
    setDialog(options);
  }), []);

  const close = (answer) => {
    resolver.current?.(answer);
    resolver.current = null;
    setDialog(null);
  };

  return (
    <UiContext.Provider value={{ toast, confirm }}>
      {children}

      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 print:hidden sm:left-auto">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto w-full max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${toastStyles[t.type]}`}
          >
            {t.message}
          </div>
        ))}
      </div>

      <Modal open={Boolean(dialog)} onClose={() => close(false)} title={dialog?.title} size="sm">
        <div className="flex gap-3">
          {dialog?.danger && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Icon name="alert" />
            </span>
          )}
          <p className="text-sm text-slate-600">{dialog?.message}</p>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={() => close(false)}>Cancel</button>
          <button
            type="button"
            className={dialog?.danger ? 'btn-danger' : 'btn-primary'}
            onClick={() => close(true)}
          >
            {dialog?.confirmText || 'Confirm'}
          </button>
        </div>
      </Modal>
    </UiContext.Provider>
  );
}

export const useUi = () => useContext(UiContext);
