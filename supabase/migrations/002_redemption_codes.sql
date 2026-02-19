-- Redemption codes table (if not already created)
-- Add used_by, used_at if your table doesn't have them

CREATE TABLE IF NOT EXISTS public.redemption_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('subscription', 'credits')),
  value INT NOT NULL,
  is_used BOOLEAN DEFAULT false,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: Only service role can read/write (no policies for anon/authenticated)
ALTER TABLE public.redemption_codes ENABLE ROW LEVEL SECURITY;

-- No policies = only service role can access
CREATE INDEX IF NOT EXISTS idx_redemption_codes_code ON public.redemption_codes(code);
CREATE INDEX IF NOT EXISTS idx_redemption_codes_is_used ON public.redemption_codes(is_used);

-- If your table already exists without used_by/used_at, run:
-- ALTER TABLE public.redemption_codes ADD COLUMN IF NOT EXISTS used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
-- ALTER TABLE public.redemption_codes ADD COLUMN IF NOT EXISTS used_at TIMESTAMPTZ;
