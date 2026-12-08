import { IonPage, IonContent, IonText, IonButton } from '@ionic/react';
import { useHistory } from 'react-router-dom';

const UnauthorizedPage = () => {
  const history = useHistory();

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <IonText className="text-6xl font-bold text-red-400 mb-4">403</IonText>
          <IonText className="text-xl font-semibold text-gray-700 mb-2">Access Denied</IonText>
          <IonText className="text-gray-500 mb-8 text-center max-w-md">
            You don't have permission to access this page. Please contact your administrator.
          </IonText>
          <IonButton onClick={() => history.push('/')}>Go Home</IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default UnauthorizedPage;
