import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  children,
  icon,
  className = "",
  disabled,
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent-cyan/50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg";

  const variants = {
    primary: "bg-accent-teal hover:bg-accent-teal/90 text-text-primary shadow-sm active:scale-95",
    secondary: "bg-bg-elevated hover:bg-bg-surface text-text-primary border border-border-subtle hover:border-border-active/50 active:scale-95",
    outline: "border border-border-subtle hover:border-accent-cyan/80 text-text-secondary hover:text-text-primary bg-transparent active:scale-95",
    danger: "bg-state-error/20 hover:bg-state-error/30 text-state-error border border-state-error/40 active:scale-95",
    ghost: "bg-transparent hover:bg-bg-elevated text-text-secondary hover:text-text-primary",
  };

  const sizes = {
    sm: "px-2.5 py-1 text-xs gap-1.5",
    md: "px-4 py-2 text-sm gap-2",
    lg: "px-6 py-3 text-base gap-2.5",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
};
