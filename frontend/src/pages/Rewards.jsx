import { useState } from "react";
import { Award, Check, Copy, Flame, Frame, Gift, Image, Link2, Palette, Share2, Shield, Sparkles, Trophy, Wallet } from "lucide-react";
import Header from "../components/Header";
import { useRewards } from "../context/RewardsContext";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";

const art = {
  "theme-aurora": [Palette, "aurora"], "badge-spark": [Award, "spark"],
  "frame-orbit": [Frame, "orbit"], "background-sunset": [Image, "sunset"],
  freeze: [Shield, "freeze"], "theme-cosmos": [Sparkles, "cosmos"], "trophy-legend": [Trophy, "legend"],
};

export default function Rewards() {
  const { rewards: r, error, enabled, refresh, action } = useRewards();
  const { logout } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [code, setCode] = useState("");
  const run = async (path, body, message) => {
    setBusy(path); setNotice("");
    try { await action(path, body); setNotice(message); if (path === "referral") setCode(""); }
    catch (e) { setNotice(e.message); }
    finally { setBusy(""); }
  };
  const invite = r ? `${window.location.origin}/invite/${r.referralCode}` : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(invite); setNotice("Invite link copied."); }
    catch { setNotice("Copy the invite link from the field below."); }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try { await navigator.share({ title: "Join DayFlow", text: "Build better days with me on DayFlow.", url: invite }); }
    catch (e) { if (e.name !== "AbortError") await copy(); }
  };
  const levelProgress = r?.level.next
    ? Math.min(100, (r.earned - r.level.at) / (r.level.next.at - r.level.at) * 100) : 100;
  return <main className="main-content">
    <Header title="Rewards" />
    <div className="dashboard-content rewards-page">
      {!enabled ? <div className="rewards-empty"><Gift size={32} /><h1>Rewards for your account</h1><p>Sign in to earn points and keep your rewards across devices.</p><button className="primary-button" onClick={() => { logout(); navigate("/login"); }}>Sign in</button></div> : !r ? <div className="rewards-empty">
        <Gift size={32} /><h1>Rewards Center</h1><p>{error || "Loading your rewards…"}</p>{error && <button className="primary-button" onClick={refresh}>Try again</button>}
      </div> : <>
        <section className="rewards-hero">
          <div><p className="rewards-eyebrow"><Sparkles size={15} /> DAYFLOW REWARDS</p>
            <h1>Your rewards vault.</h1><p>Earn with your routines. Make DayFlow your own.</p>
            <div className="reward-balance"><Wallet size={22} /><strong>{r.balance.toLocaleString()}</strong><span>points available</span></div>
          </div>
          <div className="reward-coin" aria-hidden="true"><span>✦</span></div>
        </section>
        {notice && <p className="reward-notice" role="status">{notice}</p>}
        <section className="reward-summary">
          <div className="reward-level"><div className="reward-section-icon"><Trophy size={21} /></div><div>
            <small>LEVEL {r.level.number}</small><h2>{r.level.name}</h2>
            <div className="reward-meter"><span style={{ width: levelProgress + "%" }} /></div>
            <p>{r.level.next ? `${r.earned} / ${r.level.next.at} lifetime points` : "Highest level reached"}</p>
          </div></div>
          <div className="reward-level"><div className="reward-section-icon warm"><Flame size={21} /></div><div>
            <small>LOGIN STREAK</small><h2>{r.streak} days</h2><p>{r.freezes} streak freezes available</p>
          </div></div>
        </section>
        <section>
          <div className="reward-heading"><div><p className="rewards-eyebrow">REDEEM</p><h2>Reward marketplace</h2></div><span>Digital collectibles</span></div>
          <div className="reward-grid">{r.catalog.map(item => {
            const [Icon, tone] = art[item.id] || [Gift, "spark"];
            const owned = r.owned.includes(item.id) && item.type !== "consumable";
            const equipped = r.equipped[item.type] === item.id;
            return <article className="reward-product" key={item.id}>
              <div className={`reward-art art-${tone}`}><Icon size={40} strokeWidth={1.6} /></div>
              <div className="reward-product-copy"><small>{item.type === "consumable" ? "POWER-UP" : item.type.toUpperCase()}</small>
                <h3>{item.name}</h3><p>{item.description}</p>
                <button type="button" disabled={Boolean(busy) || equipped || (!owned && r.balance < item.cost)}
                  onClick={() => void run(owned ? "equip" : "redeem", { itemId: item.id }, owned ? "Reward equipped." : "Reward redeemed.")}>
                  {equipped ? <><Check size={15} /> Equipped</> : owned ? "Equip reward" : `Redeem · ${item.cost} pts`}
                </button>
              </div>
            </article>;
          })}</div>
        </section>
        <section className="reward-referrals">
          <div className="reward-section-icon"><Link2 size={22} /></div>
          <div><p className="rewards-eyebrow">INVITE FRIENDS</p><h2>Share DayFlow</h2>
            <p>Earn 150 points when a friend completes three active days, plus 50 when they reach a 7-day login streak. They earn 50 welcome points.</p>
            <div className="invite-link"><input aria-label="Your invite link" readOnly value={invite} onFocus={e => e.target.select()} />
              <button onClick={copy}><Copy size={16} /> Copy</button><button onClick={share}><Share2 size={16} /> Share</button></div>
            {!r.referred && <form className="invite-link" onSubmit={e => { e.preventDefault(); void run("referral", { code }, "Referral applied."); }}>
              <input aria-label="Friend's referral code" placeholder="Have a friend's referral code?" value={code} onChange={e => setCode(e.target.value.trim())} />
              <button disabled={!code || Boolean(busy)}>Apply code</button>
            </form>}
          </div>
        </section>
        <section><div className="reward-heading"><div><p className="rewards-eyebrow">ACTIVITY</p><h2>Recent history</h2></div></div>
          <div className="reward-history">{r.history.map(entry => <div key={entry.id}>
            <span><strong>{entry.label}</strong><small>{new Date(entry.createdAt).toLocaleDateString()}</small></span>
            <b className={entry.amount < 0 ? "spent" : ""}>{entry.amount > 0 ? "+" : ""}{entry.amount} pts</b>
          </div>)}</div>
        </section>
        <p className="reward-rules">Earn 5 points per login day, 10 per completed habit (up to 10 daily), 25 for completing all scheduled habits, and 75 / 400 for 7 / 30 consecutive login days. Rewards are digital and have no cash value. Login freezes activate automatically to bridge missed days.</p>
      </>}
    </div>
  </main>;
}
