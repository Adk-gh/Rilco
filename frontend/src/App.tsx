import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { AuthProvider } from './contexts/AuthContext';
import { SidebarProvider } from './contexts/SidebarContext';
import AppRoutes from './routes/AppRoutes';

// Core CSS
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

// Custom CSS
import './styles/global.css';

const App = () => {
  return (
    <IonApp>
      <AuthProvider>
        <SidebarProvider>
          <IonReactRouter>
            <AppRoutes />
          </IonReactRouter>
        </SidebarProvider>
      </AuthProvider>
    </IonApp>
  );
};

export default App;
