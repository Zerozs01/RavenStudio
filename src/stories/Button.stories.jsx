/**
 * Example Button Component Story
 * Use this as a template for creating new component stories
 */
import React from 'react';

// Simple Button component for demo
const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md',
  disabled = false,
  onClick 
}) => {
  const baseClasses = 'font-bold uppercase tracking-wider rounded transition-all';
  
  const variantClasses = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-400',
    secondary: 'bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:bg-gray-900 disabled:text-gray-600',
    danger: 'bg-red-600 text-white hover:bg-red-500 disabled:bg-red-900 disabled:text-red-400',
    success: 'bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-emerald-900 disabled:text-emerald-400',
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1 text-[9px]',
    md: 'px-4 py-1.5 text-[10px]',
    lg: 'px-6 py-2 text-xs',
  };
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]}`}
    >
      {children}
    </button>
  );
};

export default {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'danger', 'success'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    disabled: {
      control: 'boolean',
    },
  },
};

export const Primary = {
  args: {
    children: 'Save Document',
    variant: 'primary',
  },
};

export const Secondary = {
  args: {
    children: 'Cancel',
    variant: 'secondary',
  },
};

export const Danger = {
  args: {
    children: 'Delete Scene',
    variant: 'danger',
  },
};

export const Success = {
  args: {
    children: 'Saved',
    variant: 'success',
  },
};

export const Small = {
  args: {
    children: 'Small Button',
    size: 'sm',
  },
};

export const Large = {
  args: {
    children: 'Large Button',
    size: 'lg',
  },
};

export const Disabled = {
  args: {
    children: 'Disabled',
    disabled: true,
  },
};
