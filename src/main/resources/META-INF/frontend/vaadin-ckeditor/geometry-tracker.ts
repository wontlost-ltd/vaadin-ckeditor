/**
 * 编辑区几何跟踪 —— issue #174
 *
 * CKEditor 的气泡面板（"Powered by CKEditor" 徽标、链接气泡、气泡工具栏等）定位在编辑区
 * 的视口坐标上，只在三种时机重算：`editor.ui` 的 `update` 事件（内容或选区变化）、
 * 祖先滚动、窗口 resize。编辑区因别的原因移动或变形时——拖动或缩放所在的 Vaadin Dialog、
 * 拖动 SplitLayout 分隔条、折叠侧边栏——三者都不触发，气泡便停在旧位置，直到下一次输入。
 *
 * ResizeObserver 看不到「只移动不变形」（拖动 Dialog），浏览器也没有位置变化的通知，
 * 因此在编辑器持有焦点期间按帧比较编辑区的边界矩形，变化时调用 `editor.ui.update()`
 * 让各气泡自行重新定位。气泡只在编辑器聚焦时可见，失焦即停止轮询；
 * 重新聚焦时 CKEditor 会自己重新定位，轮询从当时的矩形重新起算。
 */

/** `editor.ui` 中本模块用到的最小结构（鸭子类型）。 */
export interface GeometryTrackedEditor {
    ui: {
        focusTracker: {
            isFocused: boolean;
            on(event: 'change:isFocused', callback: () => void): void;
            off(event: 'change:isFocused', callback: () => void): void;
        };
        getEditableElement(): { getBoundingClientRect(): RectLike } | null | undefined;
        update(): void;
    };
}

interface RectLike {
    left: number;
    top: number;
    width: number;
    height: number;
}

/** 帧调度，默认用 requestAnimationFrame；单测注入替身。 */
export interface FrameScheduler {
    request(callback: () => void): number;
    cancel(handle: number): void;
}

const animationFrames: FrameScheduler = {
    request: (callback) => requestAnimationFrame(callback),
    cancel: (handle) => cancelAnimationFrame(handle),
};

function sameRect(a: RectLike, b: RectLike): boolean {
    return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

/**
 * 在编辑器聚焦期间跟踪编辑区的位置与尺寸，变化时刷新编辑器 UI。
 * 返回函数用于销毁时停止轮询并退订焦点监听。
 */
export function trackEditableGeometry(
    editor: GeometryTrackedEditor,
    frames: FrameScheduler = animationFrames,
): () => void {
    const { ui } = editor;
    let handle: number | undefined;
    let last: RectLike | undefined;

    const sample = (): void => {
        handle = frames.request(sample);
        const rect = ui.getEditableElement()?.getBoundingClientRect();
        if (!rect) {
            return;
        }
        const moved = last !== undefined && !sameRect(last, rect);
        last = rect;
        if (moved) {
            ui.update();
        }
    };

    const stop = (): void => {
        if (handle !== undefined) {
            frames.cancel(handle);
            handle = undefined;
        }
        last = undefined;
    };

    const onFocusChange = (): void => {
        if (!ui.focusTracker.isFocused) {
            stop();
        } else if (handle === undefined) {
            handle = frames.request(sample);
        }
    };

    ui.focusTracker.on('change:isFocused', onFocusChange);
    onFocusChange();

    return () => {
        stop();
        ui.focusTracker.off('change:isFocused', onFocusChange);
    };
}
