import assert from "node:assert/strict";
import { join } from "node:path";
import { mountInventoryToolFixture } from "./mycode-inventory-tool-fixture.mjs";

export async function verifyInventoryActivity(page, output) {
  await page.evaluate(mountInventoryToolFixture, process.cwd());
  const projection = await page.evaluate(async () => {
    const f = window.__inventoryFixture;
    const { ConversationInventory } = await f.load("v4/ConversationInventory.tsx");
    const { buildConversationInventory } = await f.load("v4/conversationInventoryModel.ts");
    const { MyCodeIntlProvider } = await f.load("i18n/IntlProvider.tsx");
    const url = "https://github.com/example/project/pull/42";
    const rows = [
      ...f.rows,
      {
        rowId: 101,
        turnId: "fixture",
        createdAt: 1,
        createdAtSeq: 101,
        kind: "assistantText",
        state: "complete",
        text: `[Fix release asset generation](${url}?view=1#discussion)`,
      },
      {
        rowId: 102,
        turnId: "fixture",
        createdAt: 1,
        createdAtSeq: 102,
        kind: "toolCall",
        status: "success",
        toolCallId: "pr-result",
        toolName: "github.pull_request",
        inputText: "{}",
        output: {
          text: JSON.stringify({
            pull_requests: [
              { html_url: url, title: "Fix release asset generation" },
              {
                html_url: "https://github.com/example/project/pull/43",
                title: "Fix examples packaging in release workflows with a long title",
              },
              { html_url: "https://github.com/example/project/issues/44", title: "An issue" },
            ],
          }),
        },
      },
      {
        rowId: 103,
        turnId: "fixture",
        createdAt: 1,
        createdAtSeq: 103,
        kind: "toolCall",
        status: "error",
        toolCallId: "failed-pr",
        toolName: "github.pull_request",
        inputText: "{}",
        output: { text: "https://github.com/example/project/pull/999" },
      },
    ];
    const model = buildConversationInventory(rows, "/fixture/default");
    const work = {
      workId: "process-1",
      kind: "bash",
      title: "pnpm dev:web with a long background process title",
      status: "running",
      startedAt: 1,
      anchorRowId: null,
    };
    window.__activityEvents = [];
    window.__activityFixture = {
      render(locale = "en-US", works = [work], requests = model.pullRequests) {
        f.render({
          empty: true,
          onlyExtra: true,
          extra: f.h(
            MyCodeIntlProvider,
            { initialLocale: locale, key: locale },
            f.h(
              "div",
              {
                className: "conversation-reference-surface",
                "data-activity-fixture": "",
                style: { width: "min(300px, 100%)" },
              },
              f.h(ConversationInventory, {
                model: { ...model, pullRequests: requests },
                backgroundWorks: works,
                onOpenBackgroundProcess: (item) => window.__activityEvents.push(item.workId),
                context: {
                  workspacePath: "/fixture/default",
                  workspaceIdentity: "fixture-remote",
                  workspaceRemoteSessionId: "remote-1",
                  sessionId: "inventory",
                  logEpoch: "1",
                  onOpenBrowserUrl: (target) => window.__activityEvents.push(target),
                },
                rows,
                hasOlder: false,
                onLoadAll: async () => ({ status: "hydrated", logEpoch: "1" }),
                onLocate() {},
              }),
            ),
          ),
        });
      },
      finish() {
        this.render("en-US", [{ ...work, status: "resultPending" }]);
      },
    };
    window.__activityFixture.render();
    const nested = buildConversationInventory(
      [
        {
          ...rows[rows.length - 2],
          output: {
            text: JSON.stringify({
              content: [
                {
                  type: "text",
                  text: JSON.stringify({
                    html_url: "https://github.example.test/team/project/pull/8",
                    title: "Nested tool PR title",
                  }),
                },
              ],
            }),
          },
        },
      ],
      "/fixture/default",
    ).pullRequests;
    if (nested.length !== 1 || nested[0].title !== "Nested tool PR title")
      throw new Error("Nested MCP PR evidence must retain its real title.");
    return model.pullRequests;
  });
  assert.equal(projection.length, 2);
  assert.equal(projection[0].title, "Fix release asset generation");
  assert.equal(
    projection[1].title,
    "Fix examples packaging in release workflows with a long title",
  );
  const fixture = page.locator("[data-activity-fixture]");
  await fixture.locator("[data-inventory-pull-request]").first().waitFor();
  assert.equal(await fixture.locator("[data-inventory-pull-request]").count(), 2);
  await fixture.locator("[data-inventory-pull-request]").first().click();
  await fixture.locator("[data-inventory-background-process]").click();
  assert.deepEqual(await page.evaluate(() => window.__activityEvents), [
    "https://github.com/example/project/pull/42",
    "process-1",
  ]);
  await page.mouse.move(1000, 50);
  await fixture.screenshot({ path: join(output, "inventory-activity-desktop.png") });
  await page.setViewportSize({ width: 375, height: 812 });
  assert.equal(await fixture.evaluate((el) => el.scrollWidth > el.clientWidth), false);
  await fixture.screenshot({ path: join(output, "inventory-activity-mobile.png") });
  await page.evaluate(() => {
    window.__inventoryFixture.applyTheme("mycode-light");
    window.__activityFixture.finish();
  });
  await fixture.locator('[data-work-status="resultPending"]').waitFor();
  await fixture.getByText("Completed", { exact: true }).waitFor();
  await fixture.screenshot({ path: join(output, "inventory-activity-light.png") });
  await page.evaluate(() => window.__inventoryFixture.applyTheme("mycode-dark"));
  await page.evaluate(() => window.__activityFixture.render("zh-CN"));
  await fixture.getByText("后台进程", { exact: true }).waitFor();
  await fixture.getByText("拉取请求", { exact: true }).waitFor();
  await page.evaluate(() => window.__activityFixture.render("en-US", [], []));
  await fixture.locator("[data-inventory-pull-request]").waitFor({ state: "detached" });
  assert.equal(await fixture.locator("[data-inventory-background-process]").count(), 0);
  return { passed: true, pullRequests: 2, processClick: true, mobile: true, locales: true };
}
