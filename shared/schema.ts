import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, uniqueIndex, jsonb, primaryKey, customType } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profiles = pgTable("profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarPath: text("avatar_path"),
  followersCount: integer("followers_count").default(0),
  followingCount: integer("following_count").default(0),
  postsCount: integer("posts_count").default(0),
  isPublic: boolean("is_public").default(true),
  
  // Style Preferences (for AI outfit generation)
  completedOnboarding: boolean("completed_onboarding").default(false),
  stylePreferences: text("style_preferences").array().default(sql`'{}'::text[]`), // casual, elegante, sportivo, street, minimalista, boho, vintage
  favoriteColors: text("favorite_colors").array().default(sql`'{}'::text[]`), // colori preferiti
  avoidColors: text("avoid_colors").array().default(sql`'{}'::text[]`), // colori da evitare
  occasionTypes: text("occasion_types").array().default(sql`'{}'::text[]`), // lavoro, tempo libero, sport, eventi formali, serate
  fitPreference: text("fit_preference"), // slim, regular, oversize, comodo
  comfortLevel: integer("comfort_level"), // 1-5: quanto è importante il comfort vs stile
  patternPreference: text("pattern_preference"), // tinta_unita, righe, fantasie, mix
  sustainabilityImportant: boolean("sustainability_important").default(false),
  budgetConsciousness: text("budget_consciousness"), // low, medium, high
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const wardrobeItems = pgTable("wardrobe_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(), // vestiti, scarpe, accessori
  subcategory: text("subcategory").notNull(), // camicie, sneakers, etc.
  color: text("color"),
  brand: text("brand"),
  season: text("season"), // primavera, estate, autunno, inverno
  imagePath: text("image_path"),
  isFavorite: boolean("is_favorite").default(false),
  tags: text("tags").array().default(sql`'{}'::text[]`),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const outfits = pgTable("outfits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  event: text("event"), // casual, lavoro, festa, matrimonio, etc.
  season: text("season"),
  itemIds: text("item_ids").array().notNull(),
  confidence: integer("confidence"), // AI confidence score 0-100
  isSaved: boolean("is_saved").default(false),
  imageUrl: text("image_url"), // URL dell'immagine generata da DALL-E
  createdAt: timestamp("created_at").defaultNow(),
});

export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  caption: text("caption"),
  mediaPath: text("media_path").notNull(), // photo or video path
  mediaType: text("media_type").notNull(), // 'image' or 'video'
  outfitId: varchar("outfit_id"), // optional reference to outfit
  likesCount: integer("likes_count").default(0),
  savesCount: integer("saves_count").default(0),
  sharesCount: integer("shares_count").default(0),
  tags: text("tags").array().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const stories = pgTable("stories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  mediaPath: text("media_path").notNull(),
  mediaType: text("media_type").notNull(), // 'image' or 'video'
  viewsCount: integer("views_count").default(0),
  expiresAt: timestamp("expires_at").notNull(), // 24 hours from creation
  createdAt: timestamp("created_at").defaultNow(),
});

export const likes = pgTable("likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  postId: varchar("post_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostUnique: uniqueIndex("likes_user_post_idx").on(table.userId, table.postId),
}));

export const saves = pgTable("saves", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  postId: varchar("post_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostUnique: uniqueIndex("saves_user_post_idx").on(table.userId, table.postId),
}));

export const shares = pgTable("shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  postId: varchar("post_id").notNull(),
  sharedWithUserId: varchar("shared_with_user_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostIdx: uniqueIndex("shares_user_post_idx").on(table.userId, table.postId),
}));

export const friendships = pgTable("friendships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").notNull(),
  followingId: varchar("following_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  followerFollowingUnique: uniqueIndex("friendships_follower_following_idx").on(table.followerId, table.followingId),
}));

export const weatherConditions = pgTable("weather_conditions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: text("location").notNull(),
  temperature: integer("temperature").notNull(),
  condition: text("condition").notNull(), // sunny, cloudy, rainy, etc.
  suggestion: text("suggestion"),
  date: timestamp("date").defaultNow(),
});

export const scheduledOutfits = pgTable("scheduled_outfits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  outfitId: varchar("outfit_id").notNull(),
  scheduledDate: text("scheduled_date").notNull(), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userDateUnique: uniqueIndex("scheduled_outfits_user_date_idx").on(table.userId, table.scheduledDate),
}));

// Token per il recupero della password: si salva solo l'impronta (hash), mai il token in chiaro
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Dati dell'app Armadio: un documento JSON per chiave e per utente
// (profilo, capi, outfit, agenda, wishlist, viaggi, obiettivi, consigli).
export const userDocs = pgTable("user_docs", {
  userId: varchar("user_id").notNull(),
  key: text("key").notNull(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.key] }),
}));

export type UserDoc = typeof userDocs.$inferSelect;

// Foto dell'app (capi, trucchi, wishlist, avatar) salvate a parte, una volta sola per contenuto:
// i documenti contengono solo l'indirizzo /api/img/<hash>, che il telefono scarica una volta e tiene in cache.
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
export const userBlobs = pgTable("user_blobs", {
  userId: varchar("user_id").notNull(),
  hash: varchar("hash", { length: 64 }).notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.hash] }),
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertWardrobeItemSchema = createInsertSchema(wardrobeItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOutfitSchema = createInsertSchema(outfits).omit({
  id: true,
  createdAt: true,
});

export const insertWeatherSchema = createInsertSchema(weatherConditions).omit({
  id: true,
  date: true,
});

export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  followersCount: true,
  followingCount: true,
  postsCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  likesCount: true,
  savesCount: true,
  sharesCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStorySchema = createInsertSchema(stories).omit({
  id: true,
  viewsCount: true,
  createdAt: true,
});

export const insertLikeSchema = createInsertSchema(likes).omit({
  id: true,
  createdAt: true,
});

export const insertSaveSchema = createInsertSchema(saves).omit({
  id: true,
  createdAt: true,
});

export const insertShareSchema = createInsertSchema(shares).omit({
  id: true,
  createdAt: true,
});

export const insertFriendshipSchema = createInsertSchema(friendships).omit({
  id: true,
  createdAt: true,
});

export const insertScheduledOutfitSchema = createInsertSchema(scheduledOutfits).omit({
  id: true,
  createdAt: true,
});

// TypeScript types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type WardrobeItem = typeof wardrobeItems.$inferSelect;
export type InsertWardrobeItem = z.infer<typeof insertWardrobeItemSchema>;

export type Outfit = typeof outfits.$inferSelect;
export type InsertOutfit = z.infer<typeof insertOutfitSchema>;

export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;

export type Story = typeof stories.$inferSelect;
export type InsertStory = z.infer<typeof insertStorySchema>;

export type Like = typeof likes.$inferSelect;
export type InsertLike = z.infer<typeof insertLikeSchema>;

export type Save = typeof saves.$inferSelect;
export type InsertSave = z.infer<typeof insertSaveSchema>;

export type Share = typeof shares.$inferSelect;
export type InsertShare = z.infer<typeof insertShareSchema>;

export type Friendship = typeof friendships.$inferSelect;
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;

export type WeatherCondition = typeof weatherConditions.$inferSelect;
export type InsertWeatherCondition = z.infer<typeof insertWeatherSchema>;

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;

export type ScheduledOutfit = typeof scheduledOutfits.$inferSelect;
export type InsertScheduledOutfit = z.infer<typeof insertScheduledOutfitSchema>;
