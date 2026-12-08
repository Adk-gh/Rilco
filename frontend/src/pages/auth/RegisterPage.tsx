import { useState } from 'react';
import { IonPage, IonContent, IonText, IonItem, IonLabel, IonInput, IonButton, IonRouterLink } from '@ionic/react';
import { useAuth } from '../../contexts/AuthContext';
import { useHistory } from 'react-router-dom';

const RegisterPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { register } = useAuth();
  const history = useHistory();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register({ email, password, full_name: fullName });
      setSuccess('Registration successful! Please check your email to verify.');
      setTimeout(() => {
        history.push('/login');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="flex flex-col items-center justify-center min-h-screen">
          <div className="w-full max-w-md">
            <IonText className="block text-2xl font-bold text-center mb-8 text-gray-800">
              Register for RILCO SYS
            </IonText>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                <IonText>{error}</IonText>
              </div>
            )}

            {success && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                <IonText>{success}</IonText>
              </div>
            )}

            <form onSubmit={handleRegister}>
              <IonItem className="mb-4">
                <IonLabel position="stacked">Full Name</IonLabel>
                <IonInput
                  type="text"
                  value={fullName}
                  onIonChange={(e) => setFullName(e.detail.value)}
                  placeholder="John Doe"
                />
              </IonItem>

              <IonItem className="mb-4">
                <IonLabel position="stacked">Email</IonLabel>
                <IonInput
                  type="email"
                  value={email}
                  onIonChange={(e) => setEmail(e.detail.value)}
                  placeholder="your@email.com"
                  required
                />
              </IonItem>

              <IonItem className="mb-4">
                <IonLabel position="stacked">Password</IonLabel>
                <IonInput
                  type="password"
                  value={password}
                  onIonChange={(e) => setPassword(e.detail.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </IonItem>

              <IonItem className="mb-6">
                <IonLabel position="stacked">Confirm Password</IonLabel>
                <IonInput
                  type="password"
                  value={confirmPassword}
                  onIonChange={(e) => setConfirmPassword(e.detail.value)}
                  placeholder="Confirm your password"
                  required
                />
              </IonItem>

              <IonButton
                type="submit"
                expand="block"
                color="primary"
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Register'}
              </IonButton>
            </form>

            <div className="text-center mt-4">
              <IonText className="text-gray-600">
                Already have an account?{' '}
                <IonRouterLink routerLink="/login" className="text-primary-600 font-medium">
                  Login
                </IonRouterLink>
              </IonText>
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default RegisterPage;