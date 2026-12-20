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
  type InsertScheduledOutfit,
  type PasswordResetToken,
  type InsertPasswordResetToken
} from "@shared/schema";
import type { IStorage } from "./storage";

// Funziona sia in Node (server) sia nel browser (versione demo).
const randomUUID = (): string => globalThis.crypto.randomUUID();


export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private items: Map<string, WardrobeItem>;
  private outfits: Map<string, Outfit>;
  private weather: Map<string, WeatherCondition>;
  private profiles: Map<string, Profile>;
  private posts: Map<string, Post>;
  private stories: Map<string, Story>;
  private likes: Map<string, Like>;
  private saves: Map<string, Save>;
  private shares: Map<string, Share>;
  private friendships: Map<string, Friendship>;
  private scheduledOutfits: Map<string, ScheduledOutfit>;
  private resetTokens: Map<string, PasswordResetToken> = new Map();
  private docs: Map<string, Map<string, { value: unknown; updatedAt: Date }>> = new Map();
  private blobs: Map<string, Map<string, { mime: string; data: Buffer }>> = new Map();

  constructor() {
    this.users = new Map();
    this.items = new Map();
    this.outfits = new Map();
    this.weather = new Map();
    this.profiles = new Map();
    this.posts = new Map();
    this.stories = new Map();
    this.likes = new Map();
    this.saves = new Map();
    this.shares = new Map();
    this.friendships = new Map();
    this.scheduledOutfits = new Map();
    
    this.seedInitialData();
  }
  
  private seedInitialData() {
    const seedItems: WardrobeItem[] = [
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Camicia bianca elegante",
        category: "clothing",
        subcategory: "camicia",
        color: "bianco",
        brand: "Hugo Boss",
        season: "all-season",
        tags: ["elegante", "formale", "lavoro"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Pantaloni grigi slim fit",
        category: "clothing",
        subcategory: "pantaloni",
        color: "grigio",
        brand: "Zara",
        season: "all-season",
        tags: ["formale", "lavoro", "elegante"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Scarpe oxford nere",
        category: "shoes",
        subcategory: "oxford",
        color: "nero",
        brand: "Clarks",
        season: "all-season",
        tags: ["elegante", "formale", "lavoro"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Giacca blu navy",
        category: "clothing",
        subcategory: "giacca",
        color: "blu",
        brand: "Massimo Dutti",
        season: "autumn",
        tags: ["elegante", "formale", "lavoro"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Jeans blu casual",
        category: "clothing",
        subcategory: "pantaloni",
        color: "blu",
        brand: "Levi's",
        season: "all-season",
        tags: ["casual", "tempo libero"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "T-shirt bianca basic",
        category: "clothing",
        subcategory: "t-shirt",
        color: "bianco",
        brand: "Uniqlo",
        season: "all-season",
        tags: ["casual", "basic"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Sneakers bianche",
        category: "shoes",
        subcategory: "sneakers",
        color: "bianco",
        brand: "Adidas",
        season: "all-season",
        tags: ["casual", "sportivo"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        userId: "default-user",
        name: "Cappotto nero invernale",
        category: "clothing",
        subcategory: "cappotto",
        color: "nero",
        brand: "Zara",
        season: "winter",
        tags: ["elegante", "formale"],
        isFavorite: false,
        imagePath: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    seedItems.forEach(item => {
      this.items.set(item.id, item);
    });
    
    console.log(`[MemStorage] Seeded ${seedItems.length} wardrobe items for default-user`);

    // Seed weather data
    const seedWeather: WeatherCondition = {
      id: randomUUID(),
      location: "Milano, IT",
      temperature: 18,
      condition: "cloudy",
      suggestion: "Perfetto per una giacca leggera!",
      date: new Date()
    };
    
    this.weather.set(seedWeather.id, seedWeather);
    console.log(`[MemStorage] Seeded weather data for ${seedWeather.location}`);

    // Seed default user profile without completed onboarding
    const seedProfile: Profile = {
      id: randomUUID(),
      userId: "default-user",
      displayName: "User Demo",
      bio: null,
      avatarPath: null,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isPublic: true,
      completedOnboarding: false,
      stylePreferences: [],
      favoriteColors: [],
      avoidColors: [],
      occasionTypes: [],
      fitPreference: "regular",
      comfortLevel: 3,
      patternPreference: "qualsiasi",
      sustainabilityImportant: false,
      budgetConsciousness: "medium",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.profiles.set(seedProfile.id, seedProfile);
    console.log(`[MemStorage] Seeded profile for ${seedProfile.userId} - onboarding required`);
  }

  // User methods
  async countUsers(): Promise<number> {
    return this.users.size;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, password: passwordHash });
  }

  async updateUserEmail(userId: string, email: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, username: email });
  }

  async createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const row: PasswordResetToken = {
      id: randomUUID(),
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      usedAt: null,
      createdAt: new Date(),
    };
    this.resetTokens.set(row.id, row);
    return row;
  }

  async getPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | undefined> {
    return Array.from(this.resetTokens.values()).find((t) => t.tokenHash === tokenHash);
  }

  async consumePasswordResetTokens(userId: string): Promise<void> {
    for (const [id, t] of Array.from(this.resetTokens.entries())) {
      if (t.userId === userId && !t.usedAt) this.resetTokens.set(id, { ...t, usedAt: new Date() });
    }
  }

  async getDocs(userId: string) {
    return Array.from(this.docs.get(userId)?.entries() ?? []).map(([key, d]) => ({ key, value: d.value, updatedAt: d.updatedAt }));
  }

  async getDoc(userId: string, key: string) {
    return this.docs.get(userId)?.get(key)?.value;
  }

  async putDoc(userId: string, key: string, value: unknown): Promise<void> {
    if (!this.docs.has(userId)) this.docs.set(userId, new Map());
    this.docs.get(userId)!.set(key, { value, updatedAt: new Date() });
  }

  async deleteDoc(userId: string, key: string): Promise<void> {
    this.docs.get(userId)?.delete(key);
  }

  async putBlob(userId: string, hash: string, mime: string, data: Buffer): Promise<void> {
    if (!this.blobs.has(userId)) this.blobs.set(userId, new Map());
    this.blobs.get(userId)!.set(hash, { mime, data });
  }

  async deleteBlob(userId: string, hash: string): Promise<void> {
    this.blobs.get(userId)?.delete(hash);
  }

  async getBlob(userId: string, hash: string) {
    return this.blobs.get(userId)?.get(hash);
  }

  async listBlobs(userId: string) {
    return Array.from(this.blobs.get(userId)?.entries() ?? []).map(([hash, b]) => ({ hash, size: b.data.length }));
  }

  async deleteBlobs(userId: string, hashes: string[]): Promise<void> {
    for (const h of hashes) this.blobs.get(userId)?.delete(h);
  }

  async blobStats() {
    let count = 0, bytes = 0;
    for (const m of Array.from(this.blobs.values())) for (const b of Array.from(m.values())) { count++; bytes += b.data.length; }
    return { count, bytes };
  }

  async deleteUserData(userId: string): Promise<void> {
    const removeWhere = <T extends { id: string }>(map: Map<string, T>, test: (row: T) => boolean) => {
      for (const [id, row] of Array.from(map.entries())) if (test(row)) map.delete(id);
    };
    removeWhere(this.items, (r) => r.userId === userId);
    removeWhere(this.outfits, (r) => r.userId === userId);
    removeWhere(this.scheduledOutfits, (r) => r.userId === userId);
    removeWhere(this.profiles, (r) => r.userId === userId);
    removeWhere(this.resetTokens, (r) => r.userId === userId);
    removeWhere(this.posts, (r) => r.userId === userId);
    removeWhere(this.stories, (r) => r.userId === userId);
    removeWhere(this.likes, (r) => r.userId === userId);
    removeWhere(this.saves, (r) => r.userId === userId);
    removeWhere(this.shares, (r) => r.userId === userId);
    removeWhere(this.friendships, (r) => r.followerId === userId || r.followingId === userId);
    this.users.delete(userId);
    this.docs.delete(userId);
    this.blobs.delete(userId);
  }

  // Wardrobe item methods
  async getItemsByUser(userId: string): Promise<WardrobeItem[]> {
    return (await this.getAllItems()).filter((item) => item.userId === userId);
  }

  async getAllItems(): Promise<WardrobeItem[]> {
    return Array.from(this.items.values()).sort((a, b) => 
      (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
  }

  async getItem(id: string): Promise<WardrobeItem | undefined> {
    return this.items.get(id);
  }

  async getItemsByCategory(category: string): Promise<WardrobeItem[]> {
    return Array.from(this.items.values())
      .filter(item => item.category === category)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async searchItems(query: string): Promise<WardrobeItem[]> {
    const searchTerm = query.toLowerCase();
    return Array.from(this.items.values())
      .filter(item => 
        item.name.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm) ||
        item.subcategory.toLowerCase().includes(searchTerm) ||
        item.color?.toLowerCase().includes(searchTerm) ||
        item.brand?.toLowerCase().includes(searchTerm) ||
        item.tags?.some(tag => tag.toLowerCase().includes(searchTerm))
      )
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async createItem(insertItem: InsertWardrobeItem): Promise<WardrobeItem> {
    const id = randomUUID();
    const now = new Date();
    const item: WardrobeItem = { 
      ...insertItem, 
      id, 
      createdAt: now,
      updatedAt: now,
      brand: insertItem.brand ?? null,
      color: insertItem.color ?? null,
      season: insertItem.season ?? null,
      imagePath: insertItem.imagePath ?? null,
      isFavorite: insertItem.isFavorite ?? false,
      tags: insertItem.tags ?? [],
      notes: insertItem.notes ?? null
    };
    this.items.set(id, item);
    return item;
  }

  async updateItem(id: string, updates: Partial<WardrobeItem>): Promise<WardrobeItem | undefined> {
    const item = this.items.get(id);
    if (!item) return undefined;

    const updatedItem: WardrobeItem = {
      ...item,
      ...updates,
      updatedAt: new Date()
    };
    this.items.set(id, updatedItem);
    return updatedItem;
  }

  async deleteItem(id: string): Promise<boolean> {
    return this.items.delete(id);
  }

  // Outfit methods
  async getAllOutfits(): Promise<Outfit[]> {
    return Array.from(this.outfits.values()).sort((a, b) => 
      (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
  }

  async getOutfitsByUser(userId: string, savedOnly = false): Promise<Outfit[]> {
    return (await this.getAllOutfits()).filter(
      (o) => o.userId === userId && (!savedOnly || o.isSaved),
    );
  }

  async getOutfit(id: string): Promise<Outfit | undefined> {
    return this.outfits.get(id);
  }

  async getSavedOutfits(): Promise<Outfit[]> {
    return Array.from(this.outfits.values())
      .filter(outfit => outfit.isSaved)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async createOutfit(insertOutfit: InsertOutfit): Promise<Outfit> {
    const id = randomUUID();
    const outfit: Outfit = { 
      ...insertOutfit, 
      id, 
      createdAt: new Date(),
      event: insertOutfit.event ?? null,
      season: insertOutfit.season ?? null,
      confidence: insertOutfit.confidence ?? null,
      isSaved: insertOutfit.isSaved ?? false,
      imageUrl: insertOutfit.imageUrl ?? null
    };
    this.outfits.set(id, outfit);
    return outfit;
  }

  async updateOutfit(id: string, updates: Partial<Outfit>): Promise<Outfit | undefined> {
    const outfit = this.outfits.get(id);
    if (!outfit) return undefined;

    const updatedOutfit: Outfit = { ...outfit, ...updates };
    this.outfits.set(id, updatedOutfit);
    return updatedOutfit;
  }

  async deleteOutfit(id: string): Promise<boolean> {
    return this.outfits.delete(id);
  }

  // Weather methods
  async getLatestWeather(): Promise<WeatherCondition | undefined> {
    const weatherArray = Array.from(this.weather.values());
    if (weatherArray.length === 0) return undefined;
    
    return weatherArray.sort((a, b) => 
      (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)
    )[0];
  }

  async createWeatherCondition(insertWeather: InsertWeatherCondition): Promise<WeatherCondition> {
    const id = randomUUID();
    const weather: WeatherCondition = { 
      ...insertWeather, 
      id, 
      date: new Date(),
      suggestion: insertWeather.suggestion ?? null
    };
    this.weather.set(id, weather);
    return weather;
  }

  // Profile methods
  async getProfile(userId: string): Promise<Profile | undefined> {
    return Array.from(this.profiles.values()).find(p => p.userId === userId);
  }

  async getProfileById(id: string): Promise<Profile | undefined> {
    return this.profiles.get(id);
  }

  async createProfile(insertProfile: InsertProfile): Promise<Profile> {
    const id = randomUUID();
    const now = new Date();
    const profile: Profile = {
      ...insertProfile,
      id,
      bio: insertProfile.bio ?? null,
      avatarPath: insertProfile.avatarPath ?? null,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isPublic: insertProfile.isPublic ?? true,
      completedOnboarding: insertProfile.completedOnboarding ?? false,
      stylePreferences: insertProfile.stylePreferences ?? [],
      favoriteColors: insertProfile.favoriteColors ?? [],
      avoidColors: insertProfile.avoidColors ?? [],
      occasionTypes: insertProfile.occasionTypes ?? [],
      fitPreference: insertProfile.fitPreference ?? null,
      comfortLevel: insertProfile.comfortLevel ?? null,
      patternPreference: insertProfile.patternPreference ?? null,
      sustainabilityImportant: insertProfile.sustainabilityImportant ?? false,
      budgetConsciousness: insertProfile.budgetConsciousness ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.profiles.set(id, profile);
    return profile;
  }

  async updateProfile(id: string, updates: Partial<Profile>): Promise<Profile | undefined> {
    const profile = this.profiles.get(id);
    if (!profile) return undefined;

    const updatedProfile: Profile = {
      ...profile,
      ...updates,
      updatedAt: new Date()
    };
    this.profiles.set(id, updatedProfile);
    return updatedProfile;
  }

  // Post methods
  async getAllPosts(): Promise<Post[]> {
    return Array.from(this.posts.values()).sort((a, b) =>
      (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
  }

  async getPost(id: string): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async getPostsByUser(userId: string): Promise<Post[]> {
    return Array.from(this.posts.values())
      .filter(post => post.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const now = new Date();
    const post: Post = {
      ...insertPost,
      id,
      caption: insertPost.caption ?? null,
      outfitId: insertPost.outfitId ?? null,
      likesCount: 0,
      savesCount: 0,
      sharesCount: 0,
      tags: insertPost.tags ?? [],
      createdAt: now,
      updatedAt: now
    };
    this.posts.set(id, post);
    return post;
  }

  async updatePost(id: string, updates: Partial<Post>): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;

    const updatedPost: Post = {
      ...post,
      ...updates,
      updatedAt: new Date()
    };
    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<boolean> {
    return this.posts.delete(id);
  }

  // Story methods
  async getAllStories(): Promise<Story[]> {
    return Array.from(this.stories.values())
      .filter(story => story.expiresAt && story.expiresAt > new Date())
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async getStory(id: string): Promise<Story | undefined> {
    const story = this.stories.get(id);
    if (!story || !story.expiresAt || story.expiresAt <= new Date()) {
      return undefined;
    }
    return story;
  }

  async getStoriesByUser(userId: string): Promise<Story[]> {
    return Array.from(this.stories.values())
      .filter(story => story.userId === userId && story.expiresAt && story.expiresAt > new Date())
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async createStory(insertStory: InsertStory): Promise<Story> {
    const id = randomUUID();
    const story: Story = {
      ...insertStory,
      id,
      viewsCount: 0,
      createdAt: new Date()
    };
    this.stories.set(id, story);
    return story;
  }

  async deleteStory(id: string): Promise<boolean> {
    return this.stories.delete(id);
  }

  async deleteExpiredStories(): Promise<number> {
    const now = new Date();
    let deleted = 0;
    
    for (const [id, story] of Array.from(this.stories.entries())) {
      if (story.expiresAt && story.expiresAt <= now) {
        this.stories.delete(id);
        deleted++;
      }
    }
    
    return deleted;
  }

  // Like methods
  async createLike(insertLike: InsertLike): Promise<Like> {
    const id = randomUUID();
    const like: Like = {
      ...insertLike,
      id,
      createdAt: new Date()
    };
    this.likes.set(id, like);
    
    // Increment post likes count
    const post = await this.getPost(insertLike.postId);
    if (post) {
      await this.updatePost(post.id, { 
        likesCount: (post.likesCount ?? 0) + 1 
      });
    }
    
    return like;
  }

  async deleteLike(userId: string, postId: string): Promise<boolean> {
    const like = Array.from(this.likes.values()).find(
      l => l.userId === userId && l.postId === postId
    );
    
    if (!like) return false;
    
    const deleted = this.likes.delete(like.id);
    
    // Decrement post likes count
    if (deleted) {
      const post = await this.getPost(postId);
      if (post && (post.likesCount ?? 0) > 0) {
        await this.updatePost(post.id, { 
          likesCount: (post.likesCount ?? 1) - 1 
        });
      }
    }
    
    return deleted;
  }

  async getUserLikes(userId: string): Promise<Like[]> {
    return Array.from(this.likes.values())
      .filter(like => like.userId === userId);
  }

  async getPostLikes(postId: string): Promise<Like[]> {
    return Array.from(this.likes.values())
      .filter(like => like.postId === postId);
  }

  async hasUserLikedPost(userId: string, postId: string): Promise<boolean> {
    return Array.from(this.likes.values())
      .some(like => like.userId === userId && like.postId === postId);
  }

  // Save methods
  async createSave(insertSave: InsertSave): Promise<Save> {
    const id = randomUUID();
    const save: Save = {
      ...insertSave,
      id,
      createdAt: new Date()
    };
    this.saves.set(id, save);
    
    // Increment post saves count
    const post = await this.getPost(insertSave.postId);
    if (post) {
      await this.updatePost(post.id, { 
        savesCount: (post.savesCount ?? 0) + 1 
      });
    }
    
    return save;
  }

  async deleteSave(userId: string, postId: string): Promise<boolean> {
    const save = Array.from(this.saves.values()).find(
      s => s.userId === userId && s.postId === postId
    );
    
    if (!save) return false;
    
    const deleted = this.saves.delete(save.id);
    
    // Decrement post saves count
    if (deleted) {
      const post = await this.getPost(postId);
      if (post && (post.savesCount ?? 0) > 0) {
        await this.updatePost(post.id, { 
          savesCount: (post.savesCount ?? 1) - 1 
        });
      }
    }
    
    return deleted;
  }

  async getUserSaves(userId: string): Promise<Save[]> {
    return Array.from(this.saves.values())
      .filter(save => save.userId === userId);
  }

  async hasUserSavedPost(userId: string, postId: string): Promise<boolean> {
    return Array.from(this.saves.values())
      .some(save => save.userId === userId && save.postId === postId);
  }

  // Share methods
  async createShare(insertShare: InsertShare): Promise<Share> {
    const id = randomUUID();
    const share: Share = {
      ...insertShare,
      id,
      sharedWithUserId: insertShare.sharedWithUserId ?? null,
      createdAt: new Date()
    };
    this.shares.set(id, share);
    
    // Increment post shares count
    const post = await this.getPost(insertShare.postId);
    if (post) {
      await this.updatePost(post.id, { 
        sharesCount: (post.sharesCount ?? 0) + 1 
      });
    }
    
    return share;
  }

  async getUserShares(userId: string): Promise<Share[]> {
    return Array.from(this.shares.values())
      .filter(share => share.userId === userId);
  }

  // Friendship methods
  async followUser(followerId: string, followingId: string): Promise<Friendship> {
    const id = randomUUID();
    const friendship: Friendship = {
      id,
      followerId,
      followingId,
      createdAt: new Date()
    };
    this.friendships.set(id, friendship);
    
    // Update follower/following counts
    const followerProfile = await this.getProfile(followerId);
    const followingProfile = await this.getProfile(followingId);
    
    if (followerProfile) {
      await this.updateProfile(followerProfile.id, {
        followingCount: (followerProfile.followingCount ?? 0) + 1
      });
    }
    
    if (followingProfile) {
      await this.updateProfile(followingProfile.id, {
        followersCount: (followingProfile.followersCount ?? 0) + 1
      });
    }
    
    return friendship;
  }

  async unfollowUser(followerId: string, followingId: string): Promise<boolean> {
    const friendship = Array.from(this.friendships.values()).find(
      f => f.followerId === followerId && f.followingId === followingId
    );
    
    if (!friendship) return false;
    
    const deleted = this.friendships.delete(friendship.id);
    
    // Update follower/following counts
    if (deleted) {
      const followerProfile = await this.getProfile(followerId);
      const followingProfile = await this.getProfile(followingId);
      
      if (followerProfile && (followerProfile.followingCount ?? 0) > 0) {
        await this.updateProfile(followerProfile.id, {
          followingCount: (followerProfile.followingCount ?? 1) - 1
        });
      }
      
      if (followingProfile && (followingProfile.followersCount ?? 0) > 0) {
        await this.updateProfile(followingProfile.id, {
          followersCount: (followingProfile.followersCount ?? 1) - 1
        });
      }
    }
    
    return deleted;
  }

  async getFollowers(userId: string): Promise<Friendship[]> {
    return Array.from(this.friendships.values())
      .filter(f => f.followingId === userId);
  }

  async getFollowing(userId: string): Promise<Friendship[]> {
    return Array.from(this.friendships.values())
      .filter(f => f.followerId === userId);
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    return Array.from(this.friendships.values())
      .some(f => f.followerId === followerId && f.followingId === followingId);
  }

  // Scheduled outfit methods
  async getScheduledOutfitsByUser(userId: string): Promise<ScheduledOutfit[]> {
    return Array.from(this.scheduledOutfits.values())
      .filter(so => so.userId === userId);
  }

  async getScheduledOutfitByDate(userId: string, date: string): Promise<ScheduledOutfit | undefined> {
    return Array.from(this.scheduledOutfits.values())
      .find(so => so.userId === userId && so.scheduledDate === date);
  }

  async createScheduledOutfit(scheduledOutfit: InsertScheduledOutfit): Promise<ScheduledOutfit> {
    // Check if outfit already scheduled for this date
    const existing = await this.getScheduledOutfitByDate(scheduledOutfit.userId, scheduledOutfit.scheduledDate);
    if (existing) {
      // Update existing
      const updated: ScheduledOutfit = {
        ...existing,
        outfitId: scheduledOutfit.outfitId,
      };
      this.scheduledOutfits.set(existing.id, updated);
      return updated;
    }

    const newScheduledOutfit: ScheduledOutfit = {
      id: randomUUID(),
      userId: scheduledOutfit.userId,
      outfitId: scheduledOutfit.outfitId,
      scheduledDate: scheduledOutfit.scheduledDate,
      createdAt: new Date(),
    };
    this.scheduledOutfits.set(newScheduledOutfit.id, newScheduledOutfit);
    return newScheduledOutfit;
  }

  async deleteScheduledOutfit(userId: string, date: string): Promise<boolean> {
    const scheduledOutfit = await this.getScheduledOutfitByDate(userId, date);
    if (!scheduledOutfit) return false;
    
    return this.scheduledOutfits.delete(scheduledOutfit.id);
  }
}
