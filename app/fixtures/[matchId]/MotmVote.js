"use client";

import { useEffect, useState } from "react";
import {supabase} from "../../browserSupabase";


export default function MotmVote({ matchId, votingClosed, votingCandidates = null }) {
  const [player, setPlayer] = useState(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [message, setMessage] = useState("");
  const [existingVote, setExistingVote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState([]);
  const [winner, setWinner] = useState(null);

  useEffect(() => {
    async function loadVotingUser() {
      if (votingClosed) {
  const { data: winnerStats } = await supabase
    .from("match_stats")
    .select("player_id")
    .eq("match_id", Number(matchId))
    .eq("motm", true)
    .maybeSingle();

  if (winnerStats) {
    const { data: winnerPlayer } = await supabase
      .from("public_squad")
      .select("id, full_name")
      .eq("id", winnerStats.player_id)
      .maybeSingle();

    setWinner(winnerPlayer || null);
  }
}
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user || null;

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: playerData } = await supabase
        .from("Players")
        .select("id, full_name")
        .eq("user_id", user.id)
        .single();

      if (!playerData) {
        setLoading(false);
        return;
      }

      setPlayer(playerData);
      if (votingCandidates !== null) {
        setCandidates(votingCandidates.filter((candidate) => Number(candidate.id) !== Number(playerData.id)));
      } else {
        // These match reports record actual appearances in match_stats. The
        // selected squad alone may include substitutes who never came on.
        const usePlayedSquad = [5, 8, 10, 11, 14, 15].includes(Number(matchId));
        const { data: eligibleRows, error: eligibleError } = usePlayedSquad
          ? await supabase
              .from("match_stats")
              .select("player_id")
              .eq("match_id", Number(matchId))
          : await supabase
              .from("match_squad")
              .select("player_id")
              .eq("match_id", matchId)
              .eq("selected", true);

        if (eligibleError) {
          console.error("Error loading MOTM candidates:", eligibleError);
        }

        const playerIds = [...new Set((eligibleRows || []).map((row) => row.player_id))];

        const { data: candidateData } = playerIds.length ? await supabase
          .from("Players")
          .select("id, full_name")
          .in("id", playerIds)
          .order("full_name", { ascending: true }) : { data: [] };

        // The database also rejects self-votes, including requests outside this UI.
        setCandidates((candidateData || []).filter(
          (candidate) => Number(candidate.id) !== Number(playerData.id)
        ));
      }

      const { data: voteData } = await supabase
        .from("motm_votes")
        .select("voted_player_id")
        .eq("match_id", matchId)
        .eq("voter_player_id", playerData.id)
        .maybeSingle();

      if (voteData) {
        setExistingVote(voteData.voted_player_id);
      }

      setLoading(false);
    }

    loadVotingUser();
  }, [matchId, votingClosed, votingCandidates]);

  async function submitVote() {
    if (!player || !selectedPlayerId) {
      return;
    }

    setMessage("Saving vote...");

    const { error } = await supabase.from("motm_votes").insert({
      match_id: Number(matchId),
      voter_player_id: player.id,
      voted_player_id: Number(selectedPlayerId),
    });

    if (error) {
      console.error("MOTM vote error:", error);
      setMessage("There was a problem saving your vote.");
      return;
    }

    setExistingVote(Number(selectedPlayerId));
    setMessage("Vote saved!");
  }

  if (loading) {
    return <p>Loading MOTM vote...</p>;
  }

 

if (votingClosed) {
  return (
    <div>
      {winner ? (
        <>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "900",
              marginBottom: "6px",
            }}
          >
            🏆 {winner.full_name}
          </div>

          <div
            style={{
              fontSize: "14px",
              fontWeight: "700",
            }}
          >
            Man of the Match
          </div>
        </>
      ) : (
        <p style={{ margin: 0, fontWeight: "700" }}>
          MOTM voting is closed.
        </p>
      )}
    </div>
  );
} 
 if (!player) {
    return (
      <p style={{ margin: 0 }}>
        Log in through the Player Portal to vote for Man of the Match.
      </p>
    );
  }
if (existingVote) {
    const votedPlayer = candidates.find(
      (candidate) => Number(candidate.id) === Number(existingVote)
    );

    return (
      <p style={{ margin: 0, fontWeight: "700" }}>
        Your MOTM vote: {votedPlayer?.full_name || "Vote submitted"}
      </p>
    );
  }

  if (!candidates.length) {
    return <p style={{ margin: 0 }}>No eligible players are available to vote for yet.</p>;
  }

  return (
    <div>
      <select
        value={selectedPlayerId}
        onChange={(e) => setSelectedPlayerId(e.target.value)}
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "12px",
          fontSize: "15px",
          marginBottom: "12px",
        }}
      >
        <option value="">Choose a player</option>

        {candidates.map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {candidate.full_name}
          </option>
        ))}
      </select>

      <br />

      <button
        onClick={submitVote}
        disabled={!selectedPlayerId}
        style={{
          background: "#e31b23",
          color: "#fff",
          border: 0,
          padding: "12px 18px",
          borderRadius: "6px",
          fontWeight: "800",
          cursor: selectedPlayerId ? "pointer" : "not-allowed",
        }}
      >
        Submit MOTM Vote
      </button>

      {message && (
        <p style={{ marginTop: "12px", fontWeight: "700" }}>{message}</p>
      )}
    </div>
  );
}
