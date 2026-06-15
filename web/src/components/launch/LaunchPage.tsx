import { useState, useEffect, useCallback } from "react";
import { useI18n } from "@va/i18n";
import { Plus, Settings, Rocket, Play, Terminal, FolderOpen, Trash2 } from "lucide-react";
import { listAgents, listProfiles, listProfileOptions, listWorkspaces, addWorkspace, removeWorkspace, launchDirect, launchProfile, getLauncherPreferences, deleteProfile, createProfile, type AgentInfo, type ProfileSummary, type ProfileLaunchOption, type LauncherPreferences, type WorkspaceItem } from "../../api/launch";

export function LaunchPage({ refreshToken = 0 }: { refreshToken?: number }) {
  const { t } = useI18n();
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [profileOptions, setProfileOptions] = useState<ProfileLaunchOption[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [prefs, setPrefs] = useState<LauncherPreferences | null>(null);
  const [selectedAgent, setSelectedAgent] = useState("claude");
  const [selectedWorkspace, setSelectedWorkspace] = useState("/anti");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [agentsData, profData, profOptions, wsData] = await Promise.all([
        listAgents(),
        listProfiles().catch(() => []),
        listProfileOptions().catch(() => []),
        listWorkspaces(),
      ]);
      setAgents(agentsData.agents);
      setProfiles(profData);
      setProfileOptions(profOptions);
      setWorkspaces(wsData.workspaces);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh, refreshToken]);
  useEffect(() => { if (toast) { const t2 = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t2); } }, [toast]);

  const handleLaunchAgent = async (agentId: string) => {
    try {
      const result = await launchDirect(agentId, selectedWorkspace);
      setToast(`Launched ${agentId} — session ${result.sessionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleLaunchProfile = async (profileId: string, target: string) => {
    try {
      const result = await launchProfile(profileId, target, selectedWorkspace);
      setToast(`Launched profile — session ${result.sessionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleRemoveWorkspace = async (path: string) => {
    try {
      await removeWorkspace(path);
      setWorkspaces(ws => ws.filter(w => w.path !== path));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center"><p className="text-sm text-muted-foreground font-mono">{t("Loading…")}</p></div>;
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4 sm:p-6 gap-6">
      {/* Error / Toast */}
      {(error || toast) && (
        <div className="flex flex-col gap-2">
          {error && (
            <div role="alert" className="rounded-md border border-destructive/25 bg-background/95 px-3 py-2 text-xs text-destructive shadow-lg">
              {error}
            </div>
          )}
          {toast && (
            <div role="status" className="rounded-md border border-emerald-500/20 bg-background/95 px-3 py-2 text-xs text-emerald-600 shadow-lg">
              {toast}
            </div>
          )}
        </div>
      )}

      {/* Agent Launch Cards */}
      <section>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Rocket className="h-5 w-5" />
          {t("Launch Agent")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map(agent => (
            <button
              key={agent.id}
              onClick={() => {
                setSelectedAgent(agent.id);
                handleLaunchAgent(agent.id);
              }}
              className={`flex flex-col gap-2 rounded-lg border p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm ${
                selectedAgent === agent.id ? "border-primary bg-primary/5" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{agent.name}</span>
                <Play className="h-4 w-4 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground">{agent.description}</p>
            </button>
          ))}
        </div>

        {/* Workspace selector */}
        <div className="mt-4 flex items-center gap-3">
          <FolderOpen className="h-4 w-4 text-muted-foreground" />
          <select
            value={selectedWorkspace}
            onChange={e => setSelectedWorkspace(e.target.value)}
            className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          >
            {workspaces.map(ws => (
              <option key={ws.path} value={ws.path}>{ws.path}</option>
            ))}
          </select>
        </div>
      </section>

      {/* Profile Launch Cards */}
      {profileOptions.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Settings className="h-5 w-5" />
            {t("Profile Launch")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profileOptions.map(po => (
              <div key={po.id} className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{po.label}</span>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{po.provider}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {po.launchTargets.map(lt => (
                    <button
                      key={lt.id}
                      onClick={() => handleLaunchProfile(po.id, lt.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                    >
                      <Play className="h-3 w-3" />
                      {lt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Profiles */}
      {profiles.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t("Saved Profiles")}</h2>
          <div className="space-y-2">
            {profiles.map(p => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <span className="font-medium text-sm">{p.label}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{p.providerLabel || p.provider}</span>
                  <span className="ml-2 text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{p.authMode}</span>
                </div>
                <button
                  onClick={() => deleteProfile(p.id).then(refresh).catch(e => setError(e.message))}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Sessions via Terminal tab hint */}
      <section className="text-center text-xs text-muted-foreground pt-4 border-t border-border">
        {t("Launched sessions appear in the Terminal tab")}
      </section>
    </div>
  );
}
