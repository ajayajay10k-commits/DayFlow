import { useNavigate, useParams, Link } from "react-router-dom";
import { Gift, ArrowRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { pendingInviteKey } from "../context/RewardsContext";

export default function Invite() {
  const { code } = useParams();
  const { authStatus, isGuest, logout } = useApp();
  const navigate = useNavigate();
  const valid = /^[a-f0-9]{32}$/i.test(code || "");
  const accept = () => {
    try { sessionStorage.setItem(pendingInviteKey, code); } catch { return; }
    if (isGuest) logout();
    navigate(authStatus === "authenticated" && !isGuest ? "/rewards" : "/login");
  };
  return <main className="invite-page">
    <div className="invite-card">
      <div className="invite-symbol"><Gift size={32} /></div>
      <p className="rewards-eyebrow">DAYFLOW INVITATION</p>
      <h1>{valid ? "Build better days together." : "This invite link is invalid."}</h1>
      <p>{valid ? "Accept your invitation and complete three active days to unlock a 50-point welcome reward." : "Ask your friend for a new invitation link."}</p>
      {valid ? <button className="primary-button" onClick={accept}>Accept invitation <ArrowRight size={17} /></button>
        : <Link className="primary-button" to="/">Go to DayFlow</Link>}
    </div>
  </main>;
}
