# Gate 5 hero run: one agent, one wallet, accepted then refused

Real Concordium **testnet** run on Fri Dec 4, 2026, paid in test CCD. **Every check passed, on the first attempt.** `app/spike/23-hero-run.mjs` did the deposit, the revoke and the refusal with no human step. The agent was set up just before, with separate scripts. The broker and the agent ran on localhost.

Full record, with both x402 payloads and both HTTP answers: `gate5-hero-run.json`.

## Who

| | |
| --- | --- |
| Agent | **Second Signature demo agent**, #1741 |
| Badge | `JyP9XkoQHhjB7n1rU8zeW` (`badge_valid` was true before the revoke and is false now) |
| Payer wallet | `3tRyo1ksZ9cxqJX4g5iGTen3DHRQW4eu5eiMpb88cJ7Z2MEr8y`. None of our other agents uses it |
| Broker (receives the deposit and pays the fee) | `3W9zHpD6V26aSDT5Qin9rok6gQ4eZ4ymNi76yFZ2CJP9cBJxzJ` |
| Owner | `462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ` |
| Amount, both payments | **1 CCD** (1000000 microCCD) |

## What happened

| Step | PT | UTC |
| --- | --- | --- |
| First deposit sent | 5:03:27.955 AM | 13:03:27.955 |
| **Accepted, HTTP 200** | 5:03:37.212 AM | 13:03:37.212 |
| Agent has signed its next deposit | 5:03:39.686 AM | 13:03:39.686 |
| **Revoke submitted** | 5:03:40.844 AM | 13:03:40.844 |
| Revoke's block time | 5:03:42.605 AM | 13:03:42.605 |
| **Revoke seen finalized** | 5:03:45.237 AM | 13:03:45.237 |
| Next deposit sent to the broker | 5:03:45.238 AM | 13:03:45.238 |
| **Refused, HTTP 403** | 5:03:45.891 AM | 13:03:45.891 |

- Revoke submitted to seen finalized: **4.393 s**
- Revoke seen finalized to refusal: **0.654 s**
- Revoke submitted to refusal: **5.047 s**

**The refused payment was signed about a second before the revoke, and sent after it.** The broker gives a revoked agent no payment terms, so the agent has to get them while it is still Active. x402's own verify step called that payment valid before the revoke and again after the refusal. Only the broker's `status` check failed.

## Signatures (hex)

**Accepted payment**
- Agent (sender): `38bccf786ec849b41b0c512ec7f602e7d1ceb1e38980b11bc0ae9093046a940d4b5bf19928e3139774a373967c29a0dac04fe5d3ea5a2cbd73aa1e839f294907`
- Broker (sponsor): `f12e983d26c926fa036570154d0b97e3646a824774a21e60cd4cc1ebd2278964e52fb9b80ea9a7eaf9131ad0738b794d68ee516af7dc1d0e4d7f650c556ffe0a`

**Refused payment**
- Agent (sender): `8b5ef519979598e1ecfd109bbc15cdbeddf6a213b6352eb2f00ef6cfef2df9d286dc29819d0339b16111e65e62b50341b4f3202902ade2479ca48c4f5ce26805`
- Broker (sponsor): **none. The broker never signed it.** It was never submitted, so it has no transaction hash.

## The refusal moved nothing

| Read | PT | Payer `accNonce` | Payer CCD | Broker CCD |
| --- | --- | --- | --- | --- |
| Before the accepted deposit | 5:03:27.033 AM | 1 | 20 | 19,966.751177 |
| After the accepted deposit | 5:03:38.834 AM | 2 | 19 | 19,962.424308 |
| Right after the refusal | 5:03:46.617 AM | 2 | 19 | 19,962.424308 |
| 20 s after the refusal | 5:04:06.691 AM | 2 | 19 | 19,962.424308 |

After the revoke, the broker made 0 signatures and 0 submissions. The refused payment expired at 13:08:34 UTC. A separate read at 13:16:13 UTC (not in the JSON) still showed nonce 2 and 19 CCD, so it can no longer be used.

The broker's balance fell in the accepted deposit because it received 1 CCD and paid the 5.326869 CCD fee.

## Registry

| | `is_active` | `badge_valid` |
| --- | --- | --- |
| Before | `{"exists": true, "status": "Active", "active": true}` | true |
| After | `{"exists": true, "status": "Revoked", "active": false}` | false |

Agent #1735 was read before and after: still Active, `badge_valid` true.

## HTTP answers (shortened; full bodies in the JSON)

Accepted, **200**:

```json
{
  "deposit": "accepted",
  "agentId": "1741",
  "amountMicroCcd": "1000000",
  "payer": "3tRyo1ksZ9cxqJX4g5iGTen3DHRQW4eu5eiMpb88cJ7Z2MEr8y",
  "transaction": "fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6"
}
```

Refused, **403**:

```json
{
  "deposit": "refused",
  "agentId": "1741",
  "stage": "on-request",
  "failed": ["status"],
  "brokerSignature": null,
  "checks": { "status": { "ok": false, "is": "Revoked", "mustBe": "Active" } }
}
```

## Transactions

| What | Hash (opens ccdscan) | Block time, PT |
| --- | --- | --- |
| Open the payment wallet (owner's identity, credential 2) | [`78b5c75c009cf898c64c126f1ca54b4b5e1db005a1858bf20757c18372483d9f`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=78b5c75c009cf898c64c126f1ca54b4b5e1db005a1858bf20757c18372483d9f) | not recorded |
| Fund it with 20 CCD from the owner | [`18b299f5d398f1ff591ad7f9cf6875439278cffd05806b7c588981a9cbf28b06`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=18b299f5d398f1ff591ad7f9cf6875439278cffd05806b7c588981a9cbf28b06) | 5:01:08 AM |
| Register the agent | [`d2463343e5a7f8d9271f0e1a24909636bc96fc3be9fb2e4e4ccf9dbea244ca4a`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d2463343e5a7f8d9271f0e1a24909636bc96fc3be9fb2e4e4ccf9dbea244ca4a) | 5:01:20 AM |
| Set the agent's wallet | [`f33f986eba324e94452a14bb3b4f469e48d0291af66c1ea28a58c26020da95f1`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f33f986eba324e94452a14bb3b4f469e48d0291af66c1ea28a58c26020da95f1) | 5:01:32 AM |
| Pin the card (setAgentURI) | [`a02bf7b3f690cf2558dfcf550f3f4df68ba54c304d517ed83177b9b706dd03d6`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=a02bf7b3f690cf2558dfcf550f3f4df68ba54c304d517ed83177b9b706dd03d6) | 5:02:08 AM |
| **Accepted deposit** | [`fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=fd81ab73fcd3a413fdc12a388f88aad6b2a58987b2da38422926dce8627fe5e6) | 5:03:32 AM |
| **Revoke** | [`22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8`](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=22526a69d090668dab5e758e0a3908b9b5a25af73780c6d8037ae9cfe72a65f8) | 5:03:42 AM |

The wallet proxy reports all seven as finalized and successful. I also opened the funding, setAgentURI and revoke pages on ccdscan, and each shows "Success". The other four pages timed out in this machine's headless browser, so open them once before using them on screen.

## Limits

- **The wallet holds 19 CCD.** It could still pay its own fee and send CCD elsewhere, so don't say "the wallet can't move without the broker".
- **Agent #1741 is now revoked for good.** Don't show the official badge beside it as if it were current. Another take needs another agent.
- **One run.** "Seen finalized" comes from polling every 0.2 s plus network time. It is not the block time.
