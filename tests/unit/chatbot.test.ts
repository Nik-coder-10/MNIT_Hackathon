import { describe, expect, it } from 'vitest';
import { matchIntent } from '@/lib/chatbot/intents';

describe('chatbot intents', () => {
  it('matches order tracking', () => {
    expect(matchIntent('Where is my order?').name).toBe('ORDER_TRACKING');
  });

  it('matches refunds', () => {
    expect(matchIntent('How do I get a refund?').name).toBe('REFUND');
  });

  it('matches cancellation', () => {
    expect(matchIntent('I want to cancel my purchase').name).toBe('CANCELLATION');
  });

  it('matches damaged product complaints', () => {
    expect(matchIntent('I received a damaged product').name).toBe('COMPLAINT');
  });

  it('matches human support', () => {
    expect(matchIntent('I want to talk to a human').name).toBe('HUMAN');
  });

  it('matches greetings', () => {
    expect(matchIntent('Hello there').name).toBe('GREETING');
  });

  it('falls back for unknown input with quick replies', () => {
    const intent = matchIntent('zxqv nonsense');
    expect(intent.name).toBe('FALLBACK');
    expect(intent.quickReplies.length).toBeGreaterThan(0);
  });

  it('never claims actions were taken', () => {
    for (const msg of ['track my order', 'refund please', 'cancel order']) {
      const r = matchIntent(msg).response.toLowerCase();
      expect(r).not.toContain('i have cancelled');
      expect(r).not.toContain('your refund has been processed');
    }
  });
});
