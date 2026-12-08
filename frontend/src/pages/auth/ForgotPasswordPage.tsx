import { useState } from 'react';
import { IonPage, IonContent, IonText, IonItem, IonLabel, IonInput, IonButton, IonRouterLink } from '@ionic/react';
import authService from '../../services/auth.service';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await authService.resetPassword(email);
      setSuccess('Password reset email sent! Check your inbox.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email.');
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
              Reset Password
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

            <form onSubmit={handleReset}>
              <IonItem className="mb-6">
                <IonLabel position="stacked">Email Address</IonLabel>
                <IonInput
                  type="email"
                  value={email}
                  onIonChange={(e) => setEmail(e.detail.value || '')}
                  placeholder="your@email.com"
                  required
                />
              </IonItem>

              <IonButton type="submit" expand="block" color="primary" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </IonButton>
            </form>

            <div className="text-center mt-4">
              <IonText className="text-gray-600">
                Remember your password?{' '}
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

export default ForgotPasswordPage;
