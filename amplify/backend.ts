import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement, Effect } from 'aws-cdk-lib/aws-iam';
import { Stack } from 'aws-cdk-lib';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { processSegment } from './functions/processSegment/resource';

const backend = defineBackend({ auth, data, processSegment });

const { account } = Stack.of(backend.processSegment.resources.lambda);
const models = ['amazon.nova-micro-v1:0', 'amazon.nova-lite-v1:0'];

// Least privilege: InvokeModel on the two Nova models only (foundation model in
// any US region + the cross-region "us." inference profile in this account).
backend.processSegment.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    effect: Effect.ALLOW,
    actions: ['bedrock:InvokeModel'],
    resources: [
      ...models.map((m) => `arn:aws:bedrock:*::foundation-model/${m}`),
      ...models.map((m) => `arn:aws:bedrock:*:${account}:inference-profile/us.${m}`),
    ],
  }),
);
