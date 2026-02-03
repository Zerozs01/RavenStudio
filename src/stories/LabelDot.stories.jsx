/**
 * LabelDot Component Story
 * Color labels for scenes and chapters
 */
import React from 'react';

const LabelDot = ({ color = 'none', size = 'md' }) => {
  if (color === 'none') return null;
  
  const colorClasses = {
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
  };
  
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };
  
  return (
    <div className={`rounded-full ${colorClasses[color] || 'bg-gray-500'} ${sizeClasses[size]}`} />
  );
};

export default {
  title: 'UI/LabelDot',
  component: LabelDot,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    color: {
      control: 'select',
      options: ['none', 'red', 'yellow', 'green', 'blue', 'purple'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
  },
};

export const Red = {
  args: { color: 'red' },
};

export const Yellow = {
  args: { color: 'yellow' },
};

export const Green = {
  args: { color: 'green' },
};

export const Blue = {
  args: { color: 'blue' },
};

export const Purple = {
  args: { color: 'purple' },
};

export const Small = {
  args: { color: 'red', size: 'sm' },
};

export const Large = {
  args: { color: 'blue', size: 'lg' },
};

// Show all colors together
export const AllColors = {
  render: () => (
    <div className="flex gap-3 p-4 bg-[#0d0d0d] rounded-lg items-center">
      <LabelDot color="red" />
      <LabelDot color="yellow" />
      <LabelDot color="green" />
      <LabelDot color="blue" />
      <LabelDot color="purple" />
    </div>
  ),
};
