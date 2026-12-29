-- =============================================================================
-- PantaMitra AI — Migration 003: Conversational Assistant Tables
-- Target: Supabase PostgreSQL (100% Free Tier compatible)
-- Tables: conversations, conversation_messages
-- Safe to re-run (idempotent)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 8. conversations (1:N with farmer_profiles; optional context link to field)
-- -----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  field_id uuid references public.fields(id) on delete set null,
  title text not null default 'New conversation'
    check (char_length(trim(title)) > 0),
  language text not null default 'en'
    check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversations add column if not exists field_id uuid
  references public.fields(id) on delete set null;

create index if not exists idx_conversations_farmer_updated
  on public.conversations (farmer_id, updated_at desc);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_conversations_immutable_owner on public.conversations;
create trigger trg_conversations_immutable_owner
  before update on public.conversations
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.conversations enable row level security;

drop policy if exists "Farmers can view own conversations" on public.conversations;
drop policy if exists "Farmers can create own conversations" on public.conversations;
drop policy if exists "Farmers can update own conversations" on public.conversations;
drop policy if exists "Farmers can delete own conversations" on public.conversations;

create policy "Farmers can view own conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own conversations"
  on public.conversations for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can update own conversations"
  on public.conversations for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can delete own conversations"
  on public.conversations for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 9. conversation_messages (1:N with conversations; ownership verified via parent)
-- -----------------------------------------------------------------------------
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) > 0),
  image_path text,
  tools_used jsonb,
  language text not null default 'en'
    check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversation_messages add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_conversation_messages_conv_created
  on public.conversation_messages (conversation_id, created_at asc);
create index if not exists idx_conversation_messages_farmer_created
  on public.conversation_messages (farmer_id, created_at desc);

drop trigger if exists trg_conversation_messages_updated_at on public.conversation_messages;
create trigger trg_conversation_messages_updated_at
  before update on public.conversation_messages
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_conversation_messages_immutable_owner on public.conversation_messages;
create trigger trg_conversation_messages_immutable_owner
  before update on public.conversation_messages
  for each row execute procedure public.prevent_owner_reassignment();

-- Keep parent conversation's updated_at fresh whenever a message is inserted
create or replace function public.touch_conversation_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id
    and farmer_id = new.farmer_id;
  return new;
end;
$$;

drop trigger if exists trg_touch_conversation_on_message on public.conversation_messages;
create trigger trg_touch_conversation_on_message
  after insert on public.conversation_messages
  for each row execute procedure public.touch_conversation_updated_at();

alter table public.conversation_messages enable row level security;

drop policy if exists "Farmers can view own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can create own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can update own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can delete own conversation messages" on public.conversation_messages;

create policy "Farmers can view own conversation messages"
  on public.conversation_messages for select
  to authenticated
  using (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.farmer_id = auth.uid()
    )
  );

create policy "Farmers can create own conversation messages"
  on public.conversation_messages for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.farmer_id = auth.uid()
    )
  );

create policy "Farmers can update own conversation messages"
  on public.conversation_messages for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.farmer_id = auth.uid()
    )
  );

create policy "Farmers can delete own conversation messages"
  on public.conversation_messages for delete
  to authenticated
  using (auth.uid() = farmer_id);
