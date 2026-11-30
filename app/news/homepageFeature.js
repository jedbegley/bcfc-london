export function usesPlayerAwardHomepageFeature(article) {
  return article?.category === 'PLAYER OF THE MONTH' &&
    article.image_url === '/potm-generic.jpg';
}

export function playerAwardHomepageFeature(article, photo) {
  const isNovemberAward = article.slug === 'november-player-of-the-month-2026';
  const title = isNovemberAward
    ? 'James Hayes is November’s Player of the Month 🏆'
    : article.title;
  return {
    title,
    summary: isNovemberAward
      ? 'James scored three goals and set up another in City’s league wins over Haydons Park and Barnes Stormers.'
      : article.summary,
    image: photo || article.image_url,
    imageAlt: photo ? article.title : article.preview_title,
    imageFit: photo ? 'cover' : 'contain',
  };
}
