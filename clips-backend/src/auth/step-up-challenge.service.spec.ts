import { HttpStatus, UnauthorizedException } from '@nestjs/common';
import {
  StepUpChallengeService,
  STEP_UP_CHALLENGE_TTL_SECONDS,
} from './step-up-challenge.service';
import { AuthController } from './auth.controller';

/** Minimal in-memory stand-in for RedisService's safe wrappers. */
function makeRedis(available = true) {
  const store = new Map<string, { value: string; expiresAt: number }>();
  const live = (key: string) => {
    const entry = store.get(key);
    if (entry && entry.expiresAt <= Date.now()) {
      store.delete(key);
      return undefined;
    }
    return entry;
  };
  return {
    isAvailable: jest.fn(() => available),
    setex: jest.fn(async (key: string, seconds: number, value: string) => {
      store.set(key, { value, expiresAt: Date.now() + seconds * 1000 });
    }),
    get: jest.fn(async (key: string) => live(key)?.value ?? null),
    del: jest.fn(async (key: string) => (live(key) && store.delete(key) ? 1 : 0)),
  };
}

const BACKENDS: Array<[string, boolean]> = [
  ['Redis', true],
  ['in-memory fallback', false],
];

describe('StepUpChallengeService', () => {
  afterEach(() => jest.useRealTimers());

  it('issues challenges with a TTL of at most 5 minutes', async () => {
    const service = new StepUpChallengeService(makeRedis() as any);
    const before = Date.now();
    const issued = await service.issue(1);

    expect(STEP_UP_CHALLENGE_TTL_SECONDS).toBeLessThanOrEqual(300);
    expect(issued.ttlSeconds).toBe(STEP_UP_CHALLENGE_TTL_SECONDS);
    expect(new Date(issued.expiresAt).getTime() - before).toBeLessThanOrEqual(300_000 + 1000);
    expect(issued.challenge).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each(BACKENDS)('accepts a challenge once and rejects re-use (%s)', async (_label, available) => {
    const service = new StepUpChallengeService(makeRedis(available) as any);
    const { challenge } = await service.issue(42);

    await expect(service.consume(42, challenge)).resolves.toBeUndefined();
    await expect(service.consume(42, challenge)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each(BACKENDS)('rejects a challenge after it expires (%s)', async (_label, available) => {
    jest.useFakeTimers();
    const service = new StepUpChallengeService(makeRedis(available) as any);
    const { challenge } = await service.issue(7);

    jest.advanceTimersByTime(STEP_UP_CHALLENGE_TTL_SECONDS * 1000 + 1);

    await expect(service.consume(7, challenge)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each(BACKENDS)('rejects a challenge issued to another user and burns it (%s)', async (_label, available) => {
    const service = new StepUpChallengeService(makeRedis(available) as any);
    const { challenge } = await service.issue(1);

    await expect(service.consume(2, challenge)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.consume(1, challenge)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects unknown or empty challenges', async () => {
    const service = new StepUpChallengeService(makeRedis() as any);

    await expect(service.consume(1, 'deadbeef')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.consume(1, '')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('lets only one of two concurrent redemptions succeed', async () => {
    const service = new StepUpChallengeService(makeRedis() as any);
    const { challenge } = await service.issue(5);

    const results = await Promise.allSettled([
      service.consume(5, challenge),
      service.consume(5, challenge),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
  });
});

describe('AuthController step-up endpoints', () => {
  function makeController() {
    const service = new StepUpChallengeService(makeRedis() as any);
    const controller = new AuthController(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      service,
    );
    return controller;
  }

  it('returns 401 when the same challenge token is re-used', async () => {
    const controller = makeController();
    const req = { user: { id: 99 }, headers: {} };

    const { challenge } = await controller.issueStepUpChallenge(req);
    await expect(controller.verifyStepUpChallenge(req, challenge)).resolves.toMatchObject({
      verified: true,
    });

    const replay = controller.verifyStepUpChallenge(req, challenge);
    await expect(replay).rejects.toBeInstanceOf(UnauthorizedException);
    await replay.catch((err: UnauthorizedException) =>
      expect(err.getStatus()).toBe(HttpStatus.UNAUTHORIZED),
    );
  });
});
