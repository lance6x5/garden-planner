import { useEffect } from 'react';
import Icon from './Icon.jsx';

/** Bottom-of-screen confirmation. The live region is always present so screen readers hear each message. */
export default function Toast({ toast, onUndo, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onClose, toast.restore ? 8000 : 4000);
    return () => clearTimeout(t);
  }, [toast?.id]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <p>{toast.text}</p>
          {toast.restore && (
            <button type="button" className="btn small" onClick={onUndo}>
              <Icon name="undo" /> Undo
            </button>
          )}
          <button type="button" className="btn small icon-only" onClick={onClose} aria-label="Dismiss">
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
