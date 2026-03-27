-- Allow faculty to send actionable correction notes back to students.
ALTER TABLE public.internships
ADD COLUMN IF NOT EXISTS verification_comment TEXT;
