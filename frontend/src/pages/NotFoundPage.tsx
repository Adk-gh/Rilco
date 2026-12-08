import { IonPage, IonContent, IonText, IonButton } from '@ionic/react';
import { useHistory } from 'react-router-dom';

const NotFoundPage = () => {
  const history = useHistory();

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <IonText className="text-6xl font-bold text-gray-300 mb-4">404</IonText>
          <IonText className="text-xl font-semibold text-gray-700 mb-2">Page Not Found</IonText>
          <IonText className="text-gray-500 mb-8 text-center max-w-md">
            The page you're looking for doesn't exist or has been moved.
          </IonText>
          <IonButton onClick={() => history.push('/')}>Go Home</IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default NotFoundPage;
