import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import Image from "next/image";
import MotmVote from "./MotmVote";
import NextMatchCard from "../../NextMatchCard";
import { isWalkover as matchIsWalkover, walkoverOutcome } from "../../fixtureDisplay";
// Match report page
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export const dynamic = "force-dynamic";

function formatMatchDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    timeZone: "Europe/London",
  }).format(new Date(Date.UTC(year, month - 1, day, 12))).replace(/^([^,]+), /, "$1 ");
}

function formatMatchTime(value) {
  if (!value) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function teamsFor(match) {
  return match.home_or_away === "Away"
    ? `${match.opponent || "Opponent"} v Bristol City`
    : `Bristol City v ${match.opponent || "Opponent"}`;
}

function opponentInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length > 1
    ? words.slice(0, 2).map((word) => word[0]).join("").toUpperCase()
    : words[0]?.slice(0, 2).toUpperCase() || "?";
}

function previewCompetition(competition) {
  return competition?.replace(
    /^Southern Sunday League (?=.+$)/i,
    "Southern Sunday Football League — League "
  ).toUpperCase();
}

export async function generateMetadata({ params }) {
  const matchId = params.matchId;

  const { data: match } = await supabase
    .from("matches")
    .select("opponent, our_score, opponent_score, status, match_date, kickoff_time, venue, venue_details, competition, match_type, home_or_away, meet_time, result_type")
    .eq("id", matchId)
    .single();

  if (!match) {
    return {
      title: "Match Report | BCFC London",
    };
  }

  const isCompleted = match.status === "Completed";
  const socialImage = Number(matchId) === 12 && !isCompleted
    ? {
        url: "https://www.bcfclondon.co.uk/matches/12/matchday.jpg",
        width: 1600,
        height: 900,
        alt: "Bristol City versus Three Little Birds FC league matchday graphic",
      }
    : Number(matchId) === 8
    ? {
        url: "https://www.bcfclondon.co.uk/matches/8/larkhall-squad.jpg",
        width: 1536,
        height: 1152,
        alt: "BCFC London squad before the Larkhall City match",
      }
    : null;

const title = matchIsWalkover(match)
  ? `${teamsFor(match)} | Bristol City ${match.result_type === "walkover_win" ? "Awarded" : "Concede"} Walkover`
  : isCompleted
  ? (match.home_or_away === "Away"
    ? `${match.opponent} ${match.opponent_score}–${match.our_score} Bristol City | Match Report`
    : `Bristol City ${match.our_score}–${match.opponent_score} ${match.opponent} | Match Report`)
  : `${teamsFor(match)} | Match Preview`;

const description = matchIsWalkover(match)
  ? `${walkoverOutcome(match)}. ${match.competition}. Scheduled for ${formatMatchDate(match.match_date)}; this fixture was not played.`
  : isCompleted
  ? `Read the full BCFC London match report, watch the highlights and vote for your Man of the Match.`
  : [match.competition, match.match_type, formatMatchDate(match.match_date),
      formatMatchTime(match.kickoff_time) && `${formatMatchTime(match.kickoff_time)} kick off`,
      match.home_or_away, match.venue, match.venue_details,
      formatMatchTime(match.meet_time) && `Meet ${formatMatchTime(match.meet_time)}`]
      .filter(Boolean).join(" · ") + ". View match details and the BCFC London squad.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `https://www.bcfclondon.co.uk/fixtures/${matchId}`,
      siteName: "Bristol City London Supporters FC",
      ...(socialImage && { images: [socialImage] }),
    },
    ...(socialImage
      ? { twitter: { card: "summary_large_image", title, description, images: [socialImage.url] } }
      : !isCompleted && { twitter: { card: "summary", title, description } }),
  };
}
export default async function PublicMatchReport({ params }) {
  const matchId = params.matchId;

  const { data: match, error } = await supabase
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
 
  if (error || !match) {
    return (
      <main style={styles.main}>
        <div style={styles.content}>
          <h1>Match Report</h1>
          <p>We couldn&apos;t find this match.</p>

       
      <Link href="/fixtures" style={styles.backLink}>
            ← Back to Fixtures
          </Link>
        </div>
      </main>
    );
  }

 const opponent = match.opponent || "Opponent";
  const isCompleted = match.status === "Completed";
  const isWalkover = matchIsWalkover(match);
  const date = formatMatchDate(match.match_date);
  const kickoff = formatMatchTime(match.kickoff_time);
  const meet = formatMatchTime(match.meet_time);
  const isThreeLittleBirdsResult = isCompleted && !isWalkover && Number(matchId) === 12;
  const isHaydonsParkResult = isCompleted && !isWalkover && Number(matchId) === 13;
  const fixturePaymentOpponent = { 11: "East Putney", 12: "Three Little Birds", 13: "Haydons Park", 14: "Barnes Stormers", 15: "Sue’s Angels" }[Number(matchId)];
  let votingCandidates = null;
  if (isThreeLittleBirdsResult || isHaydonsParkResult) {
    const lineupFunction = isHaydonsParkResult
      ? "get_haydons_park_motm_candidates"
      : "get_three_little_birds_starting_lineup";
    const { data, error: lineupError } = await supabase.rpc(lineupFunction);
    if (lineupError) console.error("Error loading MOTM candidates:", lineupError);
    votingCandidates = (data ?? []).map(({ id, full_name }) => ({ id, full_name }));
  }
  let squad = [];
  let squadPhotos = {};
  let nextMatch = null;

  if (!isCompleted) {
    const { data: selectedSquad, error: squadError } = await supabase
      .rpc("get_public_matchday_squad", { p_match_id: Number(matchId) });

    if (squadError) {
      console.error("Error loading match squad:", squadError);
    } else {
      squad = (selectedSquad || [])
        .map((row) => row.full_name)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
      if (Number(matchId) === 12 && squad.length) {
        const { data: profiles, error: photoError } = await supabase
          .from("public_squad")
          .select("full_name, photo_url")
          .in("full_name", squad);
        if (photoError) console.error("Error loading public squad photos:", photoError);
        else squadPhotos = Object.fromEntries((profiles || []).map((player) => [player.full_name, player.photo_url]));
      }
    }
  }

  if (isCompleted) {
    const todayParts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
      }).formatToParts(new Date()).map(({ type, value }) => [type, value])
    );
    const today = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
    const { data, error: nextMatchError } = await supabase
      .from("matches")
      .select("id, opponent, match_date, kickoff_time, venue, venue_details, availability_open")
      .eq("status", "Upcoming")
      .eq("availability_open", true)
      .gte("match_date", today)
      .order("match_date", { ascending: true })
      .order("kickoff_time", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextMatchError) {
      console.error("Error loading next match:", nextMatchError);
    } else {
      nextMatch = data;
    }
  }

  return (
   <main style={styles.page}>


 {isCompleted ? <section style={styles.hero}>
  <div style={styles.heroInner}>
    <div style={styles.eyebrow}>
      {isWalkover ? "WALKOVER — AWARDED RESULT" : isCompleted ? "MATCH REPORT" : "MATCH PREVIEW"}
    </div>

    <h1 style={styles.title}>
      {isWalkover ? teamsFor(match) : isCompleted
        ? (match.home_or_away === "Away"
          ? `${opponent} ${match.opponent_score}–${match.our_score} Bristol City`
          : `Bristol City ${match.our_score}–${match.opponent_score} ${opponent}`)
        : teamsFor(match)}
    </h1>

    <div style={styles.fullTime}>
      {isWalkover ? walkoverOutcome(match) : isCompleted ? "FULL TIME" : match.competition}
    </div>
  </div>
</section> : (
  <section style={styles.previewSection}>
    <div style={styles.previewCard}>
      <div style={styles.previewLabel}>NEXT MATCH</div>
      {match.competition && (
        <div style={styles.previewCompetition}>{previewCompetition(match.competition)}</div>
      )}
      {Number(matchId) === 12 && (
        <img src="/matches/12/matchday.jpg" alt="Bristol City versus Three Little Birds FC, Sunday 8 November at Clapham Common" style={styles.previewMatchdayGraphic} />
      )}

      <div style={styles.previewTeams}>
        <div style={styles.previewTeam}>
          {Number(matchId) === 13 ? (
            <img src="/matches/13/haydons-park-badge.png" alt="Haydons Park FC badge" style={styles.previewClubBadge} />
          ) : match.home_or_away === "Away" ? (
            <span style={styles.previewOpponentBadge} aria-hidden="true">
              {opponentInitials(opponent)}
            </span>
          ) : (
            <img src={Number(matchId) === 12 ? "/matches/12/bristol-city-badge.png" : "/374fadec-093f-4e7e-9f54-01c06a034caa.jpeg"} alt="Bristol City badge" style={styles.previewClubBadge} />
          )}
          <strong>{match.home_or_away === "Away" ? opponent : "Bristol City"}</strong>
          <span style={styles.previewHomeAway}>HOME</span>
        </div>
        <div style={styles.previewVersus}>VS</div>
        <div style={styles.previewTeam}>
          {match.home_or_away === "Away" ? (
            <img src={Number(matchId) === 12 ? "/matches/12/bristol-city-badge.png" : "/374fadec-093f-4e7e-9f54-01c06a034caa.jpeg"} alt="Bristol City badge" style={styles.previewClubBadge} />
          ) : (
            Number(matchId) === 12 ? (
              <img src="/matches/12/three-little-birds-badge.png" alt="Three Little Birds FC badge" style={styles.previewClubBadge} />
            ) : (
            <span style={styles.previewOpponentBadge} aria-hidden="true">
              {opponentInitials(opponent)}
            </span>
            )
          )}
          <strong>{match.home_or_away === "Away" ? "Bristol City" : opponent}</strong>
          <span style={styles.previewHomeAway}>AWAY</span>
        </div>
      </div>

      <div style={styles.previewInfo}>
        <strong>{date || "Date to be confirmed"}</strong>
        {(meet || kickoff) && (
          <span>{[meet && `${meet} Meet`, kickoff && `${kickoff} Kick Off`].filter(Boolean).join(" · ")}</span>
        )}
        {(match.venue || match.venue_details) && (
          <span>{[match.venue, match.venue_details].filter(Boolean).join(" · ")}</span>
        )}
      </div>

      {Number(matchId) === 10 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>MATCHDAY INFORMATION</h2>
          <div style={{ display: "grid", gap: "10px", textAlign: "center", lineHeight: 1.5 }}>
            <span>🕤 Meet: 9:45am</span>
            <span>🥅 Nets need to go up — please arrive on time.</span>
            <span>👕 Bring your own kit, black shorts and black socks.</span>
          </div>
        </div>
      )}

      {Number(matchId) === 9 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>MATCHDAY INFORMATION</h2>
          <p><strong>Surface and format.</strong> We have 60 minutes on a 7-a-side AstroTurf pitch. We’ll aim to play 8 or 9-a-side if space allows. We’ll also look to play Downing Street in an 11-a-side match in the new year. This is a good opportunity for more publicity, so no breaking ankles (Bellamy)!</p>
          <p><strong>Kit.</strong> We’ll wear the new BCFC London kit. Please bring your own kit as a backup, as we don’t have enough for everyone.</p>
          <p><strong>Venue updates.</strong> We’re still hoping for a late change if a suitable 11-a-side pitch becomes available. Please keep an eye out for updates.</p>
        </div>
      )}

      {Number(matchId) === 13 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>Back on the Road 🔴⚪</h2>
          <p>City are back in league action this Sunday as we travel to face Haydons Park.</p>
          <p>Kick-off is at 10:30am, with all players meeting at Nursery Road Playing Fields at 9:45am.</p>
        </div>
      )}

      {match.match_type && <div style={styles.previewType}>{match.match_type.toUpperCase()}</div>}

      {Number(matchId) === 12 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>BACK TO LEAGUE ACTION 🔴⚪</h2>
          <p style={styles.previewIntroduction}>City return to league action this Sunday as Three Little Birds FC visit Clapham Common.</p>
          <p style={styles.previewIntroduction}>After a difficult afternoon in the cup last weekend, the Reds will be looking to put that result behind them and get back on track in the league.</p>
          <p style={styles.previewIntroduction}>Kick-off is at 10:30am, with players meeting at 9:45am. Nets need to go up, so please arrive on time!</p>
        </div>
      )}

      {Number(matchId) === 11 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>MATCHDAY INFORMATION</h2>
          <div style={{ display: "grid", gap: "10px", textAlign: "center", lineHeight: 1.5 }}>
            <span>📍 Clapham Common - Pitch 9</span>
            <span>🕤 Meet: 9:45am</span>
            <span>⚽ Kick-off: 10:30am</span>
            <span>🥅 Nets need to go up</span>
            <span>👕 Bring your kit if you’ve already been given your playing shirt, shorts and socks</span>
          </div>
        </div>
      )}

      {squad.length > 0 && (
        <div style={styles.previewSquad}>
          <h2 style={styles.previewSquadHeading}>MATCHDAY SQUAD</h2>
          <div style={styles.previewSquadGrid}>
            {squad.map((name, index) => <span key={`${name}-${index}`} style={Number(matchId) === 12 ? styles.previewPlayer : undefined}>
              {Number(matchId) === 12 && (squadPhotos[name]
                ? <img src={squadPhotos[name]} alt="" style={styles.previewPlayerPhoto} />
                : <span aria-hidden="true" style={styles.previewPlayerInitials}>{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>)}
              {name}
            </span>)}
          </div>
        </div>
      )}

      {Number(matchId) === 9 && (
        <>
          <div style={styles.previewSquad}>
            <h2 style={styles.previewSquadHeading}>PLAYING TIME</h2>
            <p>Everyone is welcome. With a large squad and 60 minutes to play, we’ll share the minutes as fairly as we can and do our best to give everyone a run-out. Minutes will be limited.</p>
            <p>Players with the most appearances for BCFC London this season will have priority for starting places and playing time.</p>
          </div>
          <div style={styles.previewSquad}>
            <h2 style={styles.previewSquadHeading}>POST-MATCH DRINKS 🍻</h2>
            <p>We’ll head to the pub after the match for a few drinks to celebrate the gaffer’s birthday, which is the next day. Everyone’s welcome.</p>
          </div>
        </>
      )}
    </div>
  </section>
 )}

      <section style={styles.content}>
        <div style={styles.report}>
          {isCompleted && Number(matchId) === 14 && (
            <Image src="/matches/14/barn-elms-pitch.webp"
              alt="Two large puddles on the pitch at Barn Elms"
              width={900} height={1200} sizes="(max-width: 768px) 88vw, 620px"
              style={{ width: "100%", maxWidth: "620px", height: "auto", display: "block", margin: "0 auto 28px" }} />
          )}
          {isHaydonsParkResult && (
            <Image
              src="/matches/13/haydons-park-match-action.jpg"
              alt="A Bristol City player strikes the ball against Haydons Park"
              width={1152}
              height={1536}
              sizes="(max-width: 768px) 88vw, 620px"
              priority
              style={{ width: "100%", maxWidth: "620px", height: "auto", borderRadius: "8px", margin: "0 auto 28px", display: "block" }}
            />
          )}
          {isCompleted && Number(matchId) === 8 && (
            <>
              <p style={styles.paragraph}>
                {match.competition} · {date} · {match.venue} · Half-time: 0–0
              </p>
              <Image src="/matches/8/larkhall-action.jpg"
                alt="Bristol City in action against Larkhall City at Clapham Common"
                width={1600} height={1255} sizes="(max-width: 768px) 88vw, 850px"
                priority style={{ width: "100%", height: "auto", borderRadius: "8px", marginBottom: "28px" }} />
            </>
          )}
          {isCompleted && (match.match_report ? (
            match.match_report
              .split("\n")
              .filter((paragraph) => paragraph.trim() !== "")
             .map((paragraph, index) => (
  <div key={index}>
    {Number(matchId) === 8 && index === 0 ? (
      <h2 style={{ margin: "0 0 24px", lineHeight: 1.2 }}>{paragraph}</h2>
    ) : (
      <p style={styles.paragraph}>
        {Number(matchId) === 8 && paragraph.includes("brand-new Bristol City kit for the first time") ? (
          <>{paragraph.split("brand-new Bristol City kit")[0]}<Link href="/news/scott-murray-new-kit" style={{ color: "#e31b23" }}>brand-new Bristol City kit</Link>{paragraph.split("brand-new Bristol City kit")[1]}</>
        ) : paragraph}
      </p>
    )}
    {Number(matchId) === 14 && paragraph.includes("Jack Smith then made amends") && (
      <figure style={{ margin: "0 auto 28px", maxWidth: "420px" }}>
        <video controls playsInline preload="metadata" aria-label="Jack Smith’s headed goal"
          style={{ display: "block", width: "100%", aspectRatio: "512 / 910", background: "#111" }}>
          <source src="/matches/14/smithy-header.mp4" type="video/mp4" />
        </video>
        <figcaption>Smithy rises highest to head home Cam’s corner.</figcaption>
      </figure>
    )}
    {Number(matchId) === 8 && paragraph.includes("brand-new Bristol City kit for the first time") && (
      <figure style={{ margin: "0 0 28px" }}>
        <Image src="/matches/8/larkhall-squad.jpg"
          alt="BCFC London line up in their new Bristol City kit before the Larkhall City match"
          width={1536} height={1152} sizes="(max-width: 768px) 88vw, 850px"
          style={{ width: "100%", height: "auto", borderRadius: "8px", display: "block" }} />
        <figcaption style={{ color: "#666", fontSize: "14px", lineHeight: 1.5, marginTop: "10px" }}>
          BCFC London line up in their brand-new Bristol City kit, arranged with the help of club legend Scott Murray and Downing Street.
        </figcaption>
      </figure>
    )}

    {Number(matchId) === 5 &&
      paragraph.includes("Witse Konings was brought down inside the area") &&
      paragraph.includes("Ben Earle stepped up and calmly converted") && (
        <video
          controls
          playsInline
          preload="metadata"
          style={{
            width: "100%",
            maxWidth: "700px",
            borderRadius: "8px",
            margin: "10px 0 25px",
            display: "block",
          }}
        >
          <source src="/junction-elite-ben-earle-penalty.mp4" type="video/mp4" />
        </video>
      )}

    {paragraph.includes("smashed an effort against the crossbar") && (
      <video
        controls
        playsInline
        preload="metadata"
        style={{
          width: "100%",
          maxWidth: "700px",
          borderRadius: "8px",
          margin: "10px 0 25px",
          display: "block",
        }}
      >
        <source src="/hayes-crossbar-web.mp4" type="video/mp4" />
      </video>
    )}

{paragraph.includes("Ben Earle stepped up and made no mistake") && (
  <video
    controls
    playsInline
    preload="metadata"
    style={{
      width: "100%",
      maxWidth: "700px",
      borderRadius: "8px",
      margin: "10px 0 25px",
      display: "block",
    }}
  >
    <source
      src="/WhatsApp Video 2026-09-20 at 13.36.44.mp4"
      type="video/mp4"
    />
  </video>
)}     

{paragraph.includes("Sayer was there to slot home for 3-1") && (
  <video
    controls
    playsInline
    preload="metadata"
    style={{
      width: "100%",
      maxWidth: "700px",
      borderRadius: "8px",
      margin: "10px 0 25px",
      display: "block",
    }}
  >
    <source
      src="/WhatsApp Video 2026-09-20 at 13.38.02.mp4"
      type="video/mp4"
    />
  </video>
)}
{paragraph.includes("bottom corner with his left foot") && (
  <video
    controls
    playsInline
    preload="metadata"
    style={{
      width: "100%",
      maxWidth: "700px",
      borderRadius: "8px",
      margin: "10px 0 25px",
      display: "block",
    }}
  >
    <source src="/hayes-goal-web.mp4" type="video/mp4" />
  </video>
)}
  </div>
))
          ) : (
            Number(matchId) === 12 ? null : <p>Match report coming soon.</p>
          ))}
        </div>

            {isCompleted && (<>
            {!isWalkover && (<>
            <div style={{ marginTop: "45px", paddingTop: "30px", borderTop: "1px solid #ddd" }}>
  <div
    style={{
      color: "#e31b23",
      fontSize: "12px",
      fontWeight: "900",
      letterSpacing: "2px",
      marginBottom: "8px",
    }}
  >
    MAN OF THE MATCH
  </div>

  <h2 style={{ marginTop: 0 }}>Vote for your MOTM</h2>

<MotmVote
  votingCandidates={votingCandidates}
  matchId={matchId}
  votingClosed={match.motm_voting_closed === true}
/>
</div>

       <div
  style={{
    marginTop: "45px",
    paddingTop: "30px",
    borderTop: "1px solid #ddd",
  }}
>
  <div
    style={{
      color: "#e31b23",
      fontSize: "12px",
      fontWeight: "900",
      letterSpacing: "2px",
      marginBottom: "8px",
    }}
  >
    MATCH FEES
  </div>


 <h2 style={{ marginTop: 0 }}>{fixturePaymentOpponent ? "Match Subs 💷" : "Pay your match fee"}</h2>

{fixturePaymentOpponent ? (
  <>
    <p style={{ marginBottom: "20px" }}>Please remember to pay your match subs for the {fixturePaymentOpponent} game.</p>
    {/^https:\/\/pay\.sumup\.com\/(?:b2c|r\/s)\/[a-z0-9]+$/i.test(match.sumup_link || "") ? (
      <a href={match.sumup_link} target="_blank" rel="noopener noreferrer" style={{
        display: "inline-block", background: "#e31b23", color: "#fff",
        padding: "13px 20px", borderRadius: "6px", fontWeight: "800", textDecoration: "none",
      }}>Pay Match Subs</a>
    ) : <p>The payment link is currently unavailable.</p>}
  </>
) : Number(matchId) === 8 ? (
  <div style={{ display: "grid", gap: "18px" }}>
    {[
      { amount: 5, label: "Substitutes who played less than 45 minutes", url: "https://pay.sumup.com/b2c/QUNOY4QC" },
      { amount: 10, label: "Starters and players who played more than 45 minutes", url: "https://pay.sumup.com/b2c/QY18AMZR" },
    ].map(({ amount, label, url }) => (
      <div key={amount}>
        <p style={{ margin: "0 0 10px", lineHeight: 1.5 }}>£{amount} — {label}</p>
        <a href={url} target="_blank" rel="noopener noreferrer" style={{
          display: "inline-block", background: "#e31b23", color: "#fff",
          padding: "13px 20px", borderRadius: "6px", fontWeight: "800", textDecoration: "none",
        }}>PAY £{amount} →</a>
      </div>
    ))}
    <p style={{ margin: 0, fontSize: "14px", color: "#666", lineHeight: 1.5 }}>
      If you played exactly 45 minutes or are unsure which fee applies, please check with the manager.
    </p>
  </div>
) : (<>
<p style={{ marginBottom: "20px" }}>
  Match fee — £10
</p>

<a
  href={Number(matchId) === 10
    ? match.sumup_link
    : Number(matchId) === 5
    ? "https://pay.sumup.com/b2c/Q0MQ0YKS"
    : "https://pay.sumup.com/b2c/QVVL7SH7"}
  target="_blank"
  rel="noopener noreferrer"
  style={{
    display: "inline-block",
    background: "#e31b23",
    color: "#fff",
    padding: "13px 20px",
    borderRadius: "6px",
    fontWeight: "800",
    textDecoration: "none",
  }}
>
  PAY £10 →
</a>
</>)}
</div>
            </>)}
        {nextMatch && <NextMatchCard match={nextMatch} />}
        {Number(matchId) === 8 && !nextMatch && (
          <div style={{ marginTop: "30px", paddingTop: "30px", borderTop: "1px solid #ddd" }}>
            <h2 style={{ color: "#e31b23", fontSize: "14px", letterSpacing: "2px" }}>NEXT MATCH</h2>
            <p>No upcoming fixtures are open for availability.</p>
          </div>
        )}
            </>)}

<Link href="/fixtures" style={styles.backLink}>
  ← Back to Fixtures
</Link>
          </section>

    </main>
  );
}

const styles = {
    page: {
    minHeight: "100vh",
    background: "#fff",
    fontFamily: "Arial, Helvetica, sans-serif",
    color: "#111",
  },

  header: {
    background: "#ffffff",
    padding: "22px 6%",
    display: "flex",
    justifyContent: "flex-start",
    alignItems: "center",
    borderBottom: "4px solid #e31b23",
    flexWrap: "wrap",
    gap: "20px",
  },

  headerBrand: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
  },

  headerBadge: {
    width: "70px",
    height: "70px",
    objectFit: "contain",
  },

  clubName: {
    fontWeight: "900",
    letterSpacing: "3px",
    fontSize: "25px",
    color: "#e31b23",
  },

  clubSub: {
    fontWeight: "800",
    letterSpacing: "2px",
    fontSize: "12px",
    marginTop: "4px",
  },

  nav: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    fontSize: "14px",
    fontWeight: "700",
    flexWrap: "wrap",
    marginLeft: "auto",
  },

  navLink: {
    textDecoration: "none",
    color: "#111",
    fontSize: "14px",
    fontWeight: "700",
  },

  loginButton: {
    background: "#e31b23",
    color: "white",
    border: 0,
    padding: "12px 18px",
    borderRadius: "6px",
    fontWeight: "800",
    cursor: "pointer",
    textDecoration: "none",
  },
  main: {
    minHeight: "100vh",
    background: "#fff",
    fontFamily: "Arial, Helvetica, sans-serif",
    color: "#111",
  },

  hero: {
    background: "#111",
    color: "#fff",
    padding: "55px 6%",
    borderBottom: "4px solid #e31b23",
  },

  heroInner: {
    maxWidth: "900px",
    margin: "0 auto",
  },

  eyebrow: {
    color: "#e31b23",
    fontWeight: "900",
    fontSize: "13px",
    letterSpacing: "2px",
    marginBottom: "12px",
  },

  title: {
    fontSize: "clamp(32px, 6vw, 58px)",
    lineHeight: "1.05",
    margin: "0 0 15px",
    fontWeight: "900",
  },

  fullTime: {
    fontSize: "12px",
    fontWeight: "900",
    letterSpacing: "2px",
  },

  previewSection: {
    background: "#f4f4f4",
    padding: "45px 6% 20px",
  },

  previewCard: {
    maxWidth: "760px",
    margin: "0 auto",
    padding: "clamp(22px, 5vw, 40px)",
    background: "#fff",
    borderRadius: "14px",
    boxShadow: "0 20px 55px rgba(0,0,0,0.12)",
  },

  previewLabel: {
    color: "#e31b23",
    fontSize: "12px",
    fontWeight: "900",
    letterSpacing: "2px",
  },

  previewCompetition: {
    color: "#777",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "0.3px",
    marginTop: "7px",
  },

  previewTeams: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
    alignItems: "center",
    gap: "clamp(8px, 3vw, 25px)",
    textAlign: "center",
    margin: "35px 0 28px",
  },

  previewTeam: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    minWidth: 0,
    fontSize: "clamp(14px, 2.5vw, 19px)",
    lineHeight: 1.3,
  },

  previewClubBadge: {
    width: "clamp(62px, 12vw, 90px)",
    height: "clamp(62px, 12vw, 90px)",
    borderRadius: "50%",
    objectFit: "cover",
  },

  previewOpponentBadge: {
    width: "clamp(62px, 12vw, 90px)",
    height: "clamp(62px, 12vw, 90px)",
    borderRadius: "50%",
    background: "#d71920",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontWeight: "900",
    fontSize: "clamp(18px, 4vw, 25px)",
  },

  previewHomeAway: {
    color: "#999",
    fontSize: "10px",
    fontWeight: "900",
    letterSpacing: "1px",
  },

  previewVersus: {
    color: "#999",
    fontWeight: "900",
    fontSize: "18px",
  },

  previewInfo: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "9px",
    borderTop: "1px solid #eee",
    paddingTop: "23px",
    textAlign: "center",
    fontSize: "15px",
    lineHeight: 1.5,
  },

  previewType: {
    background: "#111",
    color: "#fff",
    borderRadius: "5px",
    textAlign: "center",
    fontWeight: "900",
    fontSize: "12px",
    letterSpacing: "1px",
    padding: "12px",
    marginTop: "24px",
  },

  previewSquad: {
    borderTop: "1px solid #ddd",
    marginTop: "30px",
    paddingTop: "28px",
  },

  previewSquadHeading: {
    color: "#e31b23",
    fontSize: "14px",
    fontWeight: "900",
    letterSpacing: "2px",
    textAlign: "center",
    margin: "0 0 24px",
  },

  previewSquadGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "9px 22px",
    fontSize: "clamp(13px, 2vw, 16px)",
    lineHeight: 1.5,
  },

  previewMatchdayGraphic: {
    display: "block",
    width: "100%",
    height: "auto",
    borderRadius: "8px",
    marginTop: "20px",
  },

  previewIntroduction: {
    textAlign: "left",
    lineHeight: 1.65,
    margin: "0 0 12px",
  },

  previewPlayer: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    minWidth: 0,
  },

  previewPlayerPhoto: {
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    objectFit: "cover",
    flexShrink: 0,
  },

  previewPlayerInitials: {
    display: "grid",
    placeItems: "center",
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    background: "#eee",
    fontSize: "11px",
    fontWeight: "bold",
    flexShrink: 0,
  },

  content: {
    maxWidth: "850px",
    margin: "0 auto",
    padding: "45px 6% 70px",
  },

  report: {
    fontSize: "17px",
    lineHeight: "1.8",
  },

  paragraph: {
    margin: "0 0 24px",
  },

  backLink: {
    display: "inline-block",
    marginTop: "25px",
    color: "#e31b23",
    fontWeight: "800",
    textDecoration: "none",
  },
    footer: {
    background: "#111",
    color: "#fff",
    padding: "30px 6%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "30px",
    flexWrap: "wrap",
  },

  footerClub: {
    fontWeight: "900",
    letterSpacing: "3px",
    fontSize: "18px",
    color: "#e31b23",
  },

  footerSub: {
    fontWeight: "800",
    letterSpacing: "2px",
    fontSize: "10px",
    marginTop: "4px",
  },

  footerSponsor: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  sponsorLabel: {
    fontSize: "9px",
    fontWeight: "800",
    letterSpacing: "1px",
  },

  sponsorImage: {
    height: "45px",
    width: "auto",
    objectFit: "contain",
  },

  copyright: {
    fontSize: "11px",
    opacity: 0.7,
  },
};

