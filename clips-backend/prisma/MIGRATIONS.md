# Prisma migration and rollback strategy

Every migration must ship with a rollback file beside it:

- Prisma directories: `migrations/<name>/rollback.sql`
- Standalone SQL files: `prisma/rollback-<name>.sql`

## Deployment order

1. Deploy application code compatible with the new schema.
2. Run `npx prisma migrate deploy` from `clips-backend`.
3. Run the migration verification and smoke checks.
4. Use the matching rollback only after stopping new writes and backing up the database.

## Migration inventory

| Migration | Rollback | Notes |
| --- | --- | --- |
| `migrations/add_stellar_payment_method.sql` | `rollback-add_stellar_payment_method.sql` | Removes the payment method index and column. |
| `migrations/encrypt_user_platform_tokens.sql` | `rollback-encrypt_user_platform_tokens.sql` | Application-level token migration; disable encryption handling on rollback. |

## Legacy migration-directory inventory

The following Prisma migration directories are covered by the documented
database snapshot/maintenance rollback procedure in this file:

- `20250329_add_royalty_bps_to_clip`
- `202603292220_add_clip_metadata_uri`
- `20260429_add_clip_post`
- `20260527_add_stellar_wallet_to_user`
- `20260530_add_earning_soft_delete`
- `20260531_add_payout_method`
- `20260601_add_monthly_earning_and_payout_fields`
- `20260624_add_video_metadata_and_payout_external_tx`
- `20260625_add_subscription_revenue`
- `20260724_clip_royalty_and_mint_fields`
- `20260824_add_payout_receipt`
- `20260824_add_payout_retry_fields_and_leaderboard`
- `20260824_soft_delete_and_financial_features`
- `20260825_add_multi_currency_fields`
- `20260825_add_payout_review_fields`
- `20260827_add_daily_earnings_aggregation`
- `20260828163120_add_nft_mint_status`
- `20260828_add_selected_field_to_clip`
- `20260829_add_tracked_transaction`
- `20260829_nft_transfer_history_and_metadata_refresh`
- `20260829_soroban_royalty_indexer`
- `20260927_earning_reporting_indexes`
- `20260927_earning_soft_delete_indexes`
- `20260928_contract_pause_timelock`
- `20260928_nft_collections`
- `20261019_wallet_mint_cooldown`
- `20261020105000_add_stellar_payout_confirmation_tracking`
- `20261119000000_add_user_username`
- `20261119_add_contract_pause_schedule`
- `20261119_monthly_earning_currency_unique`
- `20261119_user_profile_fields`
- `20261120_add_payout_reviewed_by`
- `20261120_monthly_earning_currency_unique`
- `20261122_add_api_keys`
- `20261122_add_api_keys_and_webhook_subscriptions`
- `20261124_add_clip_soft_delete`
- `add_clip_update_fields`
- `add_nft_fields_to_clip`
