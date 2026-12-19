import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_hero_hero_style" AS ENUM('default', 'full-bleed-sun');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_hero_style" AS ENUM('default', 'full-bleed-sun');
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "hero_style" "enum_pages_blocks_hero_hero_style" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "hero_style" "enum__pages_v_blocks_hero_hero_style" DEFAULT 'default';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // F88: payload@3.91.0 `migrate:reset` runs downs oldest-first, so the initial
  // migration's down has already emptied the schema; nothing is left to undo.
  if (!(await db.execute(sql`SELECT to_regclass('public.users') AS t`)).rows[0]?.t) return
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero" DROP COLUMN "hero_style";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "hero_style";
  DROP TYPE "public"."enum_pages_blocks_hero_hero_style";
  DROP TYPE "public"."enum__pages_v_blocks_hero_hero_style";`)
}
