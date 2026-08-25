import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "info" | "gold" | "coral";
  size?: "sm" | "md";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  size = "sm",
  className = "",
}) => {
  const base = "inline-flex items-center font-mono font-medium rounded-full border transition-colors";

  const variants = {
    default: "bg-bg-elevated text-text-secondary border-border-subtle",
    success: "bg-state-success/15 text-state-success border-state-success/30",
    warning: "bg-accent-gold/15 text-accent-gold border-accent-gold/30",
    error: "bg-state-error/15 text-state-error border-state-error/30",
    info: "bg-accent-cyan/15 text-accent-cyan border-accent-cyan/30",
    gold: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    coral: "bg-accent-coral/15 text-accent-coral border-accent-coral/30",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-[11px]",
    md: "px-2.5 py-1 text-xs",
  };

  return (
    <span className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
};
