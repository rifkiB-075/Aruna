import { describe, it, expect, vi } from 'vitest';

// Mock createClient - returns client that has from() 
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({ data: [], error: null }))
        }))
      }))
    }))
  }))
}));

describe('Knowledge Module Exports', () => {
  it('exports listForReview', async () => {
    const mod = await import('@/modules/knowledge');
    expect(mod.listForReview).toBeDefined();
  });

  it('exports approveSource', async () => {
    const mod = await import('@/modules/knowledge');
    expect(mod.approveSource).toBeDefined();
  });

  it('exports rejectSource', async () => {
    const mod = await import('@/modules/knowledge');
    expect(mod.rejectSource).toBeDefined();
  });
});

// Test the module is importable
describe('Module loads', () => {
  it('can import knowledge module', async () => {
    const mod = await import('@/modules/knowledge');
    expect(mod).toBeDefined();
    expect(mod.ingestDocument).toBeDefined();
    expect(mod.retrieveChunks).toBeDefined();
  });
});