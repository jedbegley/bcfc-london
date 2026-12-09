import { cache } from 'react';
import { newsClient } from '../news/published';

export const isWrappedPublished = cache(async () => {
  const { data, error } = await newsClient().from('wrapped_editions')
    .select('edition').eq('edition', 2026).eq('published', true).maybeSingle();
  return !error && Boolean(data);
});
