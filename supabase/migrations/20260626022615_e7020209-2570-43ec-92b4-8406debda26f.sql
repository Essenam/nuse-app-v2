CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER TABLE public.email_unsubscribe_tokens
  ADD COLUMN IF NOT EXISTS token_hash text;

UPDATE public.email_unsubscribe_tokens
  SET token_hash = encode(extensions.digest(token, 'sha256'), 'hex')
  WHERE token_hash IS NULL;

ALTER TABLE public.email_unsubscribe_tokens
  ALTER COLUMN token_hash SET NOT NULL;

DROP INDEX IF EXISTS idx_unsubscribe_tokens_token;
CREATE UNIQUE INDEX IF NOT EXISTS idx_unsubscribe_tokens_token_hash
  ON public.email_unsubscribe_tokens(token_hash);

ALTER TABLE public.email_unsubscribe_tokens DROP COLUMN IF EXISTS token;