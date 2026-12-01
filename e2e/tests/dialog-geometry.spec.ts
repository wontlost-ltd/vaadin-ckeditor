import { expect, test, type Page } from '@playwright/test';

/**
 * issue #174 的端到端回归：编辑器所在的 Vaadin Dialog 被拖动或缩放后，
 * "Powered by CKEditor" 徽标必须跟着编辑区走，而不是停在旧位置等下一次输入。
 *
 * 徽标是气泡面板，贴在聚焦编辑区的右下角；断言只看它与编辑区的相对位置。
 */

const EDITABLE = 'vaadin-dialog .ck-editor__editable';
const BADGE = '.ck-powered-by-balloon';

async function openFocusedDialogEditor(page: Page): Promise<void> {
    await page.goto('/dialog?resizable');
    await page.click('#open-dialog');
    const editable = page.locator(EDITABLE).first();
    await editable.waitFor({ state: 'visible', timeout: 30_000 });
    await editable.click();
    await expect(page.locator(BADGE)).toBeVisible();
    await expectBadgeAttached(page);
}

/** 徽标右下角相对编辑区右下角的偏移（px） */
async function badgeOffset(page: Page): Promise<{ right: number; bottom: number }> {
    return page.evaluate(([editableSelector, badgeSelector]) => {
        const editable = document.querySelector(editableSelector)!.getBoundingClientRect();
        const badge = document.querySelector(badgeSelector)!.getBoundingClientRect();
        return { right: editable.right - badge.right, bottom: editable.bottom - badge.bottom };
    }, [EDITABLE, BADGE]);
}

/** 徽标贴在编辑区右下角：CKEditor 的默认偏移是水平 5px、压在下边框上 */
async function expectBadgeAttached(page: Page): Promise<void> {
    await expect.poll(async () => {
        const { right, bottom } = await badgeOffset(page);
        return Math.abs(right) <= 12 && Math.abs(bottom) <= 12;
    }).toBe(true);
}

async function editableBox(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
    return (await page.locator(EDITABLE).first().boundingBox())!;
}

async function drag(page: Page, from: { x: number; y: number }, dx: number, dy: number): Promise<void> {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 5 });
    await page.mouse.move(from.x + dx, from.y + dy, { steps: 5 });
    await page.mouse.up();
}

test('#174 Powered-by badge follows the editor when the dialog is dragged', async ({ page }) => {
    await openFocusedDialogEditor(page);
    const before = await editableBox(page);

    const header = (await page.locator('vaadin-dialog [part="header"]').boundingBox())!;
    await drag(page, { x: header.x + header.width / 2, y: header.y + header.height / 2 }, -160, -30);

    const after = await editableBox(page);
    expect(Math.abs(after.x - before.x)).toBeGreaterThan(100);
    expect(after.width).toBeCloseTo(before.width, 0);
    await expectBadgeAttached(page);
});

test('#174 Powered-by badge follows the editor when the dialog is resized', async ({ page }) => {
    await openFocusedDialogEditor(page);
    const before = await editableBox(page);

    const handle = (await page.locator('vaadin-dialog .resizer.e').boundingBox())!;
    await drag(page, { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, -150, 0);

    const after = await editableBox(page);
    expect(before.width - after.width).toBeGreaterThan(100);
    await expectBadgeAttached(page);
});
