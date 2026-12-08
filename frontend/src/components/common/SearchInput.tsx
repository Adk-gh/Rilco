import { IonSearchbar } from '@ionic/react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const SearchInput = ({ value, onChange, placeholder = 'Search...', className = '' }: SearchInputProps) => {
  return (
    <IonSearchbar
      value={value}
      onIonInput={(e) => onChange(e.detail.value || '')}
      placeholder={placeholder}
      className={className}
      debounce={300}
    />
  );
};

export default SearchInput;
