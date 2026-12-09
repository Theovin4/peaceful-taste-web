import { describe, expect, it } from 'vitest';
import { peacefulTasteSubaccountFields } from './flutterwave-subaccount';

const own = `RS_${'C'.repeat(32)}`;
const other = `RS_${'D'.repeat(32)}`;
describe('Peaceful Taste server subaccount routing', () => {
  it('leaves the existing checkout unchanged while routing is off', () => expect(peacefulTasteSubaccountFields({} as NodeJS.ProcessEnv)).toEqual({}));
  it('routes only to its approved server subaccount', () => expect(peacefulTasteSubaccountFields({ FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE: 'enforce', FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_ID: own, FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_APPROVED_ID: own, FLUTTERWAVE_FLY_LOGISTICS_SUBACCOUNT_ID: other } as NodeJS.ProcessEnv)).toEqual({ subaccounts: [{ id: own }] }));
  it('rejects missing, unverified, and malformed routing', () => {
    for (const env of [
      { FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE: 'enforce' },
      { FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE: 'enforce', FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_ID: own, FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_APPROVED_ID: other },
      { FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE: 'enforce', FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_ID: 'RS_WRONG', FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_APPROVED_ID: 'RS_WRONG' },
    ]) expect(() => peacefulTasteSubaccountFields(env as NodeJS.ProcessEnv)).toThrow();
  });
});
