import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm Action',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}: ConfirmModalProps) {
  const iconMap = {
    danger: <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0" />,
    warning: <AlertCircle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0" />,
    info: <Info className="h-6 w-6 text-sky-600 dark:text-sky-400 shrink-0" />,
  };

  const badgeBg = {
    danger: 'bg-rose-500/10 border-rose-500/20',
    warning: 'bg-amber-500/10 border-amber-500/20',
    info: 'bg-sky-500/10 border-sky-500/20',
  };

  const confirmBtnVariant = {
    danger: 'destructive' as const,
    warning: 'default' as const,
    info: 'default' as const,
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-4 pt-1">
        <div className={`flex items-start gap-3 rounded-xl border p-4 ${badgeBg[variant]}`}>
          {iconMap[variant]}
          <p className="text-xs text-foreground leading-relaxed">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button
            variant={confirmBtnVariant[variant]}
            size="sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            disabled={isLoading}
          >
            {isLoading ? 'Processing...' : confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
