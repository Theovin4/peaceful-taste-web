const ID = /^RS_[A-F0-9]{32}$/i;

export function peacefulTasteCheckoutSubaccount(env: NodeJS.ProcessEnv = process.env) {
  const mode = env.FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE || 'off';
  if (mode === 'off') return null;
  if (mode !== 'enforce') throw new Error('Unsupported subaccount routing mode');
  const id = env.FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_ID?.trim();
  if (!id || !ID.test(id)) throw new Error('Peaceful Taste subaccount is missing or invalid');
  if (env.FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_APPROVED_ID?.trim() !== id) throw new Error('Peaceful Taste subaccount is unverified');
  return id;
}

export function peacefulTasteSubaccountFields(env: NodeJS.ProcessEnv = process.env) {
  const id = peacefulTasteCheckoutSubaccount(env);
  return id ? { subaccounts: [{ id }] } : {};
}
