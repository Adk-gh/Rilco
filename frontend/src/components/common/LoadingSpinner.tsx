import { IonSpinner } from '@ionic/react';

interface LoadingSpinnerProps {
  message?: string;
  fullPage?: boolean;
}

const LoadingSpinner = ({ message = 'Loading...', fullPage = false }: LoadingSpinnerProps) => {
  const containerClass = fullPage
    ? 'flex flex-col items-center justify-center min-h-screen'
    : 'flex flex-col items-center justify-center py-12';

  return (
    <div className={containerClass}>
      <IonSpinner name="crescent" color="primary" />
      <p className="text-gray-500 mt-3 text-sm">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
