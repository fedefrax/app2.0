import { 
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
  type PasswordResetToken,
  type InsertPasswordResetToken,
  type InsertScheduledOutfit
} from "@shared/schema";
import { hasDatabase } from "./db";
import { DatabaseStorage } from "./dbStorage";
import { MemStorage } from "./memStorage";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  /** Numero di account registrati (per il pannello degli incassi). */
  countUsers(): Promise<number>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  updateUserEmail(userId: string, email: string): Promise<void>;

  // Recupero password
  createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | undefined>;
  /** Segna il token come usato e invalida tutti gli altri token dell'utente. */
  consumePasswordResetTokens(userId: string): Promise<void>;

  /** Elimina l'utente e tutti i suoi dati (capi, outfit, calendario, profilo). */
  deleteUserData(userId: string): Promise<void>;

  // Wardrobe item methods
  getAllItems(): Promise<WardrobeItem[]>;
  getItemsByUser(userId: string): Promise<WardrobeItem[]>;
  getItem(id: string): Promise<WardrobeItem | undefined>;
  getItemsByCategory(category: string): Promise<WardrobeItem[]>;
  searchItems(query: string): Promise<WardrobeItem[]>;
  createItem(item: InsertWardrobeItem): Promise<WardrobeItem>;
  updateItem(id: string, updates: Partial<WardrobeItem>): Promise<WardrobeItem | undefined>;
  deleteItem(id: string): Promise<boolean>;

  // Outfit methods
  getAllOutfits(): Promise<Outfit[]>;
  getOutfitsByUser(userId: string, savedOnly?: boolean): Promise<Outfit[]>;
  getOutfit(id: string): Promise<Outfit | undefined>;
  getSavedOutfits(): Promise<Outfit[]>;
  createOutfit(outfit: InsertOutfit): Promise<Outfit>;
  updateOutfit(id: string, updates: Partial<Outfit>): Promise<Outfit | undefined>;
  deleteOutfit(id: string): Promise<boolean>;

  // Weather methods
  getLatestWeather(): Promise<WeatherCondition | undefined>;
  createWeatherCondition(weather: InsertWeatherCondition): Promise<WeatherCondition>;

  // Profile methods
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileById(id: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(id: string, updates: Partial<Profile>): Promise<Profile | undefined>;

  // Post methods
  getAllPosts(): Promise<Post[]>;
  getPost(id: string): Promise<Post | undefined>;
  getPostsByUser(userId: string): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, updates: Partial<Post>): Promise<Post | undefined>;
  deletePost(id: string): Promise<boolean>;

  // Story methods
  getAllStories(): Promise<Story[]>;
  getStory(id: string): Promise<Story | undefined>;
  getStoriesByUser(userId: string): Promise<Story[]>;
  createStory(story: InsertStory): Promise<Story>;
  deleteStory(id: string): Promise<boolean>;
  deleteExpiredStories(): Promise<number>;

  // Like methods
  createLike(like: InsertLike): Promise<Like>;
  deleteLike(userId: string, postId: string): Promise<boolean>;
  getUserLikes(userId: string): Promise<Like[]>;
  getPostLikes(postId: string): Promise<Like[]>;
  hasUserLikedPost(userId: string, postId: string): Promise<boolean>;

  // Save methods
  createSave(save: InsertSave): Promise<Save>;
  deleteSave(userId: string, postId: string): Promise<boolean>;
  getUserSaves(userId: string): Promise<Save[]>;
  hasUserSavedPost(userId: string, postId: string): Promise<boolean>;

  // Share methods
  createShare(share: InsertShare): Promise<Share>;
  getUserShares(userId: string): Promise<Share[]>;

  // Friendship methods
  followUser(followerId: string, followingId: string): Promise<Friendship>;
  unfollowUser(followerId: string, followingId: string): Promise<boolean>;
  getFollowers(userId: string): Promise<Friendship[]>;
  getFollowing(userId: string): Promise<Friendship[]>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;

  // Documenti dell'app (un JSON per chiave e per utente)
  getDocs(userId: string): Promise<{ key: string; value: unknown; updatedAt: Date | null }[]>;
  /** Un solo documento (undefined se non c'è) */
  getDoc(userId: string, key: string): Promise<unknown | undefined>;
  putDoc(userId: string, key: string, value: unknown): Promise<void>;
  deleteDoc(userId: string, key: string): Promise<void>;

  // Foto salvate a parte (vedi server/images.ts)
  putBlob(userId: string, hash: string, mime: string, data: Buffer): Promise<void>;
  getBlob(userId: string, hash: string): Promise<{ mime: string; data: Buffer } | undefined>;
  deleteBlob(userId: string, hash: string): Promise<void>;
  listBlobs(userId: string): Promise<{ hash: string; size: number }[]>;
  deleteBlobs(userId: string, hashes: string[]): Promise<void>;
  /** Totale delle foto salvate, per il pannello Incassi. */
  blobStats(): Promise<{ count: number; bytes: number }>;

  // Scheduled outfit methods
  getScheduledOutfitsByUser(userId: string): Promise<ScheduledOutfit[]>;
  getScheduledOutfitByDate(userId: string, date: string): Promise<ScheduledOutfit | undefined>;
  createScheduledOutfit(scheduledOutfit: InsertScheduledOutfit): Promise<ScheduledOutfit>;
  deleteScheduledOutfit(userId: string, date: string): Promise<boolean>;
}

// Usa il database PostgreSQL quando DATABASE_URL è impostata (i dati restano salvati).
// Senza database ripiega sull'archivio in memoria, che si svuota a ogni riavvio.
function createStorage(): IStorage {
  if (hasDatabase) {
    console.log("[Storage] Uso il database PostgreSQL");
    return new DatabaseStorage();
  }
  console.warn(
    "[Storage] ATTENZIONE: DATABASE_URL non impostata, uso l'archivio in memoria. " +
      "I dati andranno persi al riavvio.",
  );
  return new MemStorage();
}

export const storage: IStorage = createStorage();
