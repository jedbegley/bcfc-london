export function usesPlayerAwardHomepageFeature(article) {
  return article?.category === 'PLAYER OF THE MONTH' &&
    article.image_url === '/potm-generic.jpg';
}

export function playerAwardHomepageFeature(article, photo) {
  return {
    title: article.title,
    image: photo || article.image_url,
    imageAlt: photo ? article.title : article.preview_title,
    imageFit: photo ? 'cover' : 'contain',
  };
}
