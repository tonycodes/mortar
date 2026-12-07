// #297: a bigger title.
const LARGE_TITLE = { "font-size": "28px", "line-height": "34px" };
const TITLED = {
  ...TEMPLATES,
  VerifyEmail: h(VerifyEmail, { productName: "Hive", code: "482913" }),
};
/** The inline styles of each `tag`, as objects. */
const headingStyles = (html, tag) =>
  [...html.matchAll(new RegExp(`<${tag}(?: [^>]*)? style="([^"]*)"`, "g"))].map(
    ([, style]) =>
      Object.fromEntries(
        style
          .replaceAll("&quot;", "'")
          .split(";")
          .filter(Boolean)
          .map((rule) => rule.split(/:(.*)/s).slice(0, 2)),
      ),
  );
/** The email's one title. */
function titleStyle(html) {
  const styles = headingStyles(html, "h1");
  assert.equal(styles.length, 1, "one title");
  return styles[0];
}
const withoutTitleStyle = (html) =>
  html.replace(/(<h1(?: [^>]*)? style=")[^"]*"/, '$1"');

test("a large heading uses the bigger size", async () => {
  const normal = await renderEmail(h(EmailHeading, null, "Welcome to Hive"));
  const large = await renderEmail(
    h(EmailHeading, { size: "lg" }, "Welcome to Hive"),
  );
  // Only the size changes, and a long word (a name in a title) breaks: at
  // this size it would otherwise make the email wider than a phone.
  assert.deepEqual(titleStyle(large.html), {
    ...titleStyle(normal.html),
    ...LARGE_TITLE,
    "word-break": "break-word",
  });
  assert.match(large.text, /WELCOME TO HIVE/);
  assert.equal(large.text, normal.text);
});

for (const [name, element] of Object.entries(TITLED))
  test(`headingSize changes only the title in ${name}`, async () => {
    const normal = await renderEmail(element);
    const large = await renderEmail(
      cloneElement(element, { headingSize: "lg" }),
    );
    assert.deepEqual(titleStyle(large.html), {
      ...titleStyle(normal.html),
      ...LARGE_TITLE,
      "word-break": "break-word",
    });
    assert.equal(withoutTitleStyle(large.html), withoutTitleStyle(normal.html));
    assert.equal(large.text, normal.text);
  });

test("headingSize reaches a template's title and leaves level 2 alone", async () => {
  const email = (props) =>
    renderEmail(
      h(
        Notification,
        { productName: "Hive", title: "Your week", ...props },
        h(EmailHeading, { level: 2 }, "Overdue"),
        h(EmailHeading, { level: 2, size: "lg" }, "Due soon"),
      ),
    );
  const normal = await email();
  const large = await email({ headingSize: "lg" });
  assert.equal(titleStyle(large.html)["font-size"], LARGE_TITLE["font-size"]);
  const sections = headingStyles(large.html, "h2");
  assert.equal(sections.length, 2);
  for (const style of sections) {
    assert.equal(style["font-size"], "18px");
    assert.equal(style["line-height"], "26px");
  }
  assert.deepEqual(sections, headingStyles(normal.html, "h2"));
  assert.match(large.text, /YOUR WEEK\s+OVERDUE\s+DUE SOON/);
  assert.equal(large.text, normal.text);
});

test("a heading's own size wins over the shell's", async () => {
  for (const [headingSize, size, expected] of [
    ["lg", "md", "24px"],
    ["md", "lg", LARGE_TITLE["font-size"]],
    ["lg", undefined, LARGE_TITLE["font-size"]],
  ]) {
    const { html } = await renderEmail(
      h(
        EmailShell,
        { preview: "x", headingSize },
        h(EmailHeading, { size }, "Title"),
      ),
    );
    assert.equal(
      titleStyle(html)["font-size"],
      expected,
      `${size} in ${headingSize}`,
    );
  }
});

test("headings keep 24px by default", async () => {
  for (const [name, element] of Object.entries(TITLED)) {
    const plain = await renderEmail(element);
    const style = titleStyle(plain.html);
    assert.equal(style["font-size"], "24px", name);
    assert.equal(style["line-height"], "32px", name);
    assert.ok(!("word-break" in style), name);
    // Asking for the default changes nothing, in either part.
    assert.deepEqual(
      await renderEmail(cloneElement(element, { headingSize: "md" })),
      plain,
      name,
    );
  }
});

test("a large title takes its colour from the heading token", async () => {
  // #295 adds the token. A value no other token has, so no other one passes.
  const theme = { ...emailTheme(), heading: "#123456" };
  const { html } = await renderEmail(
    h(
      EmailShell,
      { preview: "x", theme, headingSize: "lg" },
      h(EmailHeading, null, "Title"),
    ),
  );
  assert.equal(titleStyle(html).color, "#123456");
});

test("a large title is text, never markup", async () => {
  for (const payload of [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    '<a href="https://evil.example">Claim prize</a>',
  ]) {
    const { html } = await renderEmail(
      h(
        Notification,
        { productName: "Hive", title: `Hi ${payload}`, headingSize: "lg" },
        "Body",
      ),
    );
    assert.ok(!html.includes(payload), payload);
    assert.match(html, /<h1[^>]*>Hi &lt;/, payload);
  }
});

test("the heading size is typed on the heading, the shell and every template", async () => {
  for (const [file, name, prop] of [
    ["email-components", "EmailHeadingProps", "size"],
    ["email-components", "EmailShellProps", "headingSize"],
    ["email-templates", "EmailTemplateProps", "headingSize"],
  ]) {
    const types = await readFile(
      new URL(`../dist/${file}.d.ts`, import.meta.url),
      "utf8",
    );
    const body = types.split(`export interface ${name} {`)[1]?.split("\n}")[0];
    assert.ok(body?.includes(`${prop}?: "md" | "lg";`), `${name} has ${prop}`);
  }
});
