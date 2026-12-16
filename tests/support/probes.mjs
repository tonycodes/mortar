import { expect } from "@playwright/test";
import { accessibility, openOverlay } from "./preview.mjs";
export const implementations = {
  async composer({ page, root }) {
    const field = root.getByLabel("Add your comment", { exact: true });
    const send = root.getByRole("button", { name: "Comment", exact: true });
    const posted = root.getByRole("list", { name: "Posted comments" });
    await expect(send).toBeDisabled();
    await expect(
      root.getByRole("button", { name: "Attach a file" }),
    ).toBeVisible();
    await field.fill("   ");
    await expect(send).toBeDisabled();
    await field.fill("Looks good");
    await expect(root.getByText("10 / 280")).toBeVisible();
    await expect(send).toBeEnabled();
    // Ctrl+Enter submits and clears the uncontrolled composer.
    await field.press("Control+Enter");
    await expect(posted.getByRole("listitem")).toHaveText(["Looks good"]);
    await expect(field).toHaveValue("");
    await field.fill("Ship it");
    await root.getByRole("tab", { name: "Preview" }).click();
    await expect(root.getByRole("tabpanel")).toHaveText("Ship it");
    await root.getByRole("tab", { name: "Write" }).click();
    await expect(field).toHaveValue("Ship it");
    await send.click();
    await expect(posted.getByRole("listitem")).toHaveText([
      "Looks good",
      "Ship it",
    ]);
  },
  async "chat-thread"({ page, root }) {
    const log = root.getByRole("log", {
      name: "Conversation with the brief assistant",
    });
    const gap = () =>
      log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    // Author, role and time per message; own messages align to the end.
    await expect(log.getByText("· AI assistant").first()).toBeVisible();
    await expect(log.locator("time").first()).toHaveAttribute(
      "datetime",
      "2026-11-26T14:02",
    );
    await expect(
      log.locator(".m-chat-message[data-own]").first(),
    ).toBeVisible();
    // Opens pinned to the newest message.
    await expect.poll(gap).toBeLessThanOrEqual(2);
    // A failed message offers Retry; retrying clears the error.
    await expect(
      log.getByText("Not sent. Check your connection."),
    ).toBeVisible();
    await log.getByRole("button", { name: "Retry" }).click();
    await expect(log.getByText("Not sent. Check your connection.")).toHaveCount(
      0,
    );
    // Choosing a quick answer sends it and starts a streamed reply; the log is
    // busy (announced once complete) and the choices go away meanwhile.
    const choices = log.getByRole("group", { name: "Suggested replies" });
    await choices.getByRole("button", { name: "Weekly" }).click();
    await expect(log.locator(".m-chat-message[data-own]").last()).toHaveText(
      /Weekly/,
    );
    await expect(log).toHaveAttribute("aria-busy", "true");
    await expect(log.getByText("Responding…")).toBeAttached();
    await expect(choices).toHaveCount(0);
    // The chosen button is gone; focus stays in the thread, not on the page.
    await expect(log).toBeFocused();
    // The composer is busy while the reply streams: Enter does not send.
    const field = root.getByLabel("Message", { exact: true });
    await field.fill("Another question");
    await field.press("Enter");
    await expect(field).toHaveValue("Another question");
    await root.getByRole("button", { name: "Finish the reply" }).click();
    await expect(log).not.toHaveAttribute("aria-busy", "true");
    await expect(log.getByText(/draft the brief/)).toBeVisible();
    await expect.poll(gap).toBeLessThanOrEqual(2);
    // Sending from the composer appends an own message and stays at the bottom.
    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect(log.locator(".m-chat-message[data-own]").last()).toHaveText(
      /Another question/,
    );
    await root.getByRole("button", { name: "Finish the reply" }).click();
    await root.getByRole("button", { name: "Add a reply" }).click();
    await expect.poll(gap).toBeLessThanOrEqual(2);
    // Scrolled up, new messages do not move the view; a button brings it back.
    await log.evaluate((el) => (el.scrollTop = 0));
    await root.getByRole("button", { name: "Add a reply" }).click();
    await expect.poll(gap).toBeGreaterThan(100);
    await expect(log.evaluate((el) => el.scrollTop)).resolves.toBeLessThan(5);
    await root.getByRole("button", { name: "Jump to latest" }).click();
    await expect.poll(gap).toBeLessThanOrEqual(2);
    await expect(
      root.getByRole("button", { name: "Jump to latest" }),
    ).toHaveCount(0);
  },
  async "chat-composer"({ page, root }) {
    const field = root.getByLabel("Message the brief assistant", {
      exact: true,
    });
    const send = root.getByRole("button", { name: "Send", exact: true });
    const sent = root.getByRole("list", { name: "Sent messages" });
    await expect(field).toHaveAttribute("aria-keyshortcuts", "Enter");
    await expect(
      root.getByRole("button", { name: "Attach files" }),
    ).toBeVisible();
    await expect(send).toBeDisabled();
    await field.fill("   ");
    await expect(send).toBeDisabled();
    // Shift+Enter adds a line; Enter sends the trimmed text and clears the box.
    await field.fill("First line");
    await field.press("Shift+Enter");
    await field.pressSequentially("second line  ");
    await expect(field).toHaveValue("First line\nsecond line  ");
    await field.press("Enter");
    await expect(sent.getByRole("listitem")).toHaveText([
      "First line\nsecond line",
    ]);
    await expect(field).toHaveValue("");
    // Enter that ends an IME composition is left to the input method.
    await field.fill("にほん");
    await field.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          bubbles: true,
          cancelable: true,
          isComposing: true,
        }),
      );
    });
    await expect(field).toHaveValue("にほん");
    await expect(sent.getByRole("listitem")).toHaveCount(1);
    // Sending from the button empties the field, which disables Send: focus
    // goes back to the field instead of falling to the page.
    await send.focus();
    await page.keyboard.press("Space");
    await expect(sent.getByRole("listitem")).toHaveCount(2);
    await expect(field).toBeFocused();
    // A starter prompt sends itself.
    await root
      .getByRole("group", { name: "Suggested prompts" })
      .getByRole("button", { name: "What happens next?" })
      .click();
    await expect(sent.getByRole("listitem").last()).toHaveText(
      "What happens next?",
    );
    // The attach button opens a file picker and reports the chosen files.
    const chooser = page.waitForEvent("filechooser");
    await root.getByRole("button", { name: "Attach files" }).click();
    await (
      await chooser
    ).setFiles({
      name: "brief.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("# Brief"),
    });
    await expect(root.getByLabel("Attached files")).toHaveText("brief.md");
  },
  async notice({ page, root }) {
    const notice = root.getByText("Payment failed");
    await expect(
      root.getByRole("link", { name: "Update billing" }),
    ).toBeVisible();
    const dismiss = root.getByRole("button", {
      name: "Dismiss Payment failed",
    });
    await dismiss.focus();
    await page.keyboard.press("Enter");
    await expect(notice).toHaveCount(0);
    await root.getByRole("button", { name: "Show payment notice" }).click();
    await expect(notice).toBeVisible();
  },
  async button({ page, root }) {
    const button = root.getByRole("button", { name: "Save changes" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Action result")).toHaveText("saved");
    await expect(root.getByRole("button", { name: "Saving" })).toBeDisabled();
  },
  async "button-group"({ page, root }) {
    const group = root.getByRole("group", { name: "Record actions" });
    const duplicate = group.getByRole("button", { name: "Duplicate" });
    await group.getByRole("button", { name: "Copy" }).focus();
    await page.keyboard.press("Tab");
    await expect(duplicate).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Last action")).toHaveText("Duplicate");
    await expect(group.getByRole("button", { name: "Archive" })).toBeDisabled();
    await root.getByRole("button", { name: "Next", exact: true }).click();
    await expect(root.getByLabel("Last action")).toHaveText("Next");
    await root.getByRole("link", { name: "Docs" }).click();
    await expect(page).toHaveURL(/#docs$/);
  },
  async link({ page, root }) {
    const link = root.getByRole("link", { name: "Explore" });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#example$/);
  },
  async input({ page, root }) {
    const field = root.getByLabel("Project name");
    await field.fill("Changed");
    await expect(field).toHaveValue("Changed");
    // Input groups: icons are decorative, the attached action is its own control.
    const search = root.getByRole("searchbox", { name: "Search candidates" });
    await search.fill("ana");
    await expect(search).toHaveValue("ana");
    const sort = root.getByRole("button", { name: "Sort" });
    await page.keyboard.press("Tab");
    await expect(sort).toBeFocused();
    await page.keyboard.press("Space");
    await expect(sort).toHaveAttribute("aria-pressed", "true");
  },
  async "number-input"({ page, root }) {
    const seats = root.getByRole("spinbutton", { name: "Seats" });
    const count = root.getByLabel("Seat count");
    const decrease = root.getByRole("button", { name: "Decrease Seats" });
    const increase = root.getByRole("button", { name: "Increase Seats" });
    await expect(seats).toHaveValue("3");
    await expect(seats).toHaveAttribute("aria-valuemin", "1");
    await expect(seats).toHaveAttribute("aria-valuemax", "20");
    await expect(seats).toHaveAttribute("aria-valuetext", "3 seats");
    await expect(seats).toHaveAccessibleDescription(/1 to 20 seats/);
    // The buttons stay out of the tab order and keep focus on the input.
    await expect(increase).toHaveAttribute("tabindex", "-1");
    await seats.focus();
    await increase.click();
    await expect(count).toHaveText("4");
    await expect(seats).toBeFocused();
    // Keys: Up and Down by a step, Page Up and Down by ten, Home and End.
    await page.keyboard.press("ArrowUp");
    await expect(count).toHaveText("5");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(count).toHaveText("3");
    await page.keyboard.press("PageUp");
    await expect(count).toHaveText("13");
    await page.keyboard.press("PageUp");
    await expect(count).toHaveText("20");
    await expect(increase).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Home");
    await expect(count).toHaveText("1");
    await expect(seats).toHaveAttribute("aria-valuenow", "1");
    // At min the − button is aria-disabled but keeps focus where it was.
    await expect(decrease).toHaveAttribute("aria-disabled", "true");
    // Playwright treats aria-disabled as disabled, so press it anyway.
    await decrease.click({ force: true });
    await expect(count).toHaveText("1");
    await expect(seats).toBeFocused();
    await page.keyboard.press("End");
    await expect(count).toHaveText("20");
    // Typed text is clamped when committed; unreadable text goes back.
    await seats.fill("99");
    await page.keyboard.press("Enter");
    await expect(count).toHaveText("20");
    await expect(seats).toHaveValue("20");
    await seats.fill("seven");
    await seats.blur();
    await expect(seats).toHaveValue("20");
    await seats.fill("7");
    await seats.blur();
    await expect(count).toHaveText("7");
    await expect(root.locator('input[name="seats"]')).toHaveValue("7");
    // A decimal step snaps, and 0 is a number like any other.
    const storage = root.getByRole("spinbutton", { name: "Storage" });
    await storage.focus();
    await page.keyboard.press("ArrowUp");
    await expect(storage).toHaveValue("0.75");
    await expect(storage).toHaveAttribute("aria-valuetext", "0.75 TB");
    await storage.fill("0.6");
    await page.keyboard.press("Enter");
    await expect(storage).toHaveValue("0.5");
    await storage.fill("0");
    await page.keyboard.press("Enter");
    await expect(storage).toHaveValue("0");
    await root.getByRole("button", { name: "Increase Storage" }).click();
    await expect(storage).toHaveValue("0.25");
  },
  async "quantity-stepper"({ page, root }) {
    const tickets = root.getByRole("group", { name: "Tickets" });
    const count = root.getByLabel("Ticket count");
    const decrease = tickets.getByRole("button", { name: "Decrease Tickets" });
    const increase = tickets.getByRole("button", { name: "Increase Tickets" });
    const value = tickets.getByRole("status");
    await expect(value).toHaveText("2");
    // Both buttons are in the tab order and work from the keyboard.
    await decrease.focus();
    await page.keyboard.press("Tab");
    await expect(increase).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(count).toHaveText("3");
    await expect(value).toHaveText("3");
    await expect(root.locator('input[name="tickets"]')).toHaveValue("3");
    // At max, + is aria-disabled, keeps focus and ignores activation.
    for (let i = 0; i < 3; i++) await page.keyboard.press("Enter");
    await expect(count).toHaveText("6");
    await expect(increase).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(count).toHaveText("6");
    await expect(increase).toBeFocused();
    // Down to the default minimum of 0, where − stops.
    for (let i = 0; i < 6; i++) await decrease.click();
    await expect(count).toHaveText("0");
    await expect(decrease).toHaveAttribute("aria-disabled", "true");
    await decrease.click({ force: true });
    await expect(count).toHaveText("0");
    await expect(decrease).toBeFocused();
    // A custom minimum.
    const guests = root.getByRole("group", { name: "Guests" });
    await expect(
      guests.getByRole("button", { name: "Decrease Guests" }),
    ).toHaveAttribute("aria-disabled", "true");
    await guests.getByRole("button", { name: "Increase Guests" }).click();
    await expect(guests.getByRole("status")).toHaveText("2");
  },
  async textarea({ root }) {
    const field = root.getByLabel("Description");
    await field.fill("Changed\nSecond line");
    await expect(field).toHaveValue("Changed\nSecond line");
  },
  async "file-upload"({ page, root }) {
    const file = (name, mimeType, size = 2048) => ({
      name,
      mimeType,
      buffer: Buffer.alloc(size, 1),
    });
    const input = root.getByLabel("Attachments", { exact: true });
    const zone = root.locator(".m-file-upload-zone").first();
    const items = root.getByRole("list", {
      name: "Chosen files for Attachments",
    });
    const count = root.getByLabel("Attached count");
    const status = root.getByRole("status").first();
    await expect(input).toHaveAccessibleDescription(
      "PDF or images, up to 5 MB each",
    );
    // Keyboard: the input takes focus, the zone shows it, and Space activates
    // the native input, which is what opens the browser's picker. The probe
    // checks that activation click rather than waiting for the native dialog,
    // which headless Chromium opens only intermittently under load (Enter is
    // worse); the pointer path below still waits for the real dialog.
    await input.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    expect(await zone.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe(
      "solid",
    );
    // Count activations without opening the dialog, then stop listening so
    // the pointer path below opens the real one.
    await input.evaluate((el) => {
      el.dataset.activations = "0";
      window.__countActivation = (event) => {
        el.dataset.activations = String(Number(el.dataset.activations) + 1);
        event.preventDefault();
      };
      el.addEventListener("click", window.__countActivation);
    });
    await page.keyboard.press("Space");
    await expect(input).toHaveAttribute("data-activations", "1");
    await expect(input).toHaveAttribute("multiple", "");
    await input.evaluate((el) => {
      el.removeEventListener("click", window.__countActivation);
      delete window.__countActivation;
      delete el.dataset.activations;
    });
    await input.setInputFiles([
      file("report.pdf", "application/pdf"),
      file("photo.png", "image/png", 3 * 1024 * 1024),
    ]);
    await expect(items.getByRole("listitem")).toHaveCount(2);
    await expect(items).toContainText("3.0 MB");
    await expect(count).toHaveText("2");
    await expect(status).toHaveText("Added report.pdf and photo.png.");
    // Pointer: a click anywhere in the zone opens the picker; a new choice is
    // added, and files of the wrong type or too large are named, not added.
    const [again] = await Promise.all([
      page.waitForEvent("filechooser"),
      zone.getByText("or drag and drop").click(),
    ]);
    await again.setFiles([
      file("setup.exe", "application/octet-stream"),
      file("scan.pdf", "application/pdf", 6 * 1024 * 1024),
    ]);
    await expect(status).toBeVisible();
    await expect(status).toHaveText(
      "setup.exe isn't an accepted file type. scan.pdf is larger than 5.0 MB.",
    );
    await expect(count).toHaveText("2");
    // Drag and drop adds files, marking the zone while dragging.
    const transfer = await page.evaluateHandle(() => {
      const data = new DataTransfer();
      data.items.add(
        new File(["notes"], "notes.pdf", { type: "application/pdf" }),
      );
      return data;
    });
    await zone.dispatchEvent("dragenter", { dataTransfer: transfer });
    await expect(zone).toHaveAttribute("data-dragging", "true");
    await zone.dispatchEvent("dragover", { dataTransfer: transfer });
    await zone.dispatchEvent("drop", { dataTransfer: transfer });
    await expect(zone).not.toHaveAttribute("data-dragging");
    await expect(count).toHaveText("3");
    await expect(status).toHaveText("Added notes.pdf.");
    await expect(status).toHaveClass("m-sr-only");
    // The input holds the listed files, for required and form submission.
    expect(
      await input.evaluate((el) => [...el.files].map((f) => f.name)),
    ).toEqual(["report.pdf", "photo.png", "notes.pdf"]);
    // Removing a file moves focus to the next remove button.
    await root.getByRole("button", { name: "Remove photo.png" }).click();
    await expect(count).toHaveText("2");
    await expect(status).toHaveText("Removed photo.png.");
    await expect(
      root.getByRole("button", { name: "Remove notes.pdf" }),
    ).toBeFocused();
    expect(await input.evaluate((el) => el.files.length)).toBe(2);
    await page.keyboard.press("Enter");
    await root.getByRole("button", { name: "Remove report.pdf" }).click();
    // With the list empty, focus returns to the input.
    await expect(count).toHaveText("0");
    await expect(items).toHaveCount(0);
    await expect(input).toBeFocused();
    // A single-file field replaces its file and is required.
    const photo = root.getByLabel(/^Profile photo/);
    await expect(photo).toHaveAttribute("required", "");
    await photo.setInputFiles([file("old.png", "image/png")]);
    await photo.setInputFiles([file("new.jpg", "image/jpeg")]);
    const single = root.getByRole("list", {
      name: "Chosen files for Profile photo",
    });
    await expect(single.getByRole("listitem")).toHaveCount(1);
    await expect(single).toContainText("new.jpg");
    // A pick with accepted and rejected files adds the accepted ones; the
    // whole change is announced, and only the rejection is shown.
    await input.setInputFiles([
      file("brief.pdf", "application/pdf"),
      file("run.exe", "application/octet-stream"),
    ]);
    await expect(count).toHaveText("1");
    await expect(status).toHaveText(
      "Added brief.pdf. run.exe isn't an accepted file type.",
    );
    await expect(status.locator(".m-sr-only")).toHaveText("Added brief.pdf.");
    await expect(status).toBeVisible();
  },
  async carousel({ page, root }) {
    // A region named by its label; each slide a group labelled "N of M".
    const products = root.getByRole("region", { name: "Featured products" });
    await expect(products).toHaveAttribute("aria-roledescription", "carousel");
    const slides = products.getByRole("group", { name: /^\d of 5$/ });
    await expect(slides).toHaveCount(5);
    await expect(slides.nth(1)).toHaveAttribute(
      "aria-roledescription",
      "slide",
    );
    await expect(slides.nth(1)).toHaveAccessibleName("2 of 5");
    const view = products.locator(".m-carousel-viewport");
    // Distance from the viewport's start edge to slide i.
    const offset = (i) =>
      view.evaluate(
        (el, i) =>
          el.children[i].getBoundingClientRect().left -
          el.getBoundingClientRect().left,
        i,
      );
    const shown = await view.evaluate((el) =>
      Math.round(el.clientWidth / el.children[0].getBoundingClientRect().width),
    );
    const height = (await products.boundingBox()).height;
    // Next by keyboard: the next slide snaps to the start and is announced.
    const next = products.getByRole("button", { name: "Next slide" });
    const previous = products.getByRole("button", { name: "Previous slide" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(products.getByText("Slide 2 of 5")).toBeAttached();
    await expect.poll(async () => Math.abs(await offset(1))).toBeLessThan(2);
    // No layout shift while moving.
    expect((await products.boundingBox()).height).toBe(height);
    // Previous wraps from the first slide to the last position.
    await previous.click();
    await expect.poll(async () => Math.abs(await offset(0))).toBeLessThan(2);
    await previous.click();
    await expect(products.getByText(`Slide ${6 - shown} of 5`)).toBeAttached();
    await expect
      .poll(async () => Math.abs(await offset(5 - shown)))
      .toBeLessThan(2);
    await next.click();
    await expect.poll(async () => Math.abs(await offset(0))).toBeLessThan(2);
    // The slide row is focusable, so arrow keys scroll it.
    await view.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => await offset(0)).toBeLessThan(-2);

    // Autoplay: a rotation button first, and pickers. The suite runs with
    // reduced motion, so autoplay starts off and nothing rotates.
    const stories = root.getByRole("region", { name: "Customer stories" });
    const rotation = stories.getByRole("button").first();
    const picker = (n) =>
      stories.getByRole("button", { name: `Slide ${n}`, exact: true });
    const status = stories.locator("p[aria-live]");
    await expect(rotation).toHaveAccessibleName("Play slides");
    await expect(picker(1)).toHaveAttribute("aria-current", "true");
    await page.waitForTimeout(4500);
    await expect(picker(1)).toHaveAttribute("aria-current", "true");
    await expect(status).toHaveAttribute("aria-live", "polite");
    // Pickers move to a slide and announce it.
    await stories.hover();
    await picker(3).click();
    await expect(picker(3)).toHaveAttribute("aria-current", "true");
    await expect(stories.getByText("Slide 3 of 3")).toBeAttached();
    // Swiping (scrolling the row) updates the current picker.
    await stories
      .locator(".m-carousel-viewport")
      .evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
    await expect(picker(1)).toHaveAttribute("aria-current", "true");
    await expect(picker(3)).not.toHaveAttribute("aria-current");
    // Play by choice: held while the pointer or focus is inside.
    await rotation.click();
    await expect(rotation).toHaveAccessibleName("Pause slides");
    await page.waitForTimeout(4500);
    await expect(picker(1)).toHaveAttribute("aria-current", "true");
    // Pointer and focus leave: it rotates, with the status silenced.
    await page.mouse.move(2, 2);
    await rotation.blur();
    await expect(picker(2)).toHaveAttribute("aria-current", "true", {
      timeout: 7000,
    });
    await expect(status).toHaveAttribute("aria-live", "off");
    // Paused, it stays put.
    await rotation.click();
    await expect(rotation).toHaveAccessibleName("Play slides");
    await page.mouse.move(2, 2);
    await rotation.blur();
    await page.waitForTimeout(4500);
    await expect(picker(2)).toHaveAttribute("aria-current", "true");
    await expect(status).toHaveAttribute("aria-live", "polite");
  },
  async slider({ page, root }) {
    // Single: named by its label and described by the hint.
    const seats = root.getByRole("slider", { name: "Seats", exact: true });
    await expect(seats).toHaveAttribute("aria-valuenow", "12");
    await expect(seats).toHaveAccessibleDescription(/£96 a month/);
    await seats.focus();
    await page.keyboard.press("ArrowRight");
    await expect(seats).toHaveAttribute("aria-valuenow", "13");
    await expect(seats).toHaveAccessibleDescription(/£104 a month/);
    // A visible focus ring on the keyboard-focused thumb.
    expect(
      await seats.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe("solid");
    await page.keyboard.press("ArrowUp");
    await expect(seats).toHaveAttribute("aria-valuenow", "14");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowLeft");
    await expect(seats).toHaveAttribute("aria-valuenow", "12");
    // Page Up/Down move a tenth of the range (49 / 10, rounded to a step).
    await page.keyboard.press("PageUp");
    await expect(seats).toHaveAttribute("aria-valuenow", "17");
    await page.keyboard.press("PageDown");
    await expect(seats).toHaveAttribute("aria-valuenow", "12");
    await page.keyboard.press("End");
    await expect(seats).toHaveAttribute("aria-valuenow", "50");
    await page.keyboard.press("Home");
    await expect(seats).toHaveAttribute("aria-valuenow", "1");
    // Right to left: the horizontal arrows swap, and the track runs from the right.
    const field = root.locator(".m-slider").first();
    await field.evaluate((el) => el.setAttribute("dir", "rtl"));
    await page.keyboard.press("ArrowLeft");
    await expect(seats).toHaveAttribute("aria-valuenow", "2");
    await page.keyboard.press("ArrowRight");
    await expect(seats).toHaveAttribute("aria-valuenow", "1");
    const seatsControl = await field.locator(".m-slider-control").boundingBox();
    await page.mouse.click(
      seatsControl.x + 1,
      seatsControl.y + seatsControl.height / 2,
    );
    await expect(seats).toHaveAttribute("aria-valuenow", "50");
    await expect(seats).toBeFocused();
    await field.evaluate((el) => el.removeAttribute("dir"));

    // Range: a group named by the label, each thumb by thumbLabels, with
    // formatted value text, and each thumb limiting the other.
    const group = root.getByRole("group", { name: "Price" });
    const low = group.getByRole("slider", { name: "Minimum price" });
    const high = group.getByRole("slider", { name: "Maximum price" });
    await expect(low).toHaveAttribute("aria-valuetext", "£40");
    await expect(high).toHaveAttribute("aria-valuetext", "£160");
    await expect(low).toHaveAttribute("aria-valuemax", "160");
    await expect(high).toHaveAttribute("aria-valuemin", "40");
    await low.focus();
    await page.keyboard.press("ArrowRight");
    await expect(low).toHaveAttribute("aria-valuetext", "£45");
    await page.keyboard.press("End");
    await expect(low).toHaveAttribute("aria-valuenow", "160");
    await high.focus();
    await page.keyboard.press("Home");
    await expect(high).toHaveAttribute("aria-valuenow", "160");
    await page.keyboard.press("End");
    await expect(high).toHaveAttribute("aria-valuenow", "250");
    await low.focus();
    await page.keyboard.press("Home");
    await expect(low).toHaveAttribute("aria-valuenow", "0");
    await expect(root.getByText("£0 – £250")).toBeVisible();
    // A press on the track moves the nearest thumb; dragging follows the pointer.
    const control = await group.boundingBox();
    const y = control.y + control.height / 2;
    await page.mouse.click(control.x + control.width * 0.2, y);
    await expect(low).toHaveAttribute("aria-valuenow", "50");
    await expect(low).toBeFocused();
    await page.mouse.move(control.x + control.width * 0.98, y);
    await page.mouse.down();
    await page.mouse.move(control.x + control.width * 0.6, y, { steps: 5 });
    await page.mouse.up();
    await expect(high).toHaveAttribute("aria-valuenow", "150");
    await expect(high).toBeFocused();
    // The value reaches a form through hidden inputs.
    await expect(root.locator('input[name="price"]')).toHaveCount(2);
    await expect(root.locator('input[name="price"]').nth(1)).toHaveValue("150");
    // Disabled: out of the tab order and unchanged by a press.
    const discount = root.getByRole("slider", { name: "Discount" });
    await expect(discount).toHaveAttribute("aria-disabled", "true");
    await expect(discount).toHaveAttribute("aria-valuetext", "25%");
    await expect(discount).not.toHaveAttribute("tabindex");
    // The hit area grows to the touch target on coarse pointers.
    await field.evaluate((el) =>
      el.style.setProperty("--m-touch-target", "44px"),
    );
    const hit = await seats.evaluate((el) => {
      const s = getComputedStyle(el, "::before");
      return [parseFloat(s.width), parseFloat(s.height)];
    });
    expect(Math.min(...hit)).toBeGreaterThanOrEqual(44);
    await field.evaluate((el) => el.style.removeProperty("--m-touch-target"));
  },
  async select({ root }) {
    const select = root.getByLabel("Environment", { exact: true });
    await select.selectOption("second");
    await expect(select).toHaveValue("second");
    await expect(root.getByLabel("Unavailable environment")).toBeDisabled();
  },
  async listbox({ page, root }) {
    const button = root.getByRole("button", { name: /^Assigned to/ });
    await expect(button).toHaveAccessibleName(/Wade Cooper/);
    await expect(button).toHaveAccessibleDescription(/Only people/);
    await button.focus();
    // Like a native select: Space or ArrowDown opens; Enter submits the form.
    await page.keyboard.press("Space");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(
      list.getByRole("option", { name: "Devon Webb Support" }),
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
    await expect(button).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(
      list.getByRole("option", { name: /Wade Cooper/ }),
    ).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Selected value")).toHaveText("arlene");
    await expect(button).toBeFocused();
    await button.click();
    await page.getByRole("option", { name: /Tom Cook/ }).click();
    await expect(root.getByLabel("Selected value")).toHaveText("tom");
    await expect(button).toHaveAccessibleName(/Tom Cook/);
  },
  async combobox({ page, root }) {
    const input = root.getByRole("combobox", { name: "Assigned to" });
    await expect(input).toHaveValue("Wade Cooper");
    await expect(input).toHaveAccessibleDescription(/Only people/);
    await input.fill("lind");
    await expect(page.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Selected value")).toHaveText("lindsay");
    await expect(input).toHaveValue("Lindsay Walton");
    await input.fill("zzz");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(root.getByRole("status").first()).toHaveText("No matches");
    await page.keyboard.press("Escape");
    await input.blur();
    await expect(input).toHaveValue("Lindsay Walton");
  },
  async "multi-select"({ page, root }) {
    const input = root.getByRole("combobox", { name: "Labels" });
    const chosen = root.getByLabel("Chosen labels");
    const selected = root.getByRole("list", { name: "Selected Labels" });
    const status = root.getByRole("status").first();
    await expect(input).toHaveAccessibleDescription("Choose any that apply");
    await expect(selected.getByRole("listitem")).toHaveText(["Design"]);
    // Keyboard: typing filters, Enter adds, and the text clears for the next.
    await input.fill("perf");
    await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(1);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(chosen).toHaveText("design, performance");
    await expect(status).toHaveText("Added Performance.");
    await expect(input).toHaveValue("");
    // The list stays open for more, showing every option again; chosen
    // options are selected, and a disabled one can't be chosen.
    const listbox = page.getByRole("listbox");
    await expect(listbox.getByRole("option")).toHaveCount(5);
    await expect(
      listbox.getByRole("option", { name: "Design" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      listbox.getByRole("option", { name: "Security" }),
    ).toHaveAttribute("aria-disabled", "true");
    await accessibility(page, ".m-multi-select");
    await listbox.getByRole("option", { name: "Bug" }).click();
    await expect(chosen).toHaveText("design, performance, bug");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Escape");
    // Hidden inputs submit each value.
    await expect(
      root.locator('input[type="hidden"][name^="labels"]'),
    ).toHaveCount(3);
    // A chip's Remove button removes it and focus moves to the next control.
    await root.getByRole("button", { name: "Remove Performance" }).click();
    await expect(chosen).toHaveText("design, bug");
    await expect(status).toHaveText("Removed Performance.");
    await expect(
      root.getByRole("button", { name: "Remove Bug" }),
    ).toBeFocused();
    // Backspace in an empty input removes the last value.
    await input.focus();
    await page.keyboard.press("Backspace");
    await expect(chosen).toHaveText("design");
    await expect(status).toHaveText("Removed Bug.");
    // Nothing matching is shown and announced.
    await input.fill("zzz");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(status).toHaveText("No matches");
    await page.keyboard.press("Escape");
    // creatable: typed text that matches no option is offered as Add "text".
    const invite = root.getByRole("combobox", { name: "Invite by email" });
    await invite.fill("bo@example.com");
    const add = page.getByRole("option", { name: 'Add "bo@example.com"' });
    await expect(add).toBeVisible();
    await add.click();
    await expect(root.getByLabel("Invites")).toHaveText("bo@example.com");
    await expect(
      root
        .getByRole("list", { name: "Selected Invite by email" })
        .getByRole("listitem"),
    ).toHaveText(["bo@example.com"]);
  },
  async "date-picker"({ page, root }) {
    const trigger = root.getByRole("button", { name: /^Check-in/ });
    const value = root.getByLabel("Check-in value");
    // The trigger is named by the label and the chosen date.
    await expect(trigger).toHaveAccessibleName("Check-in 12 Dec 2026");
    await expect(trigger).toHaveAccessibleDescription(/closed on 24 and 25/);
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Check-in" });
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    // Full date names; locale data differs on a comma after the weekday.
    const full = (name) => new RegExp(`^${name.replace(" ", ",? ")}$`);
    const grid = dialog.getByRole("grid", { name: "December 2026" });
    const day = (name) => grid.getByRole("gridcell", { name: full(name) });
    // Focus starts on the chosen date, which is selected.
    const chosen = day("Saturday 12 December 2026");
    await expect(chosen).toBeFocused();
    await expect(chosen).toHaveAttribute("aria-selected", "true");
    await accessibility(page, ".m-date-picker-panel");
    // Arrows move by day and week; Home and End to the week's edges (Monday start).
    await page.keyboard.press("ArrowRight");
    await expect(day("Sunday 13 December 2026")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(day("Sunday 20 December 2026")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(day("Monday 14 December 2026")).toBeFocused();
    await page.keyboard.press("End");
    await expect(day("Sunday 20 December 2026")).toBeFocused();
    // An unavailable day is marked and can't be chosen.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const closed = day("Thursday 24 December 2026");
    await expect(closed).toBeFocused();
    await expect(closed).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(value).toHaveText("2026-12-12");
    // PageDown moves a month; the heading names the new month.
    await page.keyboard.press("PageDown");
    await expect(
      dialog.getByRole("grid", { name: "January 2027" }),
    ).toBeVisible();
    await expect(
      dialog
        .getByRole("grid")
        .getByRole("gridcell", { name: full("Sunday 24 January 2027") }),
    ).toBeFocused();
    // Enter chooses, closes and returns focus to the trigger.
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(value).toHaveText("2027-01-24");
    await expect(trigger).toHaveAccessibleName("Check-in 24 Jan 2027");
    await expect(root.locator('input[name="check_in"]')).toHaveValue(
      "2027-01-24",
    );
    // The month buttons keep focus; min disables earlier months.
    await trigger.click();
    const previous = dialog.getByRole("button", { name: "Previous month" });
    await previous.click();
    await expect(previous).toBeFocused();
    await expect(
      dialog.getByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    await expect(previous).toBeDisabled();
    await expect(
      dialog
        .getByRole("grid")
        .getByRole("gridcell", { name: full("Monday 30 November 2026") }),
    ).toHaveCount(0);
    // Escape closes and returns focus.
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    // Clear empties the field.
    await trigger.click();
    await dialog.getByRole("button", { name: "Clear" }).click();
    await expect(value).toHaveText("none");
    await expect(trigger).toHaveAccessibleName("Check-in Select a date");
  },
  async "date-range-picker"({ page, root }) {
    const trigger = root.getByRole("button", { name: /^Report period/ });
    const value = root.getByLabel("Period value");
    await expect(trigger).toHaveAccessibleName("Report period Select dates");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Report period" });
    await expect(dialog).toBeVisible();
    const status = dialog.getByRole("status");
    await expect(status).toHaveText("Choose the start date.");
    await accessibility(page, ".m-date-picker-panel");
    // With no range, focus starts on today, kept within max (30 November).
    const start = "2026-11-30";
    await expect(dialog.locator(`[data-date="${start}"]`)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(status).toContainText("Choose the end date.");
    // The lone start is selected and named, and stays rounded until an end.
    const anchor = dialog.locator(`[data-date="${start}"]`);
    await expect(anchor).toHaveAttribute("aria-selected", "true");
    await expect(anchor).toHaveAccessibleName(/, start date$/);
    await expect(anchor).not.toHaveAttribute("data-range");
    await expect(dialog).toBeVisible();
    await expect(value).toHaveText("none");
    // An end before the start swaps them.
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const earlier = "2026-11-28";
    await expect(dialog.locator(`[data-date="${earlier}"]`)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(value).toHaveText(`${earlier} to ${start}`);
    await expect(root.locator('input[name="from"]')).toHaveValue(earlier);
    await expect(root.locator('input[name="to"]')).toHaveValue(start);
    // Reopening shows the range: ends named, days between selected.
    await trigger.click();
    await expect(
      dialog.locator(`[data-date="${earlier}"]`),
    ).toHaveAccessibleName(/, start date$/);
    await expect(dialog.locator(`[data-date="${start}"]`)).toHaveAccessibleName(
      /, end date$/,
    );
    await expect(dialog.locator('[data-range="middle"]')).toHaveCount(1);
    // A preset applies at once and closes.
    const presets = dialog.getByRole("group", { name: "Presets" });
    await presets.getByRole("button", { name: "Last 7 days" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(value).toHaveText("2026-11-24 to 2026-11-30");
    await expect(trigger).toHaveAccessibleName(
      /^Report period 24\s?–\s?30 Nov 2026$/,
    );
  },
  async "time-slots"({ page, root }) {
    const group = root.getByRole("group", { name: "Choose a time" });
    const chosen = root.getByLabel("Chosen time");
    const time = (hhmm) =>
      group.getByRole("radio", { name: new RegExp(`^0?${hhmm}`) });
    await expect(group).toHaveAccessibleDescription(/30-minute appointments/);
    await expect(group.getByRole("radio")).toHaveCount(8);
    await expect(time("9:00")).toHaveAttribute("required", "");
    // Booked slots are shown, disabled and named unavailable.
    await expect(time("9:30")).toBeDisabled();
    await expect(time("9:30")).toHaveAccessibleName(/, unavailable$/);
    // A click chooses; the chosen time is submitted.
    await group.locator(".m-time-slot").nth(2).click();
    await expect(chosen).toHaveText("10:00");
    await expect(time("10:00")).toBeChecked();
    await expect(root.locator('input[name="time"]:checked')).toHaveValue(
      "10:00",
    );
    // Arrow keys move between times, skipping booked ones, with a focus ring.
    await page.keyboard.press("ArrowRight");
    await expect(chosen).toHaveText("10:30");
    expect(
      await group
        .locator(".m-time-slot")
        .nth(3)
        .evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe("solid");
    await page.keyboard.press("ArrowRight");
    await expect(chosen).toHaveText("13:30");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(chosen).toHaveText("09:00");
    // Loading: busy, announced, placeholders and no times to choose.
    const loading = root.getByRole("group", { name: "Times on Friday" });
    await expect(loading).toHaveAttribute("aria-busy", "true");
    await expect(loading.getByRole("status")).toHaveText("Loading times…");
    await expect(loading.getByRole("radio")).toHaveCount(0);
    // Empty: the message is shown and announced.
    const empty = root.getByRole("group", { name: "Times on Saturday" });
    await expect(empty.getByRole("status")).toHaveText(
      "No times available on this day. Try another date.",
    );
    await expect(empty.getByRole("status")).toBeVisible();
  },
  async checkbox({ page, root }) {
    await expect(
      root.getByRole("checkbox", { name: "Comments" }),
    ).toHaveAccessibleDescription(
      "Get notified when someone comments on your post.",
    );
    const input = root.getByRole("checkbox", { name: "Email notifications" });
    await input.focus();
    await page.keyboard.press("Space");
    await expect(input).toBeChecked();
    await input.click();
    await expect(input).not.toBeChecked();
    // An error is linked and marks the box invalid; fixing it keeps focus.
    const terms = root.getByRole("checkbox", { name: /I agree to the terms/ });
    await expect(terms).toHaveAttribute("aria-invalid", "true");
    await expect(terms).toHaveAttribute("required", "");
    await expect(terms).toHaveAccessibleDescription(
      "Agree to the terms to continue",
    );
    await terms.focus();
    await page.keyboard.press("Space");
    await expect(terms).toBeChecked();
    await expect(terms).not.toHaveAttribute("aria-invalid", "true");
    await expect(root.getByText("Agree to the terms to continue")).toHaveCount(
      0,
    );
    await expect(terms).toBeFocused();
  },
  async "error-summary"({ page, root }) {
    const summary = root.getByRole("alert", { name: "There is a problem" });
    const url = page.url();
    // Shown as after a failed submit, but it does not take focus on load.
    await expect(summary).toBeVisible();
    await expect(summary).not.toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([
      "Enter your email address",
      "Choose a plan",
      "Agree to the terms to continue",
    ]);
    // Each link focuses its field, a group's first radio, without a URL change.
    const email = root.getByRole("textbox", { name: "Work email" });
    await summary
      .getByRole("link", { name: "Enter your email address" })
      .click();
    await expect(email).toBeFocused();
    await summary.getByRole("link", { name: "Choose a plan" }).click();
    await expect(
      root.getByRole("group", { name: "Plan" }).getByRole("radio").first(),
    ).toBeFocused();
    await summary.getByRole("link", { name: /Agree to the terms/ }).focus();
    await page.keyboard.press("Enter");
    await expect(
      root.getByRole("checkbox", { name: /I agree to the terms/ }),
    ).toBeFocused();
    expect(page.url()).toBe(url);
    // A failed submit moves focus to the summary, even with the same errors.
    const submit = root.getByRole("button", { name: "Book demo" });
    await submit.click();
    await expect(summary).toBeFocused();
    await email.fill("ana@example.com");
    await expect(summary.getByRole("link")).toHaveCount(2);
    await expect(email).toBeFocused();
    await submit.click();
    await expect(summary).toBeFocused();
    await root.getByRole("radio", { name: /Team/ }).check();
    await root.getByRole("checkbox", { name: /I agree to the terms/ }).check();
    await submit.click();
    await expect(summary).toHaveCount(0);
    await expect(root.getByLabel("Form result")).toHaveText("Booked");
    // It takes focus when it appears again.
    await email.fill("");
    await submit.click();
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([
      "Enter your email address",
    ]);
  },
  async switch({ page, root }) {
    await expect(
      root.getByRole("switch", { name: "Annual billing" }),
    ).toHaveAccessibleDescription("Save 10% when you pay for a year up front.");
    const input = root.getByRole("switch", { name: "Automatic updates" });
    await input.focus();
    await page.keyboard.press("Space");
    await expect(input).toBeChecked();
    await input.click();
    await expect(input).not.toBeChecked();
  },
  async radio({ page, root }) {
    const chosen = root.getByLabel("Chosen options");
    const memory = root.getByRole("group", { name: "Memory" });
    await expect(memory.getByRole("radio", { name: /64 GB/ })).toBeDisabled();
    await memory.getByRole("radio", { name: /32 GB/ }).check();
    await expect(chosen).toHaveText("32 · slate");
    const colour = root.getByRole("group", { name: "Colour" });
    await colour.getByRole("radio", { name: "Slate" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(colour.getByRole("radio", { name: "Sky" })).toBeChecked();
    await expect(chosen).toHaveText("32 · sky");
    const radios = root.getByRole("group", { name: "Plan" }).getByRole("radio");
    await radios.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(radios.nth(1)).toBeChecked();
    await radios.first().click();
    await expect(radios.first()).toBeChecked();
  },
  async rating({ page, root }) {
    const stay = root.getByRole("group", { name: "How was your stay?" });
    const value = root.getByLabel("Stay rating");
    const stars = stay.locator(".m-rating-star");
    const filled = stay.locator(".m-rating-star[data-filled]");
    await expect(stay).toHaveAccessibleDescription("Choose 1 to 5 stars");
    await expect(stay.getByRole("radio")).toHaveCount(5);
    await expect(stay.getByRole("radio", { name: "1 star" })).toHaveAttribute(
      "required",
      "",
    );
    await expect(filled).toHaveCount(0);
    // Pointing previews; leaving shows the value again.
    await stars.nth(2).hover();
    await expect(filled).toHaveCount(3);
    await page.mouse.move(2, 2);
    await expect(filled).toHaveCount(0);
    // A click chooses; the chosen radio is checked and submitted.
    await stars.nth(3).click();
    await expect(value).toHaveText("4");
    await expect(stay.getByRole("radio", { name: "4 stars" })).toBeChecked();
    await expect(filled).toHaveCount(4);
    await expect(root.locator('input[name="stay"]:checked')).toHaveValue("4");
    // Arrow keys change it, as in any radio group, with a visible focus ring.
    await page.mouse.move(2, 2);
    await page.keyboard.press("ArrowRight");
    await expect(value).toHaveText("5");
    await expect(stay.getByRole("radio", { name: "5 stars" })).toBeFocused();
    expect(
      await stars.nth(4).evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe("solid");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(value).toHaveText("3");
    await expect(filled).toHaveCount(3);
    // Named levels: each star takes its label as its name.
    const support = root.getByRole("group", {
      name: "How helpful was support?",
    });
    await expect(
      support.getByRole("radio", { name: "Very good" }),
    ).toBeChecked();
    await support.locator(".m-rating-star").nth(4).click();
    await expect(
      support.getByRole("radio", { name: "Excellent" }),
    ).toBeChecked();
  },
  async tabs({ page, root }) {
    await expect(root.getByRole("tab", { name: "Activity 12" })).toBeVisible();
    const tabs = root.getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(root.getByRole("tabpanel").first()).toContainText("Activity");
    await tabs.first().click();
    await expect(root.getByRole("tabpanel").first()).toContainText("Overview");
    const pills = root.getByRole("tablist", { name: "Account sections" });
    await pills.getByRole("tab", { name: "Billing" }).click();
    await expect(root.getByRole("tabpanel", { name: "Billing" })).toBeVisible();
    // Filter mode: every tab controls one shared element and has no panel.
    const filter = root.getByRole("tablist", { name: "Menu sections" });
    const dishes = root.getByRole("tabpanel", { name: "Dishes" });
    await expect(root.getByRole("tabpanel")).toHaveCount(4);
    for (const tab of await filter.getByRole("tab").all())
      await expect(tab).toHaveAttribute("aria-controls", "menu-results");
    await expect(dishes).toContainText("Blood orange soda");
    await filter.getByRole("tab", { name: "All" }).focus();
    await page.keyboard.press("ArrowRight");
    const mains = filter.getByRole("tab", { name: "Mains" });
    await expect(mains).toBeFocused();
    await expect(mains).toHaveAttribute("aria-selected", "true");
    await expect(dishes).toContainText("Margherita");
    await expect(dishes).not.toContainText("Blood orange soda");
  },
  async kanban({ page, root }) {
    // Kanban (#321): titles move with the arrow keys and a collapsed column
    // opens from its toggle. tests/browser/kanban.spec.mjs covers the rest.
    const board = root.getByRole("region", {
      name: "Agent board",
      exact: true,
    });
    const column = (name) =>
      board.getByRole("region", { name: new RegExp(`^${name}\\b`) });
    const first = column("Ready to claim").getByRole("button", {
      name: "Add search to GitDocs",
    });
    await first.focus();
    await page.keyboard.press("ArrowDown");
    await expect(
      column("Ready to claim").getByRole("link", { name: "Fix table export" }),
    ).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(
      column("In progress").getByRole("button", {
        name: "Write release notes",
      }),
    ).toBeFocused();
    const show = column("Done").getByRole("button", { name: "Show Done" });
    await expect(show).toHaveAttribute("aria-expanded", "false");
    await show.click();
    await expect(
      column("Done").getByRole("button", { name: "Collapse Done" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(column("Done").getByRole("listitem")).toHaveCount(3);
  },
  async workbench({ page, root }) {
    // Picking a row with the keyboard marks it current and shows its detail.
    // tests/browser/workbench.spec.mjs covers the rest.
    const list = root.getByRole("navigation", {
      name: "Requests",
      exact: true,
    });
    const row = list.getByRole("button", { name: /^Desk lamp/ });
    await expect(row).not.toHaveAttribute("aria-current");
    await row.focus();
    await page.keyboard.press("Enter");
    await expect(row).toHaveAttribute("aria-current", "true");
    await expect(list.locator("[aria-current]")).toHaveCount(1);
    await expect(
      root.getByRole("region", { name: "Desk lamp, wrong colour" }),
    ).toContainText("received the black one");
  },
  async accordion({ page, root }) {
    const settings = root.locator(".m-card .m-accordion");
    const header = (name) => settings.getByRole("button", { name });
    const notifications = header("Notifications");
    const security = header("Security");
    const webhooks = header("Webhooks");
    // Headers sit in headings at headingLevel; defaultValue opens one item.
    await expect(
      root.getByRole("heading", { level: 3, name: "Notifications" }),
    ).toBeVisible();
    await expect(notifications).toHaveAttribute("aria-expanded", "true");
    await expect(
      settings.getByRole("region", { name: "Notifications" }),
    ).toContainText("deploy fails");
    await expect(security).toHaveAttribute("aria-expanded", "false");
    const securityPanel = page.locator(
      `#${await security.getAttribute("aria-controls")}`,
    );
    await expect(securityPanel).toBeHidden();
    // Closed panels stay findable: find-in-page fires beforematch and opens them.
    await expect(securityPanel).toHaveAttribute("hidden", "until-found");
    // Arrows, Home and End move between headers and wrap.
    await notifications.focus();
    await page.keyboard.press("ArrowDown");
    await expect(security).toBeFocused();
    await page.keyboard.press("End");
    await expect(webhooks).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(notifications).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(webhooks).toBeFocused();
    await page.keyboard.press("Home");
    await expect(notifications).toBeFocused();
    // Enter opens an item and, by default, closes the others; Space closes it.
    await security.focus();
    await page.keyboard.press("Enter");
    await expect(security).toHaveAttribute("aria-expanded", "true");
    await expect(securityPanel).toBeVisible();
    await expect(securityPanel).not.toHaveAttribute("hidden");
    await expect(notifications).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Space");
    await expect(security).toHaveAttribute("aria-expanded", "false");
    await expect(securityPanel).toBeHidden();
    await expect(security).toBeFocused();
    const webhooksPanel = page.locator(
      `#${await webhooks.getAttribute("aria-controls")}`,
    );
    await webhooksPanel.evaluate((el) =>
      el.dispatchEvent(new Event("beforematch")),
    );
    await expect(webhooks).toHaveAttribute("aria-expanded", "true");
    await expect(webhooksPanel).toContainText("build events");
    // Controlled with multiple: onChange reports every open item.
    const open = root.getByLabel("Open sections");
    await expect(open).toHaveText("shipping");
    const returns = root.getByRole("button", { name: "Returns" });
    await expect(
      root.getByRole("heading", { level: 2, name: "Returns" }),
    ).toBeVisible();
    await returns.click();
    await expect(open).toHaveText("shipping, returns");
    await expect(
      root.getByRole("region", { name: "Shipping and delivery" }),
    ).toBeVisible();
    await expect(root.getByRole("region", { name: "Returns" })).toBeVisible();
    await root.getByRole("button", { name: "Shipping and delivery" }).click();
    await expect(open).toHaveText("returns");
  },
  async segmented({ page, root }) {
    const button = root.getByRole("button", { name: "Activity" });
    await button.focus();
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await root.getByRole("button", { name: "Overview" }).click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
  },
  async appearance({ page, root }) {
    await root.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-mortar-appearance",
      "dark",
    );
    const light = root.getByRole("button", { name: "Light", exact: true });
    await light.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute(
      "data-mortar-appearance",
      "light",
    );
  },
  async menu({ page, root }) {
    const opener = root.getByRole("button", { name: "Actions" });
    await opener.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(opener).toBeFocused();
    // Icon-only trigger keeps its label as the accessible name; sections are labelled groups.
    const more = root.getByRole("button", { name: "More options" });
    await more.click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("group", { name: "Project" })).toBeVisible();
    await expect(menu.getByRole("separator")).toHaveCount(1);
    await menu.getByRole("menuitem", { name: /Edit/ }).click();
    await expect(root.getByLabel("Menu choice")).toHaveText("edit");
    await expect(menu).toHaveCount(0);
    await more.click();
    await menu.getByRole("menuitem", { name: "Documentation" }).click();
    await expect(page).toHaveURL(/#docs$/);
  },
  async popover({ page, root }) {
    const filters = root.getByRole("button", { name: "Filters" });
    await filters.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("group", { name: "Filter orders" });
    await expect(panel).toBeVisible();
    await expect(filters).toHaveAttribute("aria-expanded", "true");
    // Focus moves into the panel; Escape closes it and returns focus.
    expect(
      await panel.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
    // Headless UI's focus sentinels (aria-hidden buttons that hand Tab on
    // around the open panel) are library internals that axe reports as
    // focusable-but-hidden; everything else on the page is checked.
    await accessibility(page, ".m-popover", {
      exclude: ['[id^="headlessui-focus-sentinel"]'],
    });
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(filters).toBeFocused();
    // The function form's close: Apply closes the panel.
    await filters.click();
    await panel.getByLabel("Refunded").check();
    await panel.getByRole("button", { name: "Apply filters" }).click();
    await expect(panel).toHaveCount(0);
    await expect(root.getByLabel("Popover choice")).toHaveText("filtered");
    // Icon-only: the label names the button and the panel; a click outside closes it.
    const details = root.getByRole("button", { name: "Plan details" });
    await details.click();
    const plan = page.getByRole("group", { name: "Plan details" });
    await expect(plan).toContainText("Team plan");
    await page.mouse.click(2, 2);
    await expect(plan).toHaveCount(0);
  },
  async tooltip({ page, root }) {
    const archive = root.getByRole("button", { name: "Archive project" });
    const share = root.getByRole("button", { name: "Share" });
    // Hidden until asked for; the icon-only button is already named by the
    // same text, so it isn't described twice.
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(archive).not.toHaveAttribute("aria-describedby");
    await expect(share).toHaveAccessibleDescription(
      "Sends a copy to every member",
    );
    // Keyboard focus shows it at once; Escape dismisses it, focus stays.
    await page.keyboard.press("Tab");
    while (!(await archive.evaluate((el) => el === document.activeElement)))
      await page.keyboard.press("Tab");
    const tip = page.getByRole("tooltip", { name: "Archive project" });
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(archive).toBeFocused();
    // Hover shows it after the delay, and the pointer can move onto it.
    await share.hover();
    const hint = page.getByRole("tooltip", {
      name: "Sends a copy to every member",
    });
    await expect(hint).toBeVisible();
    const box = await hint.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 4,
    });
    await expect(hint).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(hint).toBeHidden();
  },
  async dialog({ page, component, root }) {
    await openOverlay(page, component, root);
  },
  async chip({ page, root }) {
    const chip = root.getByRole("button", { name: /Status/ });
    await chip.focus();
    await page.keyboard.press("Space");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "false");
  },
  async feedback({ page, root }) {
    const yes = root.getByRole("button", { name: "Yes", exact: true });
    await yes.focus();
    await page.keyboard.press("Enter");
    await expect(yes).toHaveAttribute("aria-pressed", "true");
    await root.getByRole("button", { name: "No", exact: true }).click();
    await expect(yes).toHaveAttribute("aria-pressed", "false");
  },
  async "code-tabs"({ page, root }) {
    const tabs = root.getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(root.getByRole("tabpanel")).toContainText("pnpm add");
    await tabs.first().click();
    await expect(root.getByRole("tabpanel")).toContainText("npm i");
  },
  async save({ page, root }) {
    const button = root.getByRole("button", { name: "Save changes" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(root.locator(".m-save-bar")).toHaveCount(0);
  },
  async toast({ root, component }) {
    if (component.export === "Toast") {
      await root.getByRole("button", { name: "Update", exact: true }).click();
      await expect(root.getByLabel("Action result")).toHaveText("completed");
    } else {
      await root.getByRole("button", { name: "Show toast" }).click();
      await expect(root.locator(".m-toast")).toHaveCount(2);
      await root.getByRole("button", { name: "Dismiss Copied URL" }).click();
      await expect(root.locator(".m-toast")).toHaveCount(1);
    }
  },
  async pagination({ page, root }) {
    const simple = root.getByRole("navigation", { name: "Pagination" });
    await expect(
      simple.getByRole("button", { name: "Previous" }),
    ).toBeDisabled();
    const next = simple.getByRole("button", { name: "Next" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(simple).toContainText("Page 2 of 5");
    // Reaching the first page keeps focus on Previous instead of the body.
    const previous = simple.getByRole("button", { name: "Previous" });
    await previous.focus();
    await page.keyboard.press("Enter");
    await expect(simple).toContainText("Page 1 of 5");
    await expect(previous).toBeFocused();
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(simple).toContainText("Page 1 of 5");
    const results = root.getByRole("navigation", { name: "Results pages" });
    await expect(
      results.getByRole("button", { name: "Page 6" }),
    ).toHaveAttribute("aria-current", "page");
    await results.getByRole("button", { name: "Page 12" }).click();
    await expect(results).toContainText("Showing 111 to 114 of 114 results");
    await expect(results.getByRole("button", { name: "Next" })).toBeDisabled();
  },
  async faq({ page, root }) {
    const summary = root.locator("summary");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(root.locator("details")).toHaveAttribute("open", "");
    await summary.click();
    await expect(root.locator("details")).not.toHaveAttribute("open");
  },
  async pricing({ root }) {
    await root.getByRole("button", { name: "Annual" }).click();
    await expect(root).toContainText("$16");
    await root.getByRole("button", { name: "Monthly" }).click();
    await expect(root).toContainText("$20");
  },
  async newsletter({ root: preview }) {
    // The preview also shows the centred panel; exercise the first form.
    const root = preview.locator(".m-newsletter").first();
    // The status region is mounted before the message so it is announced.
    const status = root.getByRole("status");
    await expect(status).toHaveText("");
    await root.getByLabel("Email address").fill("reader@example.com");
    await root.getByRole("button", { name: "Subscribe" }).click();
    await expect(preview.getByLabel("Action result")).toHaveText("completed");
    await expect(status).toHaveText("Thanks. Check your inbox to confirm.");
    // The panel variant keeps the same labelled field and status region.
    const panel = preview.locator('.m-newsletter[data-variant="panel"]');
    await expect(panel.getByLabel("Email address")).toBeVisible();
    await expect(panel.getByRole("status")).toHaveText("");
  },
  async providers({ page, root }) {
    const group = root.getByRole("group", { name: "Sign in with" });
    const google = group.getByRole("button", { name: "Continue with Google" });
    await group.getByRole("button", { name: "Continue with GitHub" }).focus();
    await page.keyboard.press("Tab");
    await expect(google).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Chosen provider")).toHaveText("google");
    await root.getByRole("button", { name: "SSO", exact: true }).click();
    await expect(root.getByLabel("Chosen provider")).toHaveText("sso");
  },
  async password({ page, root }) {
    const field = root.getByLabel("Password", { exact: true });
    const toggle = root
      .locator(".m-password")
      .first()
      .getByRole("button", { name: "Show password" });
    await expect(field).toHaveAttribute("type", "password");
    await expect(field).toHaveAttribute("autocomplete", "current-password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await field.fill("hunter2");
    // A pointer press shows the password and leaves focus in the field.
    await toggle.click();
    await expect(field).toHaveAttribute("type", "text");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(field).toBeFocused();
    await page.keyboard.type("!");
    await expect(field).toHaveValue("hunter2!");
    // From the keyboard, the toggle keeps its own focus.
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(field).toHaveAttribute("type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(toggle).toBeFocused();
    // New password: requirements are listed up front and update as you type.
    const created = root.getByLabel("New password");
    await expect(created).toHaveAttribute("autocomplete", "new-password");
    const rules = root.getByRole("list", { name: "Password requirements" });
    await expect(rules.getByRole("listitem")).toHaveText([
      "At least 12 characters, not met",
      "Upper and lower case letters, not met",
      "A number or symbol, not met",
    ]);
    const status = root.locator(".m-password").nth(1).getByRole("status");
    await expect(status).toHaveText("");
    await created.fill("Abc");
    await expect(rules.getByRole("listitem").nth(1)).toHaveText(
      "Upper and lower case letters, met",
    );
    // Partial progress is not announced.
    await expect(status).toHaveText("");
    await created.pressSequentially("defghij9k");
    await expect(rules.getByRole("listitem")).toHaveText([
      "At least 12 characters, met",
      "Upper and lower case letters, met",
      "A number or symbol, met",
    ]);
    await expect(status).toHaveText("All password requirements met.");
    await expect(
      root.getByRole("meter", { name: "Password strength" }),
    ).toHaveAttribute("aria-valuetext", "Strong");
    await created.press("Backspace");
    await created.press("Backspace");
    await expect(status).toHaveText(
      "Password no longer meets every requirement.",
    );
    // Paste is never blocked.
    await created.fill("");
    await created.focus();
    await page.keyboard.insertText("Pasted-Password-1");
    await expect(created).toHaveValue("Pasted-Password-1");
  },
  async code({ page, root }) {
    const field = root.getByLabel("Verification code");
    const cells = root.locator(".m-code-input").first().locator(".m-code-cell");
    await expect(field).toHaveAttribute("autocomplete", "one-time-code");
    await expect(field).toHaveAttribute("inputmode", "numeric");
    await expect(field).toHaveAccessibleDescription(
      "Enter the 6-digit code we sent to ana@example.com.",
    );
    await expect(cells).toHaveCount(6);
    await field.focus();
    // Digits only: letters are dropped as you type.
    await page.keyboard.type("1a2b3");
    await expect(field).toHaveValue("123");
    await expect(cells.nth(2)).toHaveText("3");
    await expect(cells.nth(3)).toHaveAttribute("data-active", "true");
    await page.keyboard.press("Backspace");
    await expect(field).toHaveValue("12");
    await expect(cells.nth(2)).toHaveText("");
    await expect(root.getByLabel("Completed code")).toHaveText("none");
    // Pasting a formatted code fills every cell and completes once.
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText("987 654");
    await expect(field).toHaveValue("987654");
    await expect(cells).toHaveText(["9", "8", "7", "6", "5", "4"]);
    await expect(root.getByLabel("Completed code")).toHaveText("987654");
    // Extra characters beyond the length are ignored.
    await page.keyboard.type("3");
    await expect(field).toHaveValue("987654");
    // Recovery codes accept letters and are upper-cased.
    const recovery = root.getByLabel("Recovery code");
    await expect(recovery).toHaveAttribute("inputmode", "text");
    await recovery.focus();
    await page.keyboard.insertText("ab12-cd34");
    await expect(recovery).toHaveValue("AB12CD34");
  },
  async "sign-in"({ page, root }) {
    const provider = root.getByRole("button", { name: "Continue with GitHub" });
    await provider.focus();
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Action result")).toHaveText("completed");
    const field = root.getByLabel("Email address");
    await root.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(root.getByLabel("Submitted email")).toHaveText("none");
    await field.fill("not-an-email");
    await field.press("Enter");
    await expect(root.getByLabel("Submitted email")).toHaveText("none");
    await expect(field).toBeFocused();
    await field.fill("person@example.com");
    await expect(field).toHaveValue("person@example.com");
    await field.press("Enter");
    await expect(root.getByLabel("Submitted email")).toHaveText(
      "person@example.com",
    );
  },
  async chart({ page, root: preview }) {
    const chart = preview.locator(".m-chart").first();
    const plot = chart.locator(".m-chart-plot");
    const live = chart.locator("[aria-live=polite]");
    const tooltip = chart.locator(".m-chart-tooltip");
    // Every series is named in a legend, so identity never depends on colour.
    await expect(chart.getByRole("list", { name: "Legend" })).toBeVisible();
    // Keyboard: the plot takes focus; arrows move a tooltip that is announced.
    await plot.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("Jan");
    await expect(live).toHaveText(/^Jan: Pro \$42k/);
    await page.keyboard.press("End");
    await expect(live).toHaveText(/^Jun: /);
    await page.keyboard.press("ArrowLeft");
    await expect(live).toHaveText(/^May: /);
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    // The table view shows the same rows with formatted values, and back.
    await chart.getByRole("button", { name: "Show data" }).click();
    const table = chart.getByRole("table");
    await expect(table).toBeVisible();
    await expect(table.getByRole("rowheader", { name: "Jun" })).toBeVisible();
    await expect(table).toContainText("$56k");
    await chart.getByRole("button", { name: "Show chart" }).click();
    await expect(plot).toBeVisible();
  },
  async "data-grid"({ page, root: preview }) {
    const grid = preview.locator(".m-data-grid").first();
    const body = grid.locator("tbody tr:not(.m-data-grid-spacer)");
    // Virtualized: 100,000 rows, only a window of them in the DOM.
    await expect(grid.locator("table")).toHaveAttribute(
      "aria-rowcount",
      "100001",
    );
    expect(await body.count()).toBeLessThan(100);
    const scroll = grid.locator(".m-table-scroll");
    await scroll.evaluate((el) => (el.scrollTop = 2_000_000));
    await expect(body.first()).not.toHaveAttribute("aria-rowindex", "2");
    expect(await body.count()).toBeLessThan(100);
    await scroll.evaluate((el) => (el.scrollTop = 0));
    // Sort from the keyboard, then shift-click to add a second level.
    const amount = grid.getByRole("columnheader", { name: /^Amount/ });
    await grid.getByRole("button", { name: /^Amount/ }).focus();
    await page.keyboard.press("Enter");
    await expect(amount).toHaveAttribute("aria-sort", "ascending");
    await grid
      .getByRole("button", { name: /^Customer/ })
      .click({ modifiers: ["Shift"] });
    await expect(amount).toHaveAttribute("aria-sort", "ascending");
    await expect(
      grid.locator("th[data-key=customer] .m-sort-order"),
    ).toContainText("2");
    // Search and filter report the matching count; no match offers a reset.
    const status = grid.getByRole("status");
    await grid.getByLabel("Search").fill("Hooli");
    await expect(status).toHaveText("12500 matching invoices");
    await grid.getByLabel("Status").selectOption("paid");
    await expect(status).toHaveText("3125 matching invoices");
    await grid.getByLabel("Search").fill("no such customer");
    await grid.getByRole("button", { name: "Clear filters" }).click();
    await expect(grid.getByLabel("Search")).toHaveValue("");
    await expect(grid.getByLabel("Status")).toHaveValue("");
    // Selection shows the bulk bar and clears again.
    const first = body.first();
    await first.getByRole("checkbox").check();
    await expect(grid.getByText("1 selected")).toBeVisible();
    await grid.getByRole("button", { name: "Clear selection" }).click();
    await expect(first.getByRole("checkbox")).not.toBeChecked();
    // The Columns menu hides a column.
    await grid.getByRole("button", { name: "Columns" }).click();
    await page.getByRole("checkbox", { name: "Issued" }).uncheck();
    await page.keyboard.press("Escape");
    await expect(grid.locator("th[data-key=issued]")).toHaveCount(0);
    // The paged grid moves between pages.
    const paged = preview.locator(".m-data-grid").nth(1);
    await expect(paged.getByText("Showing 1 to 25 of 240")).toBeVisible();
    await paged.getByRole("button", { name: "Next" }).click();
    await expect(paged.getByText("Showing 26 to 50 of 240")).toBeVisible();
    // Resizable columns: from the keyboard, then by dragging the edge.
    const detailed = preview.locator(".m-data-grid").nth(2);
    const customer = detailed.locator("th[data-key=customer]");
    const handle = detailed.getByRole("separator", {
      name: "Resize Customer",
    });
    const width = () =>
      customer.evaluate((el) => Math.round(el.getBoundingClientRect().width));
    // The header keeps its own name; the separator is named separately.
    await expect(
      detailed.getByRole("columnheader", { name: "Customer", exact: true }),
    ).toHaveCount(1);
    // A grid shown after being hidden (a closed tab or dialog) lays out
    // normally: nothing measured while hidden collapses its columns.
    await detailed.evaluate((el) => (el.style.display = "none"));
    await page.waitForTimeout(100);
    await detailed.evaluate((el) => (el.style.display = ""));
    await expect(detailed.locator("table")).not.toHaveAttribute("data-resized");
    expect(await width()).toBeGreaterThan(60);
    const before = await width();
    await handle.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(width).toBe(before + 16);
    await expect(handle).toHaveAttribute("aria-valuenow", String(before + 16));
    await page.keyboard.press("Shift+ArrowLeft");
    await expect.poll(width).toBe(before - 48);
    // Every column now has a width: the others kept theirs.
    await expect(detailed.locator("table")).toHaveAttribute(
      "data-resized",
      "true",
    );
    // Every shown column kept a real width, including next to a column the
    // narrow grid hides by priority (Issued): none collapsed to nothing.
    const widths = await detailed
      .locator("thead th[data-key]:not([data-key^='__'])")
      .evaluateAll((cells) =>
        cells
          .filter((cell) => getComputedStyle(cell).display !== "none")
          .map((cell) => [
            cell.dataset.key,
            cell.getBoundingClientRect().width,
          ]),
      );
    for (const [key, w] of widths) expect(w, key).toBeGreaterThan(60);
    // The first resize brought Amount (maxWidth 140) within its limit.
    const amountHead = detailed.locator("th[data-key=amount]");
    expect(
      await amountHead.evaluate((el) => el.getBoundingClientRect().width),
    ).toBeLessThanOrEqual(140.5);
    await expect(detailed.locator("td[data-key=amount]").first()).toBeVisible();
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {
      steps: 4,
    });
    await page.mouse.up();
    await expect.poll(width).toBe(before + 12);
    // The minimum holds.
    await handle.focus();
    await page.keyboard.press("Home");
    await expect.poll(width).toBe(64);
    // Expandable rows: one opens by default, a draft has no toggle.
    const open = detailed.getByRole("button", {
      name: "Details for INV-000002",
    });
    await expect(open).toHaveAttribute("aria-expanded", "true");
    const panel = detailed.locator(
      `#${await open.getAttribute("aria-controls")}`,
    );
    await expect(panel).toContainText("Amount due");
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toHaveCount(0);
    await expect(open).toBeFocused();
    await open.press("Enter");
    await expect(open).toHaveAttribute("aria-expanded", "true");
    await expect(
      detailed.getByRole("button", { name: "Details for INV-000001" }),
    ).toHaveCount(0);
  },
  async "table-sort"({ page, root: preview }) {
    // The preview also shows a grouped table; exercise the first (paginated) one.
    const root = preview.locator(".m-data-table").first();
    const names = root.locator("tbody th[scope=row]");
    const header = root.getByRole("columnheader", { name: "Name" });
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await expect(names).toHaveText(["Acme", "Northwind", "Zephyr"]);
    const sortName = root.getByRole("button", { name: "Name", exact: true });
    await sortName.focus();
    await page.keyboard.press("Enter");
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await expect(names).toHaveText(["Zephyr", "Northwind", "Acme"]);
    await root.getByRole("button", { name: "Requests", exact: true }).click();
    await expect(header).toHaveAttribute("aria-sort", "none");
    await expect(
      root.getByRole("columnheader", { name: "Requests" }),
    ).toHaveAttribute("aria-sort", "ascending");
    await expect(names).toHaveText(["Acme", "Zephyr", "Northwind"]);
    const select = root.getByRole("checkbox", { name: "Select Zephyr" });
    await select.click();
    await expect(select).toBeChecked();
    await expect(root.getByText("1 selected")).toBeVisible();
    const edit = root.getByRole("button", { name: "Edit Acme", exact: true });
    await edit.click();
    await expect(root.getByText("Page 2 of 3")).toBeVisible();
    await expect(page).not.toHaveURL(/#project-acme$/);
    await root.getByRole("button", { name: "Previous" }).click();
    await edit.focus();
    await page.keyboard.press("Enter");
    await expect(root.getByText("Page 2 of 3")).toBeVisible();
    await root.getByRole("link", { name: "Acme" }).click();
    await expect(page).toHaveURL(/#project-acme$/);
    // Grouped rows: groups keep first-appearance order and sort within themselves.
    const grouped = preview.locator(".m-data-table").nth(1);
    const people = grouped.locator("tbody th[scope=row]");
    await expect(grouped.locator(".m-table-group th")).toHaveText([
      "Edinburgh",
      "London",
    ]);
    await expect(people).toHaveText([
      "Courtney Henry",
      "Lindsay Walton",
      "Leonard Krasner",
      "Tom Cook",
      "Whitney Francis",
    ]);
    await grouped.getByRole("button", { name: "Name", exact: true }).click();
    await expect(people).toHaveText([
      "Lindsay Walton",
      "Courtney Henry",
      "Whitney Francis",
      "Tom Cook",
      "Leonard Krasner",
    ]);
    await grouped.getByRole("checkbox", { name: "Select all rows" }).click();
    await expect(grouped.getByText("5 selected")).toBeVisible();
  },
  async navbar({ page, root, component }) {
    // The Navbar preview also shows inverse and accent bars; the first is the subject.
    const bar = root.locator(".m-navbar").first();
    const nav = bar.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // A group opens a dropdown panel from the bar: keyboard opens, Escape
    // closes and returns focus to the trigger.
    const groupName =
      component.export === "StackedShell" ? "Projects" : "Reports";
    const firstItem =
      component.export === "StackedShell" ? /Website relaunch/ : /Revenue/;
    const group = nav.getByRole("button", { name: groupName });
    await page.setViewportSize({ width: 1280, height: 900 });
    await group.focus();
    await page.keyboard.press("Enter");
    await expect(group).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("link", { name: firstItem })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(group).toHaveAttribute("aria-expanded", "false");
    await expect(group).toBeFocused();

    await page.setViewportSize({ width: 390, height: 900 });
    const opener = bar.getByRole("button", { name: "Menu", exact: true });
    await expect(nav).toBeHidden();
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(opener).toHaveAttribute("aria-expanded", "true");
    await expect(nav).toBeVisible();
    // Inside the narrow menu a group opens too, and choosing an item closes the menu.
    await group.click();
    await page.getByRole("link", { name: firstItem }).click();
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await opener.click();
    await nav.getByRole("link", { name: "Team" }).click();
    await expect(page).toHaveURL(/#team$/);
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await expect(nav).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 900 });

    if (component.export === "StackedShell") {
      // The second row: page tabs named by their label, after the bar.
      const tabs = root.getByRole("navigation", { name: "Dashboard sections" });
      await expect(
        tabs.getByRole("link", { name: "Overview" }),
      ).toHaveAttribute("aria-current", "page");
      return;
    }
    // A group holding the current page is marked current on its trigger.
    const inverse = root.locator('.m-navbar[data-tone="inverse"]');
    await expect(inverse.locator(".m-flyout")).toHaveAttribute(
      "data-current",
      "true",
    );
    // Accent: the accent fill with on-accent links, the same pair the brand
    // contract guarantees at 4.5:1. The current page's pill reverses that
    // pair: on-accent fill, accent text.
    const accent = root.locator('.m-navbar[data-tone="accent"]');
    const [fill, onAccent, link, current] = await accent.evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--m-on-accent)";
      probe.style.backgroundColor = "var(--m-accent)";
      el.append(probe);
      const resolved = getComputedStyle(probe);
      const pill = el.querySelector('nav a[aria-current="page"]');
      const out = [
        resolved.backgroundColor,
        resolved.color,
        getComputedStyle(el.querySelector("nav a:not([aria-current])")).color,
        pill && {
          background: getComputedStyle(pill).backgroundColor,
          color: getComputedStyle(pill).color,
        },
      ];
      probe.remove();
      return out;
    });
    expect(
      await accent.evaluate((el) => getComputedStyle(el).backgroundColor),
    ).toBe(fill);
    expect(link).toBe(onAccent);
    if (current) expect(current).toEqual({ background: onAccent, color: fill });
  },
  async calendar({ page, root }) {
    const calendar = root.locator(".m-calendar").first();
    const day = (name) =>
      calendar.getByRole("button", { name: new RegExp(`^${name}`) });
    await expect(calendar.locator('[tabindex="0"]')).toHaveCount(1);
    await expect(
      calendar.getByRole("gridcell", { selected: true }),
    ).toHaveCount(1);
    await day("Tuesday, 20 October 2026").focus();
    await page.keyboard.press("ArrowRight");
    await expect(day("Wednesday, 21 October 2026")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(day("Wednesday, 28 October 2026")).toBeFocused();
    await page.keyboard.press("End");
    await expect(day("Sunday, 1 November 2026")).toBeFocused();
    await expect(
      calendar.getByRole("heading", { name: "November 2026" }),
    ).toBeVisible();
    await page.keyboard.press("PageUp");
    await expect(day("Thursday, 1 October 2026")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(root.getByLabel("Selected date")).toHaveText("2026-10-01");
    await expect(day("Thursday, 1 October 2026")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await calendar.getByRole("button", { name: "Next month" }).click();
    await expect(
      calendar.getByRole("heading", { name: "November 2026" }),
    ).toBeVisible();
    await expect(calendar.locator('[tabindex="0"]')).toHaveCount(1);
    // A changed `selected` prop brings its month into view with the day focusable.
    await root.getByRole("button", { name: "Select 3 December" }).click();
    await expect(
      calendar.getByRole("heading", { name: "December 2026" }),
    ).toBeVisible();
    await expect(day("Thursday, 3 December 2026")).toHaveAttribute(
      "tabindex",
      "0",
    );
    // The full variant names each day's events through aria-describedby.
    const busy = root
      .locator(".m-calendar")
      .nth(1)
      .getByRole("button", { name: "Tuesday, 20 October 2026, 3 events" });
    await expect(busy).toHaveAccessibleDescription(
      /10:00 Customer call.*15:00 Team retro.*\+1 more/,
    );
    // Week view: labelled day sections, selectable events, paging and the view switcher.
    const week = root.locator(".m-calendar").nth(2);
    // The header (title, switcher, arrows) must stay within the calendar on phones.
    await page.setViewportSize({ width: 390, height: 900 });
    const next = week.getByRole("button", { name: "Next week" });
    const [box, nextBox] = await Promise.all([
      week.boundingBox(),
      next.boundingBox(),
    ]);
    expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(
      box.x + box.width + 1,
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      /19\s.\s25 October 2026/,
    );
    // Days are named groups, not seven landmarks.
    await expect(week.getByRole("region")).toHaveCount(0);
    const tuesday = week.getByRole("group", {
      name: "Tuesday, 20 October 2026",
    });
    await expect(tuesday.getByRole("listitem")).toHaveCount(3);
    // Title and time are separate words in the event's name.
    await tuesday
      .getByRole("button", { name: "Design review 10:30–12:00", exact: true })
      .click();
    await expect(root.getByLabel("Opened event")).toHaveText("Design review");
    await expect(
      week.getByRole("heading", { name: "Wednesday, 21 October 2026" }),
    ).toHaveAttribute("aria-current", "date");
    await week.getByRole("button", { name: "Next week" }).click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      /26 October\s.\s1 November 2026/,
    );
    await expect(
      week.getByRole("button", { name: /Board prep/ }),
    ).toBeVisible();
    await week.getByRole("button", { name: "Previous week" }).click();
    await week
      .getByRole("group", { name: "Calendar view" })
      .getByRole("button", { name: "Day" })
      .click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      "Tuesday, 20 October 2026",
    );
    await week.getByRole("button", { name: "Next day" }).click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      "Wednesday, 21 October 2026",
    );
    await expect(
      week.getByRole("list", { name: "All day" }).getByText("Offsite"),
    ).toBeVisible();
    // Year view: twelve months, one tab stop, arrows cross month boundaries.
    await week
      .getByRole("group", { name: "Calendar view" })
      .getByRole("button", { name: "Year" })
      .click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText("2026");
    await expect(week.getByRole("heading", { level: 3 })).toHaveCount(12);
    await expect(week.locator('[tabindex="0"]')).toHaveCount(1);
    const yearDay = (name) =>
      week.getByRole("button", { name: new RegExp(`^${name}`) });
    await expect(yearDay("Tuesday, 20 October 2026")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await yearDay("Saturday, 31 October 2026").focus();
    await page.keyboard.press("ArrowRight");
    await expect(yearDay("Sunday, 1 November 2026")).toBeFocused();
    await page.keyboard.press("PageDown");
    await expect(yearDay("Tuesday, 1 December 2026")).toBeFocused();
    await week.getByRole("button", { name: "Next year" }).click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText("2027");
    await expect(week.locator('[tabindex="0"]')).toHaveCount(1);
    // One current date across views: months paged in the month view carry
    // over to the week view (it used to show the week it started on).
    const switchTo = (name) =>
      week
        .getByRole("group", { name: "Calendar view" })
        .getByRole("button", { name })
        .click();
    await switchTo("Month");
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      "December 2027",
    );
    for (let i = 0; i < 3; i++)
      await week.getByRole("button", { name: "Next month" }).click();
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      "March 2028",
    );
    await switchTo("Week");
    await expect(week.getByRole("heading", { level: 2 })).toHaveText(
      /28 February\s.\s5 March 2028/,
    );
    await switchTo("Year");
    await expect(week.getByRole("heading", { level: 2 })).toHaveText("2028");
    // Agenda: the selected day's meetings, in time order, follow the selection.
    const small = root.locator(".m-calendar").nth(3);
    const agenda = small.getByRole("region", { name: /^Schedule for/ });
    await expect(agenda).toHaveAccessibleName(
      "Schedule for Wednesday, 21 October 2026",
    );
    await expect(agenda.getByRole("listitem")).toHaveCount(2);
    await expect(agenda.getByRole("button").first()).toHaveAccessibleName(
      "Michael Foster 09:00–10:00",
    );
    // Wide: the agenda sits beside the month; narrow: below it.
    const [monthBox, agendaBox] = await Promise.all([
      small.locator(".m-calendar-main").boundingBox(),
      agenda.boundingBox(),
    ]);
    expect(agendaBox.x).toBeGreaterThan(monthBox.x + monthBox.width - 1);
    await small
      .getByRole("button", { name: /^Thursday, 22 October 2026/ })
      .click();
    await expect(agenda).toHaveAccessibleName(
      "Schedule for Thursday, 22 October 2026",
    );
    await agenda.getByRole("button", { name: /Dries Vincent/ }).click();
    await expect(root.getByLabel("Opened event")).toHaveText("Dries Vincent");
    await small
      .getByRole("button", { name: /^Friday, 23 October 2026/ })
      .focus();
    await page.keyboard.press("Enter");
    await expect(agenda.getByText("No events")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 900 });
    const [narrowMonth, narrowAgenda] = await Promise.all([
      small.locator(".m-calendar-main").boundingBox(),
      agenda.boundingBox(),
    ]);
    expect(narrowAgenda.y).toBeGreaterThan(
      narrowMonth.y + narrowMonth.height - 1,
    );
    await page.setViewportSize({ width: 1280, height: 900 });
  },
  async product({ page, root }) {
    const bag = root.getByLabel("Bag", { exact: true });
    const thumbs = root.getByRole("group", { name: "Product images" });
    const second = thumbs.getByRole("button", { name: /Show image 2 of 3/ });
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(
      root.locator(
        ".m-product-gallery:not([data-gallery]) > .m-product-image img",
      ),
    ).toHaveAttribute("alt", "Natural canvas tote bag, in use");
    // Options are native radio groups: arrow keys move the choice.
    const sizes = root.getByRole("group", { name: "Size" });
    await sizes.getByRole("radio", { name: "Large" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(sizes.getByRole("radio", { name: "Small" })).toBeChecked();
    await expect(sizes.getByRole("radio", { name: "Travel" })).toBeDisabled();
    // Black swaps the gallery to the black tote's photos, from the first one.
    await root.getByRole("radio", { name: "Black" }).check();
    await expect(
      root.locator(
        ".m-product-gallery:not([data-gallery]) > .m-product-image img",
      ),
    ).toHaveAttribute("alt", "Black canvas tote bag, front");
    await expect(
      thumbs.getByRole("button", { name: /Show image 1 of 2/ }),
    ).toHaveAttribute("aria-pressed", "true");
    const add = root.getByRole("button", { name: "Add to bag" });
    await expect(add).toHaveAttribute("type", "submit");
    await add.click();
    await expect(bag).toHaveText("1 added · black · small");
  },
  async filters({ page, root }) {
    const applied = root.getByLabel("Applied filters");
    await expect(applied).toHaveText("colour: black");
    const colour = root.getByRole("group", { name: "Colour" });
    const sage = colour.getByRole("checkbox", { name: /Sage/ });
    await sage.focus();
    await page.keyboard.press("Space");
    await expect(applied).toHaveText("colour: black, sage");
    const chips = root.getByRole("group", { name: "Active filters" });
    await chips.getByRole("button", { name: "Remove Black" }).click();
    await expect(applied).toHaveText("colour: sage");
    // Focus moves to the chip that took the removed one's place.
    await expect(
      chips.getByRole("button", { name: "Remove Sage" }),
    ).toBeFocused();
    await expect(
      colour.getByRole("checkbox", { name: /Black/ }),
    ).not.toBeChecked();
    // Clear all is one change: a consumer that replaces its state with the
    // value it receives clears every facet, not just the last one.
    await root.getByRole("checkbox", { name: /Kitchen/ }).check();
    await expect(applied).toHaveText("colour: sage; category: kitchen");
    await root.getByRole("button", { name: "Clear all" }).click();
    await expect(applied).toHaveText("none");
    await expect(chips).toHaveCount(0);
    await expect(root.locator("summary").first()).toBeFocused();
    // Facets are native disclosures.
    await root.locator("summary", { hasText: "Category" }).click();
    await expect(root.getByRole("checkbox", { name: /Kitchen/ })).toBeHidden();
  },
  async cart({ root }) {
    const count = root.getByLabel("Bag count");
    await expect(count).toHaveText("3");
    await root.getByLabel("Quantity, Stoneware mug").selectOption("4");
    await expect(count).toHaveText("5");
    await root.getByRole("button", { name: "Remove Canvas tote" }).click();
    await expect(root.getByRole("link", { name: "Canvas tote" })).toHaveCount(
      0,
    );
    await expect(count).toHaveText("4");
    // Focus stays in the cart: on the line that moved up, then the empty state.
    const removeMug = root.getByRole("button", {
      name: "Remove Stoneware mug",
    });
    await expect(removeMug).toBeFocused();
    await removeMug.click();
    await expect(root.getByText("Your bag is empty")).toBeVisible();
    await expect(root.locator(".m-cart-empty")).toBeFocused();
    await expect(
      root.getByRole("link", { name: "Continue shopping" }),
    ).toBeVisible();
    // The bag with a summary column and related products.
    const layout = root.locator(".m-cart-layout");
    const related = layout.getByRole("region", { name: "You may also like" });
    await expect(
      related
        .getByRole("list", { name: "You may also like" })
        .getByRole("heading", { level: 3 }),
    ).toHaveCount(4);
    const summary = layout.getByRole("region", { name: "Your order" });
    await expect(
      summary.getByRole("link", { name: "How shipping is worked out" }),
    ).toBeVisible();
    await layout.getByLabel("Quantity, Organic tee").selectOption("2");
    await expect(layout.getByLabel("Quantity, Organic tee")).toHaveValue("2");
    const [lines, side] = await Promise.all([
      layout.locator(".m-cart").boundingBox(),
      summary.boundingBox(),
    ]);
    expect(side.x).toBeGreaterThan(lines.x + lines.width - 1);
    // The compact layout: a stepper per line; stepping below 1 removes it.
    const basket = root.getByRole("list", { name: "Items in your basket" });
    await expect(basket).toHaveAttribute("data-layout", "compact");
    await expect(basket.locator("select")).toHaveCount(0);
    const pizza = basket.getByRole("group", { name: "Quantity, Margherita" });
    await expect(pizza.getByRole("status")).toHaveText("2");
    await pizza
      .getByRole("button", { name: "Increase Quantity, Margherita" })
      .click();
    await expect(pizza.getByRole("status")).toHaveText("3");
    // A line with no image or href has no image box and a plain name.
    const breadLine = basket.getByRole("listitem").nth(1);
    await expect(breadLine.locator(".m-product-image")).toHaveCount(0);
    await expect(breadLine.getByRole("link")).toHaveCount(0);
    // Each line stays on one row in the narrow column.
    const [info, stepper] = await Promise.all([
      basket.locator(".m-cart-info").first().boundingBox(),
      pizza.boundingBox(),
    ]);
    expect(stepper.x).toBeGreaterThan(info.x + info.width - 1);
    expect(stepper.y).toBeLessThan(info.y + info.height);
    // Removing the first line moves focus to the next line's stepper.
    for (let i = 0; i < 3; i++)
      await pizza
        .getByRole("button", { name: "Decrease Quantity, Margherita" })
        .click();
    await expect(basket.getByRole("listitem")).toHaveCount(1);
    const lastDecrease = basket.getByRole("button", {
      name: "Decrease Quantity, Garlic bread",
    });
    await expect(lastDecrease).toBeFocused();
    await lastDecrease.click();
    await expect(root.getByText("Your basket is empty")).toBeVisible();
    await expect(root.locator(".m-cart-empty").last()).toBeFocused();
  },
  async "menu-list"({ page, root }) {
    const menu = root.getByRole("group", { name: "Menu" });
    const count = root.getByLabel("Basket count");
    await expect(count).toHaveText("1");
    // Sections are lists named by their headings.
    await expect(
      menu.getByRole("heading", { name: "Pizza", level: 3 }),
    ).toBeVisible();
    await expect(
      menu
        .getByRole("list", { name: "Sides and drinks" })
        .getByRole("listitem"),
    ).toHaveCount(3);
    // Headings stick while their section scrolls.
    expect(
      await menu
        .locator(".m-menu-list-heading")
        .first()
        .evaluate((el) => getComputedStyle(el).position),
    ).toBe("sticky");
    // A row is one button: tapping it adds one and shows the quantity.
    const bread = menu.getByRole("button", { name: /^Add Garlic bread/ });
    await expect(
      menu.getByRole("button", { name: "Remove one Garlic bread" }),
    ).toHaveCount(0);
    await bread.focus();
    await page.keyboard.press("Enter");
    await expect(count).toHaveText("2");
    await expect(bread).toHaveAccessibleName(/1 in basket/);
    await bread.click();
    await expect(bread).toHaveAccessibleName(/2 in basket/);
    await expect(count).toHaveText("3");
    // Remove one at a time; when the button goes, focus moves to the row.
    const remove = menu.getByRole("button", {
      name: "Remove one Garlic bread",
    });
    await remove.click();
    await expect(bread).toHaveAccessibleName(/1 in basket/);
    await expect(remove).toBeFocused();
    await remove.click();
    await expect(remove).toHaveCount(0);
    await expect(bread).toBeFocused();
    await expect(bread).not.toHaveAccessibleName(/in basket/);
    await expect(count).toHaveText("1");
    // Tags and the note are read with the row; the details button is its own
    // control and does not add to the basket.
    const pizza = menu.getByRole("button", { name: /^Add Margherita/ });
    await expect(pizza).toHaveAccessibleName(
      /Vegetarian Contains gluten Contains milk.*820 kcal/,
    );
    const opened = root.getByLabel("Details opened for");
    await menu.getByRole("button", { name: "Details, Margherita" }).click();
    await expect(opened).toHaveText("margherita");
    await expect(count).toHaveText("1");
    await expect(menu.getByRole("button", { name: /^Details, / })).toHaveCount(
      5,
    );
    // A sold-out row stays focusable and ignores activation.
    const soldOut = menu.getByRole("button", { name: /^Tiramisu/ });
    await expect(soldOut).toHaveAttribute("aria-disabled", "true");
    await soldOut.click({ force: true });
    await expect(count).toHaveText("1");
    // An image that is missing shows the placeholder in the same box.
    const boxes = menu.locator(".m-menu-list-image");
    await expect(boxes).toHaveCount(2);
    await expect(boxes.nth(0).locator("img")).toBeVisible();
    await expect(boxes.nth(1).locator(".m-image-fallback")).toBeVisible();
    const [first, second] = await Promise.all([
      boxes.nth(0).boundingBox(),
      boxes.nth(1).boundingBox(),
    ]);
    expect([second.width, second.height]).toEqual([first.width, first.height]);
    // images="wide" in a narrow menu: no image, no column kept for it, and
    // one line of description.
    const phone = root.getByRole("group", { name: "Phone layout" });
    await expect(phone).toHaveAttribute("data-images", "wide");
    await expect(phone.locator(".m-menu-list-image")).toHaveCount(2);
    await expect(phone.locator(".m-menu-list-image").first()).toBeHidden();
    const row = phone.getByRole("button", { name: /^Add Margherita/ });
    const [rowBox, textBox] = await Promise.all([
      row.boundingBox(),
      row.locator(".m-menu-list-text").boundingBox(),
    ]);
    expect(textBox.x - rowBox.x).toBeLessThanOrEqual(8);
    // Allergen tags stay visible in the narrow layout.
    await expect(row.locator(".m-menu-list-tag")).toHaveCount(3);
    await expect(row.getByText("Contains gluten")).toBeVisible();
    expect(
      await row
        .locator(".m-menu-list-description")
        .evaluate((el) => getComputedStyle(el).whiteSpace),
    ).toBe("nowrap");
  },
  async "page-tree"({ page, root }) {
    // A page moves and is renamed by keyboard. tests/browser/page-tree.spec.mjs
    // covers dragging, the row menu and the rest.
    const tree = root.getByRole("navigation", { name: "Pages" });
    const linux = tree.getByRole("link", { name: "On Linux" });
    await expect(linux).toBeHidden();
    await tree.getByRole("button", { name: "Install the CLI pages" }).click();
    await linux.focus();
    await page.keyboard.press("Alt+ArrowUp");
    await expect(tree.getByRole("status")).toHaveText(
      "Moved On Linux into Install the CLI, 1 of 2",
    );
    await expect(linux).toBeFocused();
    await page.keyboard.press("F2");
    await expect(
      tree.getByRole("textbox", { name: "Rename On Linux" }),
    ).toBeFocused();
    await page.keyboard.type("On Debian");
    await page.keyboard.press("Enter");
    await expect(tree.getByRole("link", { name: "On Debian" })).toBeFocused();
    // Without actions of the app's own, Delete is still set apart.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu").getByRole("separator")).toHaveCount(2);
    await page.keyboard.press("Escape");
  },
  async sidebar({ page, root }) {
    const reports = root.locator("summary", { hasText: "Reports" });
    const revenue = root.getByRole("link", { name: "Revenue" });
    await expect(revenue).toBeHidden();
    await reports.focus();
    await page.keyboard.press("Enter");
    await expect(revenue).toBeVisible();
    await revenue.click();
    await expect(page).toHaveURL(/#revenue$/);
    await reports.click();
    await expect(revenue).toBeHidden();
  },
  async network({ page, root }) {
    const drawing = root.locator(".m-network").first();
    const signal = drawing.locator(".m-network-signal").first();
    const playState = () =>
      signal.evaluate((el) => getComputedStyle(el).animationPlayState);
    // Informative: one image named by its title, described, and nothing live.
    await expect(
      drawing.getByRole("img", { name: "Five connected points" }),
    ).toHaveAccessibleDescription(/Web and Mobile connect to a hub/);
    await expect(root.locator("[aria-live], [role=status]")).toHaveCount(0);
    // Decorative drawings are hidden from assistive technology.
    await expect(root.locator(".m-network svg[aria-hidden=true]")).toHaveCount(
      3,
    );
    // The suite runs with reduced motion: every drawing is static, with no
    // signals and no control, and the connections are still drawn.
    await expect(drawing).toHaveAttribute("data-paused", "motion");
    await expect(
      root.locator(".m-network-signal, .m-network button"),
    ).toHaveCount(0);
    await expect(drawing.locator(".m-network-link")).toHaveCount(5);

    // Without reduced motion the signals travel.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(drawing).not.toHaveAttribute("data-paused");
    await expect(drawing.locator(".m-network-signal")).toHaveCount(4);
    expect(await playState()).toBe("running");

    // Keyboard pause and resume.
    const pause = drawing.getByRole("button", { name: "Pause animation" });
    await pause.focus();
    await page.keyboard.press("Enter");
    await expect(drawing).toHaveAttribute("data-paused", "user");
    const play = drawing.getByRole("button", { name: "Play animation" });
    await expect(play).toBeFocused();
    expect(await playState()).toBe("paused");

    // Hiding and showing the document never overrides the user's pause.
    const setVisibility = (state) =>
      page.evaluate((state) => {
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => state,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);
    await setVisibility("hidden");
    await expect(drawing).toHaveAttribute("data-paused", "user");
    await setVisibility("visible");
    await expect(drawing).toHaveAttribute("data-paused", "user");
    await page.keyboard.press("Space");
    await expect(drawing).not.toHaveAttribute("data-paused");
    expect(await playState()).toBe("running");

    // Without a user pause, a hidden document suspends it and showing resumes.
    await setVisibility("hidden");
    await expect(drawing).toHaveAttribute("data-paused", "hidden");
    expect(await playState()).toBe("paused");
    await setVisibility("visible");
    await expect(drawing).not.toHaveAttribute("data-paused");
    await page.evaluate(() => delete document.visibilityState);

    // Off screen it suspends; back on screen it resumes.
    await drawing.evaluate((el) => (el.style.translate = "0 -20000px"));
    await expect(drawing).toHaveAttribute("data-paused", "offscreen");
    await drawing.evaluate((el) => (el.style.translate = ""));
    await expect(drawing).not.toHaveAttribute("data-paused");

    // Shared pause: one control pauses both drawings that share the state.
    const pair = root.locator("[data-network-pair] .m-network");
    await pair.first().getByRole("button", { name: "Pause animation" }).click();
    await expect(pair.nth(0)).toHaveAttribute("data-paused", "user");
    await expect(pair.nth(1)).toHaveAttribute("data-paused", "user");
    await expect(root.getByLabel("Shared pause")).toHaveText("paused");
    await pair.nth(1).getByRole("button", { name: "Play animation" }).click();
    await expect(pair.nth(0)).not.toHaveAttribute("data-paused");
    await expect(root.getByLabel("Shared pause")).toHaveText("playing");

    // Static: the same drawing with no signals and no control.
    const still = root.locator('.m-network[data-motion="static"]');
    await expect(still.locator(".m-network-link")).toHaveCount(4);
    await expect(still.locator(".m-network-signal, button")).toHaveCount(0);

    // Reduced motion: the static drawing, with no control, until it is lifted.
    // (Using the pair scrolled the first drawing away; bring it back first.)
    await drawing.scrollIntoViewIfNeeded();
    await expect(drawing).not.toHaveAttribute("data-paused");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(drawing).toHaveAttribute("data-paused", "motion");
    await expect(drawing.locator(".m-network-signal, button")).toHaveCount(0);
    await expect(drawing.locator(".m-network-link")).toHaveCount(5);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(drawing).not.toHaveAttribute("data-paused");
    await expect(
      drawing.getByRole("button", { name: "Pause animation" }),
    ).toBeVisible();

    // Unmounting removes every listener and observer it added.
    await page.evaluate(() => {
      const count = (window.__networkListeners = { add: 0, remove: 0, io: 0 });
      const add = document.addEventListener;
      const remove = document.removeEventListener;
      document.addEventListener = function (type, ...rest) {
        if (type === "visibilitychange") count.add++;
        return add.call(this, type, ...rest);
      };
      document.removeEventListener = function (type, ...rest) {
        if (type === "visibilitychange") count.remove++;
        return remove.call(this, type, ...rest);
      };
      const disconnect = IntersectionObserver.prototype.disconnect;
      IntersectionObserver.prototype.disconnect = function () {
        count.io++;
        return disconnect.call(this);
      };
    });
    // Three drawings animate; the static one adds nothing. Hide, show, hide.
    await root.getByRole("button", { name: "Hide illustration" }).click();
    await expect(root.locator(".m-network")).toHaveCount(0);
    await root.getByRole("button", { name: "Show illustration" }).click();
    await expect(drawing).toBeVisible();
    await root.getByRole("button", { name: "Hide illustration" }).click();
    await expect(root.locator(".m-network")).toHaveCount(0);
    const counts = await page.evaluate(() => window.__networkListeners);
    expect(counts.add).toBe(3);
    expect(counts.remove).toBe(6);
    expect(counts.io).toBe(6);
    await root.getByRole("button", { name: "Show illustration" }).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
  },
  async banner({ page, root }) {
    const banner = root.getByRole("region", { name: "Announcement" });
    await expect(
      banner.getByRole("link", { name: /Read the release notes/ }),
    ).toHaveAttribute("href", "#release");
    await expect(
      root
        .getByRole("region", { name: "Maintenance notice" })
        .getByRole("button"),
    ).toHaveCount(0);
    await banner.getByRole("button", { name: "Dismiss announcement" }).focus();
    await page.keyboard.press("Enter");
    await expect(banner).toHaveCount(0);
    await expect(root.getByLabel("Banner state")).toHaveText("dismissed");
    await root.getByRole("button", { name: "Show announcement" }).click();
    await expect(banner).toBeVisible();
    // The bottom banner is fixed (inside the example frame) and always has a way out.
    const notice = root.getByRole("region", { name: "Cookie notice" });
    await expect(notice).toHaveCSS("position", "fixed");
    const dismiss = notice.getByRole("button", {
      name: "Dismiss cookie notice",
    });
    await dismiss.focus();
    await page.keyboard.press("Enter");
    await expect(notice).toHaveCount(0);
    // Focus moves on to the next control, not the page body.
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBe(true);
    await root.getByRole("button", { name: "Show cookie notice" }).click();
    await expect(notice).toBeVisible();
  },
  async navigation({ page, root: preview, component }) {
    await page.setViewportSize({ width: 390, height: 900 });
    // The MarketingHeader preview also shows a centred header; its own checks follow.
    const root =
      component.export === "MarketingHeader"
        ? preview.locator(".m-marketing-header").first()
        : preview;
    if (component.export === "MarketingHeader") {
      // Flyout groups are disclosures: keyboard opens, Escape closes and returns focus.
      await page.setViewportSize({ width: 1280, height: 900 });
      const product = root.getByRole("button", { name: "Product" });
      await product.focus();
      await page.keyboard.press("Enter");
      await expect(product).toHaveAttribute("aria-expanded", "true");
      // The flyout is portalled to the body, and the playground sidebar has
      // its own "Analytics dashboard" link, so match the flyout's link by href.
      await expect(
        page
          .getByRole("link", { name: /Analytics/ })
          .and(page.locator('[href="#analytics"]')),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(product).toHaveAttribute("aria-expanded", "false");
      await expect(product).toBeFocused();
      await product.click();
      await page.getByRole("link", { name: /Inbox/ }).click();
      await expect(page).toHaveURL(/#inbox$/);
      await expect(product).toHaveAttribute("aria-expanded", "false");
      await page.setViewportSize({ width: 390, height: 900 });
      const opener = root.getByRole("button", { name: "Menu", exact: true });
      await opener.focus();
      await page.keyboard.press("Enter");
      await expect(opener).toHaveAttribute("aria-expanded", "true");
      await root.getByRole("link", { name: "Features", exact: true }).click();
      await expect(opener).toHaveAttribute("aria-expanded", "false");

      // Centred header: the brand, with its tagline, sits between the links and the actions.
      const atlas = preview.locator(".m-marketing-header").nth(1);
      await page.setViewportSize({ width: 1280, height: 900 });
      const [links, brand, actions] = await Promise.all(
        ["nav", ":is(.m-brand, .m-brand-lockup)", ".m-actions"].map(
          (selector) => atlas.locator(`:scope > ${selector}`).boundingBox(),
        ),
      );
      expect(links.x + links.width).toBeLessThanOrEqual(brand.x);
      expect(brand.x + brand.width).toBeLessThanOrEqual(actions.x);
      // The tagline sits outside the home link and is hidden on narrow screens.
      const tagline = atlas.locator(".m-brand-tagline");
      await expect(tagline).toBeVisible();
      await expect(
        atlas.getByRole("link", { name: "Atlas", exact: true }),
      ).toBeVisible();
      await page.setViewportSize({ width: 390, height: 900 });
      await expect(tagline).toBeHidden();
      await page.setViewportSize({ width: 1280, height: 900 });
      // A full-width flyout spans the viewport less its padding; a two-column one lays out in two columns.
      const solutions = atlas.getByRole("button", { name: "Solutions" });
      await solutions.click();
      const full = page.locator('.m-flyout-panel[data-layout="full"]');
      await expect(full.getByRole("link", { name: /Retail/ })).toBeVisible();
      const fullBox = await full.boundingBox();
      expect(fullBox.width).toBeGreaterThanOrEqual(1240);
      expect(fullBox.x).toBeGreaterThanOrEqual(0);
      expect(fullBox.x + fullBox.width).toBeLessThanOrEqual(1280);
      await expect(
        full.getByRole("link", { name: "Book a demo" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(solutions).toBeFocused();
      await atlas.getByRole("button", { name: "Resources" }).click();
      const columns = page.locator('.m-flyout-panel[data-layout="columns"]');
      const [guides, api] = await Promise.all(
        [/Guides/, /API/].map((name) =>
          columns.getByRole("link", { name }).boundingBox(),
        ),
      );
      expect(Math.abs(guides.y - api.y)).toBeLessThanOrEqual(1);
      await expect(columns.getByRole("link", { name: "Status" })).toBeVisible();
      await page.keyboard.press("Escape");

      // Panel menu: a full-screen dialog that traps focus and returns it.
      await page.setViewportSize({ width: 390, height: 900 });
      const menu = atlas.getByRole("button", { name: "Menu", exact: true });
      await expect(menu).toHaveAttribute("aria-haspopup", "dialog");
      await menu.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(389);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(menu).toBeFocused();
      await menu.click();
      await dialog.locator("summary", { hasText: "Resources" }).click();
      await dialog.getByRole("link", { name: "Guides" }).click();
      await expect(page).toHaveURL(/#guides$/);
      await expect(dialog).toHaveCount(0);
      await expect(menu).toHaveAttribute("aria-expanded", "false");
    } else {
      // Both shells name the opener by its visible text (label in name) and
      // announce the dialog it opens.
      const opener = root.getByRole("button", { name: "Menu", exact: true });
      await expect(opener).not.toHaveAttribute("aria-label");
      await expect(opener).toHaveAttribute("aria-haspopup", "dialog");
      await expect(opener).toHaveAttribute("aria-expanded", "false");
      await opener.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
  },
};
