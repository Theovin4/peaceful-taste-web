import { Star } from 'lucide-react';
import { googleReviews } from '@/lib/seoContent';

export default function TestimonialsSection() {
  return (
    <section className="bg-background py-16 md:py-24">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-4xl font-bold text-foreground md:text-5xl">
            Verified Google Reviews
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Real review text from the Peaceful Taste Google Business Profile.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {googleReviews.map((review) => (
            <article
              key={review.name}
              className="glass-panel rounded-3xl p-6"
            >
              <div className="mb-4 flex gap-1" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={`h-5 w-5 ${index < review.rating ? 'fill-current text-accent' : 'text-muted-foreground/40'}`}
                  />
                ))}
              </div>

              <p className="mb-5 leading-7 text-muted-foreground">"{review.text}"</p>

              <div className="border-t border-border pt-4">
                <p className="font-semibold text-foreground">{review.name}</p>
                <p className="text-sm text-muted-foreground">{review.source}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
