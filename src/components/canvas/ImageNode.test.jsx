/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReactFlowProvider } from 'reactflow';

vi.mock('../../utils/electronBridge', () => ({
  requireIpcRenderer: () => ({ invoke: vi.fn(), on: vi.fn(), removeListener: vi.fn() }),
  resolveVaultUrl: (url) => url || '',
}));

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

import ImageNode from './ImageNode';

describe('ImageNode drag and resize behavior', () => {
  it('renders loaded image without nodrag/HTML5-drag blocking canvas move or resize', () => {
    const { container } = render(
      <ReactFlowProvider>
        <ImageNode
          id="img-1"
          selected={true}
          data={{
            src: 'https://example.com/pose.png',
            label: 'Standing Pose',
            width: 300,
            height: 220,
            updateNodeData: vi.fn(),
          }}
        />
      </ReactFlowProvider>
    );

    const img = screen.getByAltText('Standing Pose');
    expect(img.className).not.toContain('nodrag');
    expect(img.getAttribute('draggable')).toBe('false');

    const labelText = screen.getByText('Standing Pose');
    expect(labelText.parentElement?.className).not.toContain('nodrag');

    const resizeControls = container.querySelectorAll('.react-flow__resize-control');
    expect(resizeControls.length).toBeGreaterThan(0);
  });
});
