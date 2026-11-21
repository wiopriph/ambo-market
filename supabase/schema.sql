


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."find_users_without_posts"() RETURNS TABLE("user_id" "uuid")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth'
    AS $$
  select u.id as user_id
  from auth.users u
  left join public.posts p on p.author_id = u.id
  left join public.user_id_map m on m.new_id = u.id
  left join public.posts p_old on p_old.user_id = m.old_fs_uid
  group by u.id
  having count(p.id) = 0 and count(p_old.id) = 0;
$$;


ALTER FUNCTION "public"."find_users_without_posts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_listing_pages"() RETURNS TABLE("city" "text", "category" "text", "subcategory" "text", "brand" "text", "mask" integer, "n" bigint, "last_updated" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public'
    AS $$
  select
    location_city,
    category_id,
    subcategory_id,
    brand_id,
    grouping(location_city, category_id, subcategory_id, brand_id),
    count(*),
    max(updated_at)
  from posts
  where status = 'open'
  group by grouping sets (
    (location_city),
    (location_city, category_id),
    (location_city, category_id, subcategory_id),
    (location_city, category_id, subcategory_id, brand_id),
    (category_id),
    (category_id, subcategory_id),
    (category_id, subcategory_id, brand_id)
  )
$$;


ALTER FUNCTION "public"."get_listing_pages"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$begin
  insert into public.profiles (id, display_name, avatar_url, phone, email)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url',
    new.phone,
    new.email
  )
  on conflict (id) do nothing;

  return new;
end;$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."increment_post_views"("post_id" "uuid") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  update posts set views_count = views_count + 1 where id = post_id;
$$;


ALTER FUNCTION "public"."increment_post_views"("post_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."posts_fts_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  new.fts :=
    setweight(to_tsvector('pt_unaccent', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('pt_unaccent', coalesce(new.description, '')), 'B');
  return new;
end
$$;


ALTER FUNCTION "public"."posts_fts_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."profiles_protect_phone"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if (new.phone is null or new.phone = '')
     and (old.phone is not null and old.phone <> '') then
    raise exception 'phone cannot be cleared once set';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."profiles_protect_phone"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_user_updates"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  update public.profiles
    set display_name = coalesce(
          new.raw_user_meta_data->>'display_name',
          split_part(new.email, '@', 1)
        ),
        avatar_url  = new.raw_user_meta_data->>'avatar_url',
        -- phone намеренно не синхронизируем: в auth.users его нет,
        -- new.phone = NULL стирал номера продавцов
        email       = new.email,
        updated_at  = now()
    where id = new.id;

  return new;
end;
$$;


ALTER FUNCTION "public"."sync_user_updates"() OWNER TO "postgres";


CREATE TEXT SEARCH CONFIGURATION "public"."pt_unaccent" (
    PARSER = "pg_catalog"."default" );

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "asciiword" WITH "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "word" WITH "public"."unaccent", "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "numword" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "email" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "url" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "host" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "sfloat" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "version" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "hword_numpart" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "hword_part" WITH "public"."unaccent", "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "hword_asciipart" WITH "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "numhword" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "asciihword" WITH "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "hword" WITH "public"."unaccent", "portuguese_stem";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "url_path" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "file" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "float" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "int" WITH "simple";

ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent"
    ADD MAPPING FOR "uint" WITH "simple";


ALTER TEXT SEARCH CONFIGURATION "public"."pt_unaccent" OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."blocklist" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "kind" "text" NOT NULL,
    "value" "text" NOT NULL,
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "blocklist_kind_check" CHECK (("kind" = ANY (ARRAY['phone'::"text", 'text'::"text"])))
);


ALTER TABLE "public"."blocklist" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."chats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid",
    "buyer_id" "uuid" NOT NULL,
    "seller_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_message_at" timestamp with time zone
);


ALTER TABLE "public"."chats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."favorites" (
    "user_id" "uuid" NOT NULL,
    "post_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."favorites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."feedback" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "type" "text" DEFAULT 'other'::"text" NOT NULL,
    "message" "text" NOT NULL,
    "contact" "text",
    "page_url" "text",
    "user_id" "uuid",
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."feedback" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "chat_id" "uuid" NOT NULL,
    "sender_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "read_at" timestamp with time zone,
    CONSTRAINT "messages_body_check" CHECK ((("char_length"("body") >= 1) AND ("char_length"("body") <= 4000)))
);


ALTER TABLE "public"."messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."offices" (
    "id" bigint NOT NULL,
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "address" "text",
    "location_lat" double precision,
    "location_lng" double precision,
    "phone" "text",
    "opening_hours" "jsonb",
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."offices" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."offices_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."offices_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."offices_id_seq" OWNED BY "public"."offices"."id";



CREATE TABLE IF NOT EXISTS "public"."post_reports" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid" NOT NULL,
    "reason" "text" NOT NULL,
    "comment" "text",
    "reporter_id" "uuid",
    "reporter_ip_hash" "text",
    "status" "text" DEFAULT 'new'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "post_reports_reason_check" CHECK (("reason" = ANY (ARRAY['fraud'::"text", 'prohibited'::"text", 'spam'::"text", 'misleading'::"text", 'other'::"text"]))),
    CONSTRAINT "post_reports_status_check" CHECK (("status" = ANY (ARRAY['new'::"text", 'reviewed'::"text", 'dismissed'::"text", 'actioned'::"text"])))
);


ALTER TABLE "public"."post_reports" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."posts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "fs_id" "text",
    "user_id" "text",
    "title" "text" NOT NULL,
    "description" "text",
    "price" numeric,
    "status" "text",
    "brand_id" "text",
    "category_id" "text",
    "subcategory_id" "text",
    "is_safe_deal" boolean,
    "preview" "text",
    "images" "jsonb",
    "location_city" "text",
    "location_display_name" "text",
    "location_lat" double precision,
    "location_lon" double precision,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "author_id" "uuid",
    "attributes" "jsonb",
    "views_count" integer DEFAULT 0 NOT NULL,
    "fts" "tsvector"
);


ALTER TABLE "public"."posts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "display_name" "text",
    "avatar_url" "text",
    "phone" "text",
    "email" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "rating" numeric DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."post_with_author" AS
 SELECT "p"."id",
    "p"."fs_id",
    "p"."user_id",
    "p"."title",
    "p"."description",
    "p"."price",
    "p"."status",
    "p"."brand_id",
    "p"."category_id",
    "p"."subcategory_id",
    "p"."is_safe_deal",
    "p"."preview",
    "p"."images",
    "p"."location_city",
    "p"."location_display_name",
    "p"."location_lat",
    "p"."location_lon",
    "p"."created_at",
    "p"."updated_at",
    "p"."author_id",
    "p"."attributes",
    "p"."views_count",
    "p"."fts",
    "pr"."display_name" AS "author_name",
    "pr"."avatar_url" AS "author_avatar",
    "pr"."created_at" AS "author_created_at"
   FROM ("public"."posts" "p"
     LEFT JOIN "public"."profiles" "pr" ON (("pr"."id" = "p"."author_id")));


ALTER VIEW "public"."post_with_author" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_id_map" (
    "old_fs_uid" "text" NOT NULL,
    "new_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."user_id_map" OWNER TO "postgres";


ALTER TABLE ONLY "public"."offices" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."offices_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."blocklist"
    ADD CONSTRAINT "blocklist_kind_value_key" UNIQUE ("kind", "value");



ALTER TABLE ONLY "public"."blocklist"
    ADD CONSTRAINT "blocklist_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."chats"
    ADD CONSTRAINT "chats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."chats"
    ADD CONSTRAINT "chats_post_id_buyer_id_key" UNIQUE ("post_id", "buyer_id");



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_pkey" PRIMARY KEY ("user_id", "post_id");



ALTER TABLE ONLY "public"."feedback"
    ADD CONSTRAINT "feedback_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."offices"
    ADD CONSTRAINT "offices_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."offices"
    ADD CONSTRAINT "offices_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."post_reports"
    ADD CONSTRAINT "post_reports_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_fs_id_key" UNIQUE ("fs_id");



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_id_map"
    ADD CONSTRAINT "user_id_map_pkey" PRIMARY KEY ("old_fs_uid");



CREATE INDEX "chats_buyer_idx" ON "public"."chats" USING "btree" ("buyer_id", "last_message_at" DESC);



CREATE INDEX "chats_seller_idx" ON "public"."chats" USING "btree" ("seller_id", "last_message_at" DESC);



CREATE INDEX "favorites_user_created_idx" ON "public"."favorites" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "messages_chat_idx" ON "public"."messages" USING "btree" ("chat_id", "created_at");



CREATE INDEX "messages_unread_idx" ON "public"."messages" USING "btree" ("chat_id") WHERE ("read_at" IS NULL);



CREATE INDEX "offices_active_idx" ON "public"."offices" USING "btree" ("active");



CREATE INDEX "offices_slug_idx" ON "public"."offices" USING "btree" ("slug");



CREATE INDEX "post_reports_new_idx" ON "public"."post_reports" USING "btree" ("status") WHERE ("status" = 'new'::"text");



CREATE INDEX "post_reports_post_id_idx" ON "public"."post_reports" USING "btree" ("post_id");



CREATE INDEX "posts_attributes_gin_idx" ON "public"."posts" USING "gin" ("attributes");



CREATE INDEX "posts_author_created_idx" ON "public"."posts" USING "btree" ("author_id", "created_at" DESC);



CREATE INDEX "posts_author_idx" ON "public"."posts" USING "btree" ("author_id");



CREATE INDEX "posts_cat_status_created_idx" ON "public"."posts" USING "btree" ("category_id", "status", "created_at" DESC);



CREATE INDEX "posts_category_idx" ON "public"."posts" USING "btree" ("category_id", "subcategory_id");



CREATE INDEX "posts_fs_id_idx" ON "public"."posts" USING "btree" ("fs_id");



CREATE INDEX "posts_fts_idx" ON "public"."posts" USING "gin" ("fts");



CREATE INDEX "posts_status_idx" ON "public"."posts" USING "btree" ("status");



CREATE INDEX "posts_sub_brand_status_created_idx" ON "public"."posts" USING "btree" ("subcategory_id", "brand_id", "status", "created_at" DESC);



CREATE INDEX "posts_sub_status_created_idx" ON "public"."posts" USING "btree" ("subcategory_id", "status", "created_at" DESC);



CREATE INDEX "posts_user_created_idx" ON "public"."posts" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "posts_user_idx" ON "public"."posts" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "posts_fts_trigger" BEFORE INSERT OR UPDATE OF "title", "description" ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "public"."posts_fts_update"();



CREATE OR REPLACE TRIGGER "profiles_protect_phone" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."profiles_protect_phone"();



ALTER TABLE ONLY "public"."chats"
    ADD CONSTRAINT "chats_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chats"
    ADD CONSTRAINT "chats_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."chats"
    ADD CONSTRAINT "chats_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."feedback"
    ADD CONSTRAINT "feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."post_reports"
    ADD CONSTRAINT "post_reports_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_author_fk" FOREIGN KEY ("author_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_id_map"
    ADD CONSTRAINT "user_id_map_new_id_fkey" FOREIGN KEY ("new_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



CREATE POLICY "Posts are public readable" ON "public"."posts" FOR SELECT USING (true);



ALTER TABLE "public"."blocklist" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."chats" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "chats.select.participants" ON "public"."chats" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "buyer_id") OR ("auth"."uid"() = "seller_id")));



ALTER TABLE "public"."favorites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "favorites_delete_own" ON "public"."favorites" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "favorites_insert_own" ON "public"."favorites" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "favorites_select_own" ON "public"."favorites" FOR SELECT USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."feedback" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "feedback_insert_anyone" ON "public"."feedback" FOR INSERT WITH CHECK (true);



ALTER TABLE "public"."messages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "messages.select.participants" ON "public"."messages" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."chats"
  WHERE (("chats"."id" = "messages"."chat_id") AND (("auth"."uid"() = "chats"."buyer_id") OR ("auth"."uid"() = "chats"."seller_id"))))));



ALTER TABLE "public"."offices" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "offices_select_all" ON "public"."offices" FOR SELECT USING (true);



ALTER TABLE "public"."post_reports" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."posts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_id_map" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "user_id_map.read" ON "public"."user_id_map" FOR SELECT USING (true);



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."find_users_without_posts"() TO "anon";
GRANT ALL ON FUNCTION "public"."find_users_without_posts"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_users_without_posts"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_listing_pages"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_listing_pages"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."increment_post_views"("post_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."increment_post_views"("post_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."increment_post_views"("post_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."posts_fts_update"() TO "anon";
GRANT ALL ON FUNCTION "public"."posts_fts_update"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."posts_fts_update"() TO "service_role";



GRANT ALL ON FUNCTION "public"."profiles_protect_phone"() TO "anon";
GRANT ALL ON FUNCTION "public"."profiles_protect_phone"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."profiles_protect_phone"() TO "service_role";



GRANT ALL ON FUNCTION "public"."sync_user_updates"() TO "anon";
GRANT ALL ON FUNCTION "public"."sync_user_updates"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_user_updates"() TO "service_role";



GRANT ALL ON TABLE "public"."blocklist" TO "anon";
GRANT ALL ON TABLE "public"."blocklist" TO "authenticated";
GRANT ALL ON TABLE "public"."blocklist" TO "service_role";



GRANT ALL ON TABLE "public"."chats" TO "service_role";
GRANT SELECT ON TABLE "public"."chats" TO "authenticated";



GRANT ALL ON TABLE "public"."favorites" TO "anon";
GRANT ALL ON TABLE "public"."favorites" TO "authenticated";
GRANT ALL ON TABLE "public"."favorites" TO "service_role";



GRANT ALL ON TABLE "public"."feedback" TO "anon";
GRANT ALL ON TABLE "public"."feedback" TO "authenticated";
GRANT ALL ON TABLE "public"."feedback" TO "service_role";



GRANT ALL ON TABLE "public"."messages" TO "service_role";
GRANT SELECT ON TABLE "public"."messages" TO "authenticated";



GRANT ALL ON TABLE "public"."offices" TO "anon";
GRANT ALL ON TABLE "public"."offices" TO "authenticated";
GRANT ALL ON TABLE "public"."offices" TO "service_role";



GRANT ALL ON SEQUENCE "public"."offices_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."offices_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."offices_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."post_reports" TO "anon";
GRANT ALL ON TABLE "public"."post_reports" TO "authenticated";
GRANT ALL ON TABLE "public"."post_reports" TO "service_role";



GRANT ALL ON TABLE "public"."posts" TO "anon";
GRANT ALL ON TABLE "public"."posts" TO "authenticated";
GRANT ALL ON TABLE "public"."posts" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."post_with_author" TO "anon";
GRANT ALL ON TABLE "public"."post_with_author" TO "authenticated";
GRANT ALL ON TABLE "public"."post_with_author" TO "service_role";



GRANT ALL ON TABLE "public"."user_id_map" TO "anon";
GRANT ALL ON TABLE "public"."user_id_map" TO "authenticated";
GRANT ALL ON TABLE "public"."user_id_map" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







