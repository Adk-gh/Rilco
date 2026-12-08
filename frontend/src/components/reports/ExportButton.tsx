import { IonButton, IonIcon } from '@ionic/react';
import { downloadOutline } from 'ionicons/icons';

interface ExportButtonProps {
  onExport: (format: 'pdf' | 'csv' | 'xlsx') => void;
  loading?: boolean;
}

const ExportButton = ({ onExport, loading = false }: ExportButtonProps) => {
  return (
    <div className="flex gap-2">
      <IonButton size="small" fill="outline" onClick={() => onExport('csv')} disabled={loading}>
        <IonIcon icon={downloadOutline} slot="start" />
        CSV
      </IonButton>
      <IonButton size="small" fill="outline" onClick={() => onExport('pdf')} disabled={loading}>
        <IonIcon icon={downloadOutline} slot="start" />
        PDF
      </IonButton>
      <IonButton size="small" fill="outline" onClick={() => onExport('xlsx')} disabled={loading}>
        <IonIcon icon={downloadOutline} slot="start" />
        Excel
      </IonButton>
    </div>
  );
};

export default ExportButton;
