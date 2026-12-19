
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
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    sparkles: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14ZM5 3l.7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3Z"/></>,
    chart: <><path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-7"/><path d="M16 6h3v3"/></>,
    ticket: <><path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z"/><path d="M13 8v2m0 4v2"/></>,
    trophy: <><path d="M8 21h8m-4-4v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="m16 8 5-5"/></>,
    flame: <><path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-2 4-2 4 0-4-2-7-5-9 1 5-3 7-3 12 0 4 3 7 7 7Z"/><path d="M12 22c-2 0-3-2-3-4 0-1 1-3 2-4 0 2 2 2 2 4s0 3-1 4Z"/></>,
    medal: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8M10 9l1.3 1.3L14 7.5"/></>,
    coins: <><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3 1.2 0 2.3-.2 3.2-.5M3 12v5c0 1.7 2.7 3 6 3 1.2 0 2.3-.2 3.2-.5"/><ellipse cx="16" cy="15" rx="5" ry="2.5"/><path d="M11 15v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/><path d="m8 15 2 2 5-4"/></>,
    "at-sign": <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M16 12v2a2 2 0 0 0 4 0v-2"/></>,
    "id-card": <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.2"/><path d="M5.5 16c.8-2 6.2-2 7 0m3-6h3m-3 4h3"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    "arrow-up-right": <><path d="M7 17 17 7M7 7h10v10"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name] || paths.home}</svg>;
};

function App() {
  const [tab, setTab] = useState("Admin");
  const [message, setMessage] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [telegramUser, setTelegramUser] = useState(null);
  const [points, setPoints] = useState(0);
  const [creatorBadge, setCreatorBadge] = useState(null);
  const [adsUsedToday, setAdsUsedToday] = useState(0);
  const [earningSettings, setEarningSettings] = useState({ ad_reward_points: 10, daily_ad_limit: 20 });
  const adRewardPoints = Math.max(0, Number(earningSettings.ad_reward_points) || 0);
  const dailyAdLimit = Math.max(0, Number(earningSettings.daily_ad_limit) || 0);
  const adsRemaining = Math.max(dailyAdLimit - adsUsedToday, 0);
  const adProgressPercent = dailyAdLimit > 0 ? Math.round(Math.min(adsUsedToday / dailyAdLimit, 1) * 100) : 0;
  const [checkin, setCheckin] = useState({ streak: 0, claimedToday: false, claimedDays: [], loading: false });
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [channelMembership, setChannelMembership] = useState("checking");
  const [channelChecking, setChannelChecking] = useState(false);
  const [channelError, setChannelError] = useState("");
  const [referrals, setReferrals] = useState([]);
  const [referralCount, setReferralCount] = useState(0);
  const [qualifiedReferrals, setQualifiedReferrals] = useState(0);
  const [achievementStats, setAchievementStats] = useState(null);
  const [achievementsLoading, setAchievementsLoading] = useState(false);

  const [withdrawPoints, setWithdrawPoints] = useState("2000");
  const [payoutMethod, setPayoutMethod] = useState("Bank Transfer");
  const [cryptoAddress, setCryptoAddress] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [savedBankDetailsLoaded, setSavedBankDetailsLoaded] = useState(false);
  const nigerianBanks = [
    "Access Bank","Citibank Nigeria","Ecobank Nigeria","Fidelity Bank","First Bank of Nigeria",
    "First City Monument Bank (FCMB)","Globus Bank","Guaranty Trust Bank (GTBank)","Jaiz Bank",
    "Keystone Bank","Kuda Microfinance Bank","Lotus Bank","Moniepoint Microfinance Bank",
    "Nova Commercial Bank","OPay (Paycom)","Optimus Bank","Parallex Bank","Polaris Bank",
    "PremiumTrust Bank","Providus Bank","Stanbic IBTC Bank","Standard Chartered Bank",
    "Sterling Bank","SunTrust Bank","TAJBank","Titan Trust Bank","Union Bank of Nigeria",
    "United Bank for Africa (UBA)","Unity Bank","Wema Bank","Zenith Bank"
  ];
  const [withdrawalResult, setWithdrawalResult] = useState(null);

  const [adminRequests, setAdminRequests] = useState([]);
  const [walletOverview, setWalletOverview] = useState(null);
  const [walletSearch, setWalletSearch] = useState("");
  const [selectedWalletUser, setSelectedWalletUser] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [adminFilter, setAdminFilter] = useState("all");
  const [adminSection, setAdminSection] = useState("overview");
  const [creatorBadgeNote, setCreatorBadgeNote] = useState("");
  const [creatorBadgeHolders, setCreatorBadgeHolders] = useState([]);
  const [creatorBadgeLoading, setCreatorBadgeLoading] = useState(false);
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
  const [adLoading, setAdLoading] = useState(false);
  const [offerwallUrl, setOfferwallUrl] = useState("");
  const [offerwallLoading, setOfferwallLoading] = useState(false);
  const [offerwallError, setOfferwallError] = useState("");
  const [taskProvider, setTaskProvider] = useState("");
  const [offerwallApiTasks, setOfferwallApiTasks] = useState([]);
  const [offerwallApiLoading, setOfferwallApiLoading] = useState(false);
  const [offerwallApiError, setOfferwallApiError] = useState("");
  const [offerwallApiProofs, setOfferwallApiProofs] = useState({});
  const [offerwallApiSubmitting, setOfferwallApiSubmitting] = useState({});
  const [offerwallApiNotice, setOfferwallApiNotice] = useState({});
 
  const [superAdminData, setSuperAdminData] = useState(null);
  const [superAdminLoading, setSuperAdminLoading] = useState(false);
  const [superMember, setSuperMember] = useState(null);
  const [superMemberId, setSuperMemberId] = useState("");
  const [walletAdjustPoints, setWalletAdjustPoints] = useState("");
  const [walletAdjustReason, setWalletAdjustReason] = useState("");
  const [suspensionReason, setSuspensionReason] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastRunning, setBroadcastRunning] = useState(false);
  const [broadcastProgress, setBroadcastProgress] = useState(null);
  const [adminLogs, setAdminLogs] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsExpanded, setAnnouncementsExpanded] = useState(false);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [lastSeenAnnouncementAt, setLastSeenAnnouncementAt] = useState(() => {
    try { return Number(localStorage.getItem("pocketly_last_seen_announcement_at")) || 0; }
    catch { return 0; }
  });
  const hasUnreadAnnouncements = announcements.some(item => new Date(item.created_at || 0).getTime() > lastSeenAnnouncementAt);






  useEffect(() => {
    if (!telegramUser?.id || payoutMethod !== "Bank Transfer") return;
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) return;
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/withdraw", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData, action: "bank-details", operation: "load" })
        });
        const result = await response.json();
        if (!response.ok || !result.success || !active || !result.details) return;
        setBankName(result.details.bank_name || "");
        setAccountName(result.details.account_name || "");
        setAccountNumber(result.details.account_number || "");
        setSavedBankDetailsLoaded(true);
      } catch (error) {
        console.warn("Saved bank details could not be loaded.", error);
      }
    })();
    return () => { active = false; };
  }, [telegramUser?.id, payoutMethod]);

  const isAdmin = String(telegramUser?.id) === "8746260958";

  useEffect(() => { if (tab === "Check-in") loadCheckin(); if (tab === "Profile") loadAchievements(); if (tab === "Admin" && isAdmin) { loadSuperAdminOverview(); loadAdminRequests(); loadAdminTasks(); loadTaskSubmissions(); } }, [tab, isAdmin]);




  useEffect(() => {
    if (!copySuccess) return;
    const timer = window.setTimeout(() => setCopySuccess(false), 2600);
    return () => window.clearTimeout(timer);
  }, [copySuccess]);

  useEffect(() => {
    if (telegramUser?.id != null) setTab(String(telegramUser.id) === "8746260958" ? "Admin" : "Home");
  }, [telegramUser?.id]);

  const loadAnnouncements = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) { notify("Open Pocketly inside Telegram to view announcements."); return; }
    setAnnouncementsLoading(true);
    try {
      const response = await fetch("/api/me", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ initData:tg.initData, action:"announcements" }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.error || "Could not load notifications.");
      setAnnouncements(Array.isArray(result.announcements) ? result.announcements : []);
    } catch (error) { console.error("Pocketly notifications:", error); notify(error.message || "Could not load notifications."); }
    finally { setAnnouncementsLoading(false); }
  };
  const openNotifications = async () => {
    setNotificationsOpen(true);
    await loadAnnouncements();
    const newest = announcements.reduce((max, item) => Math.max(max, new Date(item.created_at || 0).getTime() || 0), 0);
    const seenAt = Math.max(Date.now(), newest);
    setLastSeenAnnouncementAt(seenAt);
    try { localStorage.setItem("pocketly_last_seen_announcement_at", String(seenAt)); } catch {}
  };

  const updateReferralData = (result) => {
    setReferrals(result.referrals || []);
    setReferralCount(Number(result.referralCount) || 0);
    setQualifiedReferrals(Number(result.qualifiedReferrals) || 0);
  };

  const notify = (text) => setMessage(text);


  const superAdminRequest = async (action, extra = {}) => {
    const tg = window.Telegram?.WebApp;
    if (!isAdmin || !tg?.initData) throw new Error("Admin verification is required.");
    const response = await fetch("/api/admin-wallet", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg.initData, action, ...extra })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.error || "Super Admin request failed.");
    return result;
  };
  const loadSuperAdminOverview = async () => {
    setSuperAdminLoading(true);
    try { setSuperAdminData(await superAdminRequest("overview")); }
    catch (error) { notify(error.message); }
    finally { setSuperAdminLoading(false); }
  };
  const loadCreatorBadges = async () => { setCreatorBadgeLoading(true); try { const result=await superAdminRequest("creator-badges"); setCreatorBadgeHolders(result.badges||[]); } catch(error){notify(error.message);} finally{setCreatorBadgeLoading(false);} };
  const loadSuperMember = async (id = superMemberId) => {
    if (!id.trim()) { notify("Enter a Telegram ID first."); return; }
    setSuperAdminLoading(true);
    try { setSuperMember(await superAdminRequest("member", { telegramId: id.trim() })); }
    catch (error) { setSuperMember(null); notify(error.message); }
    finally { setSuperAdminLoading(false); }
  };
  const runSuperAdminAction = async (action, extra, confirmation) => {
    if (!window.confirm(confirmation)) return;
    setSuperAdminLoading(true);
    try {
      const result = await superAdminRequest(action, extra);
      notify(result.message || "Admin action completed and recorded.");
      await loadSuperAdminOverview();
      if (extra.telegramId) await loadSuperMember(extra.telegramId);
      return result;
    } catch (error) { notify(error.message); }
    finally { setSuperAdminLoading(false); }
  };
  const saveAdminSetting = async (key, value) => {
    await runSuperAdminAction("settings", { key, value }, "Save this platform setting? The change will be recorded in the admin audit log.");
  };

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

  const watchAdvertisements = async () => {
    if (adLoading) return;

    if (adsUsedToday >= dailyAdLimit) {
      notify(`You have reached today’s limit of ${dailyAdLimit} ads. Come back tomorrow.`);
      return;
    }

    if (connectionStatus !== "Verified and connected") {
      notify("Please wait until your Telegram account is verified.");
      return;
    }

    const showAd = window.show_12353520;

    if (typeof showAd !== "function") {
      notify("The advertisement service is unavailable. Please try again.");
      return;
    }

    if (!telegramUser?.id) {
      notify("Telegram user information is unavailable.");
      return;
    }

    setAdLoading(true);
    setMessage("Preparing your advertisement...");

    try {
      const startingPoints = points;
      const ymid = `${telegramUser.id}_${crypto.randomUUID()}`;

      const result = await showAd({
        ymid,
        requestVar: "home_watch_ad"
      });

      if (result?.reward_event_type !== "valued") {
        notify("No paid reward was confirmed. No points were added.");
        return;
      }

      notify("Ad completed. Waiting for your reward confirmation...");

      let rewardReceived = false;

      for (let attempt = 0; attempt < 12; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1500));
        const latestPoints = await refreshBalance();

        if (
          latestPoints !== null &&
          latestPoints >= startingPoints + adRewardPoints
        ) {
          rewardReceived = true;
          break;
        }
      }

      notify(
        rewardReceived
          ? `Success! Your ${adRewardPoints}-point reward has been added.`
          : "Your ad was completed. Your reward is still being processed. Please check your balance again shortly."
      );
    } catch (error) {
      console.error("Pocketly ad error:", error);
      notify("Advertisement unavailable. Please try again later.");
    } finally {
      setAdLoading(false);
    }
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
        body: JSON.stringify({ initData: tg.initData, referralCode: new URLSearchParams(window.location.search).get("ref") })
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

  const loadOfferwallApiTasks = async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) { setOfferwallApiError("Open Pocketly inside Telegram to view partner tasks."); return; }
    setOfferwallApiLoading(true); setOfferwallApiError("");
    try {
      const response = await fetch("/api/withdraw", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({initData,action:"offerwallapi-task-feed"}) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unable to load OfferwallAPI tasks.");
      setOfferwallApiTasks(result.tasks || []);
    } catch(error) { setOfferwallApiError(error.message || "Unable to load tasks."); }
    finally { setOfferwallApiLoading(false); }
  };

  const submitOfferwallApiProof = async (task) => {
    const proof = String(offerwallApiProofs[task.id] || "").trim();
    if (!proof) { setOfferwallApiNotice(v=>({...v,[task.id]:"Please enter your proof first."})); return; }
    setOfferwallApiSubmitting(v=>({...v,[task.id]:true})); setOfferwallApiNotice(v=>({...v,[task.id]:""}));
    try {
      const response = await fetch("/api/withdraw", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({initData:window.Telegram?.WebApp?.initData,action:"offerwallapi-task-submit",taskId:task.id,proof,ticket:task.ticket}) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not submit proof.");
      setOfferwallApiNotice(v=>({...v,[task.id]:"Submitted for review. Rewards are added only after approval."}));
      setOfferwallApiTasks(items=>items.map(item=>item.id===task.id?{...item,status:"pending"}:item));
    } catch(error) { setOfferwallApiNotice(v=>({...v,[task.id]:error.message || "Submission failed."})); }
    finally { setOfferwallApiSubmitting(v=>({...v,[task.id]:false})); }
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

  const resetTaskForm = () => {
    setEditingTaskId(null);
    setTaskTitle("");
    setTaskDescription("");
    setTaskUrl("");
    setTaskPlatform("Instagram");
    setTaskReward("50");
    setTaskLimit("0");
  };

  const beginTaskEdit = (task) => {
    setEditingTaskId(task.id);
    setTaskTitle(task.title || "");
    setTaskPlatform(task.platform || "Instagram");
    setTaskDescription(task.description || "");
    setTaskUrl(task.task_url || "");
    setTaskReward(String(task.reward_points ?? 50));
    setTaskLimit(String(task.task_limit ?? 0));
    setAdminSection("tasks");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const createTask = async (event) => {
    event.preventDefault();
    if (taskActionLoading) return;
    setTaskActionLoading(true);
    const isEditing = editingTaskId !== null;
    try {
      await taskRequest(isEditing ? "update" : "create", {
        ...(isEditing ? { taskId: editingTaskId, isActive: adminTasks.find(t => String(t.id) === String(editingTaskId))?.is_active !== false } : {}),
        title: taskTitle,
        platform: taskPlatform,
        description: taskDescription,
        taskUrl: taskUrl.trim(),
        rewardPoints: taskReward,
        taskLimit: taskLimit
      });
      resetTaskForm();
      notify(isEditing ? "Task updated successfully." : "Task published successfully.");
      await loadAdminTasks();
      await loadTaskSubmissions();
    } catch (error) {
      console.error("Pocketly task save error:", error);
      notify(error.message || (isEditing ? "Unable to update task." : "Unable to publish task."));
    } finally {
      setTaskActionLoading(false);
    }
  };

  const loadAdminTasks = async () => { try { const result=await taskRequest("admin-tasks"); setAdminTasks(result.tasks||[]); } catch(error) { notify(error.message||"Unable to load tasks."); } };

  const setTaskLiveState = async (task, isActive) => {
    if (taskActionLoading) return;
    setTaskActionLoading(true);
    try {
      await taskRequest("update", {
        taskId: task.id, title: task.title, platform: task.platform,
        description: task.description, taskUrl: task.task_url || "",
        rewardPoints: task.reward_points, taskLimit: task.task_limit,
        isActive
      });
      notify(isActive ? "Task is live and visible to members." : "Task paused. It is hidden from members.");
      await loadAdminTasks();
    } catch (error) {
      notify(error.message || "Unable to change task status.");
    } finally {
      setTaskActionLoading(false);
    }
  };
  const permanentlyDeleteTask = async (task) => {
    if (task.is_active) {
      notify("Pause this task before permanently deleting it.");
      return;
    }
    if (taskActionLoading) return;
    if (!window.confirm("PERMANENTLY DELETE this paused task and its approved/rejected submission records? Pending submissions must be resolved first. Approved wallet rewards and wallet history will NOT be reversed. This cannot be undone.")) return;
    setTaskActionLoading(true);
    try {
      const result = await taskRequest("permanent-delete", { taskId: task.id });
      notify(`Task permanently deleted. ${Number(result.removedSubmissions) || 0} reviewed submission record(s) cleared. Member rewards and wallet history were kept.`);
      await loadAdminTasks();
      await loadTaskSubmissions();
    } catch (error) {
      notify(error.message || "Unable to permanently delete task.");
    } finally {
      setTaskActionLoading(false);
    }
  };

  const clearReviewedSubmissions = async (status) => {
    if (taskActionLoading || !["approved", "rejected"].includes(status)) return;
    const label = status === "approved" ? "APPROVED" : "REJECTED";
    if (!window.confirm(`Permanently clear ALL ${label.toLowerCase()} task submissions? This deletes their submission/proof records only. Approved points and wallet transaction history will remain unchanged. This cannot be undone.`)) return;
    setTaskActionLoading(true);
    try {
      const result = await taskRequest("clear-reviewed", { status });
      notify(`Cleared ${Number(result.deletedCount) || 0} ${label.toLowerCase()} submission record(s). Wallet rewards and history were kept.`);
      await loadTaskSubmissions();
    } catch (error) {
      notify(error.message || `Unable to clear ${label.toLowerCase()} submissions.`);
    } finally {
      setTaskActionLoading(false);
    }
  };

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

  const claimCheckin = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData || checkin.loading || checkin.claimedToday) return;
    setCheckin(v => ({ ...v, loading: true }));
    try {
      const response = await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ initData: tg.initData, action: "claim_checkin" }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Check-in failed.");
      setCheckin(v => ({ ...v, streak: result.streak, claimedToday: true, claimedDays: Array.from({ length: Math.min(Number(result.streak) || 0, 7) }, (_, i) => i + 1), loading: false }));
      if (result.claimed) { notify("Success! " + result.points + " PTS added to your wallet."); await refreshBalance(); }
      else notify("You have already claimed today’s check-in reward.");
    } catch (error) { notify(error.message || "Unable to claim your reward."); setCheckin(v => ({ ...v, loading: false })); }
  };

  const loadCheckin = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return;
    try {
      const response = await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ initData: tg.initData, action: "checkin_status" }) });
      if (response.ok) { const data = await response.json(); setCheckin(v => ({ ...v, ...data })); }
    } catch (error) { console.error("Pocketly check-in status:", error); }
  };
  const loadAchievements = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return;
    setAchievementsLoading(true);
    try {
      const response = await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ initData: tg.initData, action: "achievements" }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Unable to load achievements");
      setAchievementStats(result.stats);
    } catch (error) {
      console.error("Pocketly achievements:", error);
    } finally {
      setAchievementsLoading(false);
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
      setAdsUsedToday(Number(result.adsUsedToday) || 0);
      if (result.earningSettings) setEarningSettings({ ad_reward_points:Number(result.earningSettings.ad_reward_points ?? 10), daily_ad_limit:Number(result.earningSettings.daily_ad_limit ?? 20) });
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
        ? "Approve this withdrawal request? This does not confirm that the transfer has been sent."
        : action === "mark-paid"
          ? "Confirm that the transfer has been completed successfully. Mark this withdrawal as paid?"
          : "Reject this withdrawal? The user's points will be refunded automatically.";

    let rejectionReason = "";
    if (action === "reject") {
      rejectionReason = window.prompt("Enter the reason for rejecting this withdrawal (at least 5 characters):") || "";
      if (rejectionReason.trim().length < 5) { notify("A clear rejection reason is required."); return; }
    }
    if (!window.confirm(confirmation)) return;

    setAdminActionLoading(true);

    try {
      const response = await fetch("/api/admin-withdrawal-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData: tg.initData,
          requestId,
          action,
          reason: rejectionReason.trim()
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
        tg.setBackgroundColor("#fbfaf7");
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
        const membershipResponse = await fetch("/api/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: tg.initData, action: "channel-status" })
        });
        const membership = await membershipResponse.json();
        if (!membershipResponse.ok || !membership.success) {
          if (active) {
            setChannelError(membership.error || "Telegram could not confirm your channel membership. Please retry.");
            setChannelMembership("required");
          }
          return;
        }
        if (!membership.isMember) {
          if (active) {
            setChannelError("Telegram reports this account has not joined @pocketlyearn. Join using this same Telegram account, then retry.");
            setChannelMembership("required");
          }
          return;
        }
        if (active) {
          setChannelError("");
          setChannelMembership("verified");
        }

        const response = await fetch("/api/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: tg.initData, referralCode: tg.initDataUnsafe?.start_param || new URLSearchParams(window.location.search).get("ref") })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Verification failed");
        }

        if (active) {
          setAnnouncements(Array.isArray(result.announcements) ? result.announcements : []);
          setAnnouncementsLoading(false);
          setPoints(Number(result.profile.points) || 0);
          setCreatorBadge(result.creatorBadge || null);
          setAdsUsedToday(Number(result.adsUsedToday) || 0);
          if (result.earningSettings) setEarningSettings({ ad_reward_points:Number(result.earningSettings.ad_reward_points ?? 10), daily_ad_limit:Number(result.earningSettings.daily_ad_limit ?? 20) });
          updateReferralData(result);
          setConnectionStatus("Verified and connected");
        }
      } catch (error) {
        console.error("Pocketly connection error:", error);

        if (active) {
          // A profile/API failure is not proof that channel membership failed.
          setConnectionStatus("Verification failed — retry");
          setMessage(error.message || "We couldn't verify your Pocketly account. Please retry.");
        }
      }
    };

    connectPocketly();

    return () => {
      active = false;
    };
  }, []);

  // Refresh the wallet whenever the Mini App becomes visible again (for example, after returning from ClixWall).
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshBalance();
    };

    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [telegramUser?.id]);

  useEffect(() => {
    if (tab === "Admin" && isAdmin) { loadAdminRequests(); loadWalletOverview(""); }
    if (tab === "Activity") loadActivity();
    if (tab === "Tasks") { loadTasks(); loadOfferwallLink(); }
    if (tab === "Admin" && isAdmin) { loadTaskSubmissions(); loadAdminTasks(); }
  }, [tab, isAdmin]);

  const submitWithdrawal = async (event) => {
    event.preventDefault();

    if (withdrawLoading) return;

    if (connectionStatus !== "Verified and connected") {
      notify("Please wait until your account is verified.");
      return;
    }

    const amount = Number(withdrawPoints);

    const minimumPoints = payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000;
    if (!Number.isSafeInteger(amount) || amount < minimumPoints) {
      notify(`The minimum ${payoutMethod === "USDT (BNB Chain)" ? "USDT" : "bank"} withdrawal is ${minimumPoints.toLocaleString()} points.`);
      return;
    }

    if (amount > points) {
      notify("You don't have enough points for this withdrawal.");
      return;
    }

    if (payoutMethod === "USDT (BNB Chain)") {
      if (!/^0x[a-fA-F0-9]{40}$/.test(cryptoAddress.trim())) {
        notify("Enter a valid USDT wallet address on BNB Smart Chain (BEP20).");
        return;
      }
    } else if (
      !bankName.trim() ||
      !accountName.trim() ||
      !/^\d{10}$/.test(accountNumber.trim())
    ) {
      notify("Enter a valid bank name, account name and 10-digit account number.");
      return;
    }

    const tg = window.Telegram?.WebApp;

    if (!tg?.initData) {
      notify("Telegram verification is unavailable. Reopen Pocketly.");
      return;
    }

    setWithdrawLoading(true);
    setWithdrawalResult(null);
    setMessage("Submitting your withdrawal request...");

    try {
      if (payoutMethod === "Bank Transfer" && !savedBankDetailsLoaded) {
        try {
          const saveResponse = await fetch("/api/withdraw", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              initData: tg.initData,
              action: "bank-details",
              operation: "save",
              bankName: bankName.trim(),
              accountName: accountName.trim(),
              accountNumber: accountNumber.trim()
            })
          });
          const saveResult = await saveResponse.json();
          if (!saveResponse.ok || !saveResult.success) {
            notify("Your withdrawal will continue, but your bank details could not be saved.");
          } else {
            setSavedBankDetailsLoaded(true);
          }
        } catch (saveError) {
          console.warn("Could not save bank details.", saveError);
          notify("Your withdrawal will continue, but your bank details could not be saved.");
        }
      }

      const response = await fetch("/api/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData: tg.initData,
          points: amount,
          payoutMethod,
          payoutDetails: payoutMethod === "USDT (BNB Chain)"
            ? cryptoAddress.trim()
            : `Bank: ${bankName.trim()}\n` +
              `Account Name: ${accountName.trim()}\n` +
              `Account Number: ${accountNumber.trim()}`
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Withdrawal request failed.");
      }

      setWithdrawalResult({
        requestId: result.requestId,
        status: result.status || "pending",
        points: amount
      });

      setWithdrawPoints(payoutMethod === "USDT (BNB Chain)" ? "3000" : "2000");
      if (payoutMethod === "USDT (BNB Chain)") {
        setCryptoAddress("");
      }

      await refreshBalance();
      notify("Your withdrawal request has been submitted successfully.");
    } catch (error) {
      console.error("Pocketly withdrawal error:", error);
      notify(error.message || "Unable to submit your withdrawal request.");
    } finally {
      setWithdrawLoading(false);
    }
  };

  const getInviteLink = () => {
    if (!telegramUser?.id) return "";
    return `https://t.me/Pocketlyearnbot?start=ref_${telegramUser.id}`;
  };

  const copyInviteLink = async () => {
    const link = getInviteLink();

    if (!link) {
      notify("Your referral link is not ready yet.");
      return;
    }

    let copied = false;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        copied = true;
      }
    } catch {
      console.log("Clipboard API unavailable.");
    }

    if (!copied) {
      const input = document.createElement("textarea");
      input.value = link;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.left = "-9999px";
      document.body.appendChild(input);
      input.select();

      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }

      document.body.removeChild(input);
    }

    if (copied) {
      setCopySuccess(true);
    } else {
      notify("Copy this referral link manually: " + link);
    }
  };

  const inviteFriends = async () => {
    const link = getInviteLink();

    if (!link) {
      notify("Your referral link is not ready yet.");
      return;
    }

    const shareText =
      "Join me on Pocketly! Complete rewarded ads and explore rewards.";

    const shareUrl =
      "https://t.me/share/url?url=" +
      encodeURIComponent(link) +
      "&text=" +
      encodeURIComponent(shareText);

    const tg = window.Telegram?.WebApp;

    try {
      if (tg?.openTelegramLink) {
        tg.openTelegramLink(shareUrl);
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: "Join Pocketly",
          text: shareText,
          url: link
        });
        return;
      }

      await copyInviteLink();
    } catch (error) {
      console.error("Pocketly sharing error:", error);
      notify("Your referral link is: " + link);
    }
  };

  const fullName = telegramUser
    ? [telegramUser.first_name, telegramUser.last_name]
        .filter(Boolean)
        .join(" ")
    : "";

  const profileName = fullName || "Pocketly Member";
  const profilePhoto = telegramUser?.photo_url;
  const username = telegramUser?.username;
  const telegramId = telegramUser?.id;
  const language = telegramUser?.language_code;

  const formLabel = {
    display: "block",
    fontSize: "13px",
    fontWeight: 700,
    color: "#172033",
    marginTop: "16px",
    marginBottom: "8px"
  };

  const formInput = {
    width: "100%",
    boxSizing: "border-box",
    padding: "14px",
    border: "1px solid #dfe8e2",
    borderRadius: "11px",
    background: "#f9fbfa",
    color: "#172033",
    fontSize: "14px",
    outline: "none"
  };

  const ProfileRow = ({ icon, label, value }) => (
    <div className="profile-info-row">
      <div className="profile-info-icon"><PocketIcon name={icon} size={18} /></div>
      <div className="profile-info-copy">
        <small>{label}</small>
        <strong>{value || "Not available"}</strong>
      </div>
      <span className="profile-info-chevron" aria-hidden="true">›</span>
    </div>
  );

  const BalanceCard = ({ title }) => (
    <div className="balance balance-atm-card">
      <div className="atm-card-top">
        <span className="atm-card-brand">POCKETLY <i>REWARDS</i></span>
        <span className="atm-card-contactless" aria-hidden="true">)))</span>
      </div>
      <div className="atm-card-chip" aria-hidden="true"><span /><span /><span /><span /></div>
      <p className="atm-card-label">{title}</p>
      <h1>{points.toLocaleString()} <span>PTS</span></h1>
      <div className="atm-card-bottom">
        <small>AVAILABLE BALANCE</small>
        <span className="atm-card-mark" aria-hidden="true">P</span>
      </div>
    </div>
  );

  const renderAdmin = () => {
    const filteredRequests = adminFilter === "all"
      ? adminRequests
      : adminRequests.filter((request) => request.status === adminFilter);

    const pendingCount = adminRequests.filter((request) => request.status === "pending").length;

    return (
    <section className="section admin-dashboard">
      <div className="admin-hero"><span>POCKETLY • CONTROL CENTRE</span><h2>Admin workspace</h2><p>Your platform at a glance. Manage tasks, member submissions and payouts in one place.</p></div>
      <div className="admin-tabs">{[["overview","Overview"],["members","Members"],["wallet","Wallet"],["earning","Earning controls"],["withdrawals","Withdrawals"],["platform","Platform"],["broadcast","Broadcast"],["creator-badges","Creator badges"],["audit","Audit log"],["tasks","Tasks"],["submissions","Submissions"]].map(([key,label])=><button key={key} className={adminSection===key?"active":""} onClick={()=>{setAdminSection(key);if(["overview","platform","earning","withdrawals"].includes(key))loadSuperAdminOverview();if(key==="audit")superAdminRequest("logs").then(r=>setAdminLogs(r.logs||[])).catch(e=>notify(e.message));if(key==="creator-badges")loadCreatorBadges();}}>{label}</button>)}</div>
      {adminSection === "overview" && <div style={{marginTop:18}}>
        <div className="admin-grid">
          <div><small>Total members</small><strong>{superAdminData?.metrics?.members ?? "—"}</strong></div>
          <div><small>Suspended accounts</small><strong>{superAdminData?.metrics?.suspended ?? "—"}</strong></div>
          <div><small>Published tasks</small><strong>{adminTasks.filter(t=>t.is_active).length}</strong></div>
          <div><small>Pending reviews</small><strong>{taskSubmissions.filter(s=>s.status==="pending").length}</strong></div>
          <div><small>Pending withdrawals</small><strong>{superAdminData?.metrics?.pendingWithdrawals ?? pendingCount}</strong></div>
          <div><small>Approved awaiting payment</small><strong>{superAdminData?.metrics?.approvedWithdrawals ?? "—"}</strong></div>
          <div><small>Paid withdrawal points</small><strong>{Number(superAdminData?.metrics?.paidPoints||0).toLocaleString()}</strong></div>
          <div><small>Admin audit entries</small><strong>{superAdminData?.metrics?.auditEntries ?? "—"}</strong></div>
        </div>
        <button className="action-button" style={{marginTop:14}} onClick={()=>{loadSuperAdminOverview();loadAdminRequests();loadWalletOverview("");loadAdminTasks();loadTaskSubmissions();}} disabled={adminLoading||walletLoading||taskLoading||superAdminLoading}>Refresh dashboard</button>
      </div>}
      {adminSection === "members" && <div style={{marginTop:18}}>
        <div className="balance member-investigation-search"><h3>Member investigation search</h3><p style={{color:"#66748C",fontSize:13}}>Search a member by their exact Telegram ID to inspect account status, referrals, withdrawals, rewards and wallet activity.</p><form onSubmit={e=>{e.preventDefault();loadSuperMember();}} style={{display:"flex",gap:8,alignItems:"stretch",flexWrap:"wrap"}}><input style={{...formInput,flex:"1 1 190px",minWidth:0}} inputMode="numeric" value={superMemberId} onChange={e=>setSuperMemberId(e.target.value)} placeholder="Enter member Telegram ID" aria-label="Member Telegram ID"/><button className="action-button" type="submit" style={{marginTop:0,flex:"0 0 auto"}} disabled={superAdminLoading||!superMemberId.trim()}>{superAdminLoading?"Searching…":"Investigate"}</button></form></div>
        {superMember && <div className="balance" style={{marginTop:12}}>
          <h3>{[superMember.member.first_name,superMember.member.last_name].filter(Boolean).join(" ")||"Pocketly member"} {superMember.member.username?"@"+superMember.member.username:""}</h3>
          <p>Telegram ID: {superMember.member.telegram_id}</p><p>Balance: <b>{Number(superMember.member.points).toLocaleString()} PTS</b></p><p>Joined: {new Date(superMember.member.created_at).toLocaleString()}</p><p>Account: <b>{superMember.member.is_suspended?"Suspended":"Active"}</b></p>
          {superMember.suspicious?.length>0&&<div className="notice"><b>Activity flags</b>{superMember.suspicious.map(x=><p key={x}>{x}</p>)}</div>}
          <h4>Referrals ({superMember.referrals.length})</h4>{superMember.referrals.map(r=><p key={r.referred_telegram_id}>Referred member: {r.referred_telegram_id} · {new Date(r.created_at).toLocaleDateString()}</p>)}
          <p>Referred by: {superMember.referredBy?.referrer_telegram_id||"None"}</p>
          <h4>Withdrawals</h4>{superMember.withdrawals.map(w=><p key={w.id}>#{w.id} · {w.points} PTS · {w.status} · {w.payout_method}</p>)}
          <h4>Reward events</h4>{superMember.rewardEvents.slice(0,15).map(e=><p key={e.event_id}>{e.event_id} · {e.points} PTS · {e.status}</p>)}
          <h4>Recent wallet activity</h4>{superMember.transactions.slice(0,20).map(t=><p key={t.id}>{t.transaction_type} · {Number(t.points)>0?"+":""}{t.points} PTS · {new Date(t.created_at).toLocaleString()}</p>)}
          <div className="balance" style={{marginTop:14}}><h4>✦ Pocketly Creator Badge</h4><p style={{color:"#66748C",fontSize:13}}>Exclusive recognition only; no points or withdrawal privileges are attached.</p><label style={formLabel}>Recognition note (optional)</label><input style={formInput} value={creatorBadgeNote} onChange={e=>setCreatorBadgeNote(e.target.value)} maxLength={300} placeholder="e.g. Launch community partner"/>{superMember.creatorBadge?<><p><b style={{color:"#6338C8"}}>✦ POCKETLY CREATOR</b> · Since {new Date(superMember.creatorBadge.awarded_at).toLocaleDateString()}</p><button className="action-button" style={{background:"#B42318"}} disabled={superAdminLoading} onClick={()=>runSuperAdminAction("revoke-creator-badge",{telegramId:String(superMember.member.telegram_id)},"Revoke this member's Creator Badge?")}>Revoke Creator Badge</button></>:<button className="action-button" disabled={superAdminLoading} onClick={()=>runSuperAdminAction("award-creator-badge",{telegramId:String(superMember.member.telegram_id),note:creatorBadgeNote},"Award the exclusive Pocketly Creator Badge?")}>✦ Award Creator Badge</button>}</div>
          <label style={formLabel}>Reason for suspension (minimum 5 characters)</label><input style={formInput} value={suspensionReason} onChange={e=>setSuspensionReason(e.target.value)} placeholder="Explain the policy or risk issue"/>
          {superMember.member.is_suspended
            ? <button className="action-button" style={{marginTop:10}} disabled={superAdminLoading} onClick={()=>runSuperAdminAction("reactivate",{telegramId:String(superMember.member.telegram_id)},"Reactivate this member's Pocketly account?")}>Reactivate account</button>
            : <button className="action-button" style={{marginTop:10,background:"#B42318"}} disabled={superAdminLoading||suspensionReason.trim().length<5} onClick={()=>runSuperAdminAction("suspend",{telegramId:String(superMember.member.telegram_id),reason:suspensionReason},"Suspend this member?")}>Suspend account</button>}
        </div>}
      </div>}
      {adminSection === "wallet" && <div className="admin-wallet-tools" style={{marginTop:18}}>
        <div className="balance"><h3>Manual wallet adjustment</h3><p>Credit or debit a member’s points. Every adjustment requires a reason and creates a permanent ledger and audit record.</p>
          <label style={formLabel}>Member Telegram ID</label><input style={formInput} value={superMemberId} onChange={e=>setSuperMemberId(e.target.value)} placeholder="Telegram ID"/>
          <label style={formLabel}>Points (positive to credit, negative to debit)</label><input style={formInput} type="number" step="1" value={walletAdjustPoints} onChange={e=>setWalletAdjustPoints(e.target.value)} placeholder="e.g. 250 or -100"/>
          <label style={formLabel}>Mandatory reason</label><textarea style={formInput} value={walletAdjustReason} onChange={e=>setWalletAdjustReason(e.target.value)} placeholder="Explain why this adjustment is necessary."/>
          <button className="action-button" style={{marginTop:10}} disabled={superAdminLoading||!superMemberId.trim()||!Number.isSafeInteger(Number(walletAdjustPoints))||Number(walletAdjustPoints)===0||walletAdjustReason.trim().length<5} onClick={()=>runSuperAdminAction("adjust-wallet",{telegramId:superMemberId.trim(),points:Number(walletAdjustPoints),reason:walletAdjustReason.trim()},"Confirm this wallet credit/debit? This creates a permanent ledger entry and audit record.")}>Confirm wallet adjustment</button>
        </div>
        <div className="balance" style={{marginTop:12}}><h3>Inspect wallet history</h3><p>Enter the member’s Telegram ID to view their current balance and full recent transaction history.</p><input style={formInput} value={superMemberId} onChange={e=>setSuperMemberId(e.target.value)} placeholder="Telegram ID"/><button className="action-button" style={{marginTop:10}} onClick={()=>loadSuperMember()} disabled={superAdminLoading}>{superAdminLoading?"Loading member…":"Load member ledger"}</button>{superMember?.member && <div className="activity" style={{marginTop:12}}><div className="activity-info"><strong>{[superMember.member.first_name,superMember.member.last_name].filter(Boolean).join(" ")||"Pocketly member"}</strong><small>{superMember.member.username?"@"+superMember.member.username+" · ":""}ID: {superMember.member.telegram_id}</small></div><strong>{Number(superMember.member.points).toLocaleString()} PTS</strong></div>}{superMember?.transactions?.length===0 && <p>No wallet transactions found for this member.</p>}{superMember?.transactions?.map(t=><div className="activity" key={t.id}><div className="activity-info"><b>{t.transaction_type}</b><small>{t.reference_id||"No reference"} · {new Date(t.created_at).toLocaleString()}</small></div><strong>{Number(t.points)>0?"+":""}{t.points} PTS</strong></div>)}</div>
      </div>}

      
{adminSection === "members" && <div style={{marginTop:18}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}><div><h3>{adminSection === "members" ? "Member directory" : "Wallet audit"}</h3><p style={{color:"#66748C",fontSize:13}}>{adminSection === "members" ? "Search members and inspect their account and wallet history. Read-only access." : "Read-only financial monitoring and balance reconciliation."}</p></div><button className="action-button" onClick={()=>loadWalletOverview(walletSearch,selectedWalletUser?.telegram_id)} disabled={walletLoading}>{walletLoading?"Loading…":"Refresh"}</button></div>
        {walletOverview?.metrics && <div className="admin-grid" style={{marginTop:14}}>
          <div><small>Points in circulation</small><strong>{Number(walletOverview.metrics.pointsInCirculation).toLocaleString()} PTS</strong></div>
          <div><small>Total rewards credited</small><strong>{Number(walletOverview.metrics.rewardsCredited).toLocaleString()} PTS</strong></div>
          <div><small>Pending withdrawals</small><strong>{walletOverview.metrics.pendingWithdrawals} · {Number(walletOverview.metrics.pendingPoints).toLocaleString()} PTS</strong></div>
          <div><small>Approved withdrawals</small><strong>{walletOverview.metrics.approvedWithdrawals} · {Number(walletOverview.metrics.approvedPoints).toLocaleString()} PTS</strong></div>
          <div><small>Paid withdrawals</small><strong>{walletOverview.metrics.paidWithdrawals} · {Number(walletOverview.metrics.paidPoints).toLocaleString()} PTS</strong></div>
          <div style={{border:walletOverview.metrics.discrepancies?"1px solid #54D9E8":undefined}}><small>Wallet discrepancies</small><strong>{walletOverview.metrics.discrepancies}</strong></div>
        </div>}
        <div className="balance" style={{marginTop:16}}>
          <h3>Member directory search</h3><input style={formInput} value={walletSearch} onChange={e=>setWalletSearch(e.target.value)} placeholder="Search name, @username or Telegram ID"/>
          <button className="action-button" style={{marginTop:10}} onClick={()=>{setSelectedWalletUser(null);loadWalletOverview(walletSearch);}}>Search directory</button>
        </div>
        {walletLoading && <p>Loading wallet records…</p>}
        {(walletOverview?.users||[]).map(user=><button key={user.telegram_id} className="activity" onClick={()=>{setSelectedWalletUser(user);loadWalletOverview(walletSearch,user.telegram_id);}} style={{width:"100%",textAlign:"left",marginTop:8,border: user.difference!==0?"1px solid #54D9E8":undefined}}>
          <div className="activity-info"><strong>{user.name} {user.username?("@"+user.username):""}</strong><small>ID: {user.telegram_id} · Balance: {user.points.toLocaleString()} PTS</small></div><b>{user.difference===0?"Balanced":(user.difference>0?"+":"")+user.difference.toLocaleString()+" PTS"}</b>
        </button>)}
        {selectedWalletUser && <div className="balance" style={{marginTop:14}}>
          <h3>Member account</h3><p><strong>{selectedWalletUser.name}</strong> {selectedWalletUser.username ? "@"+selectedWalletUser.username : ""}</p><p>Telegram ID: <strong>{selectedWalletUser.telegram_id}</strong></p><p>Joined: <strong>{selectedWalletUser.created_at ? new Date(selectedWalletUser.created_at).toLocaleDateString() : "Not available"}</strong></p><p>Profile balance: <strong>{selectedWalletUser.points.toLocaleString()} PTS</strong></p><p>Ledger balance: <strong>{selectedWalletUser.ledger_balance.toLocaleString()} PTS</strong></p><p>Difference: <strong>{selectedWalletUser.difference.toLocaleString()} PTS</strong></p>
          <h4 style={{marginTop:14}}>Recent transactions</h4>
          {(walletOverview?.transactions||[]).length===0?<small>No ledger transactions found.</small>:(walletOverview.transactions||[]).map((tx,i)=><div key={tx.id||i} className="activity"><div className="activity-info"><strong>{tx.transaction_type.replace(/_/g," ")}</strong><small>{new Date(tx.created_at).toLocaleString()}</small></div><b>{Number(tx.points)>0?"+":""}{Number(tx.points).toLocaleString()} PTS</b></div>)}
        </div>}
        <p style={{fontSize:12,color:"#66748C",marginTop:12}}>This dashboard is read-only. It does not change member balances or transaction records.</p>
      </div>}

      {adminSection === "earning" && <div style={{marginTop:18}}>
        <h3>Earning controls</h3><p>Pause earning routes without deleting provider configuration. Reward changes are recorded.</p>
        {[["watch_ads_enabled","Watch Ads"],["community_tasks_enabled","Community Tasks"],["offerwall_enabled","Offerwall.me"],["clixwall_enabled","ClixWall"],["offerwallapi_enabled","OfferwallAPI"],["checkin_enabled","Daily Check-in"],["referrals_enabled","Referral programme"]].map(([key,label])=><div className="balance" key={key} style={{marginTop:9,display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}><b>{label}</b><button className="action-button" disabled={superAdminLoading} onClick={()=>saveAdminSetting(key,!(superAdminData?.settings?.[key]??true))}>{(superAdminData?.settings?.[key]??true)?"Enabled · Turn off":"Disabled · Turn on"}</button></div>)}
        {[["ad_reward_points","Watch-ad reward (PTS)"],["checkin_reward_points","Check-in reward (PTS)"],["referral_reward_points","Referral reward (PTS)"],["daily_ad_limit","Daily ad limit"]].map(([key,label])=><div className="balance" key={key} style={{marginTop:9}}><label style={formLabel}>{label}</label><input style={formInput} type="number" min="0" max="100000" step="1" defaultValue={superAdminData?.settings?.[key]??0} id={"setting-"+key}/><button className="action-button" style={{marginTop:8}} onClick={()=>saveAdminSetting(key,Number(document.getElementById("setting-"+key).value))}>Save {label}</button></div>)}
        <div className="balance" style={{marginTop:9}}><label style={formLabel}>Seven-day check-in rewards (PTS, comma-separated)</label><input style={formInput} id="setting-checkin-day-rewards" defaultValue={(superAdminData?.settings?.checkin_day_rewards||[5,10,15,20,25,30,50]).join(",")}/><button className="action-button" style={{marginTop:8}} onClick={()=>{const values=document.getElementById("setting-checkin-day-rewards").value.split(",").map(v=>Number(v.trim()));if(values.length!==7||values.some(v=>!Number.isSafeInteger(v)||v<1||v>100000)){notify("Enter exactly seven whole-number rewards between 1 and 100000.");return;}saveAdminSetting("checkin_day_rewards",values);}}>Save seven daily rewards</button></div>
      </div>}
      {adminSection === "withdrawals" && <div style={{marginTop:18}}>
        <h3>Withdrawal configuration</h3>
        {[["bank_min_withdrawal_points","Minimum bank withdrawal (PTS)"],["usdt_min_withdrawal_points","Minimum USDT withdrawal (PTS)"]].map(([key,label])=><div className="balance" key={key} style={{marginTop:10}}><label style={formLabel}>{label}</label><input style={formInput} type="number" min="1" max="100000" id={"setting-"+key} defaultValue={superAdminData?.settings?.[key]??0}/><button className="action-button" style={{marginTop:8}} onClick={()=>saveAdminSetting(key,Number(document.getElementById("setting-"+key).value))}>Save minimum</button></div>)}
        <button className="action-button" style={{marginTop:12}} onClick={loadAdminRequests}>Refresh payment history</button>
      </div>}
      {adminSection === "platform" && <div style={{marginTop:18}}>
        <h3>Platform management</h3>
        <div className="balance"><b>Maintenance mode</b><p>When enabled, member earning and withdrawal activity will be paused.</p><button className="action-button" onClick={()=>saveAdminSetting("maintenance_mode",!(superAdminData?.settings?.maintenance_mode??false))}>{superAdminData?.settings?.maintenance_mode?"Maintenance ON · Disable":"Maintenance OFF · Enable"}</button></div>
        <div className="balance" style={{marginTop:10}}><label style={formLabel}>Customer-care HTTPS URL</label><input style={formInput} id="customer-care-url" defaultValue={superAdminData?.settings?.customer_care_url||"https://t.me/Ziranek_op"}/><button className="action-button" style={{marginTop:8}} onClick={()=>saveAdminSetting("customer_care_url",document.getElementById("customer-care-url").value)}>Save customer care</button></div>
        <div className="balance" style={{marginTop:10}}><h3>Member announcement</h3><label style={formLabel}>Title</label><input style={formInput} value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} maxLength="100"/><label style={formLabel}>Message</label><textarea style={formInput} value={announcementMessage} onChange={e=>setAnnouncementMessage(e.target.value)} maxLength="2000"/><button className="action-button" style={{marginTop:8}} disabled={superAdminLoading||announcementTitle.trim().length<3||announcementMessage.trim().length<5} onClick={async()=>{const result=await runSuperAdminAction("announce",{title:announcementTitle,message:announcementMessage},"Publish this announcement to Pocketly members?");if(result){setAnnouncementTitle("");setAnnouncementMessage("");}}}>Publish announcement</button></div>
        <h3 style={{marginTop:16}}>Recent announcements</h3>{(superAdminData?.announcements||[]).filter(a=>a.is_active).map(a=><div className="balance" key={a.id}><b>{a.title}</b><small>{new Date(a.created_at).toLocaleString()} · Active</small><button className="action-button" style={{marginTop:8}} onClick={()=>runSuperAdminAction("deactivate-announcement",{announcementId:a.id},"Deactivate this announcement?")}>Deactivate</button></div>)}
      </div>}
      {adminSection === "broadcast" && <div style={{marginTop:18}}>
        <div className="balance">
          <h3>Telegram broadcast</h3>
          <p>Send a direct Telegram message to Pocketly members, even when they are not currently using the Mini App. Recipients must have started the Pocketly bot and must not have blocked it.</p>
          <label style={formLabel}>Message</label>
          <textarea style={{...formInput,minHeight:150}} value={broadcastMessage} onChange={e=>setBroadcastMessage(e.target.value)} maxLength={4096} placeholder="Write your update for Pocketly members…"/>
          <small>{broadcastMessage.length}/4096 characters · Plain text</small>
          <button className="action-button" style={{marginTop:12}} disabled={broadcastRunning||broadcastMessage.trim().length<1} onClick={async()=>{
            if(!window.confirm("Send this Telegram message to all Pocketly members? This will message every eligible member and cannot be undone."))return;
            setBroadcastRunning(true);setBroadcastProgress({sent:0,failed:0,processed:0});
            let offset=0,totalSent=0,totalFailed=0,totalProcessed=0,more=true;
            try {
              while(more) {
                const batch=await superAdminRequest("broadcast-batch",{message:broadcastMessage.trim(),offset});
                totalSent+=Number(batch.sent||0);totalFailed+=Number(batch.failed||0);totalProcessed+=Number(batch.processed||0);
                offset=Number(batch.nextOffset||offset);more=Boolean(batch.hasMore);
                setBroadcastProgress({sent:totalSent,failed:totalFailed,processed:totalProcessed});
                if(batch.processed===0)more=false;
              }
              notify("Broadcast finished. Sent: "+totalSent+" · Failed: "+totalFailed);
              setBroadcastMessage("");
            } catch(error) { notify("Broadcast paused after "+totalProcessed+" recipients: "+error.message); }
            finally { setBroadcastRunning(false); }
          }}>{broadcastRunning?"Sending broadcast…":"Send to all Pocketly members"}</button>
          {broadcastProgress && <p style={{marginTop:10}}>Processed: {broadcastProgress.processed} · Sent: {broadcastProgress.sent} · Failed: {broadcastProgress.failed}{broadcastRunning?" · In progress":""}</p>}
        </div>
      </div>}
      {adminSection === "creator-badges" && <div style={{marginTop:18}}><div className="balance"><div style={{display:"flex",justifyContent:"space-between",gap:8}}><div><h3>✦ Pocketly Creator Badge holders</h3><p style={{color:"#66748C",fontSize:13}}>Manage selected creators and community partners.</p></div><button className="action-button" onClick={loadCreatorBadges} disabled={creatorBadgeLoading}>{creatorBadgeLoading?"Loading…":"Refresh"}</button></div><div style={{display:"inline-flex",padding:"7px 13px",borderRadius:20,background:"#F1EAFE",color:"#6338C8",fontWeight:800,marginTop:8}}>✦ POCKETLY CREATOR</div><h4>{creatorBadgeHolders.length} badge holder{creatorBadgeHolders.length===1?"":"s"}</h4>{creatorBadgeHolders.length===0?<p>No badges awarded yet. Search for a member in Members to award the first one.</p>:creatorBadgeHolders.map(b=><div className="activity" key={b.telegram_id} style={{marginTop:8}}><div className="activity-info"><strong>{b.profile?[b.profile.first_name,b.profile.last_name].filter(Boolean).join(" ")||"Pocketly member":"Pocketly member"} {b.profile?.username?"@"+b.profile.username:""}</strong><small>ID: {b.telegram_id} · {new Date(b.awarded_at).toLocaleDateString()}{b.note?" · "+b.note:""}</small></div><button className="action-button" style={{background:"#B42318"}} onClick={()=>runSuperAdminAction("revoke-creator-badge",{telegramId:String(b.telegram_id)},"Revoke this Creator Badge?").then(loadCreatorBadges)} disabled={superAdminLoading}>Revoke</button></div>)}</div></div>}
      {adminSection === "audit" && <div style={{marginTop:18}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h3>Admin action log</h3><button className="action-button" onClick={()=>superAdminRequest("logs").then(r=>setAdminLogs(r.logs||[])).catch(e=>notify(e.message))}>Refresh</button></div>{adminLogs.map(log=><div className="balance" key={log.id} style={{marginTop:8}}><b>{log.action.replace(/_/g," ")}</b><small>{new Date(log.created_at).toLocaleString()} · Admin {log.admin_telegram_id}</small><p>Target: {log.target_telegram_id||"Platform"}</p><pre>{JSON.stringify(log.details,null,2)}</pre></div>)}</div>}
      {adminSection === "tasks" && <>
      <div className="balance" style={{marginTop:18}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
          <h3>{editingTaskId !== null ? "Edit task" : "Publish a social task"}</h3>
          {editingTaskId !== null && <button type="button" className="action-button" onClick={resetTaskForm} disabled={taskActionLoading}>Cancel edit</button>}
        </div>
        <form onSubmit={createTask}>
          <label style={formLabel}>Task title</label><input style={formInput} value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="e.g. Follow our Instagram page" required maxLength="120"/>
          <label style={formLabel}>Platform</label><select style={formInput} value={taskPlatform} onChange={e=>setTaskPlatform(e.target.value)}><option>Instagram</option><option>X (Twitter)</option><option>Facebook</option><option>TikTok</option><option>YouTube</option><option>Telegram</option><option>Other</option></select>
          <label style={formLabel}>Instructions</label><textarea style={{...formInput,minHeight:90}} value={taskDescription} onChange={e=>setTaskDescription(e.target.value)} placeholder="Explain exactly what members must do." required maxLength="2000"/>
          <label style={formLabel}>Task URL (optional)</label><input style={formInput} type="url" value={taskUrl} onChange={e=>setTaskUrl(e.target.value)} placeholder="https://..."/>
          <label style={formLabel}>Reward points</label><input style={formInput} type="number" min="1" max="100000" step="1" value={taskReward} onChange={e=>setTaskReward(e.target.value)} required/>
          <label style={formLabel}>Submission limit (0 = unlimited)</label><input style={formInput} type="number" min="0" step="1" value={taskLimit} onChange={e=>setTaskLimit(e.target.value)} required/>
          <button className="action-button" type="submit" disabled={taskActionLoading} style={{marginTop:16}}>{taskActionLoading ? (editingTaskId !== null ? "Saving…" : "Publishing…") : (editingTaskId !== null ? "Save task changes" : "Publish task")}</button>
        </form>
      </div>
      <div style={{marginTop:22}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
          <h3>Manage tasks</h3>
          <button className="action-button" onClick={loadAdminTasks}>Refresh</button>
        </div>
        <p style={{fontSize:13,color:"#66748C"}}>Pause a live task or make a paused task live again. Permanent deletion is available only for paused tasks with no submission history.</p>
        {adminTasks.length===0 ? <div className="notice"><p>No tasks created yet.</p></div> : adminTasks.map(task=><div className="balance admin-task-item" key={task.id}>
          <strong>{task.title}</strong>
          <p>{task.platform} · {Number(task.reward_points).toLocaleString()} PTS · {task.is_active ? "Live" : "Paused"}</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}>
            <button className="action-button" disabled={taskActionLoading} onClick={()=>beginTaskEdit(task)}>Edit task</button>
            <button className="action-button" disabled={taskActionLoading} onClick={()=>setTaskLiveState(task,!task.is_active)} style={{background:task.is_active?"#667085":"#5146E5",color:"#fff"}}>{task.is_active?"Pause task":"Make live"}</button>
            <button className="action-button" disabled={taskActionLoading || task.is_active} onClick={()=>permanentlyDeleteTask(task)} style={{background:"#b42318",color:"#fff"}}>Permanently delete</button>
          </div>
        </div>)}
      </div>
      <div style={{marginTop:22}}><h3>Task submissions</h3><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button className="action-button" onClick={loadTaskSubmissions} disabled={taskLoading || taskActionLoading}>Refresh submissions</button><button className="action-button" onClick={()=>clearReviewedSubmissions("approved")} disabled={taskActionLoading} style={{background:"#b42318",color:"#fff"}}>Permanently clear approved</button><button className="action-button" onClick={()=>clearReviewedSubmissions("rejected")} disabled={taskActionLoading} style={{background:"#b42318",color:"#fff"}}>Permanently clear rejected</button></div>
      {taskSubmissions.length===0 ? <div className="notice"><p>No task submissions yet.</p></div> : taskSubmissions.map(s=><div className="balance" key={s.id} style={{marginTop:12}}>
        <strong>{s.tasks?.title || "Task"} · {s.tasks?.platform || ""}</strong><p>Member Telegram ID: {s.telegram_id}</p><p>Proof: <span style={{overflowWrap:"anywhere"}}>{s.proof||"Image attachment"}</span></p>{s.proof_image_url && <a href={s.proof_image_url} target="_blank" rel="noreferrer"><img src={s.proof_image_url} alt="Submitted task proof" style={{width:"100%",maxHeight:260,objectFit:"contain",borderRadius:12,marginTop:8,background:"#fff"}}/></a>}<small>{new Date(s.created_at).toLocaleString()} · {s.status}</small>
        {s.status==="pending" && <div style={{display:"flex",gap:8,marginTop:12}}><button className="action-button" disabled={taskActionLoading} onClick={()=>reviewTask(s.id,"approve")}>Approve & credit</button><button className="action-button" disabled={taskActionLoading} onClick={()=>reviewTask(s.id,"reject")} style={{background:"#b42318"}}>Reject</button></div>}
      </div>)}</div>

      </>}
      {adminSection === "submissions" && <><h3>Task submissions</h3><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10,marginBottom:12}}><button className="action-button" onClick={loadTaskSubmissions} disabled={taskLoading || taskActionLoading}>Refresh submissions</button><button className="action-button" onClick={()=>clearReviewedSubmissions("approved")} disabled={taskActionLoading} style={{background:"#b42318",color:"#fff"}}>Permanently clear approved</button><button className="action-button" onClick={()=>clearReviewedSubmissions("rejected")} disabled={taskActionLoading} style={{background:"#b42318",color:"#fff"}}>Permanently clear rejected</button></div>{taskSubmissions.map(s=><div className="balance" key={s.id}><strong>{s.tasks?.title||"Task"}</strong><p>Member: {s.telegram_id}</p><p>{s.proof}</p>{s.proof_image_url&&<a href={s.proof_image_url} target="_blank" rel="noreferrer"><img src={s.proof_image_url} alt="Proof" style={{width:"100%",maxHeight:240,objectFit:"contain"}}/></a>}{s.status==="pending"&&<div className="admin-tabs"><button onClick={()=>reviewTask(s.id,"approve")}>Approve</button><button onClick={()=>reviewTask(s.id,"reject")}>Reject</button></div>}</div>)}</>}
      {adminSection === "withdrawals" && <>
      <div className="balance" style={{ marginTop: "15px" }}>
        <p>PENDING WITHDRAWALS</p>
        <h1>{pendingCount}</h1>
        <small>{adminRequests.length} total requests</small>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "15px" }}>
        {["all", "pending", "approved", "paid", "rejected"].map((status) => (
          <button
            key={status}
            onClick={() => setAdminFilter(status)}
            style={{
              border: "1px solid #dce8df",
              borderRadius: "20px",
              padding: "9px 13px",
              background: adminFilter === status ? "#5146E5" : "#ffffff",
              color: adminFilter === status ? "#ffffff" : "#172033",
              textTransform: "capitalize"
            }}
          >
            {status}
          </button>
        ))}
      </div>

      <button
        className="action-button"
        onClick={loadAdminRequests}
        disabled={adminLoading}
        style={{ marginTop: "15px" }}
      >
        {adminLoading ? "Refreshing..." : "Refresh requests"}
      </button>

      {adminLoading && <p>Loading withdrawal requests...</p>}

      {!adminLoading && filteredRequests.length === 0 && (
        <div className="notice" style={{ marginTop: "15px" }}>
          <p>No {adminFilter === "all" ? "" : adminFilter + " "}withdrawal requests found.</p>
        </div>
      )}

      {filteredRequests.map((request) => (
        <div
          key={request.id}
          style={{
            background: "#ffffff",
            border: "1px solid #E0E6F1",
            borderRadius: "18px",
            padding: "17px",
            marginTop: "15px"
          }}
        >
          <h3>Request #{request.id}</h3>
          <p><strong>Member:</strong> {[request.member?.first_name,request.member?.last_name].filter(Boolean).join(" ") || "Pocketly member"} {request.member?.username ? "(@" + request.member.username + ")" : ""}</p>
          <p><strong>Telegram ID:</strong> {request.telegram_id}</p>
          <p><strong>Points:</strong> {Number(request.points).toLocaleString()}</p>
          <p><strong>Method:</strong> {request.payout_method}</p>
          <p><strong>{request.payout_method === "Bank Transfer" ? "Bank account details:" : "USDT wallet address:"}</strong></p>

          <pre style={{
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            background: "#f4f7f5",
            padding: "12px",
            borderRadius: "10px",
            fontSize: "13px"
          }}>
            {request.payout_details}
          </pre>

          <small>
            Submitted: {request.created_at
              ? new Date(request.created_at).toLocaleString()
              : "Unknown"}
          </small>
          <p style={{ marginTop: "8px" }}>
            <strong>Status:</strong> <span style={{ textTransform: "capitalize" }}>{request.status}</span>
          </p>

          {request.status === "pending" && <>
          <button
            className="action-button"
            disabled={adminActionLoading}
            onClick={() => processAdminRequest(request.id, "approve")}
            style={{ marginTop: "15px" }}
          >
            Approve withdrawal
          </button>

          <button
            className="action-button"
            disabled={adminActionLoading}
            onClick={() => processAdminRequest(request.id, "reject")}
            style={{
              marginTop: "10px",
              background: "#b42318"
            }}
          >
            Reject and refund points
          </button>
          </>}
        {request.status === "approved" && <button className="action-button" disabled={adminActionLoading} onClick={() => processAdminRequest(request.id, "mark-paid")} style={{marginTop:15}}>Mark as paid</button>}
        {request.status === "paid" && <p style={{color:"#16803c",fontWeight:700,marginTop:12}}>Payment completed</p>}
        </div>
      ))}
      </>}
    </section>
    );
  };

  const renderContent = () => {
    if (tab === "Admin") {
      return isAdmin ? renderAdmin() : (
        <section className="section"><h3>Access restricted</h3><p>Admin access is unavailable for this account.</p></section>
      );
    }

    if (tab === "Earn") {
      return (
        <section className="section earn-hub">
          <div className="page-heading">
            <span className="watch-kicker">POCKETLY EARN</span>
            <h2>Choose how you want to earn.</h2>
            <p>Pick an activity and make every visit count.</p>
          </div>
          <div className="earn-balance-strip">
            <span>YOUR POINT BALANCE</span>
            <strong>{points.toLocaleString()} <em>PTS</em></strong>
          </div>
          <div className="earn-options-grid">
            <button className="earn-option earn-option-featured" onClick={() => setTab("Watch")} disabled={adLoading}>
              <span className="earn-option-icon"><PocketIcon name="play" size={23}/></span>
              <span className="earn-option-copy"><strong>Watch Ads</strong><small>Earn from verified adverts</small></span>
              <span className="earn-option-arrow">→</span>
            </button>
            <button className="earn-option" onClick={() => { loadCheckin(); setTab("Check-in"); }}>
              <span className="earn-option-icon"><PocketIcon name="gift" size={23}/></span>
              <span className="earn-option-copy"><strong>Daily Check-in</strong><small>Claim your daily bonus</small></span>
              <span className="earn-option-arrow">→</span>
            </button>
            <button className="earn-option" onClick={() => setTab("Tasks")}>
              <span className="earn-option-icon"><PocketIcon name="globe" size={23}/></span>
              <span className="earn-option-copy"><strong>Task Centre</strong><small>Community and partner offers</small></span>
              <span className="earn-option-arrow">→</span>
            </button>
            <button className="earn-option" onClick={() => setTab("Invite")}>
              <span className="earn-option-icon"><PocketIcon name="users" size={23}/></span>
              <span className="earn-option-copy"><strong>Invite Friends</strong><small>Share your referral link and earn rewards</small></span>
              <span className="earn-option-arrow">→</span>
            </button>
          </div>
          <div className="earn-note"><PocketIcon name="shield" size={18}/><p>Rewards are added after the relevant provider or Pocketly confirms completion.</p></div>
        </section>
      );
    }

    if (tab === "Tasks") {
      const providerCards = [
        { id: "community", title: "Pocketly Community Tasks", description: "Complete community activities and submit proof for review.", icon: "target", tag: "POCKETLY TASKS" },
        { id: "offerwall", title: "Offerwall.me", description: "Discover surveys, apps, offers and other verified earning opportunities.", icon: "globe", tag: "PARTNER OFFERS" },
        { id: "clix", title: "ClixWall", description: "Explore more partner offers and earn when conversions are verified.", icon: "sparkles", tag: "OFFER PARTNER" },
        { id: "offerwallapi", title: "OfferwallAPI", description: "Complete advertiser tasks and submit proof for review to earn points.", icon: "target", tag: "MICROTASKS" },
      ];
      const selectedProvider = providerCards.find(item => item.id === taskProvider);
      return (
        <section className="section rewards-page tasks-hub">
          {!(taskProvider === "offerwall" || taskProvider === "clix" || taskProvider === "offerwallapi") && (
            <>
          {!taskProvider && <button className="section-back-link" onClick={() => setTab("Earn")}>← Back to Earn</button>}
          <div className="tasks-heading">
            <span className="watch-kicker">POCKETLY TASK CENTRE</span>
            <h2>{selectedProvider ? selectedProvider.title : "Choose how you want to earn."}</h2>
            <p>{selectedProvider ? selectedProvider.description : "Pick a task platform below. Each one opens in its own screen, designed to fit your phone."}</p>
          </div>
          {!taskProvider && (
            <a
              className="tasks-advertiser-card"
              href="https://t.me/Ziranek_op"
              target="_blank"
              rel="noreferrer"
              aria-label="Contact Pocketly to advertise"
            >
              <span className="tasks-advertiser-icon" aria-hidden="true"><PocketIcon name="chart" size={22}/></span>
              <span className="tasks-advertiser-copy">
                <small>FOR BUSINESSES & CREATORS</small>
                <strong>Advertise with Pocketly</strong>
                <span>Promote your app, website or product to our community.</span>
                <b>Contact our team <span aria-hidden="true">↗</span></b>
              </span>
            </a>
          )}
          <div className="tasks-balance-strip"><span>YOUR POINT BALANCE</span><strong>{points.toLocaleString()} <em>PTS</em></strong></div>
          {taskProvider ? <button className="tasks-back-button" onClick={() => setTaskProvider("")}>← All task platforms</button> : (
            <div className="tasks-provider-list">
              {providerCards.map(provider => (
                <button type="button" className={`tasks-provider-card tasks-provider-${provider.id}`} key={provider.id} onClick={() => { setTaskProvider(provider.id); if (provider.id === "offerwallapi") loadOfferwallApiTasks(); }}>
                  <span className="tasks-provider-icon" aria-hidden="true"><PocketIcon name={provider.icon} size={25}/></span>
                  <span className="tasks-provider-copy"><small>{provider.tag}</small><strong>{provider.title}</strong><span>{provider.description}</span></span>
                  <span className="tasks-provider-arrow" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          )}
            </>
          )}
          {(taskProvider === "offerwall" || taskProvider === "clix" || taskProvider === "offerwallapi") && (
            <div className="tasks-fullscreen-wall">
              <button type="button" className="tasks-fullscreen-back" onClick={() => setTaskProvider("")}>← Back</button>
              {taskProvider === "offerwallapi" && (
                telegramUser?.id ? (
                  <iframe
                    className="tasks-fullscreen-frame"
                    title="OfferwallAPI tasks"
                    src={"https://offerwallapi.com/offerwall/1c9cba94915c6c7c002629ffda7ca579/" + encodeURIComponent(String(telegramUser.id))}
                    allow="notifications; clipboard-write"
                    loading="eager"
                    scrolling="yes"
                    style={{width:"100%",height:"100%",minHeight:"700px",border:0}}
                  />
                ) : (
                  <div className="tasks-fullscreen-loading"><strong>Verifying your Pocketly account…</strong></div>
                )
              )}
              {taskProvider === "offerwall" && (
                offerwallUrl ? (
                  <iframe className="tasks-fullscreen-frame" title="Offerwall.me earning offers" src={offerwallUrl} allow="clipboard-write" loading="eager" />
                ) : (
                  <div className="tasks-fullscreen-loading">
                    <strong>{offerwallLoading ? "Preparing your offers…" : "Offerwall.me is not ready"}</strong>
                    {!offerwallLoading && <button className="action-button" onClick={loadOfferwallLink}>Try again</button>}
                    {offerwallError && <p>{offerwallError}</p>}
                  </div>
                )
              )}
              {taskProvider === "monetag" && (
            <div className="tasks-fullscreen-loading">
              <div className="tasks-fullscreen-brand" aria-label="Pocketly Earn">
                <span className="tasks-fullscreen-brand-mark">P</span>
                <span className="tasks-fullscreen-brand-name">POCKETLY <small>EARN</small></span>
                <span className="tasks-fullscreen-brand-tag">REWARDED ADS</span>
              </div>
              <p>Watch an available rewarded advertisement. Points are added only after a verified reward callback.</p>
              <button className="action-button" onClick={watchAdvertisements} disabled={adLoading}>
                {adLoading ? "Loading advertisement…" : "Watch advertisement"}
              </button>
            </div>
          )}
          {taskProvider === "clix" && (
                telegramUser?.id ? (
                  <iframe className="tasks-fullscreen-frame" title="ClixWall offers" src={"https://clixwall.com/wall?api=" + encodeURIComponent(CLIXWALL_PUBLIC_KEY) + "&user=" + encodeURIComponent(String(telegramUser.id)) + "&theme=light"} allow="clipboard-write" loading="eager" />
                ) : (
                  <div className="tasks-fullscreen-loading"><strong>Verifying your Pocketly account…</strong></div>
                )
              )}
            </div>
          )}
          {taskProvider === "community" && (
            <div className="tasks-community-screen">
              <div className="tasks-screen-heading"><div><span className="watch-kicker">MEMBER ACTIVITIES</span><h3>Community tasks</h3></div><button onClick={loadTasks} disabled={taskLoading}>{taskLoading ? "Loading…" : "Refresh"}</button></div>
              {taskLoading ? <div className="notice"><p>Loading available tasks…</p></div> : tasks.length === 0 ? <div className="notice"><p>No community tasks are available right now. Check back soon.</p></div> : tasks.map(task => (
                <div className="tasks-community-card" key={task.id}>
                  <div className="tasks-community-meta"><span className="watch-kicker">{task.platform}</span><strong>+{Number(task.reward_points).toLocaleString()} PTS</strong></div>
                  <h3>{task.title}</h3><p>{task.description}</p>
                  {task.task_url && <a href={task.task_url} target="_blank" rel="noreferrer">Open task link ↗</a>}
                  {task.my_status ? <div className="notice tasks-submission-status"><p>Status: <strong>{task.my_status}</strong>{task.my_status === "approved" ? " · Points credited" : task.my_status === "pending" ? " · Waiting for review" : " · You have already submitted this task"}</p></div> : (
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


    if (tab === "Check-in") {
      const rewardDays = [5, 10, 15, 20, 25, 30, 50];
      const claimedDays = Array.isArray(checkin.claimedDays) ? checkin.claimedDays : [];
      const completedDays = claimedDays.length;
      const nextDay = checkin.claimedToday ? 0 : (checkin.streak % 7) + 1;
      return (
        <section className="section checkin-page">
          <button className="section-back-link" onClick={() => setTab("Earn")}>← Back to Earn</button>
          <div className="checkin-hero">
            <span className="checkin-eyebrow">POCKETLY DAILY BONUS</span>
            <div className="checkin-hero-top">
              <div><h2>Your daily check-in</h2><p>Small steps. Bigger rewards. Keep your streak alive.</p></div>
              <span className="checkin-hero-icon"><PocketIcon name="calendar" size={25}/></span>
            </div>
            <div className="checkin-streak-summary">
              <div><strong>{checkin.streak}</strong><span>DAY STREAK</span></div>
              <div className="checkin-summary-divider"/>
              <div><strong>{completedDays}<small>/7</small></strong><span>DAYS CLAIMED</span></div>
            </div>
            <div className="checkin-progress-track"><span style={{width: `${completedDays / 7 * 100}%`}}/></div>
            <div className="checkin-progress-caption"><span>Weekly reward progress</span><strong>{Math.round(completedDays / 7 * 100)}%</strong></div>
          </div>
          <div className="checkin-streak-card">
            <div className="checkin-reward-heading"><div><span>YOUR REWARD PATH</span><h3>7-day reward calendar</h3></div><span className="checkin-cycle-tag">REPEATS WEEKLY</span></div>
            <div className="checkin-reward-grid">
              {rewardDays.map((reward, i) => {
                const day = i + 1;
                const isClaimed = claimedDays.includes(day);
                const isNext = !isClaimed && day === nextDay;
                return (
                  <div className={`checkin-reward-day${isClaimed ? " is-claimed" : ""}${isNext ? " is-next" : ""}`} key={day}>
                    <span className="checkin-day-status">{isClaimed ? "✓ CLAIMED" : isNext ? "UP NEXT" : "LOCKED"}</span>
                    <strong>{reward}<small> PTS</small></strong>
                    <span className="checkin-day-label">DAY {day}</span>
                  </div>
                );
              })}
            </div>
            <button className="action-button" onClick={claimCheckin} disabled={checkin.loading || checkin.claimedToday}>
              {checkin.loading ? "Claiming…" : checkin.claimedToday ? "Today's reward claimed ✓" : "Claim today's reward"}
            </button>
            <small className="checkin-footnote">{checkin.claimedToday ? "You've collected today's reward. Come back tomorrow to continue." : "Claim once per day. Missing a day resets your streak. After Day 7, the reward cycle starts again."}</small>
          </div>
        </section>
      );
    }

    if (tab === "Watch") {
      return (
        <section className="section watch-page">
          <button className="section-back-link" onClick={() => setTab("Earn")}>← Back to Earn</button>
          <div className="watch-intro">
            <div className="watch-intro-top">
              <span className="watch-kicker">POCKETLY REWARDS</span>
              <span className="watch-intro-mark" aria-hidden="true"><PocketIcon name="sparkles" size={20}/></span>
            </div>
            <h2>Turn a moment into points.</h2>
            <p>Watch a sponsored advertisement. When the provider confirms a valued completion, your points are credited to your balance.</p>
            <div className="watch-stats">
              <div><small>Reward per verified ad</small><strong>+{adRewardPoints.toLocaleString()} <em>PTS</em></strong></div>
              <div><small>Daily earning limit</small><strong>{dailyAdLimit.toLocaleString()} <em>ADS</em></strong></div>
            </div>
          </div>

          <div className="watch-progress-card">
            <div className="watch-progress-heading">
              <div><strong>Daily ad progress</strong><small>Your daily limit resets at midnight</small></div>
              <strong className="watch-progress-remaining">{adsRemaining} <span>left</span></strong>
            </div>
            <div className="watch-progress-track"><div className="watch-progress-fill" style={{ width: `${adProgressPercent}%` }} /></div>
            <div className="watch-progress-meta"><span>{Math.min(adsUsedToday, dailyAdLimit)} of {dailyAdLimit} ads completed</span><span>{adProgressPercent}%</span></div>
          </div>
          <div className="watch-action-card">
            <div className="watch-orbit watch-orbit-one"></div>
            <div className="watch-orbit watch-orbit-two"></div>
            <button className={`watch-play-button ${adLoading ? "is-loading" : ""}`}
              onClick={watchAdvertisements} disabled={adLoading || adsUsedToday >= dailyAdLimit || connectionStatus !== "Verified and connected"}>
              <span className="watch-gold-dust" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
              <span className="watch-play-icon watch-tv-icon"><PocketIcon name="play" size={34} strokeWidth={2.2} /></span>
              <strong>{adLoading ? "Preparing ad…" : adsUsedToday >= dailyAdLimit ? "Daily limit reached" : "Watch an ad"}</strong>
              <small>{adLoading ? "Please keep this screen open" : adsUsedToday >= dailyAdLimit ? "Come back tomorrow for more ads" : `Earn ${adRewardPoints.toLocaleString()} points after verification`}</small>
            </button>
            <p className="watch-disclaimer"><PocketIcon name="shield" size={15}/> Only provider-confirmed valued ad completions earn points.</p>
          </div>

          <div className="watch-how">
            <h3>How earning works</h3>
            <div className="watch-step"><span>01</span><div><strong>Start an advertisement</strong><small>Tap the Watch Ads button to load an available sponsored ad.</small></div></div>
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

    if (tab === "Wallet" || tab === "Withdraw") {
      const progress = Math.min((points / 2000) * 100, 100);
      return (
        <section className="section withdraw-page">
          <div className="withdraw-heading">
            <span className="watch-kicker">POCKETLY CASHOUT</span>
            <h2>Withdraw with confidence.</h2>
            <p>Request a bank transfer using your verified Pocketly points.</p>
          </div>

          <div className="withdraw-balance-card wallet-hero-card">
            <div className="wallet-hero-top"><small>POCKETLY WALLET</small><span className="wallet-live-mark"><i/> SECURE BALANCE</span></div>
            <div className="wallet-balance-label">AVAILABLE BALANCE</div>
            <strong>{points.toLocaleString()} <em>PTS</em></strong>
            <div className="wallet-hero-footer"><span>One balance. Every reward.</span><span className="wallet-hero-chip"><PocketIcon name="shield" size={14}/> Protected</span></div>
            <div className="wallet-minimum-panel">
              <div className="wallet-readiness-ring" style={{"--wallet-progress": `${progress}%`}}>
                <svg viewBox="0 0 72 72" aria-hidden="true"><circle className="wallet-ring-track" cx="36" cy="36" r="29"/><circle className="wallet-ring-value" cx="36" cy="36" r="29"/></svg>
                <span>{Math.round(progress)}<small>%</small></span>
              </div>
              <div className="wallet-minimum-copy"><small>CASHOUT READINESS</small><strong>{Math.max(0, 2000-points).toLocaleString()} PTS <em>to go</em></strong><span>Minimum cashout · 2,000 PTS</span></div>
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
            <div className="withdraw-form-heading"><h3>Withdrawal details</h3><small>{payoutMethod === "USDT (BNB Chain)" ? "Crypto payout" : "Bank transfer"}</small></div>

            <label>Payout method</label>
            <select value={payoutMethod} onChange={(e) => { setPayoutMethod(e.target.value); setWithdrawPoints(e.target.value === "USDT (BNB Chain)" ? "3000" : "2000"); }} style={formInput}>
              <option value="Bank Transfer">Bank transfer · Nigeria</option>
              <option value="USDT (BNB Chain)">USDT · BNB Smart Chain (BEP20)</option>
            </select>

            <label>Points to withdraw</label>
            <input type="number" min={payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000} max={points} step="1" value={withdrawPoints}
              onChange={(e) => setWithdrawPoints(e.target.value)} placeholder="Enter points" required />
            <div className="withdraw-quick-amounts">
              <button type="button" onClick={() => setWithdrawPoints(payoutMethod === "USDT (BNB Chain)" ? "3000" : "2000")}>{(payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000).toLocaleString()}</button>
              <button type="button" onClick={() => setWithdrawPoints(String(points))} disabled={points < (payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000)}>Max balance</button>
            </div>

            {payoutMethod === "USDT (BNB Chain)" ? <>
              <div className="withdraw-method"><span className="withdraw-method-icon"><PocketIcon name="wallet" size={19}/></span><span><strong>USDT on BNB Smart Chain</strong><small>BNB Chain · BEP20 network only</small></span><b>Selected</b></div>
              <label>USDT wallet address (BEP20)</label>
              <input type="text" value={cryptoAddress} onChange={(e) => setCryptoAddress(e.target.value.trim())}
                placeholder="0x..." maxLength="42" autoComplete="off" required />
              <small className="withdraw-secure-note">Only enter a wallet address that supports USDT on BNB Smart Chain (BEP20). Do not use an ERC20 or TRC20 address.</small>
            </> : <>
              <div className="withdraw-method"><span className="withdraw-method-icon"><PocketIcon name="wallet" size={19}/></span><span><strong>Bank transfer</strong><small>Nigerian bank account</small></span><b>Selected</b></div>
              <label>Bank name</label>
              <select value={bankName} onChange={(e) => setBankName(e.target.value)} required disabled={savedBankDetailsLoaded}>
                <option value="">Select your Nigerian bank</option>
                {nigerianBanks.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
              </select>
              <label>Account name</label>
              <input type="text" value={accountName} onChange={(e) => setAccountName(e.target.value)} disabled={savedBankDetailsLoaded}
                placeholder="Name on your bank account" maxLength="150" autoComplete="name" required />
              <label>Account number</label>
              <input type="text" inputMode="numeric" value={accountNumber} disabled={savedBankDetailsLoaded}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0,10))}
                placeholder="10-digit account number" maxLength="10" autoComplete="off" required />
              {savedBankDetailsLoaded && <small className="withdraw-secure-note">Your bank details are saved and locked for security. Contact customer care if you need them changed.</small>}
            </>}

            <button type="submit" className="action-button withdraw-submit" disabled={withdrawLoading || points < (payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000)}>
              {withdrawLoading ? "Submitting request..." : points < (payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000) ? `Minimum ${payoutMethod === "USDT (BNB Chain)" ? "3,000" : "2,000"} points required` : "Submit withdrawal request"}
            </button>
            <small className="withdraw-secure-note"><PocketIcon name="shield" size={14}/> Check your payout details carefully before submitting.</small>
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
        <section className="section invite-page">
          <div className="invite-hero"><span>GROW WITH POCKETLY</span><h2>Invite and earn</h2><p>Share Pocketly with friends and earn referral rewards.</p></div>

          <div className="balance invite-link-panel">
            <p>YOUR PERSONAL REFERRAL LINK</p>
            <div style={{
              background: "#f4f7f5",
              borderRadius: "12px",
              padding: "13px",
              marginTop: "12px",
              wordBreak: "break-all",
              fontSize: "13px",
              color: "#5146E5",
              fontWeight: 700
            }}>
              {getInviteLink() || "Loading your referral link..."}
            </div>

            <button
              className="action-button invite-copy-button"
              onClick={copyInviteLink}
              style={{ marginTop: "14px" }}
            >
              Copy referral link
            </button>

            <button
              className="action-button invite-share-button"
              onClick={inviteFriends}
              style={{ marginTop: "10px", background: "#172033" }}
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
          }} className="invite-stats-grid">
            <div className="balance invite-stat-card">
              <p>TOTAL REFERRALS</p>
              <h1>{referralCount}</h1>
            </div>
            <div className="balance">
              <p>QUALIFIED</p>
              <h1>{qualifiedReferrals}</h1>
            </div>
          </div>

          <div className="balance invite-total-card" style={{ marginTop: "12px" }}>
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
                  className="activity invite-person-card"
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
                      background: "#EEF0FF",
                      borderRadius: "10px",
                      overflow: "hidden",
                      marginTop: "8px"
                    }}>
                      <div style={{
                        height: "100%",
                        width: `${Math.min(person.ads_completed / 20 * 100, 100)}%`,
                        background: "#5146E5",
                        borderRadius: "10px"
                      }} />
                    </div>
                    <small style={{
                      display: "block",
                      marginTop: "7px",
                      color: person.qualified ? "#5146E5" : "#817969",
                      fontWeight: 700
                    }}>
                      {person.qualified
                        ? "Qualified · 50 PTS credited"
                        : `${person.ads_remaining} ads remaining`}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            className="action-button invite-refresh-button"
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
        <section className="section profile-page">
          <div className="profile-page-heading">
            <div><span className="profile-eyebrow">YOUR POCKETLY ACCOUNT</span><h2>My profile</h2><p>Manage your details and account security.</p></div>
            <span className="profile-heading-icon"><PocketIcon name="user" size={22} /></span>
          </div>

          <div className="profile-hero-card">
            <div className="profile-hero-top"><span className="profile-member-pill"><i /> POCKETLY MEMBER</span><span className="profile-hero-mark">P</span></div>
            <div className="profile-avatar">
              {profilePhoto ? <img src={profilePhoto} alt="Telegram profile" /> : <span>{(profileName||"P").trim().charAt(0).toUpperCase()}</span>}
              <span className="profile-avatar-check"><PocketIcon name="check" size={12} /></span>
            </div>
            <h2>{profileName}</h2>
            <p className="profile-username">{username ? `@${username}` : "Telegram username unavailable"}</p>
            {creatorBadge && <div title="Official Pocketly Creator recognition" style={{display:"flex",justifyContent:"center",alignItems:"center",marginTop:12,marginBottom:4}}>
<svg viewBox="0 0 320 300" role="img" aria-label="Pocketly Creator badge" style={{width:148,height:138,overflow:"visible",filter:"drop-shadow(0 9px 13px rgba(91,35,190,.34))"}}>
<defs>
<linearGradient id="pc-silver" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".35" stopColor="#b9b6ff"/><stop offset=".58" stopColor="#fff"/><stop offset="1" stopColor="#7772c9"/></linearGradient>
<linearGradient id="pc-purple" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f2c5ff"/><stop offset=".28" stopColor="#8d35ff"/><stop offset=".65" stopColor="#3500a8"/><stop offset="1" stopColor="#13004e"/></linearGradient>
<linearGradient id="pc-ribbon" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e6a8ff"/><stop offset=".3" stopColor="#7915e9"/><stop offset=".72" stopColor="#3c00a5"/><stop offset="1" stopColor="#bd7aff"/></linearGradient>
<linearGradient id="pc-gold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff7b0"/><stop offset="1" stopColor="#ffb83d"/></linearGradient>
</defs>
<path d="M63 118 30 83l17 72-18 39 42 4M257 118l33-35-17 72 18 39-42 4" fill="url(#pc-purple)" stroke="#d8b7ff" strokeWidth="5"/>
<path d="M160 34 260 78 275 184 160 276 45 184 60 78Z" fill="url(#pc-silver)" stroke="#6e39d7" strokeWidth="5"/>
<path d="M160 46 248 85 259 178 160 259 61 178 72 85Z" fill="url(#pc-purple)" stroke="#f2d7ff" strokeWidth="4"/>
<path d="M75 176Q43 115 63 87l36 30 61-58 61 58 36-30q20 28-12 89" fill="none" stroke="#d8c4ff" strokeWidth="7"/>
<path d="M86 69 76 22l39 28 45-43 45 43 39-28-10 47-69 22Z" fill="url(#pc-silver)" stroke="#5b21bd" strokeWidth="5" strokeLinejoin="round"/>
<path d="m160 12 14 35-14 16-14-16Z" fill="#a43cff" stroke="#fff" strokeWidth="3"/>
<path d="m78 25 26 23-17 10Z M242 25l-26 23 17 10Z" fill="#7130ed" stroke="#fff" strokeWidth="3"/>
<path d="m160 102 15 31 34 5-25 24 6 34-30-16-30 16 6-34-25-24 34-5Z" fill="url(#pc-silver)" stroke="#f9e8ff" strokeWidth="4" strokeLinejoin="round"/>
<path d="m160 112 8 25 26 4-19 18 4 25-19-13-19 13 4-25-19-18 26-4Z" fill="#8b28f5"/>
<g fill="none" stroke="#d8c8ff" strokeWidth="5" strokeLinecap="round"><path d="M60 211q-26-23-24-53m24 53q-31-8-43-35m43 35q-23-33-15-58M260 211q26-23 24-53m-24 53q31-8 43-35m-43 35q23-33 15-58"/></g>
<path d="M33 202 287 202 270 265Q160 296 50 265Z" fill="url(#pc-ribbon)" stroke="#f3ceff" strokeWidth="5"/>
<path d="M47 210 20 231l30 34M273 210l27 21-30 34" fill="url(#pc-purple)" stroke="#d7a8ff" strokeWidth="4"/>
<text x="160" y="239" textAnchor="middle" fontSize="17" fontWeight="800" fill="#fff" stroke="#3b087d" strokeWidth="1">Pocketly</text>
<text x="160" y="262" textAnchor="middle" fontSize="25" fontWeight="1000" letterSpacing="1" fill="#fff" stroke="#351078" strokeWidth="1">CREATOR</text>
<path d="M145 279h30" stroke="url(#pc-gold)" strokeWidth="4" strokeLinecap="round"/>
</svg></div>}
            <div className="profile-verified-line"><PocketIcon name="shield" size={14} /> Connected through Telegram</div>
          </div>

          <div className="profile-quick-stats">
            <div className="profile-quick-stat profile-wallet-stat">
              <span className="profile-quick-icon"><PocketIcon name="wallet" size={21} /></span>
              <div><small>WALLET BALANCE</small><strong>{points.toLocaleString()} <em>PTS</em></strong></div>
            </div>
            <div className="profile-quick-stat profile-status-stat">
              <span className="profile-quick-icon"><PocketIcon name="shield-check" size={21} /></span>
              <div><small>ACCOUNT STATUS</small><strong>{connectionStatus === "Verified and connected" ? "Verified" : "Connected"}</strong></div>
            </div>
          </div>

          <div className="profile-details-heading"><div><span>ACCOUNT</span><h3>Personal information</h3></div><span className="profile-details-lock"><PocketIcon name="lock" size={15} /> Secure</span></div>
          <div className="profile-details-card">
            <ProfileRow icon="user" label="Full name" value={fullName} />
            <ProfileRow icon="at-sign" label="Username" value={username ? `@${username}` : null} />
            <ProfileRow icon="id-card" label="Telegram ID" value={telegramId ? String(telegramId) : null} />
            <ProfileRow icon="globe" label="Language" value={language ? language.toUpperCase() : null} />
            <ProfileRow icon="shield-check" label="Verification" value={connectionStatus} />
          </div>


          <a href="https://t.me/Ziranek_op" target="_blank" rel="noopener noreferrer" className="profile-details-card" style={{display:"flex",alignItems:"center",gap:14,padding:"18px 20px",marginTop:18,textDecoration:"none",color:"inherit"}}>
            <span className="profile-info-icon"><PocketIcon name="headset" size={20} /></span>
            <span style={{flex:1,minWidth:0}}><strong style={{display:"block",fontSize:15}}>Contact customer care</strong><small style={{display:"block",marginTop:4,opacity:.72}}>Need help? Chat with the Pocketly support team.</small></span>
            <PocketIcon name="chevron-right" size={18} />
          </a>

          <section className="achievement-section">
            <div className="achievement-heading"><div><span>POCKETLY // ACHIEVEMENT VAULT</span><h3>Legends are earned.</h3><p>Seven rare milestones. No shortcuts. Every badge is backed by verified activity.</p></div><span className="achievement-trophy">🏆</span></div>
            <div className="achievement-vault-note"><span>✦</span><div><strong>THE LONG GAME</strong><small>Progress is tracked from completed activity. Locked badges reveal exactly what it takes to claim them.</small></div></div>
            {achievementsLoading && !achievementStats ? <div className="achievement-loading">Scanning your progress…</div> : (
              <div className="achievement-grid">
                {[
                  {id:"ad25",icon:"play",name:"Signal Hunter",rarity:"Rare",desc:"Complete 25 credited ad views",value:achievementStats?.ads||0,target:25},
                  {id:"ad100",icon:"zap",name:"Neon Vanguard",rarity:"Epic",desc:"Complete 100 credited ad views",value:achievementStats?.ads||0,target:100},
                  {id:"ad500",icon:"crown",name:"Apex Overlord",rarity:"Mythic",desc:"Complete 500 credited ad views",value:achievementStats?.ads||0,target:500},
                  {id:"task10",icon:"target",name:"Questbreaker",rarity:"Epic",desc:"Get 10 tasks approved",value:achievementStats?.tasks||0,target:10},
                  {id:"streak14",icon:"flame",name:"Ember Eternal",rarity:"Epic",desc:"Reach a 14-day check-in streak",value:achievementStats?.bestStreak||0,target:14},
                  {id:"invite5",icon:"users",name:"Rift Architect",rarity:"Legendary",desc:"Bring 5 people into Pocketly",value:achievementStats?.referrals||0,target:5},
                  {id:"cashout3",icon:"wallet",name:"Vault Sovereign",rarity:"Legendary",desc:"Receive 3 successful paid withdrawals",value:achievementStats?.withdrawals||0,target:3}
                ].map(item => {
                  const unlocked = item.value >= item.target;
                  const progress = Math.min(100, item.value / item.target * 100);
                  return <div className={`achievement-badge-card rarity-${item.rarity.toLowerCase()}${unlocked ? " is-unlocked" : ""}`} key={item.id}>
                    <div className="achievement-badge-topline"><span className="achievement-rarity">{item.rarity}</span><span className={`achievement-status${unlocked ? " unlocked" : ""}`}>{unlocked ? "CLAIMED" : "SEALED"}</span></div>
                    <div className="achievement-badge-icon"><PocketIcon name={item.icon} size={25}/></div>
                    <div className="achievement-badge-copy"><strong>{item.name}</strong><small>{item.desc}</small></div>
                    <div className="achievement-progress"><span style={{width: `${progress}%`}} /></div>
                    <small className="achievement-progress-label">{Math.min(item.value,item.target).toLocaleString()} / {item.target.toLocaleString()} verified</small>
                  </div>;
                })}
              </div>
            )}
          </section>

          <div className="profile-security-note"><span><PocketIcon name="shield-check" size={19} /></span><div><strong>Your account is protected</strong><p>Your Telegram account is verified through Pocketly's secure backend before account rewards are processed.</p></div></div>
        </section>
      );
    }

    return (
      <section className="section editorial-home">
        <div className="editorial-greeting">
          <div>
            <span className="editorial-eyebrow">YOUR REWARDS SPACE</span>
            <h1>Hello{telegramUser?.first_name ? `, ${telegramUser.first_name}` : " there"}.</h1>
            <p>A little progress, every day.</p>
          </div>
          <button className="editorial-profile-button" onClick={() => setTab("Profile")} aria-label="Open profile">
            {profilePhoto ? <img src={profilePhoto} alt="" /> : <PocketIcon name="user" size={21} />}
          </button>
        </div>


        
        <div className="editorial-balance-card">
          <div className="editorial-balance-top"><span>AVAILABLE BALANCE</span><span className="editorial-card-mark">P</span></div>
          <div className="editorial-balance-value">{points.toLocaleString()} <small>PTS</small></div>
          <div className="editorial-balance-bottom">
            <span>Keep building your balance</span>
            <button onClick={() => setTab("Wallet")}>View wallet <span aria-hidden="true">↗</span></button>
          </div>
        </div>

        <div className="editorial-home-actions">
          <button className="editorial-primary-action" onClick={() => setTab("Earn")}><span><PocketIcon name="plus" size={18}/></span><strong>Start earning</strong><small>Explore opportunities</small></button>
          <button className="editorial-secondary-action" onClick={() => setTab("Wallet")}><span><PocketIcon name="arrow-up-right" size={18}/></span><strong>Withdraw</strong><small>Cash out your points</small></button>
        </div>

        <div className="editorial-section-heading">
          <div><span className="editorial-eyebrow">MAKE TODAY COUNT</span><h2>Your earning routine</h2></div>
          <button onClick={() => setTab("Earn")}>See all <span>→</span></button>
        </div>
        <div className="editorial-routine-list">
          <button onClick={() => setTab("Watch")} disabled={adLoading}>
            <span className="editorial-routine-icon"><PocketIcon name="play" size={19}/></span>
            <span><strong>Watch & earn</strong><small>Verified ads</small></span>
            <span className="editorial-routine-arrow">↗</span>
          </button>
          <button onClick={() => { loadCheckin(); setTab("Check-in"); }}>
            <span className="editorial-routine-icon"><PocketIcon name="gift" size={19}/></span>
            <span><strong>Daily check-in</strong><small>Keep your streak going</small></span>
            <span className="editorial-routine-arrow">↗</span>
          </button>
          <button onClick={() => setTab("Tasks")}>
            <span className="editorial-routine-icon"><PocketIcon name="globe" size={19}/></span>
            <span><strong>Explore tasks</strong><small>Community and partner offers</small></span>
            <span className="editorial-routine-arrow">↗</span>
          </button>
          <button onClick={() => setTab("Invite")}>
            <span className="editorial-routine-icon"><PocketIcon name="users" size={19}/></span>
            <span><strong>Invite a friend</strong><small>Share Pocketly and earn together</small></span>
            <span className="editorial-routine-arrow">↗</span>
          </button>
        </div>

        <div className="editorial-daily-card">
          <div className="editorial-daily-copy"><span className="editorial-eyebrow">YOUR DAILY AD GOAL</span><h3>{adsRemaining} ads remaining</h3><p>{Math.min(adsUsedToday, dailyAdLimit)} of {dailyAdLimit} verified ad opportunities completed today.</p></div>
          <div className="editorial-goal-ring" style={{"--goal-progress": `${(dailyAdLimit > 0 ? Math.min(adsUsedToday / dailyAdLimit, 1) : 0) * 100}%`}}><strong>{adProgressPercent}<small>%</small></strong></div>
          <button onClick={() => setTab("Watch")}>Continue watching <span>→</span></button>
        </div>

        <div className="editorial-home-footer">
          <span>POCKETLY NOTE</span>
          <p>Rewards are credited after the relevant provider confirms a completed activity.</p>
        </div>
      </section>
    );
  };

  const navigation = isAdmin
    ? [ { name: "Admin", icon: "settings" } ]
    : [
        { name: "Home", icon: "home" },
        { name: "Earn", icon: "gift" },
        { name: "Activity", icon: "mail" },
        { name: "Wallet", icon: "wallet" },
        { name: "Profile", icon: "user" }
      ];

  const verifyChannelMembership = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData || channelChecking) return;
    setChannelChecking(true);
    try {
      const response = await fetch("/api/me", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({initData:tg.initData,action:"channel-status"}) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Verification failed.");
      if (!result.isMember) { setChannelError("Telegram still reports that this account has not joined @pocketlyearn. Make sure you joined with this same account."); notify("Telegram still cannot see your channel membership."); return; }
      setChannelError("");
      setChannelMembership("verified");
      window.location.reload();
    } catch (error) { setChannelError(error.message || "Unable to verify channel membership."); notify(error.message || "Unable to verify channel membership."); }
    finally { setChannelChecking(false); }
  };

  if (channelMembership === "checking") {
    return <div className="channel-gate-screen"><div className="channel-gate-card"><div className="channel-gate-logo">P</div><h1>Welcome to Pocketly</h1><p>Checking your channel membership…</p><div className="channel-gate-spinner" /></div></div>;
  }
  if (channelMembership === "required") {
    return <div className="channel-gate-screen"><div className="channel-gate-card"><div className="channel-gate-logo">P</div><div className="channel-gate-kicker">ONE QUICK STEP</div><h1>Join our Telegram channel</h1><p>To access Pocketly and start earning rewards, you must first join our official channel.</p><a className="channel-gate-join" href="https://t.me/pocketlyearn" target="_blank" rel="noreferrer">Join @Pocketly Earn <span>↗</span></a><button className="channel-gate-verify" onClick={verifyChannelMembership} disabled={channelChecking}>{channelChecking ? "Checking membership…" : "I've Joined — Verify"}</button>{channelError && <p className="channel-gate-error" role="alert">{channelError}</p>}<small>Already joined? Tap verify again. Make sure you joined using this same Telegram account.</small></div></div>;
  }

  return (
    <div className={`app${taskProvider === "offerwall" || taskProvider === "clix" || taskProvider === "offerwallapi" ? " tasks-wall-open" : ""}`}>
      <header className="topbar">
        <div className="logo">P</div>
        <div>
          <h2>Pocketly</h2>
          <small>Your rewards, your way.</small>
        </div>

        {!isAdmin && <button className="avatar pocketly-notification-button" onClick={openNotifications} aria-label="Open notifications" aria-haspopup="dialog" aria-expanded={notificationsOpen} style={{ border:"1px solid #dfe3ff", padding:0, cursor:"pointer", position:"relative", display:"grid", placeItems:"center", color:"#5146e5", background:"#f3f2ff" }}>
          <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
          {hasUnreadAnnouncements && <span aria-label="New notifications" title="New notifications" style={{ position:"absolute", top:1, right:1, width:11, height:11, borderRadius:"50%", background:"#e05252", border:"2px solid white", boxShadow:"0 0 0 3px rgba(224,82,82,.15)" }} />}
        </button>}
      </header>

      {notificationsOpen && !isAdmin && <div role="presentation" onClick={event => { if(event.target===event.currentTarget) setNotificationsOpen(false); }} style={{ position:"fixed", inset:0, zIndex:10020, background:"rgba(18,24,40,.38)", display:"flex", justifyContent:"center", alignItems:"flex-start", padding:"calc(env(safe-area-inset-top, 12px) + 78px) 16px 24px" }}>
        <section role="dialog" aria-modal="true" aria-labelledby="pocketly-notifications-title" style={{ width:"100%", maxWidth:480, maxHeight:"72vh", overflowY:"auto", background:"#fff", borderRadius:22, padding:20, boxShadow:"0 20px 60px rgba(15,23,42,.22)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, marginBottom:16 }}><div><span style={{ color:"#5146e5", fontSize:10, fontWeight:800, letterSpacing:1.5 }}>POCKETLY UPDATES</span><h2 id="pocketly-notifications-title" style={{ margin:"4px 0 0", color:"#172033", fontSize:22 }}>Notifications</h2></div><button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications" style={{ border:0, borderRadius:12, width:40, height:40, background:"#f2f3fa", color:"#30394d", fontSize:24 }}>×</button></div>
          {announcementsLoading ? <p style={{ color:"#737b8d", padding:"18px 4px" }}>Loading announcements…</p> : announcements.length===0 ? <div style={{ textAlign:"center", padding:"28px 12px", color:"#737b8d" }}><div style={{ fontSize:30, marginBottom:8 }}>🔔</div><strong style={{ display:"block", color:"#25304a", marginBottom:5 }}>You're all caught up</strong><span style={{ fontSize:13 }}>New Pocketly announcements will appear here.</span></div> : announcements.map(item => <article key={item.id} style={{ padding:"14px 0", borderTop:"1px solid #edf0f5" }}><div style={{ color:"#9a7628", fontSize:10, fontWeight:800, letterSpacing:1.2, marginBottom:6 }}>ANNOUNCEMENT</div><h3 style={{ color:"#182238", fontSize:16, margin:"0 0 7px" }}>{item.title}</h3><p style={{ color:"#596174", fontSize:14, lineHeight:1.55, margin:0, whiteSpace:"pre-wrap" }}>{item.message}</p><small style={{ display:"block", color:"#9299a7", marginTop:9 }}>{item.created_at ? new Date(item.created_at).toLocaleDateString() : ""}</small></article>)}
          <button type="button" onClick={loadAnnouncements} disabled={announcementsLoading} style={{ width:"100%", marginTop:12, border:0, borderRadius:13, padding:13, background:"#5146e5", color:"#fff", fontWeight:800 }}>{announcementsLoading ? "Refreshing…" : "Refresh notifications"}</button>
        </section>
      </div>}
      <main>
        {copySuccess && (
          <div role="status" aria-live="polite" style={{
            position: "fixed",
            top: "calc(env(safe-area-inset-top, 0px) + 16px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9999,
            width: "max-content",
            maxWidth: "calc(100% - 32px)",
            padding: "13px 18px",
            borderRadius: "14px",
            background: "#5146E5",
            color: "#ffffff",
            boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
            fontSize: "14px",
            fontWeight: 700,
            textAlign: "center"
          }}>
            ✓ Referral link copied successfully!
          </div>
        )}
        {renderContent()}

        {message && (
          <div className="notice app-message-notice" role="status" aria-live="polite">
            <p>{message}</p>
            <button
              className="notice-dismiss-button"
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setMessage("")}
            >
              Dismiss <span aria-hidden="true">×</span>
            </button>
          </div>
        )}
      </main>

      <footer>
        {navigation.map((item) => (
          <button
            key={item.name}
            className={tab === item.name ? "active" : ""}
            aria-current={tab === item.name ? "page" : undefined}
            onClick={() => {
              setTab(item.name);
              setMessage("");
            }}
            style={{
              color: tab === item.name ? "#5146E5" : "#817969",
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

