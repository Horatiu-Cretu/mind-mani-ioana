ALTER TABLE public.bookings ADD COLUMN instagram text;
COMMENT ON COLUMN public.bookings.instagram IS 'Instagram handle supplied by the client for booking contact.';