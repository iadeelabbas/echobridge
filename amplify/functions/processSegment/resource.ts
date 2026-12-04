import { defineFunction } from '@aws-amplify/backend';

export const processSegment = defineFunction({
  name: 'processSegment',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 20,
  memoryMB: 256,
});
