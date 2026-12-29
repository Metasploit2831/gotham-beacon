import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("one click charges, opens the iris and projects automatically; click powers down", async ({
  page,
}) => {
  const beacon = page.locator(".beacon-button");
  const scene = await page.locator(".beacon-scene").boundingBox();
  const button = await beacon.boundingBox();
  expect(button!.width / scene!.width).toBeLessThan(0.5);
  await expect(beacon).toHaveText("Gotham Beacon");
  await expect(page.locator(".button-divider")).toHaveCount(0);
  await beacon.focus();
  await expect(page.locator(".button-wordmark")).toHaveCSS(
    "text-decoration-line",
    "none",
  );
  await beacon.click();
  await expect(beacon).toHaveClass(/state-charging/);
  await expect(beacon).toHaveCSS("animation-name", "charge-rumble");
  await expect(beacon).toHaveClass(/state-charged/, { timeout: 2400 });
  await expect(page.locator(".experience")).not.toHaveClass(/is-projecting/);
  await expect(page.locator(".projector-lens")).toHaveClass(/is-open/);
  await expect(beacon).toHaveClass(/state-active/, { timeout: 1800 });
  await expect(page.locator(".night-backdrop")).toHaveCSS("opacity", "1");
  await expect(beacon).toHaveAttribute("aria-pressed", "true");
  await beacon.click();
  await expect(beacon).toHaveClass(/state-deactivating/);
  await expect(page.locator(".experience")).toHaveClass(/is-projecting/);
  await expect(beacon).toHaveClass(/state-idle/);
  await expect(page.locator(".night-backdrop")).toHaveCSS("opacity", "0");
  await expect(beacon).toHaveAttribute("aria-pressed", "false");
});

test("rapid clicks do not restart or duplicate the automatic power-up", async ({
  page,
}) => {
  const beacon = page.locator(".beacon-button");
  await beacon.click();
  await page.waitForTimeout(300);
  const before = +(await page
    .locator(".charge-ring")
    .getAttribute("stroke-dashoffset"))!;
  await beacon.click();
  await beacon.click();
  const after = +(await page
    .locator(".charge-ring")
    .getAttribute("stroke-dashoffset"))!;
  expect(after).toBeLessThanOrEqual(before);
  await expect(beacon).toHaveClass(/state-active/, { timeout: 3000 });
});

test("single Space and Enter presses activate; lost focus and Escape cancel safely", async ({
  page,
}) => {
  const beacon = page.locator(".beacon-button");
  await beacon.focus();
  await page.keyboard.press("Space");
  await expect(beacon).toHaveClass(/state-charging/);
  await expect(beacon).toHaveClass(/state-active/, { timeout: 3500 });
  await page.keyboard.press("Escape");
  await expect(beacon).toHaveClass(/state-idle/);
  await page.keyboard.press("Enter");
  await expect(beacon).toHaveClass(/state-active/, { timeout: 3500 });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Space");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(beacon).not.toHaveClass(/state-(charging|charged|active)/);
  await page.waitForTimeout(1800);
  await expect(beacon).not.toHaveClass(/state-active/);
});

test("reset cancels a pending power-up and replay runs a clean sequence", async ({
  page,
}) => {
  const beacon = page.locator(".beacon-button");
  await beacon.click();
  await page
    .getByRole("button", { name: "Reset beacon and stop audio" })
    .click();
  await page.waitForTimeout(2100);
  await expect(beacon).toHaveClass(/state-idle/);
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(beacon).toHaveClass(/state-active/, { timeout: 3500 });
  await page
    .getByRole("button", { name: "Reset beacon and stop audio" })
    .click();
  await expect(beacon).toHaveClass(/state-idle/);
  await expect(page.locator(".projector-lens")).not.toHaveClass(/is-open/);
});

test("all playground settings affect the experience", async ({ page }) => {
  await page.getByRole("button", { name: "Mute sound" }).click();
  await expect(
    page.getByRole("button", { name: "Enable sound" }),
  ).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("slider", { name: "Volume", exact: true }).fill("60");
  await page.getByRole("slider", { name: "Beam intensity" }).fill("90");
  await page.getByRole("slider", { name: "Glow intensity" }).fill("40");
  await expect(page.locator(".experience")).toHaveAttribute(
    "style",
    /--beam-intensity: 0.9/,
  );
  await expect(page.locator(".experience")).toHaveAttribute(
    "style",
    /--glow-intensity: 0.4/,
  );
  await page.getByRole("button", { name: "Fine-tune" }).click();
  await page.getByRole("slider", { name: "Charge duration" }).fill("0.5");
  await page.getByRole("slider", { name: "Motion speed" }).fill("2");
  await page.getByRole("switch", { name: "Blueprint grid" }).click();
  await expect(page.locator(".blueprint")).not.toHaveClass(/with-grid/);
  await page
    .getByRole("button", { name: "Activate Gotham Beacon", exact: true })
    .click();
  await expect(page.locator(".beacon-button")).toHaveClass(/state-active/, {
    timeout: 1600,
  });
});

test("one tap activates on mobile and the sweeping projection remains inside the viewport", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/");
  const beacon = page.locator(".beacon-button");
  await beacon.tap();
  await expect(beacon).toHaveClass(/state-active/, { timeout: 3500 });
  const optics = await page
    .locator(".signal-beam")
    .evaluate((canvas: HTMLCanvasElement) => {
      const bounds = canvas.getBoundingClientRect();
      return {
        x: +canvas.dataset.endpointX! + bounds.left,
        y: +canvas.dataset.endpointY! + bounds.top,
        width: +canvas.dataset.logoWidth!,
      };
    });
  expect(optics.x - optics.width * 0.65).toBeGreaterThan(0);
  expect(optics.x + optics.width * 0.65).toBeLessThan(390);
  expect(optics.y).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await context.close();
});

test("the beam sweeps around a fixed lens and the bat is cut into its light", async ({
  page,
}) => {
  await page.locator(".beacon-button").click();
  await expect(page.locator(".beacon-button")).toHaveClass(/state-active/, {
    timeout: 3500,
  });
  const canvas = page.locator(".signal-beam");
  await expect(canvas).toHaveAttribute("data-renderer", "volumetric-gobo");
  const initial = await canvas.evaluate((c) => ({
    ...(c as HTMLCanvasElement).dataset,
  }));
  await page.waitForTimeout(2000);
  const later = await canvas.evaluate((c) => ({
    ...(c as HTMLCanvasElement).dataset,
  }));
  expect(Math.abs(+later.endpointX! - +initial.endpointX!)).toBeGreaterThan(
    0.5,
  );
  expect(+later.sourceX!).toBeCloseTo(+initial.sourceX!, 1);
  const samples = await canvas.evaluate((c: HTMLCanvasElement) => {
    const context = c.getContext("2d")!;
    const scale = c.width / c.getBoundingClientRect().width;
    const x = +c.dataset.endpointX!,
      y = +c.dataset.endpointY!,
      width = +c.dataset.logoWidth!;
    const alpha = (px: number, py: number) => {
      const data = context.getImageData(
        Math.round(px * scale) - 2,
        Math.round(py * scale) - 2,
        5,
        5,
      ).data;
      return data.filter((_, i) => i % 4 === 3).reduce((a, b) => a + b, 0) / 25;
    };
    const dx = x - +c.dataset.sourceX!,
      dy = y - +c.dataset.sourceY!;
    const length = Math.hypot(dx, dy);
    return {
      shadow: alpha(x, y),
      lit: alpha(x, y + width * 0.37),
      beyondRim: alpha(
        x + (dx / length) * width * 0.7,
        y + (dy / length) * width * 0.7,
      ),
    };
  });
  expect(samples.shadow).toBeLessThan(samples.lit);
  expect(samples.beyondRim).toBeLessThan(2);
  await expect(page.locator(".charge-ring")).toHaveCSS("opacity", "0");
  await expect(page.locator(".bat-projection")).toHaveCount(0);
});

test("reduced motion keeps the projection still without breaking one-click activation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".experience")).toHaveClass(/reduced-motion/);
  await page.locator(".beacon-button").click();
  await expect(page.locator(".beacon-button")).toHaveClass(/state-active/, {
    timeout: 3500,
  });
  const projection = await page
    .locator(".signal-beam")
    .evaluate((c: HTMLCanvasElement) => {
      const dx = +c.dataset.endpointX! - +c.dataset.sourceX!;
      const dy = +c.dataset.endpointY! - +c.dataset.sourceY!;
      return {
        angle: (Math.atan2(dy, dx) * 180) / Math.PI,
        distanceToDiameter: Math.hypot(dx, dy) / +c.dataset.logoWidth!,
      };
    });
  expect(projection.angle).toBeCloseTo(-42.92, 1);
  expect(projection.distanceToDiameter).toBeCloseTo(3.05, 1);
  const x = await page.locator(".signal-beam").getAttribute("data-endpoint-x");
  await page.waitForTimeout(300);
  await expect(page.locator(".signal-beam")).toHaveAttribute(
    "data-endpoint-x",
    x!,
  );
});
test("audio loops are not duplicated and reset stops every source", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    const active = new Set<AudioScheduledSourceNode>();
    Object.assign(window, { __audioSources: active });
    window.AudioContext = class extends Original {
      createOscillator() {
        const node = super.createOscillator();
        const start = node.start.bind(node);
        node.start = (...args) => {
          active.add(node);
          node.addEventListener("ended", () => active.delete(node));
          start(...args);
        };
        return node;
      }
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        node.start = (...args) => {
          active.add(node);
          node.addEventListener("ended", () => active.delete(node));
          start(...args);
        };
        return node;
      }
    };
  });
  await page.reload();
  await page.locator(".beacon-button").click();
  await page.waitForTimeout(250);
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __audioSources: Set<unknown> }).__audioSources
          .size,
    ),
  ).toBeGreaterThan(3);
  await page
    .getByRole("button", { name: "Reset beacon and stop audio" })
    .click();
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __audioSources: Set<unknown> }).__audioSources
          .size,
    ),
  ).toBe(0);
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole("button", {
        name: i ? "Replay" : "Activate Gotham Beacon",
        exact: true,
      })
      .click();
    await expect(page.locator(".beacon-button")).toHaveClass(/state-active/, {
      timeout: 3500,
    });
    await page.waitForTimeout(800);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __audioSources: Set<unknown> }).__audioSources
            .size,
      ),
    ).toBe(3);
  }
  await page
    .getByRole("button", { name: "Reset beacon and stop audio" })
    .click();
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __audioSources: Set<unknown> }).__audioSources
          .size,
    ),
  ).toBe(0);
});

test("sound, beam, and glow default to 100 percent", async ({ page }) => {
  await expect(
    page.getByRole("slider", { name: "Volume", exact: true }),
  ).toHaveValue("100");
  await expect(
    page.getByRole("slider", { name: "Beam intensity" }),
  ).toHaveValue("100");
  await expect(
    page.getByRole("slider", { name: "Glow intensity" }),
  ).toHaveValue("100");
});
for (const variant of ["component", "background"]) {
  test(`the ${variant} embed is playable and has its own mute control`, async ({
    page,
  }) => {
    await page.goto(`/?embed=${variant}`);
    await expect(page.locator(".site-header")).not.toBeVisible();
    await expect(page.locator(".playground")).not.toBeVisible();
    await page.locator(".beacon-button").click();
    await expect(page.locator(".beacon-button")).toHaveClass(/state-active/, {
      timeout: 3500,
    });
    await page.getByRole("button", { name: "Mute sound", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Enable sound", exact: true }),
    ).toBeVisible();
  });
}
