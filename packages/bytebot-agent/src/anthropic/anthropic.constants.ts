import { BytebotAgentModel } from '../agent/agent.types';

export const ANTHROPIC_MODELS: BytebotAgentModel[] = [
  {
    provider: 'anthropic',
    name: 'claude-opus-5-5',
    title: 'Claude Opus 5.5',
    contextWindow: 1000000,
  },
  {
    provider: 'anthropic',
    name: 'claude-sonnet-5-5',
    title: 'Claude Sonnet 5.5',
    contextWindow: 1000000,
  },
  {
    provider: 'anthropic',
    name: 'claude-haiku-5-5',
    title: 'Claude Haiku 5.5',
    contextWindow: 1000000,
  },
];

export const DEFAULT_MODEL = ANTHROPIC_MODELS[0];
