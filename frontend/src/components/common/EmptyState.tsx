import { IonIcon, IonButton } from '@ionic/react';
import { folderOpenOutline } from 'ionicons/icons';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState = ({
  title,
  description,
  icon = folderOpenOutline,
  actionLabel,
  onAction,
}: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <IonIcon icon={icon} className="text-6xl text-gray-300 mb-4" />
      <h3 className="text-lg font-medium text-gray-600">{title}</h3>
      {description && <p className="text-sm text-gray-400 mt-2 max-w-sm">{description}</p>}
      {actionLabel && onAction && (
        <IonButton className="mt-4" onClick={onAction}>
          {actionLabel}
        </IonButton>
      )}
    </div>
  );
};

export default EmptyState;
