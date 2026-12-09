// The SDK pieces app/judge uses, re-exported from here so that every app resolves one copy of the Concordium and
// x402 packages: app/spike/node_modules (app/judge has no dependencies of its own).
export { AccountAddress, AttributesKeys, BlockHash, buildBasicAccountSigner, DataBlob, VerificationRequestV1, VerifiablePresentationV1 } from '@concordium/web-sdk'; // keep first, as in zk.mjs
export { Cbor, CborAccountAddress, CborMemo, TokenAmount, TokenId, TokenOperationType } from '@concordium/web-sdk/plt';
export { createAccountCommitmentInput, createAccountDID, Web3StatementBuilder } from '@concordium/web-sdk/web3-id';
export { ConcordiumHdWallet, getVerifiablePresentation } from '@concordium/web-sdk/wasm';
export { x402Client, x402HTTPClient } from '@x402/core/client';
export { x402Facilitator } from '@x402/core/facilitator';
export { x402HTTPResourceServer } from '@x402/core/http';
export { x402ResourceServer } from '@x402/core/server';
export { ExactConcordiumScheme as ExactConcordiumFacilitator } from '@x402/concordium/exact/facilitator';
export { ExactConcordiumScheme as ExactConcordiumServer } from '@x402/concordium/exact/server';
export { ed25519 } from '@noble/curves/ed25519';
// The product's owner and agent accounts (app/judge/lib/product): account deployment and transaction signing.
export {
  AccountTransactionType, CcdAmount, ContractAddress, Energy, getAccountTransactionHash, getSignature, Parameter, ReceiveName,
  SequenceNumber, serializeAccountTransaction, serializeTypeValue, signMessage, signTransaction, TransactionExpiry, verifyMessageSignature,
} from '@concordium/web-sdk';
export {
  buildSignedCredentialForExistingAccount, createCredentialPayload, getAccountAddress, getCredentialDeploymentTransactionHash,
  signCredentialTransaction,
} from '@concordium/web-sdk/wasm';
export { createAccountCommitmentInputWithHdWallet } from '@concordium/web-sdk/web3-id';
