import type { SessionValidationResult } from '$lib/server/auth';

declare global {
  namespace App {
    interface Locals {
      user: SessionValidationResult['user'];
      session: SessionValidationResult['session'];
    }
    interface PageState {
      openFolder?: string;   // desktop icon id of open folder overlay
      mediaItemId?: number;  // media_item id for lightbox
    }
  }
}

export {};
