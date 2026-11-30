-- Russian and Polish in the app: phone alerts are written in the phone's language.
alter table public.push_targets drop constraint if exists push_targets_lang_check;
alter table public.push_targets add constraint push_targets_lang_check check (lang in ('lt', 'en', 'ru', 'pl'));
