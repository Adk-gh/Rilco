import { useState } from 'react';
import { IonPage, IonContent, IonText, IonItem, IonLabel, IonInput, IonButton, IonRouterLink } from '@ionic/react';
import { useAuth } from '../../contexts/AuthContext';
import { useHistory } from 'react-router-dom';
import { registerFormSchema, fieldErrors } from '../../utils/employee.schema';

const RegisterPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrs, setFieldErrs] = useState({});
  const [success, setSuccess] = useState('');

  const { register } = useAuth();
  const history = useHistory();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrs({});

    const parsed = registerFormSchema.safeParse({
      email,
      password,
      confirmPassword,
      full_name: fullName,
    });
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setFieldErrs(errs);
      setError(Object.values(errs)[0]);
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

  const clearFieldError = (name) => {
    setFieldErrs((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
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
              <IonItem className="mb-1">
                <IonLabel position="stacked">Full Name</IonLabel>
                <IonInput
                  type="text"
                  value={fullName}
                  onIonChange={(e) => { setFullName(e.detail.value); clearFieldError('full_name'); }}
                  placeholder="Juan Dela Cruz"
                  required
                />
              </IonItem>
              {fieldErrs.full_name && (
                <p className="mb-3 text-[11px] font-medium text-red-600">{fieldErrs.full_name}</p>
              )}

              <IonItem className="mb-1">
                <IonLabel position="stacked">Email</IonLabel>
                <IonInput
                  type="email"
                  value={email}
                  onIonChange={(e) => { setEmail(e.detail.value); clearFieldError('email'); }}
                  placeholder="your@email.com"
                  required
                />
              </IonItem>
              {fieldErrs.email && (
                <p className="mb-3 text-[11px] font-medium text-red-600">{fieldErrs.email}</p>
              )}

              <IonItem className="mb-1">
                <IonLabel position="stacked">Password</IonLabel>
                <IonInput
                  type="password"
                  value={password}
                  onIonChange={(e) => { setPassword(e.detail.value); clearFieldError('password'); }}
                  placeholder="Min. 8 chars with upper, lower and number"
                  required
                />
              </IonItem>
              {fieldErrs.password && (
                <p className="mb-3 text-[11px] font-medium text-red-600">{fieldErrs.password}</p>
              )}

              <IonItem className="mb-4">
                <IonLabel position="stacked">Confirm Password</IonLabel>
                <IonInput
                  type="password"
                  value={confirmPassword}
                  onIonChange={(e) => { setConfirmPassword(e.detail.value); clearFieldError('confirmPassword'); }}
                  placeholder="Confirm your password"
                  required
                />
              </IonItem>
              {fieldErrs.confirmPassword && (
                <p className="mb-3 text-[11px] font-medium text-red-600">{fieldErrs.confirmPassword}</p>
              )}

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