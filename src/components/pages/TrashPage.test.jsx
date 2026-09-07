/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import TrashPage from './TrashPage';
import { useDocumentStore } from '../../stores';

// Mock the electron bridge to mock the native confirm dialog
const hoistedMocks = vi.hoisted(() => ({
  invoke: vi.fn(),
}));

vi.mock('../../utils/electronBridge', () => ({
  requireIpcRenderer: vi.fn(() => ({
    invoke: hoistedMocks.invoke
  }))
}));

// Mock the Zustand store
vi.mock('../../stores', () => ({
  useDocumentStore: vi.fn(),
  useVaultStore: vi.fn((selector) => {
    const state = {
      dbDocuments: [],
      trashGlobalItem: vi.fn(),
      emptyGlobalTrash: vi.fn(),
      destroyGlobalItem: vi.fn(),
    };
    return typeof selector === 'function' ? selector(state) : state;
  }),
}));

describe('TrashPage End-to-End Destroy', () => {
  let mockDeleteVaultItem;
  let mockSaveVaultItem;
  let mockGetFullVaultItem;
  let mockLoadVault;
  let mockDeleteFromMainTrash;
  let mockDeleteAllFromProject;

  beforeEach(() => {
    hoistedMocks.invoke.mockReset();
    mockDeleteVaultItem = vi.fn();
    mockSaveVaultItem = vi.fn();
    mockGetFullVaultItem = vi.fn();
    mockLoadVault = vi.fn();
    mockDeleteFromMainTrash = vi.fn();
    mockDeleteAllFromProject = vi.fn();

    useDocumentStore.mockReturnValue({
      currentDoc: null,
      setCurrentDoc: vi.fn(),
    });
  });

  const renderTrashPage = (props = {}) => {
    return render(
      <TrashPage
        dbDocuments={props.dbDocuments || []}
        dbIdeas={props.dbIdeas || []}
        dbTags={props.dbTags || []}
        loadVault={mockLoadVault}
        saveVaultItem={mockSaveVaultItem}
        deleteVaultItem={mockDeleteVaultItem}
        getFullVaultItem={mockGetFullVaultItem}
        getAllProjectsTrash={() => props.projectTrash || []}
        restoreFromMainTrash={vi.fn()}
        restoreAllFromProject={vi.fn()}
        deleteFromMainTrash={mockDeleteFromMainTrash}
        deleteAllFromProject={mockDeleteAllFromProject}
      />
    );
  };

  it('handles empty trash end-to-end for global items', async () => {
    // 1. Setup global trashed items
    const dbDocuments = [{ id: 'doc1', isTrashed: true }];
    const dbIdeas = [{ id: 'idea1', isTrashed: true }];
    const dbTags = [{ id: 'tag1', isTrashed: true }];

    // The emptyTrash logic for ideas/tags does getFullVaultItem -> delete
    // For documents, it just deletes
    mockGetFullVaultItem.mockImplementation((category, id) => {
      if (category === 'ideas' && id === 'idea1') return { id: 'idea1', isTrashed: true };
      if (category === 'tags' && id === 'tag1') return { id: 'tag1', isTrashed: true };
      return null;
    });

    renderTrashPage({ dbDocuments, dbIdeas, dbTags });

    // Confirm dialog resolves to true
    hoistedMocks.invoke.mockResolvedValue(true);

    // 2. Click "Empty Trash"
    const emptyButton = screen.getByRole('button', { name: /Empty Trash/i });
    fireEvent.click(emptyButton);

    // 3. Verify dialog logic and deletions
    await waitFor(() => {
      // Prompt confirmation
      expect(hoistedMocks.invoke).toHaveBeenCalledWith('dialog:confirm', expect.objectContaining({
        message: 'Permanently delete ALL items in trash? This cannot be undone!',
      }));

      // Document deletion
      expect(mockDeleteVaultItem).toHaveBeenCalledWith('documents', 'doc1');
      
      // Idea deletion
      expect(mockDeleteVaultItem).toHaveBeenCalledWith('ideas', 'idea1');

      // Tag deletion
      expect(mockDeleteVaultItem).toHaveBeenCalledWith('tags', 'tag1');

      // Finally loads the vault to refresh view
      expect(mockLoadVault).toHaveBeenCalled();
    });
  });

  it('handles delete forever on individual project trash items', async () => {
    const projectTrash = [
      {
        projectId: 'proj1',
        projectTitle: 'My Project',
        projectIcon: '📚',
        trashItems: [
          { itemType: 'scene', itemId: 'scene1', name: 'Scene 1', isTrashed: true }
        ]
      }
    ];

    renderTrashPage({ projectTrash });

    // Confirm dialog resolves to true
    hoistedMocks.invoke.mockResolvedValue(true);

    // Click "Delete All" for the specific project
    const deleteProjectBtn = screen.getByRole('button', { name: /Delete All/i });
    fireEvent.click(deleteProjectBtn);

    await waitFor(() => {
      // Prompt confirmation
      expect(hoistedMocks.invoke).toHaveBeenCalledWith('dialog:confirm', expect.objectContaining({
        message: expect.stringContaining('Permanently delete all 1 items from "My Project"?')
      }));

      // Project deletion hook called
      expect(mockDeleteAllFromProject).toHaveBeenCalledWith('proj1');
    });
  });
});
