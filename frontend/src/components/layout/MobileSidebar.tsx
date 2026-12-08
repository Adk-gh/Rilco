import { IonMenu, IonContent, IonList, IonItem, IonIcon, IonLabel, IonMenuToggle } from '@ionic/react';
import { useAuth } from '../../contexts/AuthContext';
import { getNavItemsByRole } from '../../config/navigation';

const MobileSidebar = () => {
  const { user } = useAuth();
  const role = user?.user_metadata?.role || '';
  const navItems = getNavItemsByRole(role);

  return (
    <IonMenu contentId="main-content" side="start">
      <IonContent>
        <div className="p-4 border-b border-gray-100 bg-primary-500">
          <h2 className="text-white font-bold text-lg">RILCO SYS</h2>
          <p className="text-primary-100 text-sm">{user?.email}</p>
        </div>
        <IonList lines="none">
          {navItems.map((item) => (
            <IonMenuToggle key={item.path}>
              <IonItem routerLink={item.path} button>
                <IonIcon icon={item.icon} slot="start" />
                <IonLabel>{item.title}</IonLabel>
              </IonItem>
            </IonMenuToggle>
          ))}
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

export default MobileSidebar;
