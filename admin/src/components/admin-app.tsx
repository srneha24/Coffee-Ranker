"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  AddCoffeeToCafePayload,
  adminLogin,
  apiRequest,
  Cafe,
  CafeCoffee,
  clearSession,
  Coffee,
  getServerStatus,
  hasSession,
  ServerStatus,
  subscribeServerStatus,
  User,
  UpdateCoffeeInCafePayload,
  warmUpBackend,
} from "@/lib/api";
import {
  ConfirmationDialog,
  EditorDialog,
  EntityKind,
  MenuDialog,
} from "@/components/dialogs";
import brandLogo from "@/assets/logo.png";
import {
  applyThemeMode,
  getThemeMode,
  persistDefaultTheme,
  setThemeMode,
  subscribeToTheme,
  ThemeMode,
} from "@/lib/theme";

type Section = "overview" | "users" | "cafes" | "coffees";
type EditorState = { kind: EntityKind; entry?: User | Cafe | Coffee };
type DeleteTarget = { kind: EntityKind; id: number; label: string };
type Notice = { tone: "success" | "error"; text: string };

const sections: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "users", label: "Users", icon: "◉" },
  { id: "cafes", label: "Cafes", icon: "⌂" },
  { id: "coffees", label: "Coffees", icon: "◌" },
];

export function AdminApp() {
  const authenticated = useSyncExternalStore(subscribeSession, hasSession, () => false);
  const serverStatus = useSyncExternalStore(
    subscribeServerStatus,
    getServerStatus,
    () => "connected" as ServerStatus,
  );
  const themeMode = useSyncExternalStore(
    subscribeToTheme,
    getThemeMode,
    () => "system" as ThemeMode,
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>("overview");
  const [users, setUsers] = useState<User[]>([]);
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [backendSearchResults, setBackendSearchResults] = useState<{
    query: string;
    section: "cafes" | "coffees";
    rows: Cafe[] | Coffee[];
  } | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [systemEnvironment, setSystemEnvironment] = useState<string | null>(null);
  const [healthChecking, setHealthChecking] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [menuCafe, setMenuCafe] = useState<Cafe | null>(null);
  const [menuItems, setMenuItems] = useState<CafeCoffee[]>([]);

  useEffect(() => {
    if (!notice) return;

    const timeout = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [nextUsers, nextCafes, nextCoffees] = await Promise.all([
        apiRequest<User[]>("/admin/users"),
        apiRequest<Cafe[]>("/cafes"),
        apiRequest<Coffee[]>("/cafes/coffees"),
      ]);
      setUsers(nextUsers);
      setCafes(nextCafes);
      setCoffees(nextCoffees);
    } catch (error) {
      setNotice({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void warmUpBackend();
    const timer = hasSession() ? window.setTimeout(() => void loadData(), 0) : undefined;

    const handleExpiredSession = () => {
      setNotice({ tone: "error", text: "Your session expired. Please sign in again." });
    };
    window.addEventListener("admin-session-expired", handleExpiredSession);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("admin-session-expired", handleExpiredSession);
    };
  }, [loadData]);

  useEffect(() => {
    if (!authenticated) return;

    let isActive = true;
    async function loadEnvironment() {
      try {
        const payload = await apiRequest<{ env: string }>("/admin/env");
        if (isActive) setSystemEnvironment(payload.env);
      } catch {
        if (isActive) setSystemEnvironment("Unavailable");
      }
    }

    void loadEnvironment();
    return () => {
      isActive = false;
    };
  }, [authenticated]);

  useEffect(() => {
    persistDefaultTheme(themeMode);
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyCurrentTheme = () => applyThemeMode(themeMode);

    applyCurrentTheme();
    systemTheme.addEventListener("change", applyCurrentTheme);
    return () => systemTheme.removeEventListener("change", applyCurrentTheme);
  }, [themeMode]);

  useEffect(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (
      (activeSection !== "cafes" && activeSection !== "coffees") ||
      !normalizedSearch
    ) {
      return;
    }

    let isActive = true;
    const searchPath =
      activeSection === "cafes" ? "/cafes" : "/cafes/coffees";
    const timeout = window.setTimeout(() => {
      void apiRequest<Cafe[] | Coffee[]>(
        `${searchPath}?search=${encodeURIComponent(normalizedSearch)}`,
      )
        .then((matchedRows) => {
          if (isActive) {
            setBackendSearchResults({
              query: normalizedSearch,
              section: activeSection,
              rows: matchedRows,
            });
          }
        })
        .catch((error) => {
          if (!isActive) return;
          setNotice({ tone: "error", text: getErrorMessage(error) });
        });
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timeout);
    };
  }, [activeSection, search]);

  const visibleRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return [];
    if (
      (activeSection === "cafes" || activeSection === "coffees") &&
      backendSearchResults?.section === activeSection &&
      backendSearchResults.query === normalizedSearch
    ) {
      return backendSearchResults.rows;
    }
    const source =
      activeSection === "users" ? users : activeSection === "cafes" ? cafes : coffees;
    return source.filter((entry) =>
      JSON.stringify(entry).toLowerCase().includes(normalizedSearch),
    );
  }, [activeSection, backendSearchResults, cafes, coffees, search, users]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setNotice(null);
    try {
      await adminLogin(username, password);
      setPassword("");
      await loadData();
    } catch (error) {
      setNotice({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setLoginLoading(false);
    }
  }

  async function checkBackendHealth() {
    setHealthChecking(true);
    try {
      const payload = await apiRequest<{ status: string }>("/health");
      setNotice(
        payload.status === "ok"
          ? { tone: "success", text: "Backend health check passed." }
          : { tone: "error", text: `Unexpected health response: ${payload.status}` },
      );
    } catch (error) {
      setNotice({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setHealthChecking(false);
    }
  }

  function handleLogout() {
    clearSession();
    setSystemEnvironment(null);
    setUsers([]);
    setCafes([]);
    setCoffees([]);
    setActiveSection("overview");
  }

  async function handleDelete(kind: EntityKind, id: number, label: string) {
    const path = kind === "user" ? `/admin/users/${id}` : `/admin/${kind}s/${id}`;
    try {
      await apiRequest<void>(path, { method: "DELETE" });
      setNotice({ tone: "success", text: `${label} deleted.` });
      await loadData();
    } catch (error) {
      setNotice({ tone: "error", text: getErrorMessage(error) });
    } finally {
      setDeleteTarget(null);
    }
  }

  async function openMenu(cafe: Cafe) {
    setMenuCafe(cafe);
    setMenuItems([]);
    try {
      const payload = await apiRequest<{ cafe_coffees: CafeCoffee[] }>(
        `/cafes/${cafe.id}/coffees`,
      );
      setMenuItems(payload.cafe_coffees);
    } catch (error) {
      setNotice({ tone: "error", text: getErrorMessage(error) });
    }
  }

  async function saveMenu(
    menuPayload: AddCoffeeToCafePayload | AddCoffeeToCafePayload[],
    bulk: boolean,
  ) {
    if (!menuCafe) return;
    if (bulk) {
      await apiRequest<void>(`/admin/cafes/${menuCafe.id}/coffees/bulk-create`, {
        method: "POST",
        body: JSON.stringify({ coffees: menuPayload }),
      });
    } else {
      await apiRequest<void>(`/cafes/${menuCafe.id}/coffees`, {
        method: "POST",
        body: JSON.stringify(menuPayload),
      });
    }
    const menuResponse = await apiRequest<{ cafe_coffees: CafeCoffee[] }>(
      `/cafes/${menuCafe.id}/coffees`,
    );
    setMenuItems(menuResponse.cafe_coffees);
    const addedCount = Array.isArray(menuPayload) ? menuPayload.length : 1;
    setNotice({
      tone: "success",
      text:
        addedCount === 1
          ? "Coffee added to cafe."
          : `${addedCount} coffees added to cafe.`,
    });
  }

  async function removeMenuCoffee(cafeCoffeeId: number) {
    if (!menuCafe) return;
    await apiRequest<void>(`/admin/cafes/${menuCafe.id}/coffees/${cafeCoffeeId}`, {
      method: "DELETE",
    });
    setMenuItems((current) => current.filter((entry) => entry.id !== cafeCoffeeId));
    setNotice({ tone: "success", text: "Coffee removed from cafe." });
  }

  async function updateMenuCoffee(
    cafeCoffeeId: number,
    menuPayload: UpdateCoffeeInCafePayload,
  ) {
    if (!menuCafe) return;
    await apiRequest<CafeCoffee>(`/cafes/${menuCafe.id}/coffees/${cafeCoffeeId}`, {
      method: "PATCH",
      body: JSON.stringify(menuPayload),
    });
    const menuResponse = await apiRequest<{ cafe_coffees: CafeCoffee[] }>(
      `/cafes/${menuCafe.id}/coffees`,
    );
    setMenuItems(menuResponse.cafe_coffees);
    setNotice({ tone: "success", text: "Cafe menu coffee updated." });
  }

  async function handleSaveComplete(message: string) {
    setEditor(null);
    setNotice({ tone: "success", text: message });
    await loadData();
  }

  if (!authenticated) {
    return (
      <main className="login-layout">
        <section className="login-story">
          <div className="brand-lockup">
            <Image className="brand-logo" src={brandLogo} alt="" priority />
            <span>Coffee Ranker</span>
          </div>
          <div className="login-message">
            <span className="eyebrow">ADMIN WORKSPACE</span>
            <h1>Good coffee starts with good curation.</h1>
            <p>Manage the people, places, and coffees that shape every ranking.</p>
          </div>
          <span className="story-foot">A little care in every cup.</span>
        </section>
        <section className="login-panel">
          <div className="login-theme">
            <ThemePicker themeMode={themeMode} />
          </div>
          <form className="login-card" onSubmit={handleLogin}>
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Sign in</h2>
            <p>Use your Coffee Ranker administrator account.</p>
            <label>
              Username
              <input
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  className="password-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((isVisible) => !isVisible)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {showPassword ? (
                      <>
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                        <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7a11.8 11.8 0 01-3.1 4.2" />
                        <path d="M6.2 6.2A12.7 12.7 0 002.5 12c1 2.5 4.5 7 9.5 7a9.9 9.9 0 004.1-.9" />
                      </>
                    ) : (
                      <>
                        <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                        <circle cx="12" cy="12" r="2.5" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </label>
            {loginLoading && serverStatus === "waking" && (
              <p className="inline-notice waking">
                Heating up the espresso machine...
              </p>
            )}
            {notice && <p className={`inline-notice ${notice.tone}`}>{notice.text}</p>}
            <button className="button primary full" disabled={loginLoading}>
              {loginLoading ? "Signing in…" : "Sign in to workspace"}
              <span aria-hidden="true">↗</span>
            </button>
            <span className="login-help">
              Your session stays active in this browser tab.
            </span>
          </form>
        </section>
      </main>
    );
  }

  const sectionTitle =
    activeSection === "overview"
      ? "Overview"
      : activeSection[0].toUpperCase() + activeSection.slice(1);
  const currentCount =
    activeSection === "users"
      ? users.length
      : activeSection === "cafes"
        ? cafes.length
        : coffees.length;

  return (
    <main className="admin-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <Image className="brand-logo" src={brandLogo} alt="" priority />
          <span>Coffee Ranker</span>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Admin sections">
          {sections.map((section) => (
            <button
              key={section.id}
              className={`nav-item ${activeSection === section.id ? "selected" : ""}`}
              onClick={() => {
                setActiveSection(section.id);
                setSearch("");
              }}
            >
              <span className="nav-icon">{section.icon}</span>
              {section.label}
              {section.id === "users" && (
                <span className="nav-count">{users.length}</span>
              )}
            </button>
          ))}
          <button className="nav-item logout" onClick={handleLogout}>
            <span className="nav-icon">↪</span>
            Sign out
          </button>
        </nav>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            Workspace <span>/</span> <strong>{sectionTitle}</strong>
          </div>
          <div className="topbar-right">
            <ThemePicker themeMode={themeMode} />
            <span className="environment-badge">
              {systemEnvironment ?? "ENV …"}
            </span>
            <span className={`api-status ${serverStatus}`}>
              <span className={`live-dot ${serverStatus}`} />
              {serverStatus === "waking"
                ? "Waking server…"
                : serverStatus === "unreachable"
                  ? "API unreachable"
                  : "API connected"}
            </span>
          </div>
        </header>
        <div className="page-content">
          {notice && (
            <div className={`toast ${notice.tone}`} role="status">
              <span>{notice.tone === "success" ? "✓" : "!"}</span>
              {notice.text}
              <button onClick={() => setNotice(null)} aria-label="Dismiss">
                ×
              </button>
            </div>
          )}
          {activeSection === "overview" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">YOUR ADMIN SPACE</span>
                  <h1>Overview</h1>
                  <p>Keep the Coffee Ranker catalog in good shape.</p>
                </div>
                <div className="page-heading-actions">
                  <button
                    className="button quiet"
                    onClick={() => void checkBackendHealth()}
                    disabled={healthChecking}
                  >
                    {healthChecking ? "Checking…" : "Check API health"}
                  </button>
                  <button
                    className="button quiet"
                    onClick={() => void loadData()}
                    disabled={loading}
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>
              <div className="stats-grid">
                <StatCard
                  icon="◉"
                  label="App users"
                  count={users.length}
                  detail="People ranking coffees"
                  color="peach"
                  onClick={() => setActiveSection("users")}
                />
                <StatCard
                  icon="⌂"
                  label="Cafes"
                  count={cafes.length}
                  detail="Places in the directory"
                  color="sage"
                  onClick={() => setActiveSection("cafes")}
                />
                <StatCard
                  icon="◌"
                  label="Coffees"
                  count={coffees.length}
                  detail="Coffees in the catalog"
                  color="lavender"
                  onClick={() => setActiveSection("coffees")}
                />
              </div>
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">CATALOG MANAGEMENT</span>
                  <h1>{sectionTitle}</h1>
                  <p>{getSectionDescription(activeSection)}</p>
                </div>
                <button
                  className="button primary"
                  onClick={() =>
                    setEditor({
                      kind:
                        activeSection === "users"
                          ? "user"
                          : activeSection === "cafes"
                            ? "cafe"
                            : "coffee",
                    })
                  }
                >
                  ＋ Add{" "}
                  {activeSection === "users"
                    ? "user"
                    : activeSection === "cafes"
                      ? "cafe"
                      : "coffee"}
                </button>
              </div>
              <div className={`toolbar ${activeSection === "users" ? "users-toolbar" : ""}`}>
                {activeSection !== "users" && (
                  <div className="search-box">
                    <span>⌕</span>
                    <input
                      placeholder={`Search ${activeSection}…`}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                )}
                <div className="toolbar-meta">
                  {activeSection !== "users" && search
                    ? `${visibleRows.length} matching`
                    : `${currentCount} total`}
                  <button
                    className="icon-button"
                    onClick={() => void loadData()}
                    title="Refresh list"
                  >
                    ↻
                  </button>
                </div>
              </div>
              <section className="data-panel">
                {loading ? (
                  <div className="table-state">
                    {serverStatus === "waking"
                      ? "Heating up the espresso machine..."
                      : `Loading ${activeSection}…`}
                  </div>
                ) : activeSection === "users" ? (
                  <UsersTable
                    users={users}
                    onEdit={(user) => setEditor({ kind: "user", entry: user })}
                    onDelete={(user) =>
                      setDeleteTarget({ kind: "user", id: user.id, label: user.name })
                    }
                    onIdCopied={() => setNotice({ tone: "success", text: "ID Copied" })}
                  />
                ) : activeSection === "cafes" ? (
                  <CafesTable
                    cafes={visibleRows.length || search ? (visibleRows as Cafe[]) : cafes}
                    onEdit={(cafe) => setEditor({ kind: "cafe", entry: cafe })}
                    onDelete={(cafe) =>
                      setDeleteTarget({ kind: "cafe", id: cafe.id, label: cafe.name })
                    }
                    onMenu={(cafe) => void openMenu(cafe)}
                    onIdCopied={() => setNotice({ tone: "success", text: "ID Copied" })}
                  />
                ) : (
                  <CoffeesTable
                    coffees={
                      visibleRows.length || search ? (visibleRows as Coffee[]) : coffees
                    }
                    onEdit={(coffee) => setEditor({ kind: "coffee", entry: coffee })}
                    onDelete={(coffee) =>
                      setDeleteTarget({
                        kind: "coffee",
                        id: coffee.id,
                        label: coffee.name,
                      })
                    }
                    onIdCopied={() => setNotice({ tone: "success", text: "ID Copied" })}
                  />
                )}
              </section>
            </>
          )}
        </div>
      </section>
      {editor && (
        <EditorDialog
          kind={editor.kind}
          entry={editor.entry}
          onClose={() => setEditor(null)}
          onSaved={handleSaveComplete}
          onError={(error) => setNotice({ tone: "error", text: getErrorMessage(error) })}
        />
      )}
      {deleteTarget && (
        <ConfirmationDialog
          title={`Delete ${deleteTarget.label}?`}
          description="This action cannot be undone."
          onClose={() => setDeleteTarget(null)}
          onConfirm={() =>
            handleDelete(deleteTarget.kind, deleteTarget.id, deleteTarget.label)
          }
        />
      )}
      {menuCafe && (
        <MenuDialog
          cafe={menuCafe}
          menuItems={menuItems}
          coffees={coffees}
          onClose={() => setMenuCafe(null)}
          onAdd={saveMenu}
          onRemove={removeMenuCoffee}
          onUpdate={updateMenuCoffee}
          onError={(error) => setNotice({ tone: "error", text: getErrorMessage(error) })}
        />
      )}
    </main>
  );
}

function ThemePicker({ themeMode }: { themeMode: ThemeMode }) {
  const options: { mode: ThemeMode; label: string; icon: string }[] = [
    { mode: "light", label: "Light", icon: "☼" },
    { mode: "system", label: "System", icon: "◐" },
    { mode: "dark", label: "Dark", icon: "☾" },
  ];

  return (
    <div className="theme-picker" role="group" aria-label="Color theme">
      {options.map((option) => (
        <button
          key={option.mode}
          type="button"
          className={themeMode === option.mode ? "active" : ""}
          aria-label={`${option.label} theme`}
          aria-pressed={themeMode === option.mode}
          title={`${option.label} theme`}
          onClick={() => setThemeMode(option.mode)}
        >
          <span className="theme-icon" aria-hidden="true">
            {option.icon}
          </span>
          <span className="theme-label">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

function StatCard({
  icon,
  label,
  count,
  detail,
  color,
  onClick,
}: {
  icon: string;
  label: string;
  count: number;
  detail: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button className="stat-card" onClick={onClick}>
      <div className={`stat-icon ${color}`}>{icon}</div>
      <span className="stat-label">{label}</span>
      <strong>{count}</strong>
      <span className="stat-detail">
        {detail}
        <span>↗</span>
      </span>
    </button>
  );
}

function UsersTable({
  users,
  onEdit,
  onDelete,
  onIdCopied,
}: {
  users: User[];
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onIdCopied: () => void;
}) {
  return (
    <>
      <table>
        <thead>
          <tr>
            <th>USER ID</th>
            <th>USER</th>
            <th>USERNAME</th>
            <th>ADDED BY</th>
            <th>CREATED</th>
            <th>UPDATED</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>
                <CopyableId id={user.id} onCopied={onIdCopied} />
              </td>
              <td>
                <div className="person-cell user-name-cell">
                  <strong>{user.name}</strong>
                </div>
              </td>
              <td className="muted-cell">@{user.username}</td>
              <td>
                <CreatedByLabel createdBy={user.created_by} />
              </td>
              <td>{formatTableDate(user.created_at)}</td>
              <td>{formatTableDate(user.updated_at)}</td>
              <td>
                <div className="actions">
                  {!user.has_updated_password && (
                    <IconAction kind="edit" onClick={() => onEdit(user)} />
                  )}
                  <IconAction kind="delete" onClick={() => onDelete(user)} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && (
        <EmptyState title="No users found" text="Create a user account to get started." />
      )}
    </>
  );
}

function CafesTable({
  cafes,
  onEdit,
  onDelete,
  onMenu,
  onIdCopied,
}: {
  cafes: Cafe[];
  onEdit: (cafe: Cafe) => void;
  onDelete: (cafe: Cafe) => void;
  onMenu: (cafe: Cafe) => void;
  onIdCopied: () => void;
}) {
  const [expandedCafeIds, setExpandedCafeIds] = useState<Set<number>>(() => new Set());

  return (
    <>
      <table>
        <thead>
          <tr>
            <th>CAFE ID</th>
            <th>CAFE</th>
            <th>BRANCHES</th>
            <th>ADDED BY</th>
            <th>CREATED</th>
            <th>UPDATED</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {cafes.map((cafe) => (
            <tr key={cafe.id}>
              <td>
                <CopyableId id={cafe.id} onCopied={onIdCopied} />
              </td>
              <td>
                <div className="name-cell">
                  <strong>{cafe.name}</strong>
                </div>
              </td>
              <td>
                <div
                  className={`branch-list ${
                    expandedCafeIds.has(cafe.id) ? "expanded" : ""
                  }`}
                >
                  {(expandedCafeIds.has(cafe.id)
                    ? cafe.branches
                    : cafe.branches.slice(0, 2)
                  ).map((branch) => (
                    <span key={branch} className="branch-tag">
                      {branch}
                    </span>
                  ))}
                  {cafe.branches.length > 2 && (
                    <button
                      type="button"
                      className="branch-more"
                      aria-expanded={expandedCafeIds.has(cafe.id)}
                      aria-label={
                        expandedCafeIds.has(cafe.id)
                          ? `Show fewer branches for ${cafe.name}`
                          : `Show all ${cafe.branches.length} branches for ${cafe.name}`
                      }
                      onClick={() =>
                        setExpandedCafeIds((currentIds) => {
                          const nextIds = new Set(currentIds);
                          if (nextIds.has(cafe.id)) nextIds.delete(cafe.id);
                          else nextIds.add(cafe.id);
                          return nextIds;
                        })
                      }
                    >
                      {expandedCafeIds.has(cafe.id)
                        ? "Show less"
                        : `+${cafe.branches.length - 2}`}
                    </button>
                  )}
                </div>
              </td>
              <td>
                <CreatedByLabel createdBy={cafe.created_by} />
              </td>
              <td>{formatTableDate(cafe.created_at)}</td>
              <td>{formatTableDate(cafe.updated_at)}</td>
              <td>
                <div className="actions">
                  <button
                    className="small-action menu-action"
                    onClick={() => onMenu(cafe)}
                  >
                    Menu
                  </button>
                  <IconAction kind="edit" onClick={() => onEdit(cafe)} />
                  <IconAction kind="delete" onClick={() => onDelete(cafe)} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {cafes.length === 0 && (
        <EmptyState
          title="No cafes found"
          text="Add a cafe to start building the directory."
        />
      )}
    </>
  );
}

function CoffeesTable({
  coffees,
  onEdit,
  onDelete,
  onIdCopied,
}: {
  coffees: Coffee[];
  onEdit: (coffee: Coffee) => void;
  onDelete: (coffee: Coffee) => void;
  onIdCopied: () => void;
}) {
  return (
    <>
      <table className="coffees-table">
        <thead>
          <tr>
            <th>COFFEE ID</th>
            <th>COFFEE</th>
            <th>MILK BASE</th>
            <th>ADDED BY</th>
            <th>CREATED</th>
            <th>UPDATED</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {coffees.map((coffee) => (
            <tr key={coffee.id}>
              <td>
                <CopyableId id={coffee.id} onCopied={onIdCopied} />
              </td>
              <td>
                <div className="name-cell">
                  <span className="table-icon coffee-icon">
                    {coffee.image_url ? (
                      <Image
                        className="table-icon-image"
                        src={coffee.image_url}
                        alt=""
                        width={29}
                        height={29}
                        unoptimized
                      />
                    ) : (
                      "◌"
                    )}
                  </span>
                  <div>
                    <strong>{coffee.name}</strong>
                    <small className="truncate">
                      {coffee.description || "No description"}
                    </small>
                  </div>
                </div>
              </td>
              <td>
                <span
                  className={`milk-tag ${coffee.is_milk_based}`}
                  title={
                    coffee.is_milk_based === "yes"
                      ? "Milk based"
                      : coffee.is_milk_based === "partially"
                        ? "Partially milk based"
                        : "No milk"
                  }
                  aria-label={
                    coffee.is_milk_based === "yes"
                      ? "Milk based"
                      : coffee.is_milk_based === "partially"
                        ? "Partially milk based"
                        : "No milk"
                  }
                >
                  {coffee.is_milk_based === "yes"
                    ? "🥛"
                    : coffee.is_milk_based === "partially"
                      ? "◓🥛"
                      : "🚫"}
                </span>
              </td>
              <td>
                <CreatedByLabel createdBy={coffee.created_by} />
              </td>
              <td>{formatTableDate(coffee.created_at)}</td>
              <td>{formatTableDate(coffee.updated_at)}</td>
              <td>
                <div className="actions">
                  <IconAction kind="edit" onClick={() => onEdit(coffee)} />
                  <IconAction kind="delete" onClick={() => onDelete(coffee)} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {coffees.length === 0 && (
        <EmptyState title="No coffees found" text="Add a coffee to grow the catalog." />
      )}
    </>
  );
}

function CopyableId({ id, onCopied }: { id: number; onCopied: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(String(id));
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      className="id-pill"
      type="button"
      onClick={() => void copyId()}
      aria-label={`Copy ID ${id}`}
      title={copied ? "Copied!" : "Copy ID"}
    >
      {id}
    </button>
  );
}

function CreatedByLabel({
  createdBy,
}: {
  createdBy?: User["created_by"];
}) {
  if (!createdBy) return <>—</>;

  return (
    <>
      {createdBy.name}
      {createdBy.is_admin && (
        <span className="admin-marker" title="Admin" aria-label="Admin">
          👨🏻‍💻
        </span>
      )}
    </>
  );
}

function IconAction({
  kind,
  onClick,
}: {
  kind: "edit" | "delete";
  onClick: () => void;
}) {
  const label = kind === "edit" ? "Edit" : "Delete";

  return (
    <button
      className={`small-action ${kind === "delete" ? "danger-action" : ""}`}
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {kind === "edit" ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 5 4 4M4 20l4.2-.8L19 8.4a2.1 2.1 0 0 0-3-3L5.2 16.2 4 20Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </svg>
      )}
    </button>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">⌕</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

function getSectionDescription(section: Section) {
  if (section === "users") return "Create and manage accounts for Coffee Ranker.";
  if (section === "cafes") return "Keep cafe details, branches, and menus up to date.";
  return "Maintain the coffees people discover and rank.";
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function formatTableDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;

  return day && month && year ? `${day} ${month}, ${year}` : "—";
}

function subscribeSession(onChange: () => void) {
  window.addEventListener("admin-session-changed", onChange);
  return () => window.removeEventListener("admin-session-changed", onChange);
}
