import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { RedisService } from '../redis/redis.service';

/** Step-up challenges expire after 5 minutes (matches STEP_UP_WINDOW_MS on the frontend). */
export const STEP_UP_CHALLENGE_TTL_SECONDS = 5 * 60;

export interface StepUpChallenge {
  challenge: string;
  /** ISO-8601 timestamp after which the challenge is rejected. */
  expiresAt: string;
  ttlSeconds: number;
}

/**
 * StepUpChallengeService
 *
 * Issues one-time challenge tokens for sensitive operations (step-up auth)
 * and redeems them with replay protection:
 *
 * - Each challenge is bound to the user it was issued to.
 * - Each challenge lives for at most STEP_UP_CHALLENGE_TTL_SECONDS.
 * - Each challenge is deleted on its first redemption, so presenting the same
 *   token again is rejected with 401.
 *
 * Only a SHA-256 hash of the token is stored. Challenges live in Redis; when
 * Redis is unavailable the service falls back to an in-process store instead
 * of failing open.
 */
@Injectable()
export class StepUpChallengeService {
  private readonly logger = new Logger(StepUpChallengeService.name);
  private readonly memory = new Map<string, { userId: string; expiresAt: number }>();

  constructor(private readonly redisService: RedisService) {}

  private keyFor(challenge: string): string {
    return `stepup:${createHash('sha256').update(challenge).digest('hex')}`;
  }

  /** Issue a fresh single-use challenge for `userId`. */
  async issue(userId: number | string): Promise<StepUpChallenge> {
    const challenge = randomBytes(32).toString('hex');
    const key = this.keyFor(challenge);
    const owner = String(userId);
    const expiresAtMs = Date.now() + STEP_UP_CHALLENGE_TTL_SECONDS * 1000;

    let stored = false;
    if (this.redisService.isAvailable()) {
      await this.redisService.setex(key, STEP_UP_CHALLENGE_TTL_SECONDS, owner);
      // setex swallows errors — read back to confirm the write landed.
      stored = (await this.redisService.get(key)) === owner;
    }
    if (!stored) {
      this.logger.warn('Redis unavailable — storing step-up challenge in memory');
      this.pruneMemory();
      this.memory.set(key, { userId: owner, expiresAt: expiresAtMs });
    }

    return {
      challenge,
      expiresAt: new Date(expiresAtMs).toISOString(),
      ttlSeconds: STEP_UP_CHALLENGE_TTL_SECONDS,
    };
  }

  /**
   * Redeem a challenge for `userId`. The challenge is invalidated whether or
   * not it belongs to the caller. Throws 401 when the challenge is unknown,
   * expired, already used, or issued to a different user.
   */
  async consume(userId: number | string, challenge: string): Promise<void> {
    if (typeof challenge !== 'string' || challenge.length === 0) {
      throw new UnauthorizedException('Invalid or expired step-up challenge');
    }

    const owner = await this.take(this.keyFor(challenge));
    if (owner === null || owner !== String(userId)) {
      throw new UnauthorizedException('Invalid or expired step-up challenge');
    }
  }

  /** Atomically read-and-delete a stored challenge; returns its owner or null. */
  private async take(key: string): Promise<string | null> {
    const entry = this.memory.get(key);
    if (entry) {
      this.memory.delete(key);
      return entry.expiresAt > Date.now() ? entry.userId : null;
    }

    if (!this.redisService.isAvailable()) return null;

    const owner = await this.redisService.get(key);
    if (owner === null) return null;
    // Only the request whose DEL actually removed the key wins, so two
    // concurrent redemptions of the same token can't both succeed.
    const deleted = await this.redisService.del(key);
    return deleted === 1 ? owner : null;
  }

  private pruneMemory(): void {
    if (this.memory.size < 10_000) return;
    const now = Date.now();
    for (const [k, v] of this.memory) {
      if (v.expiresAt <= now) this.memory.delete(k);
    }
  }
}
