/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SceneInfoTab from './SceneInfoTab';

describe('SceneInfoTab - Synopsis Markdown & Minimal Scrollbar', () => {
  const mockScene = {
    title: 'Scene 1: Confrontation',
    synopsis: '**EP + Position** คือแรงโน้มถ่วง\n\n**Price** ทำให้ arc ไม่ลอย\n- List Item 1\n- List Item 2\n# High Concept',
    status: 'in_progress',
    label: 'orange',
    rating: 7,
  };

  const mockChapter = {
    title: 'Chapter 1: The Beginning',
    scenes: [mockScene],
  };

  const defaultProps = {
    selectedScene: { chapterIdx: 0, sceneIdx: 0 },
    getSelectedSceneObj: vi.fn(() => mockScene),
    getManuscript: vi.fn(() => [mockChapter]),
    updateSceneMetadata: vi.fn(),
    content: 'Scene body text...',
    docNotes: 'Notes for scene...',
    setDocNotes: vi.fn(),
  };

  it('renders synopsis in Markdown preview mode with formatted elements and minimal-scrollbar', () => {
    const { container } = render(<SceneInfoTab {...defaultProps} />);

    // Check that Synopsis header exists
    expect(screen.getByText('Synopsis')).toBeDefined();
    expect(screen.queryByText('Markdown')).toBeNull();

    // Check preview container has minimal-scrollbar
    const previewContainer = container.querySelector('.minimal-scrollbar');
    expect(previewContainer).toBeTruthy();

    // Bold elements should be rendered inside <strong>
    const strongNodes = container.querySelectorAll('strong');
    expect(strongNodes.length).toBeGreaterThanOrEqual(2);
    expect(strongNodes[0].textContent).toBe('EP + Position');
    expect(strongNodes[1].textContent).toBe('Price');

    // List items should be rendered inside <ul><li>
    const listItems = container.querySelectorAll('li');
    expect(listItems.length).toBe(2);
    expect(listItems[0].textContent).toBe('List Item 1');

    // Heading # should be rendered inside <h1>
    const heading = container.querySelector('h1');
    expect(heading).toBeTruthy();
    expect(heading.textContent).toBe('High Concept');
  });

  it('toggles into Edit mode when clicking Edit button and renders textarea with minimal-scrollbar', () => {
    const { container } = render(<SceneInfoTab {...defaultProps} />);

    const editBtn = screen.getByRole('button', { name: /Edit/i });
    fireEvent.click(editBtn);

    // Textarea should now be visible
    const textarea = screen.getByPlaceholderText(/Supports \*\*bold\*\*/i);
    expect(textarea).toBeTruthy();
    expect(textarea.className).toContain('minimal-scrollbar');
    expect(textarea.value).toBe(mockScene.synopsis);

    // Editing textarea triggers patchScene
    fireEvent.change(textarea, { target: { value: '**New Synopsis**' } });
    expect(defaultProps.updateSceneMetadata).toHaveBeenCalledWith(0, 0, {
      synopsis: '**New Synopsis**',
    });

    // Pressing Escape switches back to Preview mode
    fireEvent.keyDown(textarea, { key: 'Escape' });
    expect(screen.queryByPlaceholderText(/Supports \*\*bold\*\*/i)).toBeNull();
  });

  it('switches to Edit mode when clicking on the preview box', () => {
    const { container } = render(<SceneInfoTab {...defaultProps} />);

    const previewBox = container.querySelector('[title="Click to edit synopsis"]');
    expect(previewBox).toBeTruthy();

    fireEvent.click(previewBox);
    expect(screen.getByPlaceholderText(/Supports \*\*bold\*\*/i)).toBeTruthy();
  });

  it('renders placeholder when synopsis is empty and opens edit mode on click', () => {
    const emptyScene = { ...mockScene, synopsis: '' };
    const props = {
      ...defaultProps,
      getSelectedSceneObj: vi.fn(() => emptyScene),
    };

    render(<SceneInfoTab {...props} />);

    const placeholder = screen.getByText(/Click to write synopsis/i);
    expect(placeholder).toBeTruthy();

    fireEvent.click(placeholder);
    expect(screen.getByPlaceholderText(/Supports \*\*bold\*\*/i)).toBeTruthy();
  });

  it('renders status and vertical label toggle menu in footer on the same line', () => {
    const { container } = render(<SceneInfoTab {...defaultProps} />);

    // Check status select
    const statusSelect = screen.getByRole('combobox');
    expect(statusSelect).toBeTruthy();
    expect(statusSelect.value).toBe('in_progress');

    // Change status
    fireEvent.change(statusSelect, { target: { value: 'done' } });
    expect(defaultProps.updateSceneMetadata).toHaveBeenCalledWith(0, 0, {
      status: 'done',
    });

    // Label toggle button is rendered on the same line
    const labelBtn = container.querySelector('[title^="Label:"]');
    expect(labelBtn).toBeTruthy();

    // Initially vertical menu of colors is closed
    expect(container.querySelectorAll('.rounded-full.shadow-2xl button').length).toBe(0);

    // Click label toggle to open vertical list
    fireEvent.click(labelBtn);
    const colorOptions = container.querySelectorAll('.rounded-full.shadow-2xl button');
    expect(colorOptions.length).toBeGreaterThan(0);

    // Pick a color option
    fireEvent.click(colorOptions[1]);
    expect(defaultProps.updateSceneMetadata).toHaveBeenCalledWith(
      0,
      0,
      expect.objectContaining({ label: expect.anything() })
    );

    // Menu closes after picking
    expect(container.querySelectorAll('.rounded-full.shadow-2xl button').length).toBe(0);
  });
});
