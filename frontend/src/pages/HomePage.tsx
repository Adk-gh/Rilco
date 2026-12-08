import { IonPage, IonContent, IonText, IonButton } from '@ionic/react';
import { useAuth } from '../contexts/AuthContext';

const HomePage = () => {
  const { user, isAuthenticated } = useAuth();

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <IonText className="text-3xl font-bold mb-4 text-gray-800">
            Welcome to RILCO SYS
          </IonText>

          <IonText className="text-gray-600 mb-8 text-center max-w-md">
            Your cross-platform system built with React, Ionic, TailwindCSS, and Supabase
          </IonText>

          {isAuthenticated ? (
            <div className="text-center">
              <IonText className="block text-lg text-gray-700 mb-2">
                Hello, {user?.email}
              </IonText>
              <IonText className="block text-sm text-gray-500">
                You're logged in!
              </IonText>
            </div>
          ) : (
            <div className="flex gap-4">
              <IonButton routerLink="/login" color="primary">
                Login
              </IonButton>
              <IonButton routerLink="/register" fill="outline" color="primary">
                Register
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default HomePage;