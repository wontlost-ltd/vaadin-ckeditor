import { describe, it, expect, vi } from 'vitest';
import { trackEditableGeometry } from './geometry-tracker';

type Rect = { left: number; top: number; width: number; height: number };

function createHarness(initiallyFocused = false) {
    let rect: Rect = { left: 10, top: 20, width: 300, height: 100 };
    let focusListener: (() => void) | undefined;
    let nextFrame: (() => void) | undefined;
    let frameId = 0;
    const editable: { getBoundingClientRect(): Rect } | undefined = { getBoundingClientRect: () => rect };
    const state = { editable: editable as typeof editable | undefined };
    const focusTracker = {
        isFocused: initiallyFocused,
        on: vi.fn((_event: string, callback: () => void) => { focusListener = callback; }),
        off: vi.fn(() => { focusListener = undefined; }),
    };
    const editor = {
        ui: {
            focusTracker,
            update: vi.fn(),
            getEditableElement: () => state.editable,
        },
    };
    const frames = {
        request: vi.fn((callback: () => void) => { nextFrame = callback; return ++frameId; }),
        cancel: vi.fn(() => { nextFrame = undefined; }),
    };
    return {
        editor,
        frames,
        state,
        setRect: (next: Partial<Rect>) => { rect = { ...rect, ...next }; },
        setFocused: (focused: boolean) => { focusTracker.isFocused = focused; focusListener?.(); },
        /** 执行已排队的那一帧；没有排队返回 false */
        tick: (): boolean => {
            const frame = nextFrame;
            nextFrame = undefined;
            frame?.();
            return !!frame;
        },
    };
}

describe('trackEditableGeometry (issue #174)', () => {
    it('does not poll while the editor is not focused', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        expect(h.frames.request).not.toHaveBeenCalled();
    });

    it('updates the editor UI when the editable moves without changing size (dialog dragged)', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        h.tick();
        expect(h.editor.ui.update).not.toHaveBeenCalled();

        h.setRect({ left: 60, top: 5 });
        h.tick();
        expect(h.editor.ui.update).toHaveBeenCalledTimes(1);
    });

    it('updates the editor UI when the editable is resized (dialog resized)', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        h.tick();

        h.setRect({ width: 220 });
        h.tick();
        expect(h.editor.ui.update).toHaveBeenCalledTimes(1);
    });

    it('does not update while the geometry stays the same', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        for (let i = 0; i < 5; i++) {
            h.tick();
        }
        expect(h.editor.ui.update).not.toHaveBeenCalled();
    });

    it('starts immediately when the editor is already focused', () => {
        const h = createHarness(true);
        trackEditableGeometry(h.editor, h.frames);
        h.tick();
        h.setRect({ top: 80 });
        h.tick();
        expect(h.editor.ui.update).toHaveBeenCalledTimes(1);
    });

    it('stops polling on blur and does not report the move made while blurred', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        h.tick();
        h.setFocused(false);
        expect(h.tick()).toBe(false);

        h.setRect({ left: 200 });
        h.setFocused(true);
        h.tick();
        expect(h.editor.ui.update).not.toHaveBeenCalled();
    });

    it('keeps a single loop when focus changes are reported repeatedly', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        h.setFocused(true);
        expect(h.frames.request).toHaveBeenCalledTimes(1);
    });

    it('skips frames where the editable element is missing', () => {
        const h = createHarness();
        trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        h.tick();
        const editable = h.state.editable;
        h.state.editable = undefined;
        h.tick();
        h.state.editable = editable;
        h.tick();
        expect(h.editor.ui.update).not.toHaveBeenCalled();
    });

    it('cleanup cancels the pending frame and unsubscribes from the focus tracker', () => {
        const h = createHarness();
        const cleanup = trackEditableGeometry(h.editor, h.frames);
        h.setFocused(true);
        cleanup();
        expect(h.frames.cancel).toHaveBeenCalledTimes(1);
        expect(h.editor.ui.focusTracker.off).toHaveBeenCalledTimes(1);
        expect(h.tick()).toBe(false);
    });
});
