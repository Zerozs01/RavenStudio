/**
 * StatusBadge Component Story
 * Shows different status states used throughout the app
 */
import React from 'react';

const StatusBadge = ({ status = 'todo' }) => {
  const statusConfig = {
    todo: { bg: 'bg-gray-800', text: 'text-gray-500', label: 'TODO' },
    in_progress: { bg: 'bg-purple-900/30', text: 'text-purple-400', label: 'IN PROGRESS' },
    first_draft: { bg: 'bg-yellow-900/30', text: 'text-yellow-400', label: 'FIRST DRAFT' },
    revised_draft: { bg: 'bg-blue-900/30', text: 'text-blue-400', label: 'REVISED DRAFT' },
    final_draft: { bg: 'bg-emerald-900/30', text: 'text-emerald-400', label: 'FINAL DRAFT' },
    done: { bg: 'bg-green-900/30', text: 'text-green-400', label: 'DONE' },
  };
  
  const config = statusConfig[status] || statusConfig.todo;
  
  return (
    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
};

export default {
  title: 'UI/StatusBadge',
  component: StatusBadge,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    status: {
      control: 'select',
      options: ['todo', 'in_progress', 'first_draft', 'revised_draft', 'final_draft', 'done'],
    },
  },
};

export const Todo = {
  args: { status: 'todo' },
};

export const InProgress = {
  args: { status: 'in_progress' },
};

export const FirstDraft = {
  args: { status: 'first_draft' },
};

export const RevisedDraft = {
  args: { status: 'revised_draft' },
};

export const FinalDraft = {
  args: { status: 'final_draft' },
};

export const Done = {
  args: { status: 'done' },
};

// Show all statuses together
export const AllStatuses = {
  render: () => (
    <div className="flex flex-wrap gap-2 p-4 bg-[#0d0d0d] rounded-lg">
      <StatusBadge status="todo" />
      <StatusBadge status="in_progress" />
      <StatusBadge status="first_draft" />
      <StatusBadge status="revised_draft" />
      <StatusBadge status="final_draft" />
      <StatusBadge status="done" />
    </div>
  ),
};
