import { sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Shared demo state. The demo intentionally stores its small seed/state tree as JSON. */
export const communityDemoState = sqliteTable("community_demo_state", {
  id: text("id").primaryKey(),
  stateJson: text("state_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});
