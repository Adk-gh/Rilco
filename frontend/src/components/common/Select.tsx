import { IonItem, IonLabel, IonSelect, IonSelectOption } from '@ionic/react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

const Select = ({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  required = false,
  disabled = false,
  className = '',
}: SelectProps) => {
  return (
    <div className={className}>
      <IonItem>
        <IonLabel position="stacked">{label}{required && ' *'}</IonLabel>
        <IonSelect
          value={value}
          placeholder={placeholder}
          onIonChange={(e) => onChange(e.detail.value)}
          disabled={disabled}
        >
          {options.map((opt) => (
            <IonSelectOption key={opt.value} value={opt.value}>
              {opt.label}
            </IonSelectOption>
          ))}
        </IonSelect>
      </IonItem>
    </div>
  );
};

export default Select;
