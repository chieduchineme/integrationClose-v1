import type { ToastContent } from '../hooks/useOverloadToast';

export function Toast({ toast }: { toast: ToastContent | null }) {
  return (
    <div className={`toast${toast ? ' show' : ''}`} id="ana-toast">
      <div className="toast-title" id="toast-title">{toast?.title}</div>
      <div className="toast-body" id="toast-body">{toast?.body}</div>
    </div>
  );
}
