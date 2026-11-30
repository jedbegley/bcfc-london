import Link from "next/link";
import { formatMatchDate, formatMatchTime } from "./fixtureDisplay";

const linkStyle = {
  display: "inline-block",
  background: "#111",
  color: "#fff",
  padding: "13px 20px",
  borderRadius: "6px",
  fontWeight: "800",
  textDecoration: "none",
};

export default function NextMatchCard({ match }) {
  const date = formatMatchDate(match.match_date);
  const details = [date, formatMatchTime(match.kickoff_time), match.venue, match.venue_details]
    .filter(Boolean).join(" · ");
  return (
    <section style={{ marginTop: 30, paddingTop: 30, borderTop: "1px solid #ddd", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ color: "#e31b23", fontSize: 12, fontWeight: 900, letterSpacing: 2, marginBottom: 8 }}>
        NEXT MATCH
      </div>
      <h2 style={{ marginTop: 0 }}>{match.opponent} — {date}</h2>
      <p style={{ marginBottom: 20 }}>{details}</p>
      {match.availability_open ? (
        <Link href="/dashboard" style={linkStyle}>CONFIRM AVAILABILITY →</Link>
      ) : (
        <Link href={`/fixtures/${match.id}`} style={linkStyle}>VIEW FIXTURE →</Link>
      )}
    </section>
  );
}
