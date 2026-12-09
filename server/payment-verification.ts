export function assertPeacefulVerifiedPayment(input: {
  transactionId: string;
  txRef: string;
  amount: number;
  customerEmail: string;
  expectedSubaccountId?: string | null;
  verified: { id: string | number; status: string; tx_ref: string; amount: number; currency: string; charged_amount?: number; customer?: { email?: string }; subaccount_id?: string };
}) {
  const { verified } = input;
  if (!/^[1-9]\d*$/.test(input.transactionId) || String(verified.id) !== input.transactionId) throw new Error('Flutterwave transaction ID mismatch.');
  if (verified.status.toLowerCase() !== 'successful' || verified.tx_ref !== input.txRef) throw new Error('Flutterwave payment reference or status mismatch.');
  if (!Number.isSafeInteger(input.amount * 100) || Number(verified.amount) !== input.amount || verified.currency.toUpperCase() !== 'NGN') throw new Error('Flutterwave amount or currency mismatch.');
  if (verified.customer?.email && verified.customer.email.trim().toLowerCase() !== input.customerEmail.trim().toLowerCase()) throw new Error('Flutterwave customer mismatch.');
  if ((verified.subaccount_id || null) !== (input.expectedSubaccountId || null)) throw new Error('Flutterwave subaccount mismatch.');
  return true;
}
