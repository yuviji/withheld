import { Buffer } from 'buffer';
import SignClient from '@walletconnect/sign-client';

if (!globalThis.Buffer) globalThis.Buffer = Buffer;
if (!globalThis.global) globalThis.global = globalThis;

export { SignClient };
