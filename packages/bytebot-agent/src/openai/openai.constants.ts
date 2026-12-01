import { BytebotAgentModel } from 'src/agent/agent.types';

export const OPENAI_MODELS: BytebotAgentModel[] = [
  {
    provider: 'openai',
    name: 'gpt-6.2-astra',
    title: 'GPT-6.2 Astra',
  },
  {
    provider: 'openai',
    name: 'gpt-6.2-sol',
    title: 'GPT-6.2 Sol',
  },
];

export const DEFAULT_MODEL = OPENAI_MODELS[0];
