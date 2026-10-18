/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import CanvasPage from './CanvasPage';

// Mock the stores used by CanvasPage
vi.mock('../../stores', () => ({
  useCharacterStore: vi.fn(() => ({ dbCharacters: [] })),
  usePlaceStore: vi.fn(() => ({ dbPlaces: [] })),
  useVaultStore: vi.fn((selector) => {
    const state = { dbTags: [] };
    return typeof selector === 'function' ? selector(state) : state;
  }),
  useUIStore: vi.fn((selector) => {
    const state = { setSidebarOpen: vi.fn(), setCanvasFocus: vi.fn() };
    return typeof selector === 'function' ? selector(state) : state;
  }),
}));

// Mock the storage adapter functions
import * as storageAdapter from '../../utils/storageAdapter';
vi.mock('../../utils/storageAdapter', () => {
  return {
    getAllItems: vi.fn(),
    listItems: vi.fn(),
    getItem: vi.fn(),
    saveItem: vi.fn(),
    deleteItem: vi.fn(),
  };
});

vi.mock('../../utils/electronBridge', () => ({
  requireIpcRenderer: vi.fn(() => ({
    invoke: vi.fn(),
    on: vi.fn(),
    send: vi.fn(),
    removeListener: vi.fn(),
  })),
}));

// Mock ResizeObserver for React Flow
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('Canvas Lifecycle End-to-End', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    storageAdapter.getAllItems.mockImplementation(async (storeName) => {
      if (storeName === 'canvases') {
        return [
          { id: 'canvas-123', name: 'My Initial Canvas', createdAt: Date.now(), data: { nodes: [], edges: [] } }
        ];
      }
      return [];
    });
    storageAdapter.listItems.mockImplementation(async (storeName) => {
      if (storeName === 'canvases') {
        return [
          { id: 'canvas-123', name: 'My Initial Canvas', createdAt: Date.now(), data: { nodes: [], edges: [] } }
        ];
      }
      return [];
    });
    storageAdapter.saveItem.mockResolvedValue(true);
    storageAdapter.deleteItem.mockResolvedValue(true);
  });

  it('renders CanvasPage list mode, creates a canvas, and deletes it', async () => {
    const mockLoadVault = vi.fn();
    const mockNotifyVaultChange = vi.fn();

    render(
      <CanvasPage
        loadVault={mockLoadVault}
        notifyVaultChange={mockNotifyVaultChange}
        dbTags={[]}
      />
    );

    // Wait for the initial loading to finish and canvases to render
    await waitFor(() => {
      expect(screen.getByText('My Initial Canvas')).toBeTruthy();
    });

    // --- CREATE FLOW ---
    // Open the new canvas modal
    const newCanvasButton = screen.getByRole('button', { name: /New Canvas/i });
    fireEvent.click(newCanvasButton);

    // Find the input and type the new canvas name
    const input = await screen.findByPlaceholderText(/ชื่อ Canvas\.\.\./i);
    fireEvent.change(input, { target: { value: 'My Awesome E2E Canvas' } });

    // Click 'Create Canvas' inside the modal
    const createConfirmBtn = screen.getByText('สร้าง Canvas'); // The modal's submit button
    fireEvent.click(createConfirmBtn);

    // Wait for saveItem to be called
    await waitFor(() => {
      expect(storageAdapter.saveItem).toHaveBeenCalledWith(
        'canvases',
        expect.any(String),
        expect.objectContaining({ name: 'My Awesome E2E Canvas' })
      );
    });

    // Creating a canvas automatically opens it in workspace mode.
    // Workspace mode renders an 'Entity Palette' with Tools panel by default.
    const toolsBtn = await screen.findByTitle('Cards');
    fireEvent.click(toolsBtn);
    await waitFor(() => {
      expect(screen.getByText('Note Card')).toBeTruthy();
    });

    // Let's close the workspace to return to list. The button is actually "Back to list" or has a back arrow title.
    // Let's look for the element by title or just fireEvent on the first 'Close Canvas' title button if it exists,
    // or we can mock out the activeCanvas nullification.
    const closeBtn = screen.getByText('Close');
    fireEvent.click(closeBtn);

    // Wait to return to list
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /New Canvas/i })[0]).toBeTruthy();
    });

    // --- DELETE FLOW ---
    // To delete, we need to open the context menu. In CanvasListMode, it uses onContextMenu.
    // Since we can't easily trigger the native ContextMenu hook on a specific item without mocking,
    // let's simulate context menu open on 'My Initial Canvas'
    const canvasCard = screen.getByText('My Initial Canvas').closest('div[role="button"]') || screen.getByText('My Initial Canvas');
    fireEvent.contextMenu(canvasCard);

    // In the context menu, click 'Delete'
    const deleteOption = await screen.findByText('Delete');
    fireEvent.click(deleteOption);

    // It should open a confirm delete modal
    const confirmBtn = await screen.findByText('Delete');
    
    // In the confirm modal, we usually have to type the name: "My Initial Canvas"
    const confirmInput = screen.getByPlaceholderText(/Type canvas name here/i);
    fireEvent.change(confirmInput, { target: { value: 'My Initial Canvas' } });

    // Click confirm
    fireEvent.click(confirmBtn);

    // Assert that delete was called
    await waitFor(() => {
      expect(storageAdapter.deleteItem).toHaveBeenCalledWith('canvases', 'canvas-123');
      expect(mockNotifyVaultChange).toHaveBeenCalled();
    });
  });
});
