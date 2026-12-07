// One context per function instance (keys parsed once, one in-process lock shared by both routes in dev).
import { defaultContext } from './handlers.mjs';

let instance;
export const ctx = () => (instance ??= defaultContext());
