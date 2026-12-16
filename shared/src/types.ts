/** The status shown for a task (R3). */
export type TaskStatus = 'overdue' | 'upcoming' | 'completed' | 'canceled';

/** Statuses the user sets by hand; overdue / upcoming are always derived from `due_at`. */
export type ManualStatus = 'completed' | 'canceled';

/**
 * A task, with the same fields as a row of `public.tasks`
 * (see supabase/migrations). Dates are ISO 8601 strings.
 */
export interface Task {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  due_at: string;
  manual_status: ManualStatus | null;
  is_critical: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  /**
   * Group the task belongs to (R8); null or missing = personal task.
   * Optional so mock data and tasks made before migration 2 stay valid.
   */
  group_id?: string | null;
}

/** A group (R8), with the same fields as a row of `public.groups`. */
export interface Group {
  id: string;
  name: string;
  owner_id: string;
  /** 10 upper-case hex characters, shared with the people who should join. */
  invite_code: string;
  created_at: string;
}

export type GroupRole = 'owner' | 'member';

/** A row of `public.group_members` with the member's profile. */
export interface GroupMember {
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
  profile: { display_name: string; email: string | null } | null;
}

/**
 * A category, with the same fields as a row of `public.categories`.
 * `user_id` is null for the predefined ones (Muncă, Școală, Sală).
 */
export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  color: string | null;
  created_at: string;
}
