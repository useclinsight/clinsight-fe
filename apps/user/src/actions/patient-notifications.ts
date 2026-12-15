'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { patientApi } from '@/lib/patient-api';

export type NotificationActionResult = {
  success: boolean;
  message: string;
  markedIds?: string[];
};

const idSchema = z
  .string()
  .trim()
  .min(1, 'That notification could not be found.')
  .max(200, 'That notification could not be found.')
  .regex(/^[A-Za-z0-9_-]+$/, 'That notification could not be found.');

const idsSchema = z.array(idSchema).max(200, 'Too many notifications selected.');

const preferencesSchema = z.object({
  notify_on_complete: z.boolean(),
});

const unavailable = 'We couldn’t complete that request. Please try again.';

function friendlyMessage(message: string | undefined, status: number | undefined) {
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  return message?.trim() || unavailable;
}

function invalidInput() {
  return { success: false, message: 'Please check your selection and try again.' };
}

export async function markNotificationReadAction(
  input: unknown,
): Promise<NotificationActionResult> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  try {
    const result = await patientApi.markNotificationRead(parsed.data);
    if (!result.ok)
      return { success: false, message: friendlyMessage(result.message, result.status) };
    revalidatePath('/notifications');
    revalidatePath('/dashboard');
    return { success: true, markedIds: [parsed.data], message: 'Notification marked as read.' };
  } catch {
    return { success: false, message: unavailable };
  }
}

export async function markAllNotificationsReadAction(
  input: unknown,
): Promise<NotificationActionResult> {
  const parsed = idsSchema.safeParse(input);
  if (!parsed.success) return invalidInput();
  const ids = new Set(parsed.data);
  const markedIds: string[] = [];
  try {
    // Collect all unread pages before mutation, so marking read cannot shift pagination.
    let offset = 0;
    while (true) {
      const page = await patientApi.listNotifications(true, offset, 100);
      if (!page.ok) return { success: false, message: friendlyMessage(page.message, page.status) };
      const previous = ids.size;
      page.data.forEach((item) => {
        if (!item.is_read) ids.add(item.id);
      });
      if (page.data.length < 100 || (offset > 0 && previous === ids.size)) break;
      offset += page.data.length;
    }
    const all = [...ids];
    for (let index = 0; index < all.length; index += 20) {
      const batch = all.slice(index, index + 20);
      const results = await Promise.allSettled(
        batch.map((id) => patientApi.markNotificationRead(id)),
      );
      results.forEach((result, i) => {
        if (result.status === 'fulfilled' && result.value.ok) markedIds.push(batch[i]!);
      });
    }
    revalidatePath('/notifications');
    revalidatePath('/dashboard');
    return {
      success: markedIds.length === all.length,
      markedIds,
      message:
        markedIds.length === all.length
          ? 'Your notifications are now up to date. All previous alerts have been marked as read.'
          : 'Some notifications could not be marked as read. Please try again.',
    };
  } catch {
    return { success: false, markedIds, message: unavailable };
  }
}

export async function updateNotificationPreferenceAction(
  input: unknown,
): Promise<NotificationActionResult> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  try {
    const result = await patientApi.updatePreferences(parsed.data.notify_on_complete);
    if (!result.ok)
      return { success: false, message: friendlyMessage(result.message, result.status) };
    revalidatePath('/profile/notifications');
    return {
      success: true,
      message: parsed.data.notify_on_complete
        ? 'You’ll be notified when an analysis is ready.'
        : 'Analysis-ready notifications have been turned off.',
    };
  } catch {
    return { success: false, message: unavailable };
  }
}
