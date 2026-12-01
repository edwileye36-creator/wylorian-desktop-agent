import { BytebotAgentModel } from '../agent/agent.types';

export const GOOGLE_MODELS: BytebotAgentModel[] = [
  {
    provider: 'google',
    name: 'gemini-4-argon',
    title: 'Gemini 4 Argon',
    contextWindow: 1000000,
  },
  {
    provider: 'google',
    name: 'gemini-3.8-flash',
    title: 'Gemini 3.8 Flash',
  },
];

export const DEFAULT_MODEL = GOOGLE_MODELS[0];
