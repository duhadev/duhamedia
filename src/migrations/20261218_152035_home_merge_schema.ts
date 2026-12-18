import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * "The merge" homepage (mini Gate S, human order 2026-12-18). Additive only:
 * - Hero `heroStyle` gains 'merge' (both enums).
 * - ProofStrip `variant` gains 'stack' (both enums) + nullable `heading`, `link_label` (default
 *   'Visit the store'); the `clients` relationship rides on the existing `pages_rels.clients_id`.
 * - `clients` (+ versions) gain nullable `store_shot_desktop_id` / `store_shot_mobile_id` → media
 *   (ON DELETE set null) with indexes.
 * `ALTER TYPE … ADD VALUE` runs inside the migration's own transaction (Postgres ≥ 12); nothing here
 * uses the new values, and the data step that does (20261218_153000_home_merge) is its own migration,
 * so its own transaction. The previous image never reads the new columns or values, so the deploy
 * overlap is safe.
 */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_pages_blocks_hero_hero_style" ADD VALUE 'merge';
  ALTER TYPE "public"."enum_pages_blocks_proof_strip_variant" ADD VALUE 'stack';
  ALTER TYPE "public"."enum__pages_v_blocks_hero_hero_style" ADD VALUE 'merge';
  ALTER TYPE "public"."enum__pages_v_blocks_proof_strip_variant" ADD VALUE 'stack';
  ALTER TABLE "pages_blocks_proof_strip" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_proof_strip" ADD COLUMN "link_label" varchar DEFAULT 'Visit the store';
  ALTER TABLE "_pages_v_blocks_proof_strip" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_proof_strip" ADD COLUMN "link_label" varchar DEFAULT 'Visit the store';
  ALTER TABLE "clients" ADD COLUMN "store_shot_desktop_id" integer;
  ALTER TABLE "clients" ADD COLUMN "store_shot_mobile_id" integer;
  ALTER TABLE "_clients_v" ADD COLUMN "version_store_shot_desktop_id" integer;
  ALTER TABLE "_clients_v" ADD COLUMN "version_store_shot_mobile_id" integer;
  ALTER TABLE "clients" ADD CONSTRAINT "clients_store_shot_desktop_id_media_id_fk" FOREIGN KEY ("store_shot_desktop_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "clients" ADD CONSTRAINT "clients_store_shot_mobile_id_media_id_fk" FOREIGN KEY ("store_shot_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_store_shot_desktop_id_media_id_fk" FOREIGN KEY ("version_store_shot_desktop_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_store_shot_mobile_id_media_id_fk" FOREIGN KEY ("version_store_shot_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "clients_store_shot_desktop_idx" ON "clients" USING btree ("store_shot_desktop_id");
  CREATE INDEX "clients_store_shot_mobile_idx" ON "clients" USING btree ("store_shot_mobile_id");
  CREATE INDEX "_clients_v_version_version_store_shot_desktop_idx" ON "_clients_v" USING btree ("version_store_shot_desktop_id");
  CREATE INDEX "_clients_v_version_version_store_shot_mobile_idx" ON "_clients_v" USING btree ("version_store_shot_mobile_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // F88: payload@3.91.0 `migrate:reset` runs downs oldest-first, so the initial
  // migration's down has already emptied the schema; nothing is left to undo.
  if (!(await db.execute(sql`SELECT to_regclass('public.users') AS t`)).rows[0]?.t) return
  // Never drop content silently: refuse while any row uses what this migration added.
  const inUse = (
    await db.execute(sql`
      SELECT
        (SELECT count(*) FROM "pages_blocks_hero" WHERE "hero_style" = 'merge')
      + (SELECT count(*) FROM "_pages_v_blocks_hero" WHERE "hero_style" = 'merge')
      + (SELECT count(*) FROM "pages_blocks_proof_strip" WHERE "variant" = 'stack')
      + (SELECT count(*) FROM "_pages_v_blocks_proof_strip" WHERE "variant" = 'stack')
      + (SELECT count(*) FROM "clients" WHERE "store_shot_desktop_id" IS NOT NULL OR "store_shot_mobile_id" IS NOT NULL)
      + (SELECT count(*) FROM "_clients_v" WHERE "version_store_shot_desktop_id" IS NOT NULL OR "version_store_shot_mobile_id" IS NOT NULL)
      AS n`)
  ).rows[0]?.n
  if (Number(inUse) > 0) {
    throw new Error(
      `home_merge_schema down: ${inUse} row(s) (incl. versions) use heroStyle 'merge', the ProofStrip 'stack' variant or a client store screenshot. Move that content off them first (human-approved data step); nothing was changed.`,
    )
  }
  await db.execute(sql`
   ALTER TABLE "clients" DROP CONSTRAINT "clients_store_shot_desktop_id_media_id_fk";
  
  ALTER TABLE "clients" DROP CONSTRAINT "clients_store_shot_mobile_id_media_id_fk";
  
  ALTER TABLE "_clients_v" DROP CONSTRAINT "_clients_v_version_store_shot_desktop_id_media_id_fk";
  
  ALTER TABLE "_clients_v" DROP CONSTRAINT "_clients_v_version_store_shot_mobile_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "hero_style" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "hero_style" SET DEFAULT 'default'::text;
  DROP TYPE "public"."enum_pages_blocks_hero_hero_style";
  CREATE TYPE "public"."enum_pages_blocks_hero_hero_style" AS ENUM('default', 'full-bleed-sun');
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "hero_style" SET DEFAULT 'default'::"public"."enum_pages_blocks_hero_hero_style";
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "hero_style" SET DATA TYPE "public"."enum_pages_blocks_hero_hero_style" USING "hero_style"::"public"."enum_pages_blocks_hero_hero_style";
  ALTER TABLE "pages_blocks_proof_strip" ALTER COLUMN "variant" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_proof_strip" ALTER COLUMN "variant" SET DEFAULT 'scarcity'::text;
  DROP TYPE "public"."enum_pages_blocks_proof_strip_variant";
  CREATE TYPE "public"."enum_pages_blocks_proof_strip_variant" AS ENUM('scarcity', 'metrics', 'capacity');
  ALTER TABLE "pages_blocks_proof_strip" ALTER COLUMN "variant" SET DEFAULT 'scarcity'::"public"."enum_pages_blocks_proof_strip_variant";
  ALTER TABLE "pages_blocks_proof_strip" ALTER COLUMN "variant" SET DATA TYPE "public"."enum_pages_blocks_proof_strip_variant" USING "variant"::"public"."enum_pages_blocks_proof_strip_variant";
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "hero_style" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "hero_style" SET DEFAULT 'default'::text;
  DROP TYPE "public"."enum__pages_v_blocks_hero_hero_style";
  CREATE TYPE "public"."enum__pages_v_blocks_hero_hero_style" AS ENUM('default', 'full-bleed-sun');
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "hero_style" SET DEFAULT 'default'::"public"."enum__pages_v_blocks_hero_hero_style";
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "hero_style" SET DATA TYPE "public"."enum__pages_v_blocks_hero_hero_style" USING "hero_style"::"public"."enum__pages_v_blocks_hero_hero_style";
  ALTER TABLE "_pages_v_blocks_proof_strip" ALTER COLUMN "variant" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_proof_strip" ALTER COLUMN "variant" SET DEFAULT 'scarcity'::text;
  DROP TYPE "public"."enum__pages_v_blocks_proof_strip_variant";
  CREATE TYPE "public"."enum__pages_v_blocks_proof_strip_variant" AS ENUM('scarcity', 'metrics', 'capacity');
  ALTER TABLE "_pages_v_blocks_proof_strip" ALTER COLUMN "variant" SET DEFAULT 'scarcity'::"public"."enum__pages_v_blocks_proof_strip_variant";
  ALTER TABLE "_pages_v_blocks_proof_strip" ALTER COLUMN "variant" SET DATA TYPE "public"."enum__pages_v_blocks_proof_strip_variant" USING "variant"::"public"."enum__pages_v_blocks_proof_strip_variant";
  DROP INDEX "clients_store_shot_desktop_idx";
  DROP INDEX "clients_store_shot_mobile_idx";
  DROP INDEX "_clients_v_version_version_store_shot_desktop_idx";
  DROP INDEX "_clients_v_version_version_store_shot_mobile_idx";
  ALTER TABLE "pages_blocks_proof_strip" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_proof_strip" DROP COLUMN "link_label";
  ALTER TABLE "_pages_v_blocks_proof_strip" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_proof_strip" DROP COLUMN "link_label";
  ALTER TABLE "clients" DROP COLUMN "store_shot_desktop_id";
  ALTER TABLE "clients" DROP COLUMN "store_shot_mobile_id";
  ALTER TABLE "_clients_v" DROP COLUMN "version_store_shot_desktop_id";
  ALTER TABLE "_clients_v" DROP COLUMN "version_store_shot_mobile_id";`)
}
