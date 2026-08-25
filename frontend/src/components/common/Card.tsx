import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = "",
  onClick,
  hoverable = false,
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-bg-surface border border-border-subtle rounded-xl p-4 transition-all duration-200 ${
        hoverable ? "hover:border-border-active/60 hover:bg-bg-elevated/80 cursor-pointer" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
};
