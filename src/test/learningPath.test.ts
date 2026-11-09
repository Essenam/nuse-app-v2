import { describe, it, expect } from 'vitest';
import { isPassing, minCorrectToPass, lessonState, nextLesson, requiredRemaining, chapterComplete, type ProgramTree } from '@/lib/learningApi';

const L = (id: string, key: string, extra: Record<string, unknown> = {}) => ({ id, lesson_key: key, status: 'published', required: true, questions: [], ...extra }) as any;
const tree = {
  program: { id: 'p', pass_percent: 70 },
  chapters: [
    { id: 'c1', lessons: [L('a', '1'), L('b', '2')] },
    { id: 'c2', lessons: [L('c', '3'), L('d', 'x', { status: 'planned' }), L('e', '4', { required: false })] },
  ],
} as unknown as ProgramTree;

describe('final test pass mark', () => {
  it('70% of 9 questions needs 7 right', () => {
    expect(minCorrectToPass(9, 70)).toBe(7);
    expect(isPassing(7, 9, 70)).toBe(true);
    expect(isPassing(6, 9, 70)).toBe(false);
  });
  it('no questions never passes', () => expect(isPassing(0, 0, 70)).toBe(false));
});

describe('lesson states', () => {
  it('no record = À commencer, opened = En cours, quiz done = Terminé', () => {
    expect(lessonState('1', [])).toBe('todo');
    expect(lessonState('1', [{ lesson_id: '1', completed: false }])).toBe('started');
    expect(lessonState('1', [{ lesson_id: '1', completed: true }])).toBe('done');
  });
  it('recommends a started lesson before the next new one', () => {
    expect(nextLesson(tree, [{ lesson_id: '1', completed: true }, { lesson_id: '3', completed: false }])?.id).toBe('c');
    expect(nextLesson(tree, [{ lesson_id: '1', completed: true }])?.id).toBe('b');
  });
  it('planned lessons are never recommended or required', () => {
    const p = ['1', '2', '3', '4'].map(k => ({ lesson_id: k, completed: true }));
    expect(nextLesson(tree, p)).toBeNull();
    expect(requiredRemaining(tree, p)).toHaveLength(0);
  });
  it('optional lessons do not block the final test', () => {
    const p = ['1', '2', '3'].map(k => ({ lesson_id: k, completed: true }));
    expect(requiredRemaining(tree, p)).toHaveLength(0);
  });
  it('chapter milestone needs every published lesson done', () => {
    expect(chapterComplete(tree.chapters[0], [{ lesson_id: '1', completed: true }])).toBe(false);
    expect(chapterComplete(tree.chapters[0], [{ lesson_id: '1', completed: true }, { lesson_id: '2', completed: true }])).toBe(true);
  });
});
