import { Logger } from '@nestjs/common';

/**
 * Name of a form field real users never see or fill. Panels render it as a
 * visually hidden input; simple bots fill every field they find.
 */
export const HONEYPOT_FIELD = 'website';

export interface HoneypotCarrier {
  website?: string;
}

const logger = new Logger('Honeypot');

/** True when the hidden field was filled, i.e. the submitter is almost certainly a bot. */
export function isHoneypotFilled(body: HoneypotCarrier, route: string): boolean {
  const filled = typeof body.website === 'string' && body.website.trim().length > 0;
  if (filled) logger.warn(`Discarded a public submission with the hidden field filled (${route}).`);
  return filled;
}
