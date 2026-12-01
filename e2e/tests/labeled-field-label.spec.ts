import { expect, test } from '@playwright/test';

/**
 * issue #175 的端到端回归：链接表单里浮动标签的不透明背景不能盖住输入框里的值。
 *
 * 标签盒高度原本跟随字体的 `normal` 行高，行高偏大的字体下标签会压进输入框。
 * 用 @font-face 的 ascent-override / descent-override 造一款行高 2.1 的字体，
 * 不依赖运行环境装了什么字体，Chromium 与 Firefox 都支持。
 */

const TALL_FONT = `
@font-face {
    font-family: "E2E Tall Metrics";
    src: local("Arial"), local("Liberation Sans"), local("DejaVu Sans"), local("Helvetica");
    ascent-override: 150%;
    descent-override: 60%;
    line-gap-override: 0%;
}
`;

test('#175 floating label does not cover the field value with a tall-metrics font', async ({ page }) => {
    await page.goto('/dialog?dark&link');
    await page.addStyleTag({ content: TALL_FONT });
    // 行内样式：CKEditor 的样式表晚于此处加载，同特异性的 :root 规则会被它盖掉
    await page.evaluate(() => document.documentElement.style.setProperty('--ck-font-family', '"E2E Tall Metrics"'));
    await page.click('#open-dialog');
    const editable = page.locator('vaadin-dialog .ck-editor__editable').first();
    await editable.waitFor({ state: 'visible', timeout: 30_000 });
    await editable.click();
    // 链接按钮会被折进工具栏的溢出分组，用快捷键打开表单。CKEditor 按 UA 判断平台决定认 Ctrl 还是 Cmd，
    // 而 Playwright 的设备预设会改 UA（macOS 上跑 Desktop Chrome 预设是 Windows UA），所以两种都试。
    const urlField = page.locator('.ck-link-form .ck-labeled-field-view_focused');
    for (const shortcut of ['Control+k', 'Meta+k']) {
        if (await urlField.count() === 0) {
            await page.keyboard.press(shortcut);
            await urlField.waitFor({ state: 'visible', timeout: 2_000 }).catch(() => undefined);
        }
    }
    await expect(urlField).toBeVisible();
    await page.keyboard.type('#pism4');
    await page.evaluate(() => document.fonts.ready);

    // 字体确实生效：同字号下 normal 行高约为 2.1
    const normalLineHeight = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.cssText = 'font: 100px "E2E Tall Metrics"; line-height: normal; position: absolute;';
        probe.textContent = 'URL';
        document.body.append(probe);
        const height = probe.getBoundingClientRect().height;
        probe.remove();
        return height / 100;
    });
    expect(normalLineHeight).toBeGreaterThan(1.9);

    await expect(urlField.locator('label')).toHaveCSS('font-family', /E2E Tall Metrics/);

    // 浮动动画结束后，标签压进输入框的深度不超过输入框上内边距 + 行内留白（值的字形顶端约在 9px 处）
    await expect.poll(async () => urlField.evaluate((field) => {
        const label = field.querySelector('label')!.getBoundingClientRect();
        const input = field.querySelector('input')!.getBoundingClientRect();
        return label.bottom - input.top;
    })).toBeLessThanOrEqual(8.5);
});
