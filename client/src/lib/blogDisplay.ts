function cleanTopicCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/\bnigerian\b/gi, 'Nigerian')
    .replace(/\blagos\b/gi, 'Lagos')
    .replace(/\bogun\b/gi, 'Ogun')
    .replace(/\bmagboro\b/gi, 'Magboro')
    .replace(/\barepo\b/gi, 'Arepo')
    .replace(/\bibafo\b/gi, 'Ibafo')
    .replace(/\bmowe\b/gi, 'Mowe');
}

export function getPublicBlogTitle(title: string) {
  const cleaned = cleanTopicCase(String(title || 'Peaceful Taste food guide'));
  const replaced = cleaned.replace(/popular Nigerian launch/gi, 'popular Nigerian lunch');

  if (/^popular Nigerian lunch$/i.test(replaced)) {
    return 'Popular Nigerian Lunch Ideas';
  }

  return replaced;
}

export function getPublicBlogExcerpt(excerpt: string, title = '') {
  const cleaned = String(excerpt || '').trim().replace(/\s+/g, ' ');
  const softened = cleaned
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/^A practical Peaceful Taste guide to (.+) for customers in /i, 'Peaceful Taste notes on $1 for customers in ')
    .replace(/\bexpert guide\b/gi, 'practical guide')
    .replace(/\bexpert tips and recommendations\b/gi, 'practical tips')
    .replace(/\bexpert tips\b/gi, 'practical tips');
  const repeatedFallback = softened.match(
    /^A practical Peaceful Taste food guide for customers thinking about (.+), freshness, meal planning and next-day delivery\.$/i
  );

  if (repeatedFallback) {
    const topic = cleanTopicCase(repeatedFallback[1]);
    return `Useful notes on ${topic} for customers planning meals, storage, and delivery within 12 to 24 hours after payment.`;
  }

  if (/^Elevate your Nigerian meal experience/i.test(softened)) {
    return 'Learn how to pair Nigerian meals with chilled drinks, pastries, and light snacks for a more balanced order.';
  }

  if (!softened && title) {
    return `Helpful Peaceful Taste notes on ${cleanTopicCase(title)} for Nigerian food, delivery planning, and everyday ordering.`;
  }

  return softened;
}

export function getPublicBlogContent(content: string) {
  return String(content || '')
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/\bexpert guide\b/gi, 'practical guide')
    .replace(/\bexpert tips and recommendations\b/gi, 'practical tips')
    .replace(/\bexpert tips\b/gi, 'practical tips');
}
