CREATE TABLE notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  user_id text,
  title text NOT NULL,
  message text,
  type text,
  related_id uuid,
  is_read boolean DEFAULT false,
  sender_user text
);