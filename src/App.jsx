
import React, { useState, useEffect } from "react";

function App() {
  const [tab, setTab] = useState("Home");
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
  const [adminFilter, setAdminFilter] = useState("all");
  const [myWithdrawals, setMyWithdrawals] = useState([]);
  const [myWithdrawalsLoading, setMyWithdrawalsLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminActionLoading, setAdminActionLoading] = useState(false);

  const isAdmin = String(telegramUser?.id) === "8746260958";

  const updateReferralData = (result) => {
    setReferrals(result.referrals || []);
    setReferralCount(Number(result.referralCount) || 0);
    setQualifiedReferrals(Number(result.qualifiedReferrals) || 0);
  };

  const notify = (text) => setMessage(text);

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

  const loadMyWithdrawals = async () => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.initData) return;

    setMyWithdrawalsLoading(true);
    try {
      const response = await fetch("/api/my-withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData })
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
      const response = await fetch("/api/admin-withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData })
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
    if (tab === "Admin" && isAdmin) {
      loadAdminRequests();
    }
    if (tab === "Withdraw") {
      loadMyWithdrawals();
    }
  }, [tab, isAdmin]);

  const watchAdvertisements = async () => {
    if (adLoading) return;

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
          latestPoints >= startingPoints + 10
        ) {
          rewardReceived = true;
          break;
        }
      }

      notify(
        rewardReceived
          ? "Success! Your 10-point reward has been added."
          : "Your ad was completed. Your reward is still being processed. Please check your balance again shortly."
      );
    } catch (error) {
      console.error("Pocketly ad error:", error);
      notify("Advertisement unavailable. Please try again later.");
    } finally {
      setAdLoading(false);
    }
  };

  const submitWithdrawal = async (event) => {
    event.preventDefault();

    if (withdrawLoading) return;

    if (connectionStatus !== "Verified and connected") {
      notify("Please wait until your account is verified.");
      return;
    }

    const amount = Number(withdrawPoints);

    if (!Number.isSafeInteger(amount) || amount < 2000) {
      notify("The minimum withdrawal is 2,000 points.");
      return;
    }

    if (amount > points) {
      notify("You don't have enough points for this withdrawal.");
      return;
    }

    if (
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
      const response = await fetch("/api/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData: tg.initData,
          points: amount,
          payoutMethod: "Bank Transfer",
          payoutDetails:
            `Bank: ${bankName.trim()}\n` +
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

      setWithdrawPoints("2000");
      setBankName("");
      setAccountName("");
      setAccountNumber("");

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

    notify(
      copied
        ? "Referral link copied successfully!"
        : "Copy this referral link manually: " + link
    );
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
    color: "#192c22",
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
    color: "#192c22",
    fontSize: "14px",
    outline: "none"
  };

  const ProfileRow = ({ icon, label, value }) => (
    <div className="activity">
      <div className="activity-icon">{icon}</div>
      <div className="activity-info">
        <small>{label}</small>
        <strong>{value || "Not available"}</strong>
      </div>
    </div>
  );

  const BalanceCard = ({ title }) => (
    <div className="balance">
      <p>{title}</p>
      <h1>{points.toLocaleString()} <span>PTS</span></h1>
      <small>Your verified rewards will appear here.</small>
    </div>
  );


  const ReferralChart = () => {
    const items = referrals.slice(0, 6);
    const width = 320;
    const bottom = 120;
    const barWidth = 28;
    const gap = items.length ? (width - items.length * barWidth) / (items.length + 1) : 0;
    return (
      <section className="section referral-chart">
        <div className="chart-heading">
          <div><h3>Referral activity</h3><p>Live progress from your invited friends</p></div>
          <span className="live-indicator"><i /> LIVE</span>
        </div>
        {!items.length ? (
          <div className="chart-empty"><span>📈</span><strong>Your growth starts here</strong><small>Invite friends to see their rewarded-ad progress appear here.</small></div>
        ) : (
          <>
            <div className="chart-total"><strong>{items.reduce((sum, person) => sum + Math.min(Number(person.ads_completed) || 0, 20), 0)}</strong><small>rewarded ads completed by your latest 6 referrals</small></div>
            <svg className="referral-chart-svg" viewBox="0 0 320 150" role="img" aria-label="Rewarded ads completed by your latest six referrals">
              {[0, 5, 10, 15, 20].map(tick => {
                const y = bottom - tick * 5;
                return <g key={tick}><line x1="0" y1={y} x2="320" y2={y} stroke="#e8eee9" strokeDasharray="3 5" /><text x="2" y={y - 4} fill="#93a198" fontSize="9">{tick}</text></g>;
              })}
              {items.map((person, index) => {
                const value = Math.min(Number(person.ads_completed) || 0, 20);
                const height = value * 5;
                const x = gap + index * (barWidth + gap);
                return <g key={person.telegram_id}><rect x={x} y="20" width={barWidth} height="100" rx="8" fill="#edf4ef" /><rect className="chart-bar" x={x} y={bottom - height} width={barWidth} height={Math.max(height, 3)} rx="8" fill="url(#pocketlyChartGradient)" /><text x={x + barWidth / 2} y="139" textAnchor="middle" fill="#738178" fontSize="9">{index + 1}</text><text x={x + barWidth / 2} y={Math.max(bottom - height - 7, 10)} textAnchor="middle" fill="#087b50" fontSize="9" fontWeight="700">{value}</text></g>;
              })}
              <defs><linearGradient id="pocketlyChartGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#18a66d" /><stop offset="100%" stopColor="#087b50" /></linearGradient></defs>
            </svg>
            <div className="chart-legend"><span /> Ads completed · 20 needed to qualify</div>
          </>
        )}
      </section>
    );
  };

  const renderAdmin = () => {
    const filteredRequests = adminFilter === "all"
      ? adminRequests
      : adminRequests.filter((request) => request.status === adminFilter);

    const pendingCount = adminRequests.filter((request) => request.status === "pending").length;

    return (
    <section className="section">
      <h3>Admin dashboard</h3>
      <p>Review and manage Pocketly withdrawal requests.</p>

      <div className="balance" style={{ marginTop: "15px" }}>
        <p>PENDING WITHDRAWALS</p>
        <h1>{pendingCount}</h1>
        <small>{adminRequests.length} total requests</small>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "15px" }}>
        {["all", "pending", "approved", "rejected"].map((status) => (
          <button
            key={status}
            onClick={() => setAdminFilter(status)}
            style={{
              border: "1px solid #dce8df",
              borderRadius: "20px",
              padding: "9px 13px",
              background: adminFilter === status ? "#087b50" : "#ffffff",
              color: adminFilter === status ? "#ffffff" : "#192c22",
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
            border: "1px solid #e9efeb",
            borderRadius: "18px",
            padding: "17px",
            marginTop: "15px"
          }}
        >
          <h3>Request #{request.id}</h3>
          <p><strong>Telegram ID:</strong> {request.telegram_id}</p>
          <p><strong>Points:</strong> {Number(request.points).toLocaleString()}</p>
          <p><strong>Method:</strong> {request.payout_method}</p>
          <p><strong>Bank details:</strong></p>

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
            Confirm payment sent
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
        </div>
      ))}
    </section>
    );
  };

  const renderContent = () => {
    if (tab === "Admin") {
      return isAdmin ? renderAdmin() : null;
    }

    if (tab === "Rewards") {
      return (
        <section className="section">
          <h3>Your rewards</h3>
          <BalanceCard title="AVAILABLE POINTS" />
          <button
            className="action-button"
            onClick={() => notify("Daily rewards are coming soon!")}
          >
            Explore daily rewards
          </button>
          <button
            className="action-button"
            onClick={() => setTab("Withdraw")}
            style={{ marginTop: "12px" }}
          >
            Withdraw points
          </button>
        </section>
      );
    }

    if (tab === "Withdraw") {
      return (
        <section className="section">
          <h3>Withdraw your points</h3>
          <p>Submit a withdrawal request using your bank account details.</p>
          <BalanceCard title="AVAILABLE BALANCE" />

          <div className="notice" style={{ marginTop: "15px" }}>
            <p>
              Minimum withdrawal: 2,000 points. Requests are reviewed
              manually and may take 24–72 hours to process.
            </p>
          </div>

          {withdrawalResult && (
            <div className="balance" style={{ marginTop: "16px" }}>
              <p>WITHDRAWAL REQUEST SUBMITTED</p>
              <h2 style={{ color: "#087b50" }}>
                {withdrawalResult.points.toLocaleString()} PTS
              </h2>
              <small>Request ID: {withdrawalResult.requestId}</small>
              <p style={{ marginTop: "10px" }}>
                Status: <strong>Pending review</strong>
              </p>
            </div>
          )}

          <form
            onSubmit={submitWithdrawal}
            style={{
              background: "#ffffff",
              border: "1px solid #e9efeb",
              borderRadius: "18px",
              padding: "18px",
              marginTop: "18px"
            }}
          >
            <label style={formLabel}>Points to withdraw</label>
            <input
              type="number"
              min="2000"
              step="1"
              value={withdrawPoints}
              onChange={(e) => setWithdrawPoints(e.target.value)}
              placeholder="Enter points"
              required
              style={formInput}
            />

            <label style={formLabel}>Payout method</label>
            <input value="Bank Transfer" disabled style={formInput} />

            <label style={formLabel}>Bank name</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Enter your bank name"
              maxLength="100"
              required
              style={formInput}
            />

            <label style={formLabel}>Account name</label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="Name on your bank account"
              maxLength="150"
              required
              style={formInput}
            />

            <label style={formLabel}>Account number</label>
            <input
              type="text"
              inputMode="numeric"
              value={accountNumber}
              onChange={(e) =>
                setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="10-digit account number"
              maxLength="10"
              required
              style={formInput}
            />

            <button
              type="submit"
              className="action-button"
              disabled={withdrawLoading}
              style={{
                marginTop: "20px",
                opacity: withdrawLoading ? 0.6 : 1
              }}
            >
              {withdrawLoading
                ? "Submitting request..."
                : "Submit withdrawal request"}
            </button>
          </form>

          <p style={{ fontSize: "12px", color: "#87958c", marginTop: "15px" }}>
            Please check your bank details carefully. Your points will
            be deducted when your request is successfully submitted.
          </p>

          <div style={{ marginTop: "26px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Withdrawal history</h3>
              <button onClick={loadMyWithdrawals} disabled={myWithdrawalsLoading}>
                {myWithdrawalsLoading ? "Loading..." : "Refresh"}
              </button>
            </div>
            {myWithdrawalsLoading && <p>Loading your requests...</p>}
            {!myWithdrawalsLoading && myWithdrawals.length === 0 && (
              <div className="notice" style={{ marginTop: "12px" }}>
                <p>You haven't made any withdrawal requests yet.</p>
              </div>
            )}
            {myWithdrawals.map((request) => (
              <div key={request.id} style={{
                background: "#ffffff", border: "1px solid #e9efeb",
                borderRadius: "16px", padding: "15px", marginTop: "12px"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                  <strong>Request #{request.id}</strong>
                  <strong style={{ textTransform: "capitalize", color:
                    request.status === "approved" ? "#087b50" :
                    request.status === "rejected" ? "#b42318" : "#9a6700"
                  }}>{request.status}</strong>
                </div>
                <p style={{ marginTop: "8px" }}>{Number(request.points).toLocaleString()} points</p>
                <small>{request.created_at ? new Date(request.created_at).toLocaleString() : "Date unavailable"}</small>
                {request.status === "rejected" && (
                  <p style={{ color: "#087b50", marginTop: "8px" }}>
                    Your request was rejected and your points have been refunded.
                  </p>
                )}
                {request.status === "pending" && (
                  <p style={{ color: "#87958c", marginTop: "8px" }}>Awaiting review.</p>
                )}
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
                  <div className="activity-icon">👤</div>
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

          <ProfileRow icon="👤" label="Full name" value={fullName} />
          <ProfileRow icon="✉️" label="Username" value={username ? `@${username}` : null} />
          <ProfileRow icon="🆔" label="Telegram ID" value={telegramId ? String(telegramId) : null} />
          <ProfileRow icon="🌍" label="Language" value={language ? language.toUpperCase() : null} />
          <ProfileRow icon="🔐" label="Verification" value={connectionStatus} />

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

        <ReferralChart />

        <section className="section">
          <h3>Explore activities</h3>

          <button
            className="activity"
            onClick={watchAdvertisements}
            disabled={adLoading}
          >
            <div className="activity-icon">▶️</div>
            <div className="activity-info">
              <strong>
                {adLoading ? "Loading advertisement..." : "Watch advertisements"}
              </strong>
              <small>View available rewarded advertisements.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Rewards")}>
            <div className="activity-icon">🎁</div>
            <div className="activity-info">
              <strong>My rewards</strong>
              <small>Explore your rewards and points.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Invite")}>
            <div className="activity-icon">👥</div>
            <div className="activity-info">
              <strong>Invite friends</strong>
              <small>Share your personal Pocketly referral link.</small>
            </div>
            <span>→</span>
          </button>

          <button className="activity" onClick={() => setTab("Withdraw")}>
            <div className="activity-icon">🏦</div>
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

  const navigation = [
    { name: "Home", icon: "⌂" },
    { name: "Rewards", icon: "🎁" },
    { name: "Withdraw", icon: "🏦" },
    { name: "Invite", icon: "♧" },
    { name: "Profile", icon: "👤" },
    ...(isAdmin ? [{ name: "Admin", icon: "⚙️" }] : [])
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">P</div>
        <div>
          <h2>Pocketly</h2>
          <small>Your rewards, your way.</small>
        </div>

        <button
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
        </button>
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
            <span>{item.icon}</span>
            <small>{item.name}</small>
          </button>
        ))}
      </footer>
    </div>
  );
}

export default App;
