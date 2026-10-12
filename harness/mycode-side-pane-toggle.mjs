import assert from "node:assert/strict";
import { mountInventoryToolFixture } from "./mycode-inventory-tool-fixture.mjs";

export async function verifySidePaneToggle(page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(mountInventoryToolFixture, process.cwd());
  await page.evaluate(async () => {
    const f = window.__inventoryFixture;
    const { React } = window.__fixtureBootstrap;
    const { useAppPanels } = await f.load("hooks/useAppPanels.ts");
    const { useAnimatedResizablePanel } = await f.load("app-shell/useAnimatedResizablePanel.ts");
    const { AnimatedSidePanePanel } = await f.load("app-shell/AnimatedSidePanePanel.tsx");
    const { WorkspaceHeaderActionSection } = await f.load(
      "WorkspaceHeaderSections/WorkspaceHeaderActionSection.tsx",
    );
    const { ResizablePanelGroup, ResizablePanel } = await f.load("components/ui/resizable.tsx");
    function Frame() {
      const [draft, setDraft] = React.useState(true);
      f.setDraft = setDraft;
      const owner = useAppPanels({
        workspaceAbsPath: "/fixture/toggle",
        activeTaskId: draft ? null : "thread",
        sidePaneOwnerId: draft ? "draft" : "thread",
        isDesktop: true,
        defaultWhiteboardNamePrefix: "Whiteboard",
      });
      const panel = useAnimatedResizablePanel({
        open: !owner.isSidePaneCollapsed,
        expandedSize: "35%",
        rememberExpandedSize: true,
        resizeOnInitialVisibleMount: false,
      });
      f.owner = owner;
      f.panel = panel;
      return f.h(
        "div",
        { style: { height: 700, width: "100%" } },
        f.h(WorkspaceHeaderActionSection, {
          variant: draft ? "draft" : "task",
          isSidePaneOpen: !owner.isSidePaneCollapsed,
          onToggleSidePane: owner.handleToggleSidePaneCollapse,
        }),
        f.h(
          ResizablePanelGroup,
          { layoutId: "toggle-fixture", panelIds: ["main", "browser"], style: { height: 600 } },
          f.h(ResizablePanel, { id: "main", defaultSize: "100%" }, "Conversation"),
          f.h(AnimatedSidePanePanel, {
            ...owner,
            ...panel,
            services: {},
            isDesktop: true,
            isWindowsDesktop: false,
            workspaceAbsPath: "/fixture/toggle",
            activeTaskId: draft ? null : "thread",
            sidePaneOwnerId: draft ? "draft" : "thread",
            gitState: { summary: null },
            browserRestoreUrls: {},
            recentClosedSidePaneTabs: [],
            onCloseSidePane: owner.handleToggleSidePaneCollapse,
          }),
        ),
      );
    }
    f.render({ onlyExtra: true, extra: f.h(Frame) });
  });
  const toggle = page.getByTestId("side-pane-toggle");
  assert.equal(await toggle.count(), 0, "Draft must hide tool pane toggle");
  await page.evaluate(() => window.__inventoryFixture.setDraft(false));
  await toggle.click();
  await page.waitForFunction(() => {
    const pane = window.__inventoryFixture.panel.panelElementRef.current;
    return pane && pane.getBoundingClientRect().width >= 240;
  });
  assert.equal(await page.evaluate(() => window.__inventoryFixture.owner.sidePaneState), null);
  await toggle.click();
  await page.waitForFunction(
    () => window.__inventoryFixture.panel.panelElementRef.current.getBoundingClientRect().width < 1,
  );
  await toggle.click();
  await page.waitForFunction(
    () =>
      window.__inventoryFixture.panel.panelElementRef.current.getBoundingClientRect().width >= 240,
  );
  await toggle.click();
  await page.setViewportSize({ width: 375, height: 812 });
  await toggle.click();
  await page.waitForFunction(
    () =>
      window.__inventoryFixture.panel.panelElementRef.current.getBoundingClientRect().width > 100,
  );
  await toggle.click();
  await page.evaluate(() => window.__inventoryFixture.setDraft(true));
  await page.waitForFunction(() => !document.querySelector('[data-testid="side-pane-toggle"]'));
  return { draftHidden: true, emptyThreadToggle: true, reopened: true, narrowToggle: true };
}
