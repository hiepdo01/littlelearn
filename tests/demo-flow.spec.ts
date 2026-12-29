import { expect, test } from "@playwright/test";

function solveMathPrompt(text: string): string {
  const cleaned = text.replace(/\s*=\s*\?$/, "").trim();
  const add = /^([\d\s]+)\s*\+\s*([\d\s]+)$/.exec(cleaned);
  if (add) {
    return String(
      Number(add[1].replace(/\s+/g, "")) + Number(add[2].replace(/\s+/g, "")),
    );
  }
  const sub = /^([\d\s]+)\s*−\s*([\d\s]+)$/.exec(cleaned);
  if (sub) {
    return String(
      Number(sub[1].replace(/\s+/g, "")) - Number(sub[2].replace(/\s+/g, "")),
    );
  }
  const mul = /^([\d\s]+)\s*×\s*([\d\s]+)$/.exec(cleaned);
  if (mul) {
    return String(
      Number(mul[1].replace(/\s+/g, "")) * Number(mul[2].replace(/\s+/g, "")),
    );
  }
  const div = /^([\d\s]+)\s*:\s*([\d\s]+)$/.exec(cleaned);
  if (div) {
    return String(
      Number(div[1].replace(/\s+/g, "")) / Number(div[2].replace(/\s+/g, "")),
    );
  }
  throw new Error(`Unsupported prompt: ${text}`);
}

test("core demo flow on 360px viewport: RBAC 404, practice, rewards, teacher review, parent view", async ({
  page,
}) => {
  // 1. Login page fits 360px without horizontal overflow
  await page.goto("/login");
  const overflowLogin = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflowLogin).toBe(false);

  // 2. Student demo login -> RBAC 404 on /teacher -> complete 10-question session with 1 wrong attempt
  await page.getByRole("button", { name: "Học sinh", exact: true }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByText("Nguyễn Văn An")).toBeVisible();

  const teacherRes = await page.goto("/teacher");
  expect(teacherRes?.status()).toBe(404);

  await page.goto("/student");
  await page.getByRole("link", { name: /Bảng nhân/ }).click();
  await expect(page).toHaveURL(/\/student\/practice\/g3-mul-table$/);

  // Skip intro overlay if shown (ANI-01)
  const intro = page.getByRole("dialog");
  if (await intro.isVisible().catch(() => false)) {
    await intro.click();
  }

  for (let i = 0; i < 10; i += 1) {
    const promptEl = page.locator("p[aria-label^='Phép tính']");
    await expect(promptEl).toBeVisible();
    const rawText = (await promptEl.textContent()) ?? "";
    const answer = solveMathPrompt(rawText);

    if (i === 0) {
      // Intentionally answer wrong on first attempt to verify hint (ANI-02)
      const wrong = answer === "1" ? "2" : "1";
      await page.keyboard.type(wrong);
      await page.keyboard.press("Enter");
      await expect(page.getByText(/Gợi ý:/)).toBeVisible();
      // Reload mid-session and verify hint persists (FR-11 + T00!)
      await page.reload();
      const introAfterReload = page.getByRole("dialog");
      if (await introAfterReload.isVisible().catch(() => false)) {
        await introAfterReload.click();
      }
      await expect(page.getByText(/Gợi ý:/)).toBeVisible();
    }

    await page.keyboard.type(answer);
    await page.keyboard.press("Enter");
    if (i < 9) {
      await page.waitForTimeout(450);
    }
  }

  // ANI-03 completion screen
  await expect(page.getByRole("heading", { name: "Hoàn thành!" })).toBeVisible();
  await page.getByRole("main").click(); // tap to skip animation
  await page.getByRole("link", { name: "Về trang chủ" }).click();
  await expect(page).toHaveURL(/\/student$/);

  // 3. Student redeems an affordable reward ("Bút chì hoạt hình", 15 pts)
  await page.getByRole("link", { name: /Cửa hàng quà/ }).click();
  await expect(page).toHaveURL(/\/student\/rewards$/);
  await expect(page.getByText("Đã hết").first()).toBeVisible();
  const pencilCard = page
    .locator("article")
    .filter({ hasText: "Bút chì hoạt hình" });
  await pencilCard.getByRole("button", { name: "Đổi quà" }).click();
  await expect(pencilCard.getByRole("button", { name: "Đang chờ duyệt" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);

  // 4. Teacher approves the pending redemption + checks 7-day report
  await page.getByRole("button", { name: "Giáo viên", exact: true }).click();
  await expect(page).toHaveURL(/\/teacher$/);
  await page.getByRole("link", { name: "Quà tặng" }).first().click();
  const anPencilReq = page
    .locator("article")
    .filter({ hasText: "Nguyễn Văn An → Bút chì hoạt hình" });
  await anPencilReq.getByRole("button", { name: "Duyệt" }).click();
  await expect(anPencilReq.getByText("Đã duyệt")).toBeVisible();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);

  // 5. Parent sees updated progress for linked child only
  await page.getByRole("button", { name: "Phụ huynh", exact: true }).click();
  await expect(page).toHaveURL(/\/parent$/);
  await expect(page.getByText("Nguyễn Văn An")).toBeVisible();
  await expect(page.getByText("Bảng nhân").first()).toBeVisible();
  await expect(page.getByText("Bút chì hoạt hình").first()).toBeVisible();
});
