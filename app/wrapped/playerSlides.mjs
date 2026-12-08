export function playerSlides(player) {
  const { firstName, appearances, goals, assists, motm, votes, fantasy, period } = player;
  const appearanceLabel = player.provisional ? 'Confirmed appearances' : 'Appearances';
  const metrics = (items) => items.filter(({ value }) => Number.isInteger(value) && value >= 0);
  const contributions = Number.isInteger(goals) && Number.isInteger(assists) ? goals + assists : null;
  const personality = assists >= 2 && assists > goals ? 'The Playmaker'
    : goals >= 2 && goals > assists ? 'The Finisher'
    : player.matchShare === 100 && appearances >= 3 ? 'The Ever-Present'
    : null;
  const slides = [
    { title: `${firstName}, this was your 2026`, label: period, theme: 'red' },
    { title: 'Part of the story', theme: 'photo', media: { type: 'image', src: '/join/cup-winners-west-ham.jpg', alt: 'BCFC London squad after the West Ham supporters cup win' } },
    { title: 'On the pitch', theme: 'cream', metrics: metrics([{ value: appearances, label: appearanceLabel }, { value: player.matchShare, label: '% of matches with a verified lineup' }]) },
    { title: 'Making an impact', theme: 'red', metrics: metrics([{value: goals, label: 'Recorded goals'}, {value: assists, label: 'Recorded assists'}, {value: contributions, label: 'Direct contributions'}]), body: player.provisional ? 'Recorded figures from the matches verified so far.' : 'Every appearance was part of our year.' },
  ];
  const recognition = metrics([{value: motm, label: 'MOTM awards'}, {value: votes, label: 'MOTM votes received'}, {value: fantasy, label: 'Recorded fantasy points'}]).filter(({value}) => value > 0);
  if (recognition.length) slides.push({ title: 'Recognised by the club', theme: 'gold', metrics: recognition });
  if (personality) slides.push({ title: personality, theme: 'gold', reveal: true, body: 'Your 2026 football personality' });
  slides.push({ title: 'Thanks for wearing the badge', body: 'See you on the pitch in 2027.', theme: 'black' });
  const summary = { title: `${firstName}’s 2026`, period, metrics: metrics([{value: appearances, label: appearanceLabel}, {value: goals, label: 'Goals'}, {value: assists, label: 'Assists'}]) };
  slides.push({ title: 'Your year in one frame', theme: 'red', summary: true, metrics: summary.metrics });
  return { slides, summary };
}
