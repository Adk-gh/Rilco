import { IonModal, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonLabel } from '@ionic/react';
import { ReactNode } from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: 'primary' | 'danger' | 'secondary';
  cancelColor?: 'primary' | 'secondary' | 'default';
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'small' | 'medium' | 'large';
}

/**
 * Confirmation modal with confirm/cancel actions
 * Usage: onConfirm callback handles the action, onCancel closes without acting
 */
const ConfirmationModal = ({ isOpen, onConfirm, onCancel, title, message = 'Are you sure you want to proceed?', confirmText = 'Confirm', cancelText = 'Cancel', confirmColor = 'danger', cancelColor = 'secondary' }: ConfirmationModalProps) => {
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onCancel} className="custom-modal">
      <IonHeader>
        <IonToolbar className="toolbar-custom">
          <IonTitle className="title-custom">{title}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onCancel} color={cancelColor} className="button-custom">
              {cancelText}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding ion-text-center padding-custom">
        <div className="p-6 text-center space-y-4">
          <p className="text-zinc-700 text-base">{message}</p>
          <div className="flex gap-3 justify-center mt-6">
            <IonButton onClick={onCancel} color={cancelColor} className="flex-1">
              {cancelText}
            </IonButton>
            <IonButton onClick={onConfirm} color={confirmColor} className="flex-1">
              {confirmText}
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonModal>
  );
};

/**
 * Standard Ionic Modal with children
 */
const Modal = ({ isOpen, onClose, title, children, size }: ModalProps) => {
  const sizeClass = size === 'small' ? 'modal-size-sm' : size === 'large' ? 'modal-size-lg' : '';
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose} className={`modal-wrapper ${sizeClass}`}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{title}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onClose}>Close</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">{children}</IonContent>
    </IonModal>
  );
};

export { ConfirmationModal, Modal };
export type { ConfirmationModalProps, ModalProps };
