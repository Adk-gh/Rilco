import { IonButton, IonIcon, IonPopover, IonList, IonItem, IonLabel } from '@ionic/react';
import { personCircleOutline, logOutOutline, settingsOutline } from 'ionicons/icons';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useHistory } from 'react-router-dom';

const UserMenu = () => {
  const { user, logout } = useAuth();
  const history = useHistory();
  const [showPopover, setShowPopover] = useState(false);

  const handleLogout = async () => {
    setShowPopover(false);
    await logout();
    history.push('/login');
  };

  return (
    <>
      <IonButton id="user-menu-trigger" onClick={() => setShowPopover(true)}>
        <IonIcon icon={personCircleOutline} />
      </IonButton>
      <IonPopover
        isOpen={showPopover}
        onDidDismiss={() => setShowPopover(false)}
        trigger="user-menu-trigger"
      >
        <div className="p-3 border-b border-gray-100">
          <p className="font-medium text-sm">{user?.user_metadata?.full_name || 'User'}</p>
          <p className="text-xs text-gray-500">{user?.email}</p>
        </div>
        <IonList lines="none">
          <IonItem button onClick={() => { setShowPopover(false); history.push('/profile'); }}>
            <IonIcon icon={settingsOutline} slot="start" />
            <IonLabel>Settings</IonLabel>
          </IonItem>
          <IonItem button onClick={handleLogout}>
            <IonIcon icon={logOutOutline} slot="start" color="danger" />
            <IonLabel color="danger">Logout</IonLabel>
          </IonItem>
        </IonList>
      </IonPopover>
    </>
  );
};

export default UserMenu;
