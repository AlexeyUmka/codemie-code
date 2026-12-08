/**
 * Unit tests for applySingleChoiceKey (src/cli/commands/models-switch-prompt.ts):
 * the `codemie models switch` picker's key-handling contract (AC-24/AC-25).
 *
 * Space pre-selects the row under the cursor; Enter confirms the pre-selected row
 * (not merely the row the cursor happens to be on), or - when nothing was
 * pre-selected - shows the "Press Space to select an item, then Enter to confirm."
 * validation error instead of confirming the cursor row implicitly. Deliberately
 * not list-screen.ts's own single-choice mode, which confirms the cursor row on
 * Enter alone (see models-switch-prompt.ts:9-12). Noted but left untested per
 * commit 8112066a; this file closes that gap.
 */

import { describe, it, expect } from 'vitest';
import { applySingleChoiceKey } from '../models-switch-prompt.js';
import { KEY } from '../shared/selection/constants.js';

const models = ['gpt-5-codex', 'gpt-5-mini', 'claude-sonnet-4-5'];

// Mirrors the (unexported) SingleChoiceState shape at models-switch-prompt.ts:150-156.
interface PickerState {
  cursorIndex: number;
  selectedModel?: string;
  buttonsFocused: boolean;
  focusedButton: 'continue' | 'cancel';
  error?: string;
}

function freshState(overrides: Partial<PickerState> = {}): PickerState {
  return {
    cursorIndex: 0,
    buttonsFocused: false,
    focusedButton: 'continue',
    ...overrides,
  };
}

describe('applySingleChoiceKey (model switch picker, AC-24/AC-25)', () => {
  // @case harness-compatible-model-setup_TC_021
  it('Space pre-selects the row under the cursor', () => {
    const state = freshState({ cursorIndex: 1 });

    const outcome = applySingleChoiceKey(state, models, KEY.SPACE);

    expect(state.selectedModel).toBe('gpt-5-mini');
    expect(outcome).toEqual({ type: 'render' });
  });

  // @case harness-compatible-model-setup_TC_021
  it('Space re-targets the pre-selection to wherever the cursor moves next', () => {
    const state = freshState({ cursorIndex: 0 });
    applySingleChoiceKey(state, models, KEY.SPACE);
    expect(state.selectedModel).toBe('gpt-5-codex');

    applySingleChoiceKey(state, models, KEY.ARROW_DOWN);
    applySingleChoiceKey(state, models, KEY.SPACE);

    expect(state.selectedModel).toBe('gpt-5-mini');
  });

  // @case harness-compatible-model-setup_TC_021
  it('Enter confirms the pre-selected row, not merely the row under the cursor', () => {
    const state = freshState({ cursorIndex: 2 });
    applySingleChoiceKey(state, models, KEY.SPACE); // pre-select claude-sonnet-4-5 at the cursor
    applySingleChoiceKey(state, models, KEY.ARROW_UP); // cursor moves away; pre-selection stays
    applySingleChoiceKey(state, models, KEY.ARROW_UP);

    const outcome = applySingleChoiceKey(state, models, KEY.ENTER);

    expect(outcome).toEqual({ type: 'confirm', model: 'claude-sonnet-4-5' });
  });

  // @case harness-compatible-model-setup_TC_021
  it('Enter without a prior Space sets the validation error instead of confirming', () => {
    const state = freshState({ cursorIndex: 1 });

    const outcome = applySingleChoiceKey(state, models, KEY.ENTER);

    expect(outcome).toEqual({ type: 'render' });
    expect(state.error).toBe('Press Space to select an item, then Enter to confirm.');
  });

  // @case harness-compatible-model-setup_TC_021
  it('NEWLINE is accepted the same as Enter for the error path', () => {
    const state = freshState({ cursorIndex: 0 });

    const outcome = applySingleChoiceKey(state, models, KEY.NEWLINE);

    expect(outcome).toEqual({ type: 'render' });
    expect(state.error).toBe('Press Space to select an item, then Enter to confirm.');
  });
});
