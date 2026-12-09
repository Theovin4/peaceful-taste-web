import {
  cloudinaryStorageEnabled,
  downloadCloudinaryRawJson,
} from '../server/cloudinary-storage';

const recordIds = [
  'peaceful-taste/catalog/current.json',
  'peaceful-taste/admin/management.json',
  'peaceful-taste/records/pending-checkouts.json',
  'peaceful-taste/records/orders.json',
  'peaceful-taste/records/inquiries.json',
];

if (!cloudinaryStorageEnabled()) {
  throw new Error('Cloudinary production credentials are required for storage migration.');
}

for (const publicIdWithExtension of recordIds) {
  const record = await downloadCloudinaryRawJson<unknown>(publicIdWithExtension);
  console.log(`${publicIdWithExtension}: ${record === null ? 'not present' : 'verified or migrated'}`);
}
