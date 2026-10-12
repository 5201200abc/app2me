import { useEffect, useRef, useState } from "react";
import type { LocalModelScanResult } from "@mycode/provider";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu.js";
import { Upload, Eye } from "@/components/icons/tabler.js";
import { Badge } from "@/components/ui/badge.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { ProviderCardHeader } from "./ProviderCardSections.js";
import { isImeComposingKeyEvent } from "@/lib/imeComposition.js";
import {
  getProviderFormApiKey,
  type ProviderSettingsFormProvider,
} from "@/lib/providerSettingsFormTypes.js";

export function LocalModelsPanel({
  provider,
  scan,
  onSave,
  onImport,
}: {
  provider: ProviderSettingsFormProvider;
  scan: LocalModelScanResult | null;
  onSave: (provider: ProviderSettingsFormProvider) => Promise<unknown>;
  onImport: (paths: string[], modelId?: string) => Promise<void>;
}) {
  const { intl } = useMyCodeIntl();
  const t = (key: string) => intl.formatMessage({ id: `settings.localModels.${key}` });
  const [address, setAddress] = useState(
    provider.config.api?.baseUrl ?? "http://127.0.0.1:8080/v1",
  );
  const [apiKey, setApiKey] = useState(getProviderFormApiKey(provider));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const platform = usePlatform();
  const label = provider.providerName || t("title");
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(label);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const editingNameRef = useRef(false);
  useEffect(() => {
    if (editingName) nameInputRef.current?.focus();
  }, [editingName]);
  const commitName = async () => {
    if (!editingNameRef.current) return;
    editingNameRef.current = false;
    setEditingName(false);
    if (!nameValue.trim() || nameValue.trim() === label) return;
    setSaving(true);
    setFeedback(null);
    try {
      // HuggingFace 之前在两处写死展示名；复用 Provider 的稀疏名称补丁，身份和连接不变。
      await onSave({ ...provider, providerNameUpdate: nameValue.trim() });
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };
  const upload = async (modelId?: string) => {
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const paths = platform.selectFiles
        ? await platform.selectFiles()
        : await platform.selectFile().then((path) => (path ? [path] : []));
      if (paths.length) await onImport(paths, modelId);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };
  const save = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const parsed = new URL(address.trim());
      if (
        !["http:", "https:"].includes(parsed.protocol) ||
        parsed.username ||
        parsed.password ||
        parsed.search ||
        parsed.hash
      )
        throw new Error(t("invalidUrl"));
      await onSave({
        ...provider,
        personalConfig: {
          ...provider.personalConfig,
          api: { type: "openai-chat-completions", baseUrl: parsed.href.replace(/\/$/, "") },
          access: { type: "api-key", apiKey: apiKey.trim() || "local" },
        },
      });
      setFeedback(t("saved"));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="min-w-0 space-y-3" data-testid="local-models-panel">
      <div>
        <ProviderCardHeader
          providerName={label}
          compact
          editingName={editingName}
          nameValue={nameValue}
          nameInputRef={nameInputRef}
          onNameChange={setNameValue}
          onNameBlur={() => void commitName()}
          onNameKeyDown={(event) => {
            if (isImeComposingKeyEvent(event)) return;
            if (event.key === "Enter") {
              event.preventDefault();
              void commitName();
            }
            if (event.key === "Escape") {
              editingNameRef.current = false;
              setEditingName(false);
            }
          }}
          actionsVisible={!saving}
          additionalActions={
            <DropdownMenuItem data-testid="local-model-upload" onSelect={() => void upload()}>
              <Upload className="size-3.5" />
              {t("upload")}
            </DropdownMenuItem>
          }
          onStartEditName={() => {
            setNameValue(label);
            editingNameRef.current = true;
            setEditingName(true);
          }}
        />
        <p className="mt-1 [font-size:inherit] text-foreground-subtle">{t("description")}</p>
      </div>
      <form
        className="space-y-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label className="block space-y-1 text-ui-sm">
          <span>{t("address")}</span>
          <Input
            aria-label={t("address")}
            value={address}
            disabled={saving}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="http://127.0.0.1:8080/v1"
          />
        </label>
        <label className="block space-y-1 text-ui-sm">
          <span>{t("key")}</span>
          <Input
            aria-label={t("key")}
            type="password"
            autoComplete="off"
            value={apiKey}
            disabled={saving}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={saving}>
          {t(saving ? "saving" : "save")}
        </Button>
        {feedback && (
          <p className="break-words [font-size:inherit]" role="status">
            {feedback}
          </p>
        )}
      </form>
      <details open className="space-y-3" data-testid="local-model-list">
        <summary className="cursor-pointer text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.modelProvider.models" })}
        </summary>
        {scan && !scan.directoryExists && (
          <p role="status" className="[font-size:inherit]">
            {t("missing")}
          </p>
        )}
        {scan?.directoryExists && scan.models.length === 0 && (
          <p role="status" className="[font-size:inherit]">
            {t("empty")}
          </p>
        )}
        {scan?.warnings.map((warning) => (
          <p
            key={warning}
            role="alert"
            className="break-all [font-size:inherit] text-foreground-subtle"
          >
            {warning}
          </p>
        ))}
        {scan?.models.map((model) => (
          <details
            open
            key={model.id}
            className="space-y-1 rounded-md border border-border/40 bg-surface/20 p-2.5"
            data-testid="local-model-item"
          >
            <summary className="cursor-pointer break-all text-ui-caption font-medium">
              {model.name}
              {model.vision ? (
                <Badge variant="secondary" className="ml-2 gap-1 text-ui-xs font-normal">
                  <Eye className="size-3" />
                  {t("visionBadge")}
                </Badge>
              ) : null}
            </summary>
            <div className="flex min-w-0 items-start justify-between gap-3 text-ui-xs">
              <p
                data-testid="local-model-path"
                className="min-w-0 flex-1 truncate text-foreground-subtle"
                title={model.path}
              >
                {model.path}
              </p>
              <span
                data-testid="local-model-size"
                className="shrink-0 whitespace-nowrap tabular-nums"
              >
                {(model.sizeBytes / 1024 ** 3).toFixed(2)} GiB
              </span>
            </div>
            {model.mmprojPath ? (
              <div className="space-y-0.5 text-ui-xs text-foreground-subtle">
                <p>{t("vision")}</p>
                <p className="break-all" title={model.mmprojPath}>
                  {model.mmprojPath}
                </p>
              </div>
            ) : null}
            {!model.mmprojPath ? (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => void upload(model.id)}
                data-testid="local-model-projector-upload"
              >
                {t("uploadProjector")}
              </Button>
            ) : null}
          </details>
        ))}
      </details>
    </section>
  );
}
