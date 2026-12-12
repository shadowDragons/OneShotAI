BEGIN;

CREATE TABLE IF NOT EXISTS public.ai_gateway_credentials (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  allow_images boolean NOT NULL DEFAULT false,
  requests_per_minute integer NOT NULL DEFAULT 6 CHECK (requests_per_minute > 0),
  requests_per_day integer NOT NULL DEFAULT 60 CHECK (requests_per_day > 0),
  minute_started_at timestamptz,
  minute_requests integer NOT NULL DEFAULT 0,
  day_started_at timestamptz,
  day_requests integer NOT NULL DEFAULT 0
);

ALTER TABLE public.ai_gateway_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_gateway_credentials FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.ai_gateway_credentials TO service_role;

CREATE OR REPLACE FUNCTION public.claim_ai_gateway_request(p_token_hash text, p_use_images boolean)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  credential public.ai_gateway_credentials%ROWTYPE;
  current_time_utc timestamptz;
  minute_start timestamptz;
  day_start timestamptz;
  used_this_minute integer;
  used_today integer;
BEGIN
  SELECT * INTO credential
  FROM public.ai_gateway_credentials
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 401;
  END IF;

  current_time_utc := pg_catalog.clock_timestamp();
  IF credential.revoked_at IS NOT NULL OR credential.expires_at <= current_time_utc THEN
    RETURN 401;
  END IF;

  IF p_use_images AND NOT credential.allow_images THEN
    RETURN 403;
  END IF;

  minute_start := pg_catalog.date_trunc('minute', current_time_utc, 'UTC');
  day_start := pg_catalog.date_trunc('day', current_time_utc, 'UTC');
  used_this_minute := CASE WHEN credential.minute_started_at = minute_start THEN credential.minute_requests ELSE 0 END;
  used_today := CASE WHEN credential.day_started_at = day_start THEN credential.day_requests ELSE 0 END;

  IF used_this_minute >= credential.requests_per_minute OR used_today >= credential.requests_per_day THEN
    RETURN 429;
  END IF;

  UPDATE public.ai_gateway_credentials
  SET minute_started_at = minute_start,
      minute_requests = used_this_minute + 1,
      day_started_at = day_start,
      day_requests = used_today + 1
  WHERE token_hash = p_token_hash;

  RETURN 200;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_ai_gateway_request(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_ai_gateway_request(text, boolean) TO service_role;

COMMIT;
