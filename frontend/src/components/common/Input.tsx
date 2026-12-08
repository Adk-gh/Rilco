import { IonItem, IonLabel, IonInput } from '@ionic/react';

interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
}

const Input = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required = false,
  disabled = false,
  error,
  className = '',
}: InputProps) => {
  return (
    <div className={className}>
      <IonItem className={error ? 'border-red-500' : ''}>
        <IonLabel position="stacked">{label}{required && ' *'}</IonLabel>
        <IonInput
          type={type}
          value={value}
          onIonChange={(e) => onChange(e.detail.value || '')}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
        />
      </IonItem>
      {error && <p className="text-red-500 text-sm mt-1 ml-4">{error}</p>}
    </div>
  );
};

export default Input;
