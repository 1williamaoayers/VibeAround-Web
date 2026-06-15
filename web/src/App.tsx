import { useCallback, useState } from "react";
import { Menu, Rocket } from "lucide-react";
import type { WebVerboseSettings } from "@va/client";
import { useI18n } from "@va/i18n";

import { AppHeader } from "@/components/AppHeader";
import { ChatView } from "@/components/chat";
import { TabBar } from "@/components/TabBar";
import { TerminalWorkspace } from "@/components/TerminalWorkspace";
import { LaunchPage } from "@/components/launch/LaunchPage";
import { Button } from "@/components/ui/button";
import { useSessions } from "@/hooks/useSessions";
import { useTmux } from "@/hooks/useTmux";
import type { AppPage, ChatRuntimeStatus } from "@/lib/dashboard-types";
import type { ViewMode } from "@/lib/terminal-types";
import { cn } from "@/lib/utils";
import { ThemeContext, getResolvedTheme, toggleTheme as applyThemeToggle, type Theme } from "@/lib/theme";

function workspacePaneClass(active: boolean) {
  return cn(
    "absolute inset-0 min-h-0 transition-opacity duration-150",
    active ? "z-10 opacity-100 pointer-events-auto" : "z-0 opacity-0 pointer-events-none",
  );
}

const WEB_SETTINGS_STORAGE_KEY = "vibearound.web.settings";
const LEGACY_WEB_SETTINGS_STORAGE_KEY = "vibearound.web.transcriptSettings";

const DEFAULT_WEB_SETTINGS: WebVerboseSettings = {
  show_thinking: true,
  show_tool_use: true,
  show_archived: false,
  send_with_modifier_enter: false,
};

function readStoredWebSettings(): WebVerboseSettings {
  if (typeof window === "undefined") return DEFAULT_WEB_SETTINGS;
  try {
    const raw =
      window.localStorage.getItem(WEB_SETTINGS_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_WEB_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WEB_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<WebVerboseSettings>;
    return { /* ... same as original ... */ show_thinking: typeof parsed.show_thinking === "boolean" ? parsed.show_thinking : DEFAULT_WEB_SETTINGS.show_thinking, show_tool_use: typeof parsed.show_tool_use === "boolean" ? parsed.show_tool_use : DEFAULT_WEB_SETTINGS.show_tool_use, show_archived: typeof parsed.show_archived === "boolean" ? parsed.show_archived : DEFAULT_WEB_SETTINGS.show_archived, send_with_modifier_enter: typeof parsed.send_with_modifier_enter === "boolean" ? parsed.send_with_modifier_enter : DEFAULT_WEB_SETTINGS.send_with_modifier_enter, };
  } catch { return DEFAULT_WEB_SETTINGS; }
}

function App() {
  const { t } = useI18n();
  const [page, setPage] = useState<AppPage>("launch");
  const [viewMode, setViewMode] = useState<ViewMode>("tabs");
  const [chatStatus, setChatStatus] = useState<ChatRuntimeStatus>("connecting");
  const [theme, setTheme] = useState<Theme>(() => getResolvedTheme());
  const [webSettings, setWebSettings] = useState<WebVerboseSettings>(readStoredWebSettings);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [launchRefreshToken, setLaunchRefreshToken] = useState(0);

  const tmux = useTmux();
  const { groups, activeTabId, setActiveTabId, maximizedSession, sessionsLoading, addCli, addProfileCli, attachTmux, closeSession, setSessionState, toggleMaximize, clearMaximized } = useSessions({ theme, onTmuxAttached: tmux.refresh });

  const totalSessions = groups.reduce((sum, g) => sum + g.sessions.length, 0);
  const runningSessions = groups.reduce((sum, g) => sum + g.sessions.filter(s => s.status === "running").length, 0);

  const handleActivateTab = (sessionId: string) => { setActiveTabId(sessionId); clearMaximized(); };
  const handleWebSettingsChange = useCallback((patch: Partial<WebVerboseSettings>) => {
    setWebSettings(current => { const next = { ...current, ...patch }; if (typeof window !== "undefined") try { window.localStorage.setItem(WEB_SETTINGS_STORAGE_KEY, JSON.stringify(next)); } catch {} return next; });
  }, []);

  return (
    <ThemeContext.Provider value={theme}>
      <div className="flex h-full min-h-0 overflow-hidden bg-background">
        <AppHeader page={page} onPageChange={setPage} mobileOpen={mobileSidebarOpen} onMobileOpenChange={setMobileSidebarOpen} viewMode={viewMode} onViewModeChange={setViewMode} theme={theme} onThemeToggle={() => setTheme(applyThemeToggle(theme))} totalSessions={totalSessions} runningSessions={runningSessions} chatStatus={chatStatus} webSettings={webSettings} onWebSettingsChange={handleWebSettingsChange} />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {page !== "chat" && !mobileSidebarOpen && (
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => setMobileSidebarOpen(true)} className="fixed right-2 top-2 z-30 border border-border bg-background/95 text-muted-foreground shadow-sm hover:text-foreground md:hidden" title={t("Show navigation")} aria-label={t("Show navigation")}><Menu className="h-4 w-4" /></Button>
          )}

          {/* Navigation bar for Launch / Chat / Terminal */}
          <nav className="flex shrink-0 items-center border-b border-border bg-muted/30 dark:bg-muted/50 px-2">
            <button onClick={() => setPage("launch")} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${page === "launch" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}>
              <Rocket className="h-3.5 w-3.5" />
              {t("Launch")}
            </button>
            <button onClick={() => setPage("chat")} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${page === "chat" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}>
              {t("Chat")}
            </button>
            <button onClick={() => setPage("terminal")} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${page === "terminal" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}>
              {t("Terminal")}
            </button>
          </nav>

          {page === "terminal" && viewMode === "tabs" && (
            <TabBar groups={groups} activeTabId={activeTabId} onActivate={handleActivateTab} onClose={closeSession} tmuxAvailable={tmux.available} tmuxSessions={tmux.sessions} onAddCli={addCli} onAddProfileCli={addProfileCli} onAttachTmux={attachTmux} onRefreshTmux={tmux.refresh} />
          )}

          <main className="relative min-h-0 flex-1 overflow-hidden">
            <section className={workspacePaneClass(page === "launch")} aria-hidden={page !== "launch"} inert={page !== "launch"}>
              <LaunchPage refreshToken={launchRefreshToken} />
            </section>
            <section className={workspacePaneClass(page === "chat")} aria-hidden={page !== "chat"} inert={page !== "chat"}>
              <ChatView webSettings={webSettings} onStatusChange={setChatStatus} onOpenAppSidebar={() => setMobileSidebarOpen(true)} />
            </section>
            <section className={workspacePaneClass(page === "terminal")} aria-hidden={page !== "terminal"} inert={page !== "terminal"}>
              <TerminalWorkspace isActive={page === "terminal"} groups={groups} activeTabId={activeTabId} maximizedSession={maximizedSession} sessionsLoading={sessionsLoading} viewMode={viewMode} tmuxAvailable={tmux.available} tmuxSessions={tmux.sessions} onAddCli={addCli} onAddProfileCli={addProfileCli} onAttachTmux={attachTmux} onRefreshTmux={tmux.refresh} onToggleMaximize={toggleMaximize} onCloseSession={closeSession} onSessionState={setSessionState} />
            </section>
          </main>
        </div>
      </div>
    </ThemeContext.Provider>
  );
}

export default App;
