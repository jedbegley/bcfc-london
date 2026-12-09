"use client";

import WrappedAdmin from "./WrappedAdmin";
import WrappedLinks from "../wrapped/WrappedLinks";
import { useEffect, useState } from "react";
import {supabase} from "../browserSupabase";
import AvailabilityAlerts from "./AvailabilityAlerts";
import PushPreferences from "./PushPreferences";
import PushAdmin from "./PushAdmin";
import {stopPushOnLogout} from "../pushClient";
import FixtureAvailabilityControls from "./FixtureAvailabilityControls";
import { londonToday } from "../fixtureDisplay";


export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [player, setPlayer] = useState(null);
const [responses, setResponses] = useState({});
const [responseMessages, setResponseMessages] = useState({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [canViewAvailability, setCanViewAvailability] = useState(false);
  const [viewerAvailability, setViewerAvailability] = useState([]);
  const [viewerAvailabilityError, setViewerAvailabilityError] = useState(false);
  const [allPlayers, setAllPlayers] = useState([]);
  const [squadResponses, setSquadResponses] = useState([]);
  const [squadResponsesError, setSquadResponsesError] = useState(false);
  const [managerMatchId, setManagerMatchId] = useState("");
  const [openMatches, setOpenMatches] = useState([]);
  const currentMatch = openMatches[0];
  const managerMatch = openMatches.find((match) => String(match.id) === managerMatchId) ?? currentMatch;
  const allAvailability = squadResponses.filter((response) => response.match_id === managerMatch?.id);
  const regularPlayers = allPlayers.filter((player) => player.is_guest === false);
  const formatMatchDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  async function loadViewerAvailability(matchId) {
    const { data, error } = await supabase.rpc("get_fixture_availability", {
      p_match_id: matchId,
    });
    if (error) {
      console.error("VIEWER AVAILABILITY ERROR:", error);
      setViewerAvailabilityError(true);
    } else {
      setViewerAvailability(data || []);
      setViewerAvailabilityError(false);
    }
  }
  
const handleLogout = async () => {
  await stopPushOnLogout(supabase);
  await supabase.auth.signOut();
  window.location.href = "/login";
};
  
  useEffect(() => {
    async function checkUser() {
      const {
  data: { session },
} = await supabase.auth.getSession();

const user = session?.user || null;

setUser(user);
      const { data: upcomingMatches, error: nextMatchError } = await supabase
  .from("matches")
  .select("*")
.eq("status", "Upcoming")
.gte("match_date", londonToday())
  .order("match_date", { ascending: true })
  .order("kickoff_time", { ascending: true })
  .order("id", { ascending: true });

const openMatchData = (upcomingMatches || []).filter((match) =>
  match.availability_open || match.availability_withdrawals_open
);
const nextMatchData = openMatchData[0];

if (nextMatchError) {
  console.log("MATCH ERROR:", nextMatchError);
} else {
  setOpenMatches(openMatchData || []);
}

if (user) {
  const { data: playerData, error: playerError } = await supabase
    .from("Players")
    .select("*")
  .eq("user_id", user.id)
    .single();

  if (playerError) {
    console.log("PLAYER ERROR:", playerError);
  } else {
    setPlayer(playerData);
    setIsAdmin(playerData.is_admin === true);
    setCanViewAvailability(playerData.can_view_availability === true);
    if (openMatchData?.length) {
      const { data: savedResponses, error: savedAvailabilityError } = await supabase
        .from("availability")
        .select("match_id, status")
        .eq("player_id", playerData.id)
        .in("match_id", openMatchData.map((match) => match.id));

      if (savedAvailabilityError) {
        console.error("SAVED AVAILABILITY ERROR:", savedAvailabilityError);
      } else {
        setResponses(Object.fromEntries((savedResponses || []).map((row) => [row.match_id, row.status])));
      }
    }
    if (playerData.is_admin === true) {
  const { data: playersData, error: playersError } = await supabase
    .from("Players")
    .select("id, full_name, is_guest, user_id")
    .order("full_name");

  const { data: availabilityData, error: availabilityError } = openMatchData?.length
    ? await supabase.from("availability").select("match_id, player_id, status")
        .in("match_id", openMatchData.map((match) => match.id))
    : { data: [] };

  if (playersError) {
    console.log("ADMIN PLAYERS ERROR:", playersError);
  } else {
    setAllPlayers(playersData || []);
  }

  if (availabilityError) {
    console.error("ADMIN AVAILABILITY ERROR:", availabilityError);
    setSquadResponsesError(true);
  } else {
    setSquadResponses(availabilityData || []);
  }
}
    if (playerData.is_admin !== true && playerData.can_view_availability === true && nextMatchData) {
      await loadViewerAvailability(nextMatchData.id);
    }
  }
}
      
      setLoading(false);
    }

    checkUser();
  }, []);

  async function saveAvailability(match, status) {
    const setAvailabilityMessage = (message) => {
      setResponseMessages((previous) => ({ ...previous, [match.id]: message }));
    };
    const withdrawal = !match.availability_open
      && match.availability_withdrawals_open
      && responses[match.id] === "available"
      && status === "unavailable";
    if (!match.availability_open && !withdrawal) {
  setAvailabilityMessage("Availability is not open for this fixture.");
  return;
}
  if (!player) {
    setAvailabilityMessage("Player profile not found.");
    return;
  }

  setAvailabilityMessage("Saving...");

  const response = { status, responded_at: new Date().toISOString() };
  const { error } = withdrawal
    ? await supabase.from("availability").update(response)
        .eq("player_id", player.id).eq("match_id", match.id).eq("status", "available")
        .select("status").single()
    : await supabase.from("availability").upsert(
        { ...response, player_id: player.id, match_id: match.id },
        { onConflict: "player_id,match_id" }
      );

  if (error) {
    setAvailabilityMessage(error.message);
    return;
  }

  setResponses((previous) => ({ ...previous, [match.id]: status }));
  setAvailabilityMessage("Availability saved!");
  if (isAdmin) {
    setSquadResponses((previous) => [
      ...previous.filter((row) => row.match_id !== match.id || row.player_id !== player.id),
      { match_id: match.id, player_id: player.id, status },
    ]);
  }
  if (canViewAvailability && !isAdmin && match.id === currentMatch?.id) {
    await loadViewerAvailability(match.id);
  }
}

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.card}>Loading player portal...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main style={styles.page}>
        <div style={styles.card}>
          <div style={styles.label}>BCFC LONDON</div>
          <h1 style={styles.title}>Player Portal</h1>

          <p style={styles.text}>
            You need to be signed in to access the player dashboard.
          </p>

          <a href="/login" style={styles.button}>
            Player Login
          </a>

          <a href="/" style={styles.backLink}>
            ← Back to BCFC London
          </a>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.dashboard}>
        <WrappedLinks />
        <div style={styles.label}>PLAYER PORTAL</div>

        <h1 style={styles.title}>Welcome to BCFC London</h1>

        <p style={styles.text}>
          Signed in as <strong>{user.email}</strong>
        </p>
    <button
  onClick={handleLogout}
  style={styles.button}
>
  Log Out
</button>

        {openMatches.length ? openMatches.map((match, index) => {
          const availability = responses[match.id];
          const availabilityMessage = responseMessages[match.id];
          return <div key={match.id} style={styles.matchCard}>
          <div style={styles.matchLabel}>{index === 0 ? "NEXT MATCH" : "UPCOMING MATCH"}</div>

        <h2 style={styles.matchTitle}>
  {match.home_or_away === "Away" ? `${match.opponent} v Bristol City` : `Bristol City v ${match.opponent}`}
</h2>

<p style={styles.matchDetails}>
  {match?.match_date && formatMatchDate(match.match_date)} ·{" "}
{match?.kickoff_time?.slice(0, 5)}
  <br />
  {match?.venue}
</p>

          <div style={styles.availabilityBox}>
  <p style={{ marginTop: "0", fontWeight: "900", fontSize: "18px" }}>
    {match.availability_open ? "Are you available?" : "Availability closed · withdrawals only"}
  </p>

  <div
    style={{
      display: "flex",
      gap: "10px",
      justifyContent: "center",
      flexWrap: "wrap",
    }}
  >
{match.availability_open && <>
 <button
  onClick={() => saveAvailability(match, "available")}
  style={{
    ...styles.availableButton,
    opacity: availability && availability !== "available" ? 0.45 : 1,
    transform: availability === "available" ? "scale(1.05)" : "scale(1)",
    boxShadow:
      availability === "available"
        ? "0 0 0 4px rgba(31, 143, 78, 0.25)"
        : "none",
  }}
>
  {availability === "available" ? "✓ SELECTED — AVAILABLE" : "✓ Available"}
</button>

<button
  onClick={() => saveAvailability(match, "maybe")}
  style={{
    ...styles.maybeButton,
    opacity: availability && availability !== "maybe" ? 0.45 : 1,
    transform: availability === "maybe" ? "scale(1.05)" : "scale(1)",
    boxShadow:
      availability === "maybe"
        ? "0 0 0 4px rgba(229, 165, 10, 0.25)"
        : "none",
  }}
>
  {availability === "maybe" ? "? SELECTED — MAYBE" : "? Maybe"}
</button>

</>}

{(match.availability_open || availability === "available") && (
<button
  onClick={() => saveAvailability(match, "unavailable")}
  style={{
    ...styles.unavailableButton,
    opacity: availability && availability !== "unavailable" ? 0.45 : 1,
    transform: availability === "unavailable" ? "scale(1.05)" : "scale(1)",
    boxShadow:
      availability === "unavailable"
        ? "0 0 0 4px rgba(227, 27, 35, 0.25)"
        : "none",
  }}
>
  {availability === "unavailable"
    ? "✕ SELECTED — UNAVAILABLE"
    : "✕ Unavailable"}
</button>
)}
  </div>

{availability && (
  <div
    style={{
      marginTop: "20px",
      padding: "12px 16px",
      background: "#f4f4f4",
      borderRadius: "6px",
      fontWeight: "900",
      fontSize: "14px",
      textAlign: "center",
    }}
  >
    YOUR RESPONSE: {availability.toUpperCase()}
  </div>
)}

    {availabilityMessage && (
  <p
    style={{
      marginTop: "18px",
      marginBottom: "0",
      fontWeight: "800",
      color: "#e31b23",
    }}
  >
    {availabilityMessage}
  </p>
)}
</div>
        </div>
        })
 : <div style={styles.matchCard}><h2>Availability is currently closed</h2><p>We’ll let you know when the next availability request opens.</p><a href="/fixtures" style={{ color: "#e31b23" }}>View upcoming fixtures →</a></div>}

  {isAdmin && managerMatch && (
  <div style={styles.adminCard}>
    <div style={styles.matchLabel}>MANAGER VIEW</div>
    <h2 style={{ marginTop: "10px" }}>Squad Availability</h2>
    <label style={{ display: "block", marginBottom: "16px" }}>
      Fixture for squad responses
      <select
        value={String(managerMatch.id)}
        onChange={(event) => setManagerMatchId(event.target.value)}
        style={{ display: "block", maxWidth: "100%", marginTop: "6px", padding: "8px" }}
      >
        {openMatches.map((match) => (
          <option key={match.id} value={String(match.id)}>
            {match.opponent} · {formatMatchDate(match.match_date)}{!match.availability_open && " · Withdrawals only"}
          </option>
        ))}
      </select>
    </label>
<a
  href="/dashboard/players"
  style={{
    display: "inline-block",
    marginBottom: "10px",
    padding: "10px 16px",
    background: "#d71920",
    color: "#fff",
    textDecoration: "none",
    borderRadius: "4px",
    fontWeight: "700",
    fontSize: "13px",
  }}
>
  SQUAD ADMIN
</a>
<a
  href={`/dashboard/matches/${managerMatch.id}/report`}
  style={{
    display: "inline-block",
    marginLeft: "10px",
    marginBottom: "10px",
    padding: "10px 16px",
    background: "#111",
    color: "#fff",
    textDecoration: "none",
    borderRadius: "4px",
    fontWeight: "700",
    fontSize: "13px",
  }}
>
  MATCH REPORT
</a>

    {squadResponsesError ? <p role="alert">Squad responses could not be loaded.</p> : <>
    {["available", "maybe", "unavailable"].map((status) => {
      const playersForStatus = allPlayers.filter((p) =>
        allAvailability.some(
          (a) => a.player_id === p.id && a.status === status
        )
      );

      return (
        <div key={status} style={{ marginTop: "20px" }}>
          <h3 style={{ textTransform: "capitalize", marginBottom: "8px" }}>
            {status} ({playersForStatus.length})
          </h3>

          {playersForStatus.length === 0 ? (
            <p style={styles.text}>No players</p>
          ) : (
            playersForStatus.map((p) => (
              <div key={p.id} style={{ marginBottom: "6px" }}>
                {p.full_name}{p.is_guest ? " (Guest)" : ""}
              </div>
            ))
          )}
        </div>
      );
    })}

    <div style={{ marginTop: "20px" }}>
      <h3 style={{ marginBottom: "8px" }}>
        No Response (
        {
          regularPlayers.filter(
            (p) =>
              !allAvailability.some((a) => a.player_id === p.id)
          ).length
        }
        )
      </h3>

      {regularPlayers
        .filter(
          (p) =>
            !allAvailability.some((a) => a.player_id === p.id)
        )
        .map((p) => (
          <div key={p.id} style={{ marginBottom: "6px" }}>
            {p.full_name}
          </div>
        ))}
    </div>
    </>}
  </div>
)}

  <PushPreferences />
  {isAdmin && <section style={{padding:24,marginTop:24,border:"1px solid #ddd",borderRadius:12}}><h2>News publishing</h2><p>Review, edit and approve scheduled articles privately.</p><a href="/dashboard/news">Open private news desk →</a></section>}
  {isAdmin && <WrappedAdmin />}
  {isAdmin && <PushAdmin />}
  {isAdmin && <FixtureAvailabilityControls />}
  {isAdmin && !currentMatch && <p><a href="/dashboard/players" style={{ color: "#e31b23" }}>Squad admin →</a></p>}

  {isAdmin && <AvailabilityAlerts userId={user.id} players={regularPlayers} fixture={currentMatch} />}

  {!isAdmin && canViewAvailability && currentMatch && (
    <div style={styles.adminCard}>
      <div style={styles.matchLabel}>AVAILABILITY VIEW</div>
      <h2 style={{ marginTop: "10px" }}>Squad Availability</h2>
      {viewerAvailabilityError ? (
        <p style={styles.text}>Availability could not be loaded. Please refresh the page.</p>
      ) : ["available", "maybe", "unavailable", "no_response"].map((status) => {
        const playersForStatus = viewerAvailability.filter(
          (entry) => entry.availability_status === status
        );
        return (
          <div key={status} style={{ marginTop: "20px" }}>
            <h3 style={{ textTransform: "capitalize", marginBottom: "8px" }}>
              {status === "no_response" ? "No Response" : status} ({playersForStatus.length})
            </h3>
            {playersForStatus.length === 0 ? (
              <p style={styles.text}>No players</p>
            ) : (
              playersForStatus.map((entry, index) => (
                <div key={`${entry.full_name}-${index}`} style={{ marginBottom: "6px" }}>
                  {entry.full_name}
                </div>
              ))
            )}
          </div>
        );
      })}
    </div>
  )}
  
        <a href="/" style={styles.backLink}>
          ← Back to BCFC London
        </a>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#151515",
    padding: "50px 20px",
    fontFamily: "Arial, Helvetica, sans-serif",
  },

  dashboard: {
    width: "100%",
    maxWidth: "900px",
    margin: "0 auto",
    background: "#fff",
    borderRadius: "14px",
    padding: "40px",
    boxSizing: "border-box",
  },

  card: {
    width: "100%",
    maxWidth: "480px",
    margin: "100px auto",
    background: "#fff",
    borderRadius: "14px",
    padding: "40px",
    boxSizing: "border-box",
  },

  label: {
    color: "#e31b23",
    fontSize: "12px",
    fontWeight: "900",
    letterSpacing: "3px",
    marginBottom: "10px",
  },

  title: {
    margin: "0 0 15px",
    fontSize: "36px",
  },

  text: {
    color: "#666",
    lineHeight: "1.6",
  },

  button: {
    display: "inline-block",
    marginTop: "20px",
    background: "#e31b23",
    color: "#fff",
    padding: "13px 20px",
    borderRadius: "6px",
    textDecoration: "none",
    fontWeight: "900",
  },

  matchCard: {
    marginTop: "35px",
    border: "1px solid #ddd",
    borderRadius: "12px",
    padding: "30px",
  },

  matchLabel: {
    color: "#e31b23",
    fontSize: "11px",
    fontWeight: "900",
    letterSpacing: "2px",
  },

  matchTitle: {
    fontSize: "28px",
    margin: "12px 0",
  },

  matchDetails: {
    color: "#666",
    lineHeight: "1.6",
  },

  availabilityBox: {
    marginTop: "25px",
    background: "#f4f4f4",
    borderRadius: "8px",
    padding: "25px",
    textAlign: "center",
    fontWeight: "800",
  },

  backLink: {
    display: "block",
    marginTop: "30px",
    color: "#e31b23",
    textDecoration: "none",
    fontWeight: "800",
  },

  availableButton: {
  padding: "14px 20px",
  background: "#1f8f4e",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  fontWeight: "900",
  cursor: "pointer",
  fontSize: "15px",
},

maybeButton: {
  padding: "14px 20px",
  background: "#e5a50a",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  fontWeight: "900",
  cursor: "pointer",
  fontSize: "15px",
},

unavailableButton: {
  padding: "14px 20px",
  background: "#e31b23",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  fontWeight: "900",
  cursor: "pointer",
  fontSize: "15px",
},
  
  adminCard: {
  marginTop: "30px",
  border: "1px solid #ddd",
  borderRadius: "12px",
  padding: "25px",
  background: "#fafafa",
},
  
};
