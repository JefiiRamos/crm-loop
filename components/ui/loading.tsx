import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingProps {
  text?: string;
  size?: "sm" | "md" | "lg";
  variant?: "blue" | "purple" | "white";
  className?: string;
}

export function Loading({ 
  text, 
  size = "md", 
  variant = "blue",
  className 
}: LoadingProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  const colorClasses = {
    blue: "border-blue-600",
    purple: "border-purple-600",
    white: "border-white",
  };

  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      <div
        className={cn(
          "animate-spin rounded-full border-b-2",
          sizeClasses[size],
          colorClasses[variant]
        )}
      />
      {text && (
        <p className={cn(
          "mt-2 text-sm",
          variant === "white" ? "text-white" : "text-gray-600"
        )}>
          {text}
        </p>
      )}
    </div>
  );
}

interface LoadingButtonProps {
  size?: "sm" | "md" | "lg";
  variant?: "blue" | "purple" | "white";
  className?: string;
}

export function LoadingButton({ 
  size = "sm", 
  variant = "white",
  className 
}: LoadingButtonProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const colorClasses = {
    blue: "text-blue-600",
    purple: "text-purple-600",
    white: "text-white",
  };

  return (
    <Loader2
      className={cn(
        "animate-spin",
        sizeClasses[size],
        colorClasses[variant],
        className
      )}
    />
  );
}

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  variant?: "blue" | "purple" | "white" | "inline";
  className?: string;
}

export function LoadingSpinner({ 
  size = "sm", 
  variant = "blue",
  className 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const colorClasses = {
    blue: "text-blue-600",
    purple: "text-purple-600",
    white: "text-white",
    inline: "text-gray-600",
  };

  return (
    <Loader2
      className={cn(
        "animate-spin",
        sizeClasses[size],
        colorClasses[variant],
        className
      )}
    />
  );
}

