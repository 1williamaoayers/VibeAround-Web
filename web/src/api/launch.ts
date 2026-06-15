/**
 * Launch API — replaces Tauri invoke() with HTTP fetch to vibearound-server.
 */

const BASE = () => {
  // In production, API is behind /va/ path
  if (typeof window !== "undefined") {
    const base = window.location.origin + "/va";
    return base;
  }
  return "http://127.0.0.1:12358/va";
};

function tokenParam(): string {
  if (typeof window !== "undefined") {
    const t = new URLSearchParams(window.location.search).get("token");
    if (t) return `?token=${encodeURIComponent(t)}`;
  }
  return "";
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BASE()}${path}${path.includes("?") ? "&" : "?"}${tokenParam().replace("?", "")}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "unknown error");
    throw new Error(`API ${res.status}: ${text}`);
  }
  const data = await res.json();
  return data as T;
}

// ---- Agents ----

export interface AgentInfo {
  id: string;
  name: string;
  description: string;
}

export interface AgentsResponse {
  agents: AgentInfo[];
  default_agent: string;
}

export function listAgents(): Promise<AgentsResponse> {
  return api<AgentsResponse>("/api/agents");
}

// ---- Profiles ----

export interface LaunchTargetSummary {
  id: string;
  label: string;
  apiType: string;
  warning?: string | null;
}

export interface ModelDef {
  id: string;
  label: string;
  contextWindow?: number | null;
}

export interface ProfileSummary {
  id: string;
  label: string;
  provider: string;
  providerLabel: string;
  providerIcon: string | null;
  authMode: string;
  apiTypes: string[];
  launchTargets: LaunchTargetSummary[];
  apiTypeWarnings: Record<string, string>;
  apiTypeModels: Record<string, string>;
  apiTypeModelOptions: Record<string, ModelDef[]>;
  apiTypeHeaders: Record<string, Record<string, string>>;
}

export type AuthMode = "api_key" | "oauth_via_cli" | "google_oauth";
export type CompatibilityBridgeMode = "auto" | "on" | "off";
export type ConnectionAgentId = "claude" | "codex" | "gemini" | "opencode" | "pi";

export interface ProfileConnectionPreference {
  selectedApiType?: string | null;
  bridge?: Record<string, Record<string, unknown> | undefined> | null;
}

export interface ProfileDef {
  id: string;
  label: string;
  provider: string;
  authMode: AuthMode;
  apiTypes: string[];
  credentials: Record<string, string>;
  overrides: Record<string, { endpoint_id?: string; model?: string; headers?: Record<string, string> }>;
  useSettingsProxy: boolean;
  providerSettings: Record<string, unknown>;
}

export interface ProfileDraft {
  label: string;
  provider: string;
  authMode: AuthMode;
  apiTypes: string[];
  credentials?: Record<string, string>;
  overrides?: Record<string, unknown>;
  useSettingsProxy?: boolean;
  providerSettings?: Record<string, unknown>;
}

export interface ProfileLaunchOption {
  id: string;
  label: string;
  provider: string;
  launchTargets: { id: string; label: string; apiType: string; bridgeTargetApiType?: string | null }[];
}

export function listProfiles(): Promise<ProfileSummary[]> {
  return api<ProfileSummary[]>("/api/profiles/summary");
}

export function listProfileOptions(): Promise<ProfileLaunchOption[]> {
  return api<ProfileLaunchOption[]>("/api/profiles");
}

export function getProfile(id: string): Promise<ProfileDef> {
  return api<ProfileDef>(`/api/profiles/${encodeURIComponent(id)}`);
}

export function createProfile(draft: ProfileDraft): Promise<ProfileDef> {
  return api<ProfileDef>("/api/profiles", {
    method: "POST",
    body: JSON.stringify(draft),
  });
}

export function updateProfile(profile: ProfileDef): Promise<void> {
  return api<void>(`/api/profiles/${encodeURIComponent(profile.id)}`, {
    method: "PUT",
    body: JSON.stringify(profile),
  });
}

export function deleteProfile(id: string): Promise<void> {
  return api<void>(`/api/profiles/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function reorderProfiles(ids: string[]): Promise<void> {
  return api<void>("/api/profiles/reorder", {
    method: "POST",
    body: JSON.stringify({ profileIds: ids }),
  });
}

// ---- Workspaces ----

export interface WorkspaceItem {
  path: string;
  isDefault: boolean;
  isBuiltin: boolean;
}

export interface WorkspacesResponse {
  workspaces: WorkspaceItem[];
  defaultWorkspace: string;
}

export function listWorkspaces(): Promise<WorkspacesResponse> {
  return api<WorkspacesResponse>("/api/workspaces");
}

export function addWorkspace(path: string): Promise<{ added: string }> {
  return api<{ added: string }>("/api/workspaces", {
    method: "POST",
    body: JSON.stringify({ path }),
  });
}

export function removeWorkspace(path: string): Promise<void> {
  return api<void>("/api/workspaces", {
    method: "DELETE",
    body: JSON.stringify({ path }),
  });
}

// ---- Launch ----

export interface CreateSessionResponse {
  sessionId: string;
  ptyId: string;
  tool: string;
}

export function launchDirect(agentId: string, cwd?: string): Promise<CreateSessionResponse> {
  return api<CreateSessionResponse>("/api/sessions", {
    method: "POST",
    body: JSON.stringify({ tool: agentId, project_path: cwd || "/root", cols: 120, rows: 40 }),
  });
}

export function launchProfile(profileId: string, launchTarget: string, cwd?: string): Promise<CreateSessionResponse> {
  return api<CreateSessionResponse>("/api/sessions", {
    method: "POST",
    body: JSON.stringify({
      profile_id: profileId,
      launch_target: launchTarget,
      project_path: cwd || "/root",
      cols: 120, rows: 40,
    }),
  });
}

// ---- Session management ----

export interface SessionListItem {
  id: string;
  tool: string;
  status: string;
  created_at: number;
}

export function listSessions(): Promise<SessionListItem[]> {
  return api<SessionListItem[]>("/api/sessions");
}

export function killSession(sessionId: string): Promise<void> {
  return api<void>(`/api/sessions/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
}

// ---- Launcher preferences ----

export interface TerminalOption {
  id: string;
  label: string;
  installed: boolean;
}

export interface LauncherPreferences {
  terminal: string;
  options: TerminalOption[];
  workspace: string;
  workspaceOptions: { path: string; label: string; isBuiltin: boolean }[];
  profileConnections: Record<string, Record<string, ProfileConnectionPreference>>;
  selectedAgent: string;
  agentExecutablePath: Record<string, string>;
  agentLaunchArgs: Record<string, { terminal: string[]; acp: string[] }>;
}

export function getLauncherPreferences(): Promise<LauncherPreferences> {
  return api<LauncherPreferences>("/api/launch/prefs");
}
