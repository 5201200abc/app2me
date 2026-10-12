import type { BackgroundWorkSummary } from "@mycode/shared/mycode-protocol-v4";
import { GitBranch, SquareTerminal } from "@/components/icons/tabler.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";
import type { ConversationInventoryPullRequest } from "./conversationInventoryPullRequests.js";

export interface ConversationInventoryActivityProps {
  backgroundWorks?: readonly BackgroundWorkSummary[];
  pullRequests?: readonly ConversationInventoryPullRequest[];
  onOpenBackgroundProcess?: (work: BackgroundWorkSummary) => void;
  onOpenPullRequest?: (url: string) => void;
}

export function ConversationInventoryActivity({
  backgroundWorks = [],
  pullRequests = [],
  onOpenBackgroundProcess,
  onOpenPullRequest,
}: ConversationInventoryActivityProps) {
  const { intl } = useMyCodeIntl();
  const processes = backgroundWorks.filter((work) => work.kind === "bash");
  return (
    <>
      {processes.length ? (
        <section data-inventory-background-section className="min-w-0 border-t border-border pt-4">
          <h3 className="mb-2 text-ui-sm font-normal text-foreground-subtle">
            {intl.formatMessage({ id: "chat.inventory.backgroundProcesses" })}
          </h3>
          <ul className="m-0 flex min-w-0 list-none flex-col gap-1 p-0">
            {processes.map((work) => (
              <li key={work.workId} className="min-w-0">
                <button
                  type="button"
                  data-inventory-background-process
                  data-work-status={work.status}
                  className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md text-left text-ui-caption font-normal hover:bg-surface-hover disabled:cursor-default"
                  disabled={!onOpenBackgroundProcess}
                  onClick={() => onOpenBackgroundProcess?.(work)}
                  title={work.title}
                >
                  <SquareTerminal
                    className="size-4.5 shrink-0 text-foreground-subtle"
                    strokeWidth={1.5}
                  />
                  <span className="min-w-0 flex-1 truncate">{work.title}</span>
                  <span className="shrink-0 text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: `chat.inventory.process.${work.status}` })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {pullRequests.length ? (
        <section
          data-inventory-pull-requests-section
          className="min-w-0 border-t border-border pt-4"
        >
          <h3 className="mb-2 text-ui-sm font-normal text-foreground-subtle">
            {intl.formatMessage({ id: "chat.inventory.pullRequests" })}
          </h3>
          <ul className="m-0 flex min-w-0 list-none flex-col gap-1 p-0">
            {pullRequests.map((request) => (
              <li key={request.url} className="min-w-0">
                <a
                  data-inventory-pull-request
                  href={request.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-8 min-w-0 items-center gap-2 rounded-md text-ui-caption font-normal text-foreground hover:bg-surface-hover"
                  title={request.title}
                  onClick={(event) => {
                    if (onOpenPullRequest) {
                      event.preventDefault();
                      onOpenPullRequest(request.url);
                    }
                  }}
                >
                  <GitBranch className="size-4.5 shrink-0 text-icon-blue" strokeWidth={1.5} />
                  <span className="min-w-0 flex-1 truncate">{request.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
