import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { processSegment } from '../functions/processSegment/resource';

const schema = a
  .schema({
    LiveRoom: a
      .model({
        roomCode: a.string().required(),
        title: a.string().required(),
        speakerName: a.string(),
        isActive: a.boolean().default(true),
        fullTranscript: a.string(),
        createdAt: a.datetime(),
      })
      .secondaryIndexes((i) => [i('roomCode')])
      .authorization((allow) => [
        allow.owner(),
        allow.guest().to(['create', 'read', 'update']),
        allow.authenticated().to(['read']),
      ]),

    ConceptCard: a
      .model({
        roomId: a.id().required(),
        term: a.string().required(),
        simpleExplanation: a.string().required(),
        analogy: a.string(),
        category: a.enum(['CONCEPT', 'ACTION_ITEM', 'QUESTION']),
        modelUsed: a.string(),
        contentHash: a.string(),
        createdAt: a.datetime(),
      })
      .secondaryIndexes((i) => [i('roomId')])
      .authorization((allow) => [
        allow.owner(),
        allow.guest().to(['create', 'read', 'update']),
        allow.authenticated().to(['create', 'read', 'update']),
      ]),

    // mode: "extract" -> Nova Micro (<=800 chars); "deep_simplify" | "takeaways" -> Nova Lite
    processSegment: a
      .query()
      .arguments({
        mode: a.string().required(),
        text: a.string().required(),
        term: a.string(),
      })
      .returns(a.json())
      .handler(a.handler.function(processSegment))
      .authorization((allow) => [allow.guest(), allow.authenticated()]),
  });

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'identityPool' },
});
