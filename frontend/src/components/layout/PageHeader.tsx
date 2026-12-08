import { IonButton, IonIcon } from '@ionic/react';
import { addOutline } from 'ionicons/icons';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const PageHeader = ({ title, subtitle, actionLabel, onAction }: PageHeaderProps) => {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actionLabel && onAction && (
        <IonButton onClick={onAction}>
          <IonIcon icon={addOutline} slot="start" />
          {actionLabel}
        </IonButton>
      )}
    </div>
  );
};

export default PageHeader;
