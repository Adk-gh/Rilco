import { IonPage, IonContent } from '@ionic/react';
import { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout = ({ children }: AuthLayoutProps) => {
  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-primary-600">RILCO SYS</h1>
              <p className="text-gray-500 mt-2">Employee Management System</p>
            </div>
            {children}
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AuthLayout;
