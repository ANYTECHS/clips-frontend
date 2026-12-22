# Backend scripts

Operational scripts for the ClipCash backend. Run every command from the
`clips-backend/` directory.

| Script | Purpose |
|---|---|
| [`export-openapi.ts`](export-openapi.ts) | Export the OpenAPI spec of the API |
| [`deploy.sh`](deploy.sh) | Shared Soroban NFT contract deployment driver |
| [`deploy-testnet.sh`](deploy-testnet.sh) | Deploy the NFT contract to Stellar testnet |
| [`deploy-mainnet.sh`](deploy-mainnet.sh) | Deploy the NFT contract to Stellar mainnet (public) |
| [`soroban-upgrade-inplace.sh`](soroban-upgrade-inplace.sh) | Upgrade or roll back the NFT contract in place (preferred) |
| [`soroban-upgrade.sh`](soroban-upgrade.sh) | Migrate the NFT contract to a new contract via an adapter |

## `export-openapi.ts`

Boots the Nest application without listening and writes the OpenAPI document
(the same one served by Swagger) to `openapi.json` in the current directory. Run it after changing controllers or
DTOs so the committed spec stays in sync.

**Environment variables:** the same ones the backend needs to boot `AppModule`
(database, Redis, JWT secrets, etc.).

```bash
npm run openapi:export
```

## `deploy.sh`

Deploys the compiled NFT contract WASM to the selected Stellar network, writes a
deployment record to `$ARTIFACT_DIR/deployment-<network>.json` and prints the
contract ID. Export that ID to the backend as `SOROBAN_NFT_CONTRACT_ID`.
Usually called through `deploy-testnet.sh` or `deploy-mainnet.sh`.

**Required environment variables:**

| Variable | Description |
|---|---|
| `SOROBAN_NFT_WASM` | Path to the compiled contract WASM |
| `STELLAR_NETWORK` | `testnet` or `public` |
| `STELLAR_SOURCE` | Secret seed or identity used to sign the deploy |

**Optional:**

| Variable | Description |
|---|---|
| `SOROBAN_RPC_URL` | Override the default RPC endpoint for the network |
| `ARTIFACT_DIR` | Where the deployment record is written (default `./deployments`) |
| `ALLOW_MAINNET_DEPLOY` | Must be `true` to deploy on `public` |

```bash
SOROBAN_NFT_WASM=./nft.wasm STELLAR_NETWORK=testnet STELLAR_SOURCE=... \
  ./scripts/deploy.sh
```

## `deploy-testnet.sh`

Wrapper around `deploy.sh` with `STELLAR_NETWORK=testnet`.

**Environment variables:** `SOROBAN_NFT_WASM`, `STELLAR_SOURCE` (plus the
optional ones of `deploy.sh`).

```bash
SOROBAN_NFT_WASM=./nft.wasm STELLAR_SOURCE=... ./scripts/deploy-testnet.sh
```

## `deploy-mainnet.sh`

Wrapper around `deploy.sh` with `STELLAR_NETWORK=public`. Run it only after an
approved testnet deployment.

**Environment variables:** `SOROBAN_NFT_WASM`, `STELLAR_SOURCE`,
`ALLOW_MAINNET_DEPLOY=true` (plus the optional ones of `deploy.sh`).

```bash
SOROBAN_NFT_WASM=./nft.wasm STELLAR_SOURCE=... ALLOW_MAINNET_DEPLOY=true \
  ./scripts/deploy-mainnet.sh
```

See [`docs/deployment.md`](../docs/deployment.md) for the full deployment flow.

## `soroban-upgrade-inplace.sh`

Upgrades the NFT contract in place (the contract ID does not change), or rolls
it back to a previous WASM hash. `upgrade` snapshots the contract state,
uploads the new WASM, calls `upgrade` and `migrate`, then refuses to report
success unless ownership, royalties and configuration are unchanged and
`version()` matches. Requires the Stellar CLI (`stellar`) on `PATH`.

**Required environment variables:**

| Variable | Mode | Description |
|---|---|---|
| `CONTRACT_ID` | both | Deployed NFT contract ID |
| `SOURCE_ACCOUNT` | both | Stellar CLI identity of the contract owner |
| `TARGET_WASM` | `upgrade` | Path to the new contract WASM |
| `EXPECTED_VERSION` | `upgrade` | `version()` the contract must report afterwards |
| `UPGRADE_ARTIFACT_DIR` | `upgrade` | Where state snapshots and reports are written |
| `PREVIOUS_WASM_HASH` | `rollback` | WASM hash to re-install |

**Optional:**

| Variable | Description |
|---|---|
| `STELLAR_NETWORK` | `testnet` (default) or `public` |
| `ALLOW_MAINNET_UPGRADE` | Must be `true` to run on `public` |
| `EXPECTED_WASM_HASH` | Fail if the uploaded WASM hash differs |
| `SAMPLE_TOKEN_IDS` | Space-separated token IDs whose owner and URI are checked |

```bash
CONTRACT_ID=C... SOURCE_ACCOUNT=owner TARGET_WASM=./nft.wasm \
  EXPECTED_VERSION=2 UPGRADE_ARTIFACT_DIR=./upgrade-artifacts \
  bash scripts/soroban-upgrade-inplace.sh upgrade

CONTRACT_ID=C... SOURCE_ACCOUNT=owner PREVIOUS_WASM_HASH=<hash> \
  bash scripts/soroban-upgrade-inplace.sh rollback
```

## `soroban-upgrade.sh`

Orchestrates a migration to a **new** contract when the storage layout cannot
be migrated in place. It calls a contract-specific adapter (not included in
this repository) to export, deploy, migrate and verify, and checks every step's
output. It does not change `SOROBAN_NFT_CONTRACT_ID`.

**Required environment variables:**

| Variable | Description |
|---|---|
| `CURRENT_VERSION` | Version of the source contract |
| `TARGET_VERSION` | Version of the target contract (must differ) |
| `SOURCE_CONTRACT_ID` | Contract ID to migrate from |
| `TARGET_WASM` | Path to the target contract WASM |
| `SOROBAN_UPGRADE_DRIVER` | Executable adapter implementing `export`, `deploy`, `migrate`, `verify` |
| `UPGRADE_ARTIFACT_DIR` | Where snapshots, deployment and verification reports are written |

**Optional:**

| Variable | Description |
|---|---|
| `STELLAR_NETWORK` | `testnet` (default) or `public` |
| `ALLOW_MAINNET_UPGRADE` | Must be `true` to run on `public` |

```bash
CURRENT_VERSION=1 TARGET_VERSION=2 SOURCE_CONTRACT_ID=C... \
  TARGET_WASM=./nft.wasm SOROBAN_UPGRADE_DRIVER=./upgrade-adapter \
  UPGRADE_ARTIFACT_DIR=./upgrade-artifacts \
  bash scripts/soroban-upgrade.sh
```

See [`docs/soroban-upgrades.md`](../docs/soroban-upgrades.md) for the full
upgrade runbook.

## Removed scripts

- `verify-deployment.sh` / `verify-deployment.ts` — removed: the "verification"
  compared hard-coded values against themselves and never queried the deployed
  contract, so it always passed. Use `soroban-upgrade-inplace.sh` (which reads
  the live contract state) or the Stellar CLI directly instead.
