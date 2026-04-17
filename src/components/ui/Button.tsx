import React from 'react';
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";
import Icon, { IconName } from './AppIcon';

const buttonVariants = cva(
    "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    {
        variants: {
            variant: {
                default: "bg-surface border border-border text-text-primary hover:bg-background-alt shadow-sm active:scale-[0.98]",
                destructive: "bg-error-500 text-white hover:bg-error-600 shadow-md active:scale-[0.98]",
                outline: "border-2 border-primary-100 text-primary-700 hover:bg-primary-50 hover:border-primary-200 active:scale-[0.98]",
                secondary: "bg-secondary-500 text-white hover:bg-secondary-600 hover:shadow-lg active:scale-[0.98] shadow-md",
                ghost: "hover:bg-primary-50 text-text-secondary hover:text-primary-700",
                link: "text-primary-600 underline-offset-4 hover:underline",
                success: "bg-success-500 text-white hover:bg-success-600 shadow-md",
                warning: "bg-warning-500 text-white hover:bg-warning-600 shadow-md",
                danger: "bg-error-500 text-white hover:bg-error-600 shadow-md",
                primary: "bg-gradient-to-r from-primary-500 to-secondary-500 text-white hover:opacity-90 hover:shadow-xl active:scale-[0.98] shadow-lg",
            },
            size: {
                default: "h-10 px-4 py-2",
                sm: "h-9 rounded-md px-3",
                lg: "h-11 rounded-md px-8",
                icon: "h-10 w-10",
                xs: "h-8 rounded-md px-2 text-xs",
                xl: "h-12 rounded-md px-10 text-base",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    loading?: boolean;
    iconName?: IconName;
    iconPosition?: 'left' | 'right';
    iconSize?: number;
    fullWidth?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
    className,
    variant,
    size,
    asChild = false,
    children,
    loading = false,
    iconName,
    iconPosition = 'left',
    iconSize,
    fullWidth = false,
    disabled = false,
    ...props
}, ref) => {
    const Comp = asChild ? Slot : "button";

    // Съпоставяне на размера на иконата въз основа на размера на бутона
    const iconSizeMap: Record<string, number> = {
        xs: 12,
        sm: 14,
        default: 16,
        lg: 18,
        xl: 20,
        icon: 16,
    };

    const calculatedIconSize = iconSize || iconSizeMap[size as string] || 16;

    // Индикатор за зареждане (Spinner)
    const LoadingSpinner = () => (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
    );

    const renderIcon = () => {
        if (!iconName) return null;
        return (
            <Icon
                name={iconName}
                size={calculatedIconSize}
                className={cn(
                    children && iconPosition === 'left' && "mr-2",
                    children && iconPosition === 'right' && "ml-2"
                )}
            />
        );
    };

    return (
        <Comp
            className={cn(
                buttonVariants({ variant, size, className }),
                fullWidth && "w-full"
            )}
            ref={ref}
            disabled={disabled || loading}
            {...(props as any)}
        >
            {loading && <LoadingSpinner />}
            {iconName && iconPosition === 'left' && renderIcon()}
            {children}
            {iconName && iconPosition === 'right' && renderIcon()}
        </Comp>
    );
});

Button.displayName = "Button";
export default Button;
export { buttonVariants };
