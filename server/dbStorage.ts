import { and, desc, eq, gt, ilike, inArray, isNull, lte, or, sql } from "drizzle-orm";
import {
  users,
  profiles,
  wardrobeItems,
  outfits,
  posts,
  stories,
  likes,
  saves,
  shares,
  friendships,
  weatherConditions,
  scheduledOutfits,
  passwordResetTokens,
  userDocs,
  userBlobs,
  type PasswordResetToken,
  type InsertPasswordResetToken,
  type User,
  type InsertUser,
  type WardrobeItem,
  type InsertWardrobeItem,
  type Outfit,
  type InsertOutfit,
  type WeatherCondition,
  type InsertWeatherCondition,
  type Profile,
  type InsertProfile,
  type Post,
  type InsertPost,
  type Story,
  type InsertStory,
  type Like,
  type InsertLike,
  type Save,
  type InsertSave,
  type Share,
  type InsertShare,
  type Friendship,
  type InsertFriendship,
  type ScheduledOutfit,
  type InsertScheduledOutfit,
} from "@shared/schema";
import { getDb } from "./db";
import type { IStorage } from "./storage";

/**
 * Rimuove dagli aggiornamenti i campi che non devono mai essere sovrascritti
 * dal client (id, createdAt) e i valori undefined.
 */
function cleanUpdates<T extends Record<string, any>>(updates: T): Partial<T> {
  const { id: _id, createdAt: _createdAt, ...rest } = updates as any;
  return Object.fromEntries(
    Object.entries(rest).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

/** Meteo di riserva usato quando il database non ha ancora dati meteo. */
const DEFAULT_WEATHER: WeatherCondition = {
  id: "default",
  location: "Milano, IT",
  temperature: 18,
  condition: "cloudy",
  suggestion: "Perfetto per una giacca leggera!",
  date: new Date(),
};

/**
 * Implementazione di IStorage su PostgreSQL tramite Drizzle ORM.
 * Stesso comportamento di MemStorage, ma i dati restano salvati.
 */
export class DatabaseStorage implements IStorage {
  private get db() {
    return getDb();
  }

  // ---------------------------------------------------------------- Users
  async countUsers(): Promise<number> {
    const [row] = await this.db.select({ n: sql<number>`count(*)::int` }).from(users);
    return Number(row?.n ?? 0);
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await this.db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await this.db.update(users).set({ password: passwordHash }).where(eq(users.id, userId));
  }

  async updateUserEmail(userId: string, email: string): Promise<void> {
    await this.db.update(users).set({ username: email }).where(eq(users.id, userId));
  }

  async createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [row] = await this.db.insert(passwordResetTokens).values(token).returning();
    return row;
  }

  async getPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | undefined> {
    const [row] = await this.db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.tokenHash, tokenHash));
    return row;
  }

  async consumePasswordResetTokens(userId: string): Promise<void> {
    await this.db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  }

  async deleteUserData(userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(scheduledOutfits).where(eq(scheduledOutfits.userId, userId));
      await tx.delete(outfits).where(eq(outfits.userId, userId));
      await tx.delete(wardrobeItems).where(eq(wardrobeItems.userId, userId));
      await tx.delete(likes).where(eq(likes.userId, userId));
      await tx.delete(saves).where(eq(saves.userId, userId));
      await tx.delete(shares).where(eq(shares.userId, userId));
      await tx.delete(stories).where(eq(stories.userId, userId));
      await tx.delete(posts).where(eq(posts.userId, userId));
      await tx
        .delete(friendships)
        .where(or(eq(friendships.followerId, userId), eq(friendships.followingId, userId)));
      await tx.delete(profiles).where(eq(profiles.userId, userId));
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
      await tx.delete(userDocs).where(eq(userDocs.userId, userId));
      await tx.delete(userBlobs).where(eq(userBlobs.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));
    });
  }

  // ------------------------------------------------------- Documenti app
  async getDocs(userId: string) {
    const rows = await this.db.select().from(userDocs).where(eq(userDocs.userId, userId));
    return rows.map((r) => ({ key: r.key, value: r.value, updatedAt: r.updatedAt }));
  }

  async getDoc(userId: string, key: string) {
    const [row] = await this.db.select({ value: userDocs.value }).from(userDocs).where(and(eq(userDocs.userId, userId), eq(userDocs.key, key)));
    return row?.value;
  }

  async putDoc(userId: string, key: string, value: unknown): Promise<void> {
    await this.db
      .insert(userDocs)
      .values({ userId, key, value, updatedAt: new Date() })
      .onConflictDoUpdate({ target: [userDocs.userId, userDocs.key], set: { value, updatedAt: new Date() } });
  }

  async deleteDoc(userId: string, key: string): Promise<void> {
    await this.db.delete(userDocs).where(and(eq(userDocs.userId, userId), eq(userDocs.key, key)));
  }

  async putBlob(userId: string, hash: string, mime: string, data: Buffer): Promise<void> {
    await this.db.insert(userBlobs).values({ userId, hash, mime, size: data.length, data }).onConflictDoNothing();
  }

  async deleteBlob(userId: string, hash: string): Promise<void> {
    await this.db.delete(userBlobs).where(and(eq(userBlobs.userId, userId), eq(userBlobs.hash, hash)));
  }

  async getBlob(userId: string, hash: string) {
    const [row] = await this.db.select({ mime: userBlobs.mime, data: userBlobs.data }).from(userBlobs)
      .where(and(eq(userBlobs.userId, userId), eq(userBlobs.hash, hash)));
    return row;
  }

  async listBlobs(userId: string) {
    return this.db.select({ hash: userBlobs.hash, size: userBlobs.size }).from(userBlobs).where(eq(userBlobs.userId, userId));
  }

  async deleteBlobs(userId: string, hashes: string[]): Promise<void> {
    if (!hashes.length) return;
    await this.db.delete(userBlobs).where(and(eq(userBlobs.userId, userId), inArray(userBlobs.hash, hashes)));
  }

  async blobStats() {
    const [row] = await this.db.select({ count: sql<number>`count(*)::int`, bytes: sql<number>`coalesce(sum(${userBlobs.size}),0)::bigint` }).from(userBlobs);
    return { count: Number(row?.count ?? 0), bytes: Number(row?.bytes ?? 0) };
  }

  // ------------------------------------------------------- Wardrobe items
  async getItemsByUser(userId: string): Promise<WardrobeItem[]> {
    return this.db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.userId, userId))
      .orderBy(desc(wardrobeItems.createdAt));
  }

  async getAllItems(): Promise<WardrobeItem[]> {
    return this.db
      .select()
      .from(wardrobeItems)
      .orderBy(desc(wardrobeItems.createdAt));
  }

  async getItem(id: string): Promise<WardrobeItem | undefined> {
    const [item] = await this.db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.id, id));
    return item;
  }

  async getItemsByCategory(category: string): Promise<WardrobeItem[]> {
    return this.db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.category, category))
      .orderBy(desc(wardrobeItems.createdAt));
  }

  async searchItems(query: string): Promise<WardrobeItem[]> {
    const term = `%${query}%`;
    return this.db
      .select()
      .from(wardrobeItems)
      .where(
        or(
          ilike(wardrobeItems.name, term),
          ilike(wardrobeItems.category, term),
          ilike(wardrobeItems.subcategory, term),
          ilike(wardrobeItems.color, term),
          ilike(wardrobeItems.brand, term),
          sql`array_to_string(${wardrobeItems.tags}, ' ') ILIKE ${term}`,
        ),
      )
      .orderBy(desc(wardrobeItems.createdAt));
  }

  async createItem(insertItem: InsertWardrobeItem): Promise<WardrobeItem> {
    const [item] = await this.db
      .insert(wardrobeItems)
      .values(insertItem)
      .returning();
    return item;
  }

  async updateItem(
    id: string,
    updates: Partial<WardrobeItem>,
  ): Promise<WardrobeItem | undefined> {
    const [item] = await this.db
      .update(wardrobeItems)
      .set({ ...cleanUpdates(updates), updatedAt: new Date() })
      .where(eq(wardrobeItems.id, id))
      .returning();
    return item;
  }

  async deleteItem(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(wardrobeItems)
      .where(eq(wardrobeItems.id, id))
      .returning({ id: wardrobeItems.id });
    return deleted.length > 0;
  }

  // -------------------------------------------------------------- Outfits
  async getAllOutfits(): Promise<Outfit[]> {
    return this.db.select().from(outfits).orderBy(desc(outfits.createdAt));
  }

  async getOutfitsByUser(userId: string, savedOnly = false): Promise<Outfit[]> {
    return this.db
      .select()
      .from(outfits)
      .where(
        savedOnly
          ? and(eq(outfits.userId, userId), eq(outfits.isSaved, true))
          : eq(outfits.userId, userId),
      )
      .orderBy(desc(outfits.createdAt));
  }

  async getOutfit(id: string): Promise<Outfit | undefined> {
    const [outfit] = await this.db
      .select()
      .from(outfits)
      .where(eq(outfits.id, id));
    return outfit;
  }

  async getSavedOutfits(): Promise<Outfit[]> {
    return this.db
      .select()
      .from(outfits)
      .where(eq(outfits.isSaved, true))
      .orderBy(desc(outfits.createdAt));
  }

  async createOutfit(insertOutfit: InsertOutfit): Promise<Outfit> {
    const [outfit] = await this.db
      .insert(outfits)
      .values(insertOutfit)
      .returning();
    return outfit;
  }

  async updateOutfit(
    id: string,
    updates: Partial<Outfit>,
  ): Promise<Outfit | undefined> {
    const values = cleanUpdates(updates);
    if (Object.keys(values).length === 0) return this.getOutfit(id);
    const [outfit] = await this.db
      .update(outfits)
      .set(values)
      .where(eq(outfits.id, id))
      .returning();
    return outfit;
  }

  async deleteOutfit(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(outfits)
      .where(eq(outfits.id, id))
      .returning({ id: outfits.id });
    return deleted.length > 0;
  }

  // -------------------------------------------------------------- Weather
  async getLatestWeather(): Promise<WeatherCondition | undefined> {
    const [weather] = await this.db
      .select()
      .from(weatherConditions)
      .orderBy(desc(weatherConditions.date))
      .limit(1);
    return weather ?? { ...DEFAULT_WEATHER, date: new Date() };
  }

  async createWeatherCondition(
    insertWeather: InsertWeatherCondition,
  ): Promise<WeatherCondition> {
    const [weather] = await this.db
      .insert(weatherConditions)
      .values(insertWeather)
      .returning();
    return weather;
  }

  // ------------------------------------------------------------- Profiles
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await this.db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId));
    return profile;
  }

  async getProfileById(id: string): Promise<Profile | undefined> {
    const [profile] = await this.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id));
    return profile;
  }

  async createProfile(insertProfile: InsertProfile): Promise<Profile> {
    // Se due richieste creano il profilo nello stesso momento (es. al primo
    // caricamento della pagina), la seconda riceve quello già creato.
    const [profile] = await this.db
      .insert(profiles)
      .values(insertProfile)
      .onConflictDoNothing({ target: profiles.userId })
      .returning();
    return profile ?? (await this.getProfile(insertProfile.userId))!;
  }

  async updateProfile(
    id: string,
    updates: Partial<Profile>,
  ): Promise<Profile | undefined> {
    const [profile] = await this.db
      .update(profiles)
      .set({ ...cleanUpdates(updates), updatedAt: new Date() })
      .where(eq(profiles.id, id))
      .returning();
    return profile;
  }

  // ---------------------------------------------------------------- Posts
  async getAllPosts(): Promise<Post[]> {
    return this.db.select().from(posts).orderBy(desc(posts.createdAt));
  }

  async getPost(id: string): Promise<Post | undefined> {
    const [post] = await this.db.select().from(posts).where(eq(posts.id, id));
    return post;
  }

  async getPostsByUser(userId: string): Promise<Post[]> {
    return this.db
      .select()
      .from(posts)
      .where(eq(posts.userId, userId))
      .orderBy(desc(posts.createdAt));
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const [post] = await this.db.insert(posts).values(insertPost).returning();
    return post;
  }

  async updatePost(
    id: string,
    updates: Partial<Post>,
  ): Promise<Post | undefined> {
    const [post] = await this.db
      .update(posts)
      .set({ ...cleanUpdates(updates), updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return post;
  }

  async deletePost(id: string): Promise<boolean> {
    // Rimuove anche like, salvataggi e condivisioni collegati al post
    await this.db.delete(likes).where(eq(likes.postId, id));
    await this.db.delete(saves).where(eq(saves.postId, id));
    await this.db.delete(shares).where(eq(shares.postId, id));
    const deleted = await this.db
      .delete(posts)
      .where(eq(posts.id, id))
      .returning({ id: posts.id });
    return deleted.length > 0;
  }

  // -------------------------------------------------------------- Stories
  async getAllStories(): Promise<Story[]> {
    return this.db
      .select()
      .from(stories)
      .where(gt(stories.expiresAt, new Date()))
      .orderBy(desc(stories.createdAt));
  }

  async getStory(id: string): Promise<Story | undefined> {
    const [story] = await this.db
      .select()
      .from(stories)
      .where(and(eq(stories.id, id), gt(stories.expiresAt, new Date())));
    return story;
  }

  async getStoriesByUser(userId: string): Promise<Story[]> {
    return this.db
      .select()
      .from(stories)
      .where(and(eq(stories.userId, userId), gt(stories.expiresAt, new Date())))
      .orderBy(desc(stories.createdAt));
  }

  async createStory(insertStory: InsertStory): Promise<Story> {
    const [story] = await this.db
      .insert(stories)
      .values(insertStory)
      .returning();
    return story;
  }

  async deleteStory(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(stories)
      .where(eq(stories.id, id))
      .returning({ id: stories.id });
    return deleted.length > 0;
  }

  async deleteExpiredStories(): Promise<number> {
    const deleted = await this.db
      .delete(stories)
      .where(lte(stories.expiresAt, new Date()))
      .returning({ id: stories.id });
    return deleted.length;
  }

  // ---------------------------------------------------------------- Likes
  async createLike(insertLike: InsertLike): Promise<Like> {
    const [like] = await this.db
      .insert(likes)
      .values(insertLike)
      .onConflictDoNothing()
      .returning();

    if (!like) {
      // Like già presente: lo restituiamo senza toccare il contatore
      const [existing] = await this.db
        .select()
        .from(likes)
        .where(
          and(
            eq(likes.userId, insertLike.userId),
            eq(likes.postId, insertLike.postId),
          ),
        );
      return existing;
    }

    await this.db
      .update(posts)
      .set({ likesCount: sql`coalesce(${posts.likesCount}, 0) + 1` })
      .where(eq(posts.id, insertLike.postId));
    return like;
  }

  async deleteLike(userId: string, postId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)))
      .returning({ id: likes.id });
    if (deleted.length === 0) return false;

    await this.db
      .update(posts)
      .set({ likesCount: sql`greatest(coalesce(${posts.likesCount}, 0) - 1, 0)` })
      .where(eq(posts.id, postId));
    return true;
  }

  async getUserLikes(userId: string): Promise<Like[]> {
    return this.db.select().from(likes).where(eq(likes.userId, userId));
  }

  async getPostLikes(postId: string): Promise<Like[]> {
    return this.db.select().from(likes).where(eq(likes.postId, postId));
  }

  async hasUserLikedPost(userId: string, postId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: likes.id })
      .from(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)))
      .limit(1);
    return Boolean(row);
  }

  // ---------------------------------------------------------------- Saves
  async createSave(insertSave: InsertSave): Promise<Save> {
    const [save] = await this.db
      .insert(saves)
      .values(insertSave)
      .onConflictDoNothing()
      .returning();

    if (!save) {
      const [existing] = await this.db
        .select()
        .from(saves)
        .where(
          and(
            eq(saves.userId, insertSave.userId),
            eq(saves.postId, insertSave.postId),
          ),
        );
      return existing;
    }

    await this.db
      .update(posts)
      .set({ savesCount: sql`coalesce(${posts.savesCount}, 0) + 1` })
      .where(eq(posts.id, insertSave.postId));
    return save;
  }

  async deleteSave(userId: string, postId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(saves)
      .where(and(eq(saves.userId, userId), eq(saves.postId, postId)))
      .returning({ id: saves.id });
    if (deleted.length === 0) return false;

    await this.db
      .update(posts)
      .set({ savesCount: sql`greatest(coalesce(${posts.savesCount}, 0) - 1, 0)` })
      .where(eq(posts.id, postId));
    return true;
  }

  async getUserSaves(userId: string): Promise<Save[]> {
    return this.db.select().from(saves).where(eq(saves.userId, userId));
  }

  async hasUserSavedPost(userId: string, postId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: saves.id })
      .from(saves)
      .where(and(eq(saves.userId, userId), eq(saves.postId, postId)))
      .limit(1);
    return Boolean(row);
  }

  // --------------------------------------------------------------- Shares
  async createShare(insertShare: InsertShare): Promise<Share> {
    // La tabella ha un indice unico (utente, post): una seconda condivisione
    // dello stesso post aggiorna la riga esistente invece di dare errore.
    const [share] = await this.db
      .insert(shares)
      .values(insertShare)
      .onConflictDoUpdate({
        target: [shares.userId, shares.postId],
        set: { sharedWithUserId: insertShare.sharedWithUserId ?? null },
      })
      .returning();

    await this.db
      .update(posts)
      .set({ sharesCount: sql`coalesce(${posts.sharesCount}, 0) + 1` })
      .where(eq(posts.id, insertShare.postId));
    return share;
  }

  async getUserShares(userId: string): Promise<Share[]> {
    return this.db.select().from(shares).where(eq(shares.userId, userId));
  }

  // ---------------------------------------------------------- Friendships
  async followUser(followerId: string, followingId: string): Promise<Friendship> {
    const values: InsertFriendship = { followerId, followingId };
    const [friendship] = await this.db
      .insert(friendships)
      .values(values)
      .onConflictDoNothing()
      .returning();

    if (!friendship) {
      const [existing] = await this.db
        .select()
        .from(friendships)
        .where(
          and(
            eq(friendships.followerId, followerId),
            eq(friendships.followingId, followingId),
          ),
        );
      return existing;
    }

    await this.db
      .update(profiles)
      .set({ followingCount: sql`coalesce(${profiles.followingCount}, 0) + 1` })
      .where(eq(profiles.userId, followerId));
    await this.db
      .update(profiles)
      .set({ followersCount: sql`coalesce(${profiles.followersCount}, 0) + 1` })
      .where(eq(profiles.userId, followingId));
    return friendship;
  }

  async unfollowUser(followerId: string, followingId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(friendships)
      .where(
        and(
          eq(friendships.followerId, followerId),
          eq(friendships.followingId, followingId),
        ),
      )
      .returning({ id: friendships.id });
    if (deleted.length === 0) return false;

    await this.db
      .update(profiles)
      .set({
        followingCount: sql`greatest(coalesce(${profiles.followingCount}, 0) - 1, 0)`,
      })
      .where(eq(profiles.userId, followerId));
    await this.db
      .update(profiles)
      .set({
        followersCount: sql`greatest(coalesce(${profiles.followersCount}, 0) - 1, 0)`,
      })
      .where(eq(profiles.userId, followingId));
    return true;
  }

  async getFollowers(userId: string): Promise<Friendship[]> {
    return this.db
      .select()
      .from(friendships)
      .where(eq(friendships.followingId, userId));
  }

  async getFollowing(userId: string): Promise<Friendship[]> {
    return this.db
      .select()
      .from(friendships)
      .where(eq(friendships.followerId, userId));
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: friendships.id })
      .from(friendships)
      .where(
        and(
          eq(friendships.followerId, followerId),
          eq(friendships.followingId, followingId),
        ),
      )
      .limit(1);
    return Boolean(row);
  }

  // ----------------------------------------------------- Scheduled outfits
  async getScheduledOutfitsByUser(userId: string): Promise<ScheduledOutfit[]> {
    return this.db
      .select()
      .from(scheduledOutfits)
      .where(eq(scheduledOutfits.userId, userId));
  }

  async getScheduledOutfitByDate(
    userId: string,
    date: string,
  ): Promise<ScheduledOutfit | undefined> {
    const [row] = await this.db
      .select()
      .from(scheduledOutfits)
      .where(
        and(
          eq(scheduledOutfits.userId, userId),
          eq(scheduledOutfits.scheduledDate, date),
        ),
      );
    return row;
  }

  async createScheduledOutfit(
    scheduledOutfit: InsertScheduledOutfit,
  ): Promise<ScheduledOutfit> {
    // Un solo outfit per giorno: se esiste già lo sostituisce
    const [row] = await this.db
      .insert(scheduledOutfits)
      .values(scheduledOutfit)
      .onConflictDoUpdate({
        target: [scheduledOutfits.userId, scheduledOutfits.scheduledDate],
        set: { outfitId: scheduledOutfit.outfitId },
      })
      .returning();
    return row;
  }

  async deleteScheduledOutfit(userId: string, date: string): Promise<boolean> {
    const deleted = await this.db
      .delete(scheduledOutfits)
      .where(
        and(
          eq(scheduledOutfits.userId, userId),
          eq(scheduledOutfits.scheduledDate, date),
        ),
      )
      .returning({ id: scheduledOutfits.id });
    return deleted.length > 0;
  }
}
