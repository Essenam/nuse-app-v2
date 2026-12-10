import { beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
import { submitFinal } from './learningApi';
beforeEach(() => rpc.mockReset());
describe('final assessment authority', () => {
  it('sends answers to the database grader and returns its certificate decision unchanged', async () => {
    const decision = { passed: false, score: 2, total: 9, certificate: null };
    rpc.mockResolvedValue({ data: decision, error: null });
    expect(await submitFinal('program', { question: 1 })).toEqual(decision);
    expect(rpc).toHaveBeenCalledWith('submit_final_assessment', { _program_id: 'program', _answers: { question: 1 } });
  });
  it('does not issue a certificate when the grader fails', async () => {
    const error = { message: 'Assessment failed' }; rpc.mockResolvedValue({ data: null, error });
    await expect(submitFinal('program', {})).rejects.toEqual(error);
  });
});