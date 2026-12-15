import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonMenu, IonList, IonItem, IonIcon, IonLabel, IonRouterOutlet } from '@ionic/react';
import { useAuth } from '../contexts/AuthContext';
import { homeOutline, personOutline, settingsOutline, logOutOutline } from 'ionicons/icons';

const MainLayout = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>RILCO BUILDERS</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="p-4">
          {children}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default MainLayout;