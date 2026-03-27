-- Decouple Bonafide from internship-bound form assumptions and simplify OD fields
UPDATE public.request_types
SET form_schema_json = '{"fields": []}'::jsonb
WHERE code = 'BONAFIDE';

UPDATE public.request_types
SET form_schema_json = '{"fields": []}'::jsonb
WHERE code = 'OD';
