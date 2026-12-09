import type { ReactNode } from 'react';
import { CheckCircle, Clock, ReceiptText, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatNaira } from '@/lib/format';
import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';

type Action = {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'primary' | 'outline' | 'whatsapp';
};

type Detail = {
  label: string;
  value?: string;
};

interface BrandedOrderSuccessCardProps {
  badge: string;
  title: string;
  message: string;
  orderNumber?: string;
  amount?: number;
  paymentMethod: string;
  paymentStatus: string;
  reference?: string;
  customerName?: string;
  customerEmail?: string;
  deliveryLocation?: string;
  deliveryAddress?: string;
  confirmedAt?: string;
  actions: Action[];
}

function renderAction(action: Action) {
  const className =
    action.variant === 'whatsapp'
      ? 'w-full bg-emerald-500 text-white hover:bg-emerald-400'
      : action.variant === 'outline'
        ? 'w-full border-accent/40 bg-card/30 text-accent hover:bg-accent/10'
        : 'btn-primary w-full text-white';

  const button = (
    <Button onClick={action.onClick} variant={action.variant === 'outline' ? 'outline' : 'default'} className={className}>
      {action.icon}
      {action.label}
    </Button>
  );

  if (!action.href) {
    return button;
  }

  return (
    <a href={action.href} target="_blank" rel="noopener noreferrer">
      {button}
    </a>
  );
}

export default function BrandedOrderSuccessCard({
  badge,
  title,
  message,
  orderNumber,
  amount,
  paymentMethod,
  paymentStatus,
  reference,
  customerName,
  customerEmail,
  deliveryLocation,
  deliveryAddress,
  confirmedAt,
  actions,
}: BrandedOrderSuccessCardProps) {
  const detailGroups: Detail[] = [
    { label: 'Order Number', value: orderNumber },
    { label: 'Amount Paid', value: typeof amount === 'number' ? formatNaira(amount) : undefined },
    { label: 'Payment Method', value: paymentMethod },
    { label: 'Payment Status', value: paymentStatus },
    { label: 'Reference', value: reference },
    { label: 'Confirmed At', value: confirmedAt },
    { label: 'Customer', value: customerName },
    { label: 'Email', value: customerEmail },
    { label: 'Delivery Location', value: deliveryLocation },
    { label: 'Delivery Address', value: deliveryAddress },
  ].filter((item) => item.value);

  return (
    <Card className="glass-panel overflow-hidden border-0 p-0">
      <div className="relative overflow-hidden border-b border-border/60 bg-[radial-gradient(circle_at_20%_10%,rgba(214,169,109,0.28),transparent_32%),linear-gradient(135deg,rgba(63,107,34,0.35),rgba(13,18,20,0.96))] px-5 py-8 sm:px-8 md:px-10">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-accent/20 bg-accent/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 flex-none items-center justify-center overflow-hidden rounded-3xl border border-accent/30 bg-background/80 p-1.5 shadow-soft">
              <img
                src={PEACEFUL_TASTE_CONTACT.logoUrl}
                alt="Peaceful Taste logo"
                className="h-full w-full rounded-2xl object-cover"
                loading="eager"
                decoding="async"
              />
            </div>
            <div>
              <p className="mb-3 inline-flex rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">
                {badge}
              </p>
              <h1 className="max-w-2xl text-3xl font-bold leading-tight text-foreground sm:text-4xl">
                {title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                {message}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-emerald-100 md:w-64">
            <div className="flex items-start gap-3">
              <CheckCircle className="mt-0.5 h-5 w-5 flex-none text-emerald-300" />
              <div>
                <p className="text-sm font-semibold">Receipt ready</p>
                <p className="mt-1 text-xs leading-5 text-emerald-100/85">
                  Receipt generated and support details are ready.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 px-5 py-6 sm:px-8 md:grid-cols-[1.15fr_0.85fr] md:px-10 md:py-8">
        <div>
          <div className="mb-5 flex items-center gap-3">
            <ReceiptText className="h-5 w-5 text-accent" />
            <h2 className="text-xl font-bold text-foreground">Confirmation details</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {detailGroups.map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{item.label}</p>
                <p className="mt-2 break-words text-sm font-semibold leading-6 text-foreground">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-accent/20 bg-accent/10 p-5">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 flex-none text-accent" />
              <div>
                <p className="font-semibold text-foreground">Delivery note</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Orders are delivered within 12 to 24 hours after payment is made. Please keep your phone reachable for delivery confirmation.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-background/60 p-5">
            <div className="mb-4 flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 flex-none text-accent" />
              <div>
                <p className="font-semibold text-foreground">Need help?</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Contact Peaceful Taste with your order number if you need support.
                </p>
              </div>
            </div>
            <div className="text-sm leading-6 text-muted-foreground">
              <p>WhatsApp: {PEACEFUL_TASTE_CONTACT.phone}</p>
              <p>Email: {PEACEFUL_TASTE_CONTACT.email}</p>
            </div>
          </div>

          <div className="grid gap-3">
            {actions.map((action) => (
              <div key={action.label}>{renderAction(action)}</div>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-background/50 p-4 text-sm text-muted-foreground">
            <ShoppingBag className="h-5 w-5 flex-none text-accent" />
            <span>Thank you for choosing Peaceful Taste.</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
