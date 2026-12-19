import {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { IonModal, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons } from '@ionic/react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'small' | 'medium' | 'large';
}

export const Card = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <section
    className={`rounded-[24px] border border-zinc-200 bg-white shadow-sm ${className}`}
  >
    {children}
  </section>
);

export const Button = ({
  className = "",
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${className || "bg-zinc-900 text-white hover:bg-zinc-800"}`}
    {...p}
  />
);

export const Input = ({
  className = "",
  helpText,
  error,
  ...p
}: InputHTMLAttributes<HTMLInputElement> & { helpText?: string; error?: string | null }) => (
  <div>
    <input
      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${error ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100" : "border-zinc-200 focus:border-zinc-400 focus:ring-zinc-100"} ${className}`}
      {...p}
    />
    {error ? (
      <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>
    ) : (
      helpText && <p className="mt-1 text-[11px] text-zinc-500">{helpText}</p>
    )}
  </div>
);

export const Select = ({
  className = "",
  children,
  error,
  ...p
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: string | null }) =>
  error ? (
    <div className={className}>
      <select
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none border-rose-400`}
        {...p}
      >
        {children}
      </select>
      <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>
    </div>
  ) : (
    <select
      className={`rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-400 ${className}`}
      {...p}
    >
      {children}
    </select>
  );

export const Badge = ({
  children,
  tone = "zinc",
}: {
  children: ReactNode;
  tone?: "zinc" | "emerald" | "amber" | "rose" | "blue" | "orange";
}) => {
  const c = {
    zinc: "bg-zinc-100 text-zinc-600",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-600",
    blue: "bg-blue-50 text-blue-700",
    orange: "bg-orange-50 text-orange-700",
  }[tone];
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${c}`}
    >
      {children}
    </span>
  );
};

export const Label = ({ children }: { children: ReactNode }) => (
  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
    {children}
  </label>
);

export const PageTitle = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) => (
  <div>
    <h1 className="text-xl font-bold text-zinc-900">{title}</h1>
    <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>
  </div>
);

export const Icon = ({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) => <i className={`fas ${name} ${className}`} />;

export const Textarea = ({
  className = "",
  ...p
}: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea
    className={`rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 ${className}`}
    {...p}
  />
);

export const Modal = ({ isOpen, onClose, title, children, size }: ModalProps) => (
  <IonModal isOpen={isOpen} onDidDismiss={onClose} className={`modal-wrapper ${size ?? 'modal-size-md'}`}>
    <IonHeader>
      <IonToolbar>
        <IonTitle>{title}</IonTitle>
        <IonButtons slot="end">
          <IonButton onClick={onClose}>Close</IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>
    <IonContent className="ion-padding">{children}</IonContent>
  </IonModal>
);