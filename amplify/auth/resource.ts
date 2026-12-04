import { defineAuth } from '@aws-amplify/backend';

// Email login via Cognito. The identity pool (guest role) is enabled by default,
// which lets data rules use allow.guest() for no-signup judge access.
export const auth = defineAuth({
  loginWith: { email: true },
});
