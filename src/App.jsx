
import React, { useState, useEffect } from "react";

// Public ClixWall website key; never use this as the private postback secret.
const CLIXWALL_PUBLIC_KEY = "0775522a94d02b6d23b96b608c4aeb5e";


const PocketIcon = ({ name, size = 20, strokeWidth = 1.8 }) => {
  const common = { fill: "none", stroke: "currentColor", strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" };
  const paths = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></>,
    gift: <><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18"/><path d="M12 9H7.5a2.5 2.5 0 1 1 2.5-2.5V9Zm0 0h4.5A2.5 2.5 0 1 0 14 6.5V9Z"/></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18"/><path d="M16 14h.01"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></>,
    play: <><path d="m8 5 11 7-11 7V5Z"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    id: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16c.8-2 5.2-2 6 0m3-5h3m-3 3h3"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name] || paths.home}</svg>;
};

function App() {
  const [tab, setTab] = useState("Admin");
  const [message, setMessage] = useState("");
  const [adLoading, setAdLoading] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [telegramUser, setTelegramUser] = useState(null);
  const [points, setPoints] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [referrals, setReferrals] = useState([]);
  const [referralCount, setReferralCount] = useState(0);
  const [qualifiedReferrals, setQualifiedReferrals] = useState(0);

  const [withdrawPoints, setWithdrawPoints] = useState("2000");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [withdrawalResult, setWithdrawalResult] = useState(null);

  const [adminRequests, setAdminRequests] = useState([]);
  const [walletOverview, setWalletOverview] = useState(null);
  const [walletSearch, setWalletSearch] = useState("");
  const [selectedWalletUser, setSelectedWalletUser] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [adminFilter, setAdminFilter] = useState("all");
  const [adminSection, setAdminSection] = useState("overview");
  const [myWithdrawals, setMyWithdrawals] = useState([]);
  const [myWithdrawalsLoading, setMyWithdrawalsLoading] = useState(false);
  const [activityItems, setActivityItems] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityFilter, setActivityFilter] = useState("all");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [taskSubmissions, setTaskSubmissions] = useState([]);
  const [taskLoading, setTaskLoading] = useState(false);
  const [taskActionLoading, setTaskActionLoading] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPlatform, setTaskPlatform] = useState("Instagram");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskUrl, setTaskUrl] = useState("");
  const [taskReward, setTaskReward] = useState("50");
  const [taskLimit, setTaskLimit] = useState("0");
  const [taskProofs, setTaskProofs] = useState({});
  const [taskProofImages, setTaskProofImages] = useState({});
  const [adminTasks, setAdminTasks] = useState([]);
  const [showArchivedTasks, setShowArchivedTasks] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [offerwallUrl, setOfferwallUrl] = useState("");
  const [offerwallLoading, setOfferwallLoading] = useState(false);
  const [offerwallError, setOfferwallError] = useState("");
  const [taskProvider, setTaskProvider] = useState("");


  const isAdmin = String(telegramUser?.id) === "8746260958";

  useEffect(() => {
    if (telegramUser?.id != null) setTab(String(telegramUser.id) === "8746260958" ? "Admin" : "Home");
  }, [telegramUser?.id]);

  const updateReferralData = (result) => {
    setReferrals(result.referrals || []);
    setReferralCount(Number(result.referralCount) || 0);
    setQualifiedReferrals(Number(result.qualifiedReferrals) || 0);
  };

  const notify = (text) => setMessage(text);

  const taskRequest = async (action, extra = {}) => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) throw new Error("Telegram verification is unavailable. Reopen Pocketly.");
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg.initData, action, ...extra })
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "Task request failed.");
    return result;
  };

  const loadOfferwallLink = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) {
      setOfferwallError("Open Pocketly inside Telegram to access partner offers.");
      return;
    }
    setOfferwallLoading(true);
    setOfferwallError("");
    try {
      const response = await fetch("/api/offerwall-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData })
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || "Offerwall.me is temporarily unavailable.");
      }
      setOfferwallUrl(result.url);
    } catch (error) {
      console.error("Pocketly Offerwall.me link error:", error);
      setOfferwallError(error.message || "Unable to open Offerwall.me.");
    } finally {
      setOfferwallLoading(false);
    }
  };

  const loadTasks = async () => {
    setTaskLoading(true);
    try {
      const result = await taskRequest("list");
      setTasks(result.tasks || []);
    } catch (error) {
      console.error("Pocketly task loading error:", error);
      notify(error.message || "Unable to load tasks.");
    } finally {
      setTaskLoading(false);
    }
  };

  const loadTaskSubmissions = async () => {
    setTaskLoading(true);
    try {
      const result = await taskRequest("admin-list");
      setTaskSubmissions(result.submissions || []);
    } catch (error) {
      console.error("Pocketly submission loading error:", error);
      notify(error.message || "Unable to load task submissions.");
    } finally {
      setTaskLoading(false);
    }
  };

  const createTask = async (event) => {
    event.preventDefault();
    if (taskActionLoading) return;
    setTaskActionLoading(true);
    try {
      await taskRequest("create", {
        title: taskTitle,
        platform: taskPlatform,
        description: taskDescription,
        taskUrl: taskUrl.trim(),
        rewardPoints: taskReward,
        taskLimit: taskLimit
      });
      setTaskTitle("");
      setTaskDescription("");
      setTaskUrl("");
      setTaskReward("50");
      setTaskLimit("0");
      notify("Task published successfully.");
      await loadTaskSubmissions();
    } catch (error) {
      console.error("Pocketly task creation error:", error);
      notify(error.message || "Unable to publish task.");
    } finally {
      setTaskActionLoading(false);
    }
  };

  const loadAdminTasks = async () => { try { const result=await taskRequest("admin-tasks"); setAdminTasks(result.tasks||[]); } catch(error) { notify(error.message||"Unable to load tasks."); } };

  const saveTaskChanges = async (task) => { try { await taskRequest("update",{taskId:task.id,title:task.title,platform:task.platform,description:task.description,taskUrl:task.task_url||"",rewardPoints:task.reward_points,taskLimit:task.task_limit,isActive:task.is_active}); notify("Task updated."); await loadAdminTasks(); } catch(error) { notify(error.message||"Unable to update task."); } };
  const removeTask = async (taskId) => { if(!window.confirm("Deactivate this task? It will disappear from the member task list but remain in admin records.")) return; try { await taskRequest("delete",{taskId}); notify("Task deactivated."); await loadAdminTasks(); } catch(error) { notify(error.message||"Unable to deactivate task."); } };
  const archiveTask = async (taskId) => { if(!window.confirm("Archive this inactive task? It will be hidden from the normal task list, while all submission and reward records remain safe.")) return; try { await taskRequest("archive",{taskId}); notify("Task archived successfully."); await loadAdminTasks(); } catch(error) { notify(error.message||"Unable to archive task."); } };
  const unarchiveTask = async (taskId) => { if(!window.confirm("Restore this archived task to the admin task list? It will remain inactive until you edit and activate it.")) return; try { await taskRequest("unarchive",{taskId}); notify("Task restored from archive."); await loadAdminTasks(); } catch(error) { notify(error.message||"Unable to restore task."); } };

  const submitTaskProof = async (taskId) => {
    if (taskActionLoading) return;
    setTaskActionLoading(true);
    try {
      const file=taskProofImages[taskId]; let imageData=null; if(file){ imageData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);}); }
      await taskRequest("submit", { taskId, proof: taskProofs[taskId] || "", imageData });
      setTaskProofs(previous => ({ ...previous, [taskId]: "" })); setTaskProofImages(previous=>({...previous,[taskId]:null}));
      notify("Proof submitted. Your task is waiting for admin review.");
      await loadTasks();
    } catch (error) {
      console.error("Pocketly task submission error:", error);
      notify(error.message || "Unable to submit task proof.");
    } finally {
      setTaskActionLoading(false);
    }
  };

  const reviewTask = async (submissionId, decision) => {
    if (taskActionLoading) return;
    setTaskActionLoading(true);
    try {
      await taskRequest("review", { submissionId, decision });
      notify(decision === "approve" ? "Task approved and points credited." : "Task submission rejected.");
      await loadTaskSubmissions();
      await refreshBalance();
    } catch (error) {
      console.error("Pocketly task review error:", error);
      notify(error.message || "Unable to review task submission.");
    } finally {
      setTaskActionLoading(false);
    }
  };

  const refreshBalance = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return null;

    try {
      const response = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData })
      });

      if (!response.ok) return null;

      const result = await response.json();
      if (!result.success) return null;

      const latestPoints = Number(result.profile.points) || 0;
      setPoints(latestPoints);
      updateReferralData(result);
      return latestPoints;
    } catch (error) {
      console.error("Pocketly refresh error:", error);
      return null;
    }
  };

  const loadActivity = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return;
    setActivityLoading(true);
    try {
      const response = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData })
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unable to load activity.");
      setActivityItems(result.activity || []);
    } catch (error) {
      console.error("Pocketly activity error:", error);
      notify(error.message || "Unable to load your activity.");
    } finally {
      setActivityLoading(false);
    }
  };

  const loadMyWithdrawals = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return;

    setMyWithdrawalsLoading(true);
    try {
      const response = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData, scope: "member" })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load withdrawal history.");
      }
      setMyWithdrawals(result.requests || []);
    } catch (error) {
      console.error("Withdrawal history error:", error);
      notify(error.message || "Unable to load withdrawal history.");
    } finally {
      setMyWithdrawalsLoading(false);
    }
  };

  const loadAdminRequests = async () => {
    const tg = window.Telegram?.WebApp;

    if (!isAdmin || !tg?.initData) {
      notify("Admin access is unavailable.");
      return;
    }

    setAdminLoading(true);

    try {
      const response = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData, scope: "admin" })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load withdrawal requests.");
      }

      setAdminRequests(result.requests || []);
    } catch (error) {
      console.error("Admin request loading error:", error);
      notify(error.message || "Unable to load withdrawal requests.");
    } finally {
      setAdminLoading(false);
    }
  };

  const loadWalletOverview = async (search = walletSearch, telegramId = null) => {
    const tg = window.Telegram?.WebApp;
    if (!isAdmin || !tg?.initData) return;
    setWalletLoading(true);
    try {
      const response = await fetch("/api/admin-wallet", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({initData:tg.initData,search,telegramId}) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error([result.error || "Wallet API request failed", result.diagnostic || `HTTP ${response.status}`].join(": "));
      setWalletOverview(result);
      if (telegramId) setSelectedWalletUser(result.users?.find(u=>String(u.telegram_id)===String(telegramId)) || selectedWalletUser);
    } catch(error) { notify(error.message || "Unable to load wallet overview."); }
    finally { setWalletLoading(false); }
  };

  const processAdminRequest = async (requestId, action) => {
    const tg = window.Telegram?.WebApp;

    if (!isAdmin || !tg?.initData || adminActionLoading) return;

    const confirmation =
      action === "approve"
        ? "Confirm that you have already sent the bank transfer. Mark this request as approved?"
        : "Reject this withdrawal? The user's points will be refunded automatically.";

    if (!window.confirm(confirmation)) return;

    setAdminActionLoading(true);

    try {
      const response = await fetch("/api/admin-withdrawal-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData: tg.initData,
          requestId,
          action
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to process this request.");
      }

      notify(result.message || "Withdrawal request updated.");
      await loadAdminRequests();
    } catch (error) {
      console.error("Admin withdrawal action error:", error);
      notify(error.message || "Withdrawal action failed.");
    } finally {
      setAdminActionLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const connectPocketly = async () => {
      const tg = window.Telegram?.WebApp;

      if (!tg) {
        setConnectionStatus("Open Pocketly in Telegram");
        return;
      }

      tg.ready();
      tg.expand();

      try {
        tg.setHeaderColor("#ffffff");
        tg.setBackgroundColor("#f4f7f5");
      } catch {
        console.log("Telegram display settings unavailable.");
      }

      const user = tg.initDataUnsafe?.user || null;
      if (active) setTelegramUser(user);

      if (!tg.initData) {
        setConnectionStatus("Telegram verification unavailable");
        return;
      }

      try {
        const response = await fetch("/api/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: tg.initData })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Verification failed");
        }

        if (active) {
          setPoints(Number(result.profile.points) || 0);
          updateReferralData(result);
          setConnectionStatus("Verified and connected");
        }
      } catch (error) {
        console.error("Pocketly connection error:", error);

        if (active) {
          setConnectionStatus("Verification failed");
          setMessage(
            "We couldn't verify your account. Please reopen Pocketly and try again."
          );
        }
      }
    };

    connectPocketly();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tab === "Admin" && isAdmin) { loadAdminRequests(); loadWalletOverview(""); }
    if (tab === "Activity") loadActivity();
    if (tab === "Tasks") {
      const providerCards = [
        { id: "community", title: "Pocketly Community Tasks", description: "Complete simple community activities and submit proof for review.", icon: "🎯", tag: "POCKETLY TASKS" },
        { id: "offerwall", title: "Offerwall.me", description: "Discover surveys, apps, offers and other verified earning opportunities.", icon: "🌐", tag: "PARTNER OFFERS" },
        { id: "clix", title: "ClixWall", description: "Explore another collection of partner offers and earn when conversions are verified.", icon: "⚡", tag: "OFFER PARTNER" }
      ];
      const selectedProvider = providerCards.find(item => item.id === taskProvider);

      return (
        <section className="section rewards-page tasks-hub">
          <div className="tasks-heading">
            <span className="watch-kicker">POCKETLY TASK CENTRE</span>
            <h2>{selectedProvider ? selectedProvider.title : "Choose how you want to earn."}</h2>
            <p>{selectedProvider ? selectedProvider.description : "Pick a task platform below. Each one opens in its own screen, designed to fit your phone."}</p>
          </div>

          <div className="tasks-balance-strip">
            <span>YOUR POINT BALANCE</span>
            <strong>{points.toLocaleString()} <em>PTS</em></strong>
          </div>

          {taskProvider ? (
            <button className="tasks-back-button" onClick={() => setTaskProvider("")}>← All task platforms</button>
          ) : (
            <div className="tasks-provider-list">
              {providerCards.map((provider, index) => (
                <button
                  type="button"
                  className={`tasks-provider-card tasks-provider-${provider.id}`}
                  key={provider.id}
                  onClick={() => setTaskProvider(provider.id)}
                >
                  <span className="tasks-provider-icon" aria-hidden="true">{provider.icon}</span>
                  <span className="tasks-provider-copy">
                    <small>{provider.tag}</small>
                    <strong>{provider.title}</strong>
                    <span>{provider.description}</span>
                  </span>
                  <span className="tasks-provider-arrow" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          )}

          {taskProvider === "offerwall" && (
            <div className="tasks-provider-screen">
              <div className="tasks-screen-heading">
                <div><span className="watch-kicker">SECURE PARTNER SESSION</span><h3>Offerwall.me</h3></div>
                <button onClick={loadOfferwallLink} disabled={offerwallLoading}>{offerwallLoading ? "Loading…" : "Refresh"}</button>
              </div>
              {offerwallUrl ? (
                <iframe
                  className="tasks-partner-frame"
                  title="Offerwall.me earning offers"
                  src={offerwallUrl}
                  width="100%"
                  allow="clipboard-write"
                  loading="lazy"
                />
              ) : (
                <div className="tasks-provider-placeholder">
                  <div className="tasks-placeholder-icon">🌐</div>
                  <strong>{offerwallLoading ? "Preparing your secure session…" : "Your offers are ready"}</strong>
                  <p>{offerwallError || "Open Offerwall.me to explore available earning opportunities."}</p>
                  <button className="action-button" onClick={loadOfferwallLink} disabled={offerwallLoading}>{offerwallLoading ? "Loading…" : "Open Offerwall.me"}</button>
                </div>
              )}
              <p className="tasks-screen-note">Rewards are credited after the offer provider verifies a completed activity.</p>
            </div>
          )}

          {taskProvider === "clix" && (
            <div className="tasks-provider-screen">
              <div className="tasks-screen-heading">
                <div><span className="watch-kicker">PARTNER OFFERS</span><h3>ClixWall</h3></div>
                <span className="tasks-live-label">Connected</span>
              </div>
              {telegramUser?.id ? (
                <iframe
                  className="tasks-partner-frame"
                  title="ClixWall offers"
                  src={"https://clixwall.com/wall?api=" + encodeURIComponent(CLIXWALL_PUBLIC_KEY) + "&user=" + encodeURIComponent(String(telegramUser.id)) + "&theme=light"}
                  width="100%"
                  allow="clipboard-write"
                  loading="lazy"
                />
              ) : (
                <div className="tasks-provider-placeholder"><strong>Verifying your Pocketly account…</strong><p>ClixWall will appear once Telegram verification is complete.</p></div>
              )}
              <p className="tasks-screen-note">Pocketly credits your balance after ClixWall verifies a conversion.</p>
            </div>
          )}

          {taskProvider === "community" && (
            <div className="tasks-community-screen">
              <div className="tasks-screen-heading">
                <div><span className="watch-kicker">MEMBER ACTIVITIES</span><h3>Community tasks</h3></div>
                <button onClick={loadTasks} disabled={taskLoading}>{taskLoading ? "Loading…" : "Refresh"}</button>
              </div>
              {taskLoading ? <div className="notice"><p>Loading available tasks…</p></div> : tasks.length === 0 ? <div className="notice"><p>No community tasks are available right now. Check back soon.</p></div> : tasks.map(task => (
                <div className="tasks-community-card" key={task.id}>
                  <div className="tasks-community-meta">
                    <span className="watch-kicker">{task.platform}</span>
                    <strong>+{Number(task.reward_points).toLocaleString()} PTS</strong>
                  </div>
                  <h3>{task.title}</h3>
                  <p>{task.description}</p>
                  {task.task_url && <a href={task.task_url} target="_blank" rel="noreferrer">Open task link ↗</a>}
                  {task.my_status ? (
                    <div className="notice tasks-submission-status"><p>Status: <strong>{task.my_status}</strong>{task.my_status === "approved" ? " · Points credited" : task.my_status === "pending" ? " · Waiting for review" : " · You have already submitted this task"}</p></div>
                  ) : (
                    <>
                      <label style={formLabel}>Proof (link or explanation)</label>
                      <textarea value={taskProofs[task.id] || ""} onChange={e => setTaskProofs(prev => ({...prev,[task.id]:e.target.value}))} placeholder="Add a link or explain what you completed" style={{...formInput,minHeight:85,resize:"vertical"}} />
                      <label style={formLabel}>Upload screenshot or photo (JPG, PNG, WEBP · max 2 MB)</label>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setTaskProofImages(prev => ({...prev,[task.id]:e.target.files?.[0]||null}))} style={{...formInput,minHeight:48}} />
                      {taskProofImages[task.id] && <small className="tasks-file-name">{taskProofImages[task.id].name}</small>}
                      <button className="action-button" disabled={taskActionLoading} onClick={() => submitTaskProof(task.id)}>Submit for review</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (tab === "Watch") {
      return (
        <section className="section watch-page">
          <div className="watch-intro">
            <span className="watch-kicker">POCKETLY REWARDS</span>
            <h2>Turn a moment into points.</h2>
            <p>Watch a sponsored advertisement. When the provider confirms a valued completion, your points are credited to your balance.</p>
            <div className="watch-stats">
              <div><small>Reward per verified ad</small><strong>+10 <em>PTS</em></strong></div>
              <div><small>Daily earning limit</small><strong>20 <em>ADS</em></strong></div>
            </div>
          </div>

          <div className="watch-action-card">
            <div className="watch-orbit watch-orbit-one"></div>
            <div className="watch-orbit watch-orbit-two"></div>
            <button className={`watch-play-button ${adLoading ? "is-loading" : ""}`}
              onClick={watchAdvertisements} disabled={adLoading || connectionStatus !== "Verified and connected"}>
              <span className="watch-play-icon"><PocketIcon name="play" size={31} strokeWidth={2.2} /></span>
              <strong>{adLoading ? "Preparing ad…" : "Watch an ad"}</strong>
              <small>{adLoading ? "Please keep this screen open" : "Earn 10 points after verification"}</small>
            </button>
            <p className="watch-disclaimer"><PocketIcon name="shield" size={15}/> Only provider-confirmed valued ad completions earn points.</p>
          </div>

          <div className="watch-how">
            <h3>How earning works</h3>
            <div className="watch-step"><span>01</span><div><strong>Start an advertisement</strong><small>Tap the gold button to load an available sponsored ad.</small></div></div>
            <div className="watch-step"><span>02</span><div><strong>Complete the ad</strong><small>Follow the ad provider's instructions until it finishes.</small></div></div>
            <div className="watch-step"><span>03</span><div><strong>Get verified</strong><small>Pocketly checks the provider's reward event before adding points.</small></div></div>
          </div>

          <div className="watch-balance-row">
            <div><small>Your current balance</small><strong>{points.toLocaleString()} PTS</strong></div>
            <button onClick={refreshBalance}>Refresh balance</button>
          </div>
        </section>
      );
    }

    if (tab === "Activity") {
      const visibleActivity = activityFilter === "all"
        ? activityItems
        : activityItems.filter(item => item.type === activityFilter);
      return (
        <section className="section activity-page">
          <div className="withdraw-heading">
            <span className="watch-kicker">YOUR POCKETLY RECORD</span>
            <h2>Activity & history</h2>
            <p>A complete record of wallet credits, withdrawals, refunds and referral activity.</p>
          </div>
          <div className="activity-filter-row">
            {[
              { value: "all", label: "All" },
              { value: "ads", label: "Ads" },
              { value: "tasks", label: "Tasks" },
              { value: "referrals", label: "Referrals" },
              { value: "withdrawals", label: "Withdrawals" }
            ].map(filter => (
              <button key={filter.value} onClick={() => setActivityFilter(filter.value)}
                className={activityFilter === filter.value ? "activity-filter active" : "activity-filter"}>
                {filter.label}
              </button>
            ))}
          </div>
          {activityLoading ? (
            <div className="notice"><p>Loading your activity…</p></div>
          ) : visibleActivity.length === 0 ? (
            <div className="notice"><p>No activity in this category yet. Completed and verified records will appear here.</p></div>
          ) : (
            <div className="activity-history-list">
              {visibleActivity.map(item => (
                <div className="activity history-item" key={item.id}>
                  <div className="activity-icon"><PocketIcon name={item.type === "ads" ? "play" : item.type === "tasks" ? "gift" : item.type === "referrals" ? "users" : "wallet"} size={20}/></div>
                  <div className="activity-info">
                    <strong>{item.title}</strong>
                    <small>{new Date(item.created_at).toLocaleString()}</small>
                    <small className="history-status">{item.statusLabel}</small>
                  </div>
                  <b className={item.points > 0 ? "history-positive" : "history-neutral"}>
                    {item.points > 0 ? "+" : ""}{item.points ? item.points.toLocaleString() + " PTS" : item.amountLabel || "—"}
                  </b>
                </div>
              ))}
            </div>
          )}
          <button className="action-button" onClick={loadActivity} disabled={activityLoading} style={{marginTop:16}}>
            {activityLoading ? "Refreshing…" : "Refresh activity"}
          </button>
        </section>
      );
    }

    if (tab === "Withdraw") {
      const progress = Math.min((points / 2000) * 100, 100);
      return (
        <section className="section withdraw-page">
          <div className="withdraw-heading">
            <span className="watch-kicker">POCKETLY CASHOUT</span>
            <h2>Withdraw with confidence.</h2>
            <p>Request a bank transfer using your verified Pocketly points.</p>
          </div>

          <div className="withdraw-balance-card">
            <small>AVAILABLE BALANCE</small>
            <strong>{points.toLocaleString()} <em>PTS</em></strong>
            <div className="withdraw-minimum">
              <div><span>Minimum cashout</span><b>2,000 PTS</b></div>
              <div className="rewards-progress-track"><span style={{width: `${progress}%`}} /></div>
              <small>{Math.max(0, 2000-points).toLocaleString()} points remaining to reach the minimum</small>
            </div>
          </div>

          <div className="withdraw-info-strip">
            <PocketIcon name="shield" size={19}/>
            <p>Requests are reviewed manually. Processing usually takes 24–72 hours.</p>
          </div>

          {withdrawalResult && (
            <div className="withdraw-success">
              <div className="withdraw-success-icon">✓</div>
              <div><strong>Request submitted</strong><small>{withdrawalResult.points.toLocaleString()} points · Request #{withdrawalResult.requestId}</small><span>Pending review</span></div>
            </div>
          )}

          <form className="withdraw-form" onSubmit={submitWithdrawal}>
            <div className="withdraw-form-heading"><h3>Withdrawal details</h3><small>Bank transfer</small></div>

            <label>Points to withdraw</label>
            <input type="number" min="2000" max={points} step="1" value={withdrawPoints}
              onChange={(e) => setWithdrawPoints(e.target.value)} placeholder="Enter points" required />
            <div className="withdraw-quick-amounts">
              <button type="button" onClick={() => setWithdrawPoints("2000")}>2,000</button>
              <button type="button" onClick={() => setWithdrawPoints(String(points))} disabled={points < 2000}>Max balance</button>
            </div>

            <label>Payout method</label>
            <div className="withdraw-method"><span className="withdraw-method-icon"><PocketIcon name="wallet" size={19}/></span><span><strong>Bank transfer</strong><small>Nigerian bank account</small></span><b>Selected</b></div>

            <label>Bank name</label>
            <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. Access Bank" maxLength="100" autoComplete="off" required />

            <label>Account name</label>
            <input type="text" value={accountName} onChange={(e) => setAccountName(e.target.value)}
              placeholder="Name on your bank account" maxLength="150" autoComplete="name" required />

            <label>Account number</label>
            <input type="text" inputMode="numeric" value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0,10))}
              placeholder="10-digit account number" maxLength="10" autoComplete="off" required />

            <button type="submit" className="action-button withdraw-submit" disabled={withdrawLoading || points < 2000}>
              {withdrawLoading ? "Submitting request..." : points < 2000 ? "Minimum 2,000 points required" : "Submit withdrawal request"}
            </button>
            <small className="withdraw-secure-note"><PocketIcon name="shield" size={14}/> Check your bank details carefully before submitting.</small>
          </form>

          <div className="withdraw-history">
            <div className="withdraw-history-heading"><div><h3>Withdrawal history</h3><small>Track your previous requests</small></div>
              <button onClick={loadMyWithdrawals} disabled={myWithdrawalsLoading}>{myWithdrawalsLoading ? "Loading…" : "Refresh"}</button>
            </div>
            {myWithdrawalsLoading && <div className="rewards-empty">Loading your requests…</div>}
            {!myWithdrawalsLoading && myWithdrawals.length === 0 && <div className="rewards-empty">You haven't made any withdrawal requests yet.</div>}
            {myWithdrawals.map((request) => (
              <div className="withdraw-history-item" key={request.id}>
                <div className="withdraw-history-top"><strong>Request #{request.id}</strong><span className={`withdraw-status status-${request.status}`}>{request.status}</span></div>
                <strong className="withdraw-history-amount">{Number(request.points).toLocaleString()} <small>PTS</small></strong>
                <small className="withdraw-history-date">{request.created_at ? new Date(request.created_at).toLocaleString() : "Date unavailable"}</small>
                {request.status === "rejected" && <p>Your request was rejected and your points have been refunded.</p>}
                {request.status === "pending" && <p>Awaiting review. Processing usually takes 24–72 hours.</p>}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (tab === "Invite") {
      return (
        <section className="section">
          <h3>Invite and earn</h3>
          <p>Share Pocketly with friends and earn referral rewards.</p>

          <div className="balance">
            <p>YOUR PERSONAL REFERRAL LINK</p>
            <div style={{
              background: "#f4f7f5",
              borderRadius: "12px",
              padding: "13px",
              marginTop: "12px",
              wordBreak: "break-all",
              fontSize: "13px",
              color: "#087b50",
              fontWeight: 700
            }}>
              {getInviteLink() || "Loading your referral link..."}
            </div>

            <button
              className="action-button"
              onClick={copyInviteLink}
              style={{ marginTop: "14px" }}
            >
              Copy referral link
            </button>

            <button
              className="action-button"
              onClick={inviteFriends}
              style={{ marginTop: "10px", background: "#192c22" }}
            >
              Invite friends
            </button>

            <small style={{ display: "block", marginTop: "15px" }}>
              Your friend must complete 20 successfully rewarded ads
              before you receive 50 referral points.
            </small>
          </div>

          <h3 style={{ marginTop: "25px" }}>Referral overview</h3>

          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
            marginTop: "14px"
          }}>
            <div className="balance">
              <p>TOTAL REFERRALS</p>
              <h1>{referralCount}</h1>
            </div>
            <div className="balance">
              <p>QUALIFIED</p>
              <h1>{qualifiedReferrals}</h1>
            </div>
          </div>

          <div className="balance" style={{ marginTop: "12px" }}>
            <p>TOTAL REFERRAL POINTS EARNED</p>
            <h1>{(qualifiedReferrals * 50).toLocaleString()} <span>PTS</span></h1>
          </div>

          <h3 style={{ marginTop: "25px" }}>People you've invited</h3>

          {referrals.length === 0 ? (
            <div className="notice" style={{ marginTop: "14px" }}>
              <p>
                You haven't referred anyone yet. Share your personal
                link to start growing your network!
              </p>
            </div>
          ) : (
            <div style={{ marginTop: "14px" }}>
              {referrals.map((person) => (
                <div
                  className="activity"
                  key={person.telegram_id}
                  style={{ marginBottom: "10px" }}
                >
                  <div className="activity-icon"><PocketIcon name="user" size={21} /></div>
                  <div className="activity-info">
                    <strong>{person.name}</strong>
                    <small>
                      {person.ads_completed} of 20 rewarded ads completed
                    </small>
                    <div style={{
                      height: "6px",
                      background: "#e7eee9",
                      borderRadius: "10px",
                      overflow: "hidden",
                      marginTop: "8px"
                    }}>
                      <div style={{
                        height: "100%",
                        width: `${Math.min(person.ads_completed / 20 * 100, 100)}%`,
                        background: "#087b50",
                        borderRadius: "10px"
                      }} />
                    </div>
                    <small style={{
                      display: "block",
                      marginTop: "7px",
                      color: person.qualified ? "#087b50" : "#87958c",
                      fontWeight: 700
                    }}>
                      {person.qualified
                        ? "Qualified · 50 points earned"
                        : "In progress"}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            className="action-button"
            onClick={async () => {
              await refreshBalance();
              notify("Your referral information has been refreshed.");
            }}
            style={{ marginTop: "18px" }}
          >
            Refresh referral list
          </button>
        </section>
      );
    }

    if (tab === "Profile") {
      return (
        <section className="section">
          <h3>My profile</h3>

          <div style={{
            background: "#ffffff",
            border: "1px solid #e9efeb",
            borderRadius: "22px",
            padding: "25px 18px",
            textAlign: "center",
            marginBottom: "22px",
            boxShadow: "0 4px 14px rgba(24,54,37,.035)"
          }}>
            <div style={{
              width: "88px",
              height: "88px",
              margin: "0 auto 15px",
              borderRadius: "50%",
              overflow: "hidden",
              display: "grid",
              placeItems: "center",
              background: "#e8f5ed",
              border: "4px solid #dff3e7",
              fontSize: "35px"
            }}>
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="Telegram profile"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : "👤"}
            </div>

            <h2 style={{
              fontFamily: "Manrope, sans-serif",
              fontSize: "21px",
              fontWeight: 800,
              color: "#192c22"
            }}>
              {profileName}
            </h2>

            <p style={{
              marginTop: "6px",
              color: "#087b50",
              fontSize: "13px",
              fontWeight: 600
            }}>
              {username ? `@${username}` : "Telegram username unavailable"}
            </p>

            <div style={{
              display: "inline-block",
              marginTop: "16px",
              padding: "7px 13px",
              background: "#e8f6ed",
              color: "#087b50",
              borderRadius: "20px",
              fontSize: "11px",
              fontWeight: 700
            }}>
              Pocketly member
            </div>
          </div>

          <h3 style={{ fontSize: "16px", marginBottom: "14px" }}>
            Account information
          </h3>

          <ProfileRow icon="user" label="Full name" value={fullName} />
          <ProfileRow icon="mail" label="Username" value={username ? `@${username}` : null} />
          <ProfileRow icon="id" label="Telegram ID" value={telegramId ? String(telegramId) : null} />
          <ProfileRow icon="globe" label="Language" value={language ? language.toUpperCase() : null} />
          <ProfileRow icon="shield" label="Verification" value={connectionStatus} />

          <div className="notice" style={{ marginTop: "20px" }}>
            <p>
              Your Telegram account is verified through Pocketly's
              secure backend before account rewards are processed.
            </p>
          </div>
        </section>
      );
    }

    return (
      <>
        <section className="welcome">
          <p>
            {telegramUser?.first_name
              ? `WELCOME, ${telegramUser.first_name.toUpperCase()}`
              : "WELCOME TO POCKETLY"}
          </p>
          <h1>Your rewards.<br />Your possibilities.</h1>
          <p>
            Discover activities, explore opportunities and enjoy your Pocketly experience.
          </p>
        </section>

        <BalanceCard title="YOUR POINT BALANCE" />
        <section className="section">
          <h3>Explore activities</h3>

          <button
            className="activity"
            onClick={() => setTab("Watch")}
            disabled={adLoading}
          >
            <div className="activity-icon"><PocketIcon name="play" size={21} /></div>
            <div className="activity-info">
              <strong>
                {adLoading ? "Loading advertisement..." : "Watch advertisements"}
              </strong>
              <small>View available rewarded advertisements.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Tasks")}>
            <div className="activity-icon"><PocketIcon name="gift" size={21} /></div>
            <div className="activity-info">
              <strong>My rewards</strong>
              <small>Explore your rewards and points.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Invite")}>
            <div className="activity-icon"><PocketIcon name="users" size={21} /></div>
            <div className="activity-info">
              <strong>Invite friends</strong>
              <small>Share your personal Pocketly referral link.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Withdraw")}>
            <div className="activity-icon"><PocketIcon name="wallet" size={21} /></div>
            <div className="activity-info">
              <strong>Withdraw points</strong>
              <small>Request a bank transfer.</small>
            </div>
            <span>→</span>
          </button>
        </section>
      </>
    );
  };

  const navigation = isAdmin
    ? [ { name: "Admin", icon: "settings" } ]
    : [
        { name: "Home", icon: "home" },
        { name: "Watch", icon: "play" },
        { name: "Tasks", icon: "gift" },
        { name: "Activity", icon: "mail" },
        { name: "Withdraw", icon: "wallet" },
        { name: "Invite", icon: "users" },
        { name: "Profile", icon: "user" }
      ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">P</div>
        <div>
          <h2>Pocketly</h2>
          <small>Your rewards, your way.</small>
        </div>

        {!isAdmin && <button
          className="avatar"
          onClick={() => setTab("Profile")}
          aria-label="Open profile"
          style={{
            border: "none",
            padding: 0,
            overflow: "hidden",
            cursor: "pointer"
          }}
        >
          {profilePhoto ? (
            <img
              src={profilePhoto}
              alt="Profile"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: "50%"
              }}
            />
          ) : "👤"}
        </button>}
      </header>

      <main>
        {renderContent()}

        {message && (
          <div className="notice">
            <p>{message}</p>
            <button onClick={() => setMessage("")}>Dismiss</button>
          </div>
        )}
      </main>

      <footer>
        {navigation.map((item) => (
          <button
            key={item.name}
            onClick={() => {
              setTab(item.name);
              setMessage("");
            }}
            style={{
              color: tab === item.name ? "#087b50" : "#87958c",
              fontWeight: tab === item.name ? "bold" : "normal",
              cursor: "pointer",
              border: "none",
              background: "transparent"
            }}
          >
            <span className="nav-icon"><PocketIcon name={item.icon} size={20} /></span>
            <small>{item.name}</small>
          </button>
        ))}
      </footer>
    </div>
  );
}

export default App;
