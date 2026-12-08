import { IonButton } from '@ionic/react';
import { ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'solid' | 'outline' | 'clear';
  color?: string;
  size?: 'small' | 'default' | 'large';
  disabled?: boolean;
  loading?: boolean;
  expand?: 'block' | 'full';
  className?: string;
}

const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'solid',
  color = 'primary',
  disabled = false,
  loading = false,
  expand,
  className = '',
}: ButtonProps) => {
  return (
    <IonButton
      type={type}
      fill={variant === 'solid' ? 'solid' : variant === 'outline' ? 'outline' : 'clear'}
      color={color}
      disabled={disabled || loading}
      expand={expand}
      onClick={onClick}
      className={className}
    >
      {loading ? 'Loading...' : children}
    </IonButton>
  );
};

export default Button;
