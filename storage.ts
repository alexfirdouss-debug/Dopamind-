import {
  users,
  focusSessions,
  dailyMoods,
  dailyGoals,
  tasks,
  achievements,
  aiConversations,
  type User,
  type UpsertUser,
  type InsertFocusSession,
  type FocusSession,
  type InsertDailyMood,
  type DailyMood,
  type InsertDailyGoal,
  type DailyGoal,
  type InsertTask,
  type Task,
  type InsertAchievement,
  type Achievement,
  type InsertAiConversation,
  type AiConversation,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, count, sum, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  completeOnboarding(userId: string, data: { focusGoal: string; dailyTargetHours: number; distractionTime: string }): Promise<User>;
  updateUserStripeInfo(userId: string, data: { stripeCustomerId?: string; stripeSubscriptionId?: string; isPremium?: boolean }): Promise<User>;
  
  // Focus sessions
  getFocusSessions(userId: string): Promise<FocusSession[]>;
  createFocusSession(session: InsertFocusSession): Promise<FocusSession>;
  updateFocusSession(sessionId: number, userId: string, updates: Partial<FocusSession>): Promise<FocusSession>;
  
  // Daily moods
  getDailyMoods(userId: string): Promise<DailyMood[]>;
  createDailyMood(mood: InsertDailyMood): Promise<DailyMood>;
  
  // Daily goals
  getDailyGoals(userId: string): Promise<DailyGoal[]>;
  createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal>;
  
  // Tasks
  getTasks(userId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(taskId: number, userId: string, updates: Partial<Task>): Promise<Task>;
  deleteTask(taskId: number, userId: string): Promise<void>;
  
  // Achievements
  getAchievements(userId: string): Promise<Achievement[]>;
  checkAndUnlockAchievements(userId: string): Promise<Achievement[]>;
  
  // AI conversations
  getAiConversations(userId: string): Promise<AiConversation[]>;
  createAiConversation(conversation: InsertAiConversation): Promise<AiConversation>;
  
  // User stats
  getUserStats(userId: string): Promise<{
    currentStreak: number;
    bestStreak: number;
    totalSessions: number;
    todayHours: number;
    completedToday: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT) these user operations are mandatory for Replit Auth.
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async completeOnboarding(userId: string, data: { focusGoal: string; dailyTargetHours: number; distractionTime: string }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        focusGoal: data.focusGoal,
        dailyTargetHours: data.dailyTargetHours,
        distractionTime: data.distractionTime,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, data: { stripeCustomerId?: string; stripeSubscriptionId?: string; isPremium?: boolean }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Focus sessions
  async getFocusSessions(userId: string): Promise<FocusSession[]> {
    return await db
      .select()
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))
      .orderBy(desc(focusSessions.createdAt));
  }

  async createFocusSession(session: InsertFocusSession): Promise<FocusSession> {
    const [newSession] = await db
      .insert(focusSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async updateFocusSession(sessionId: number, userId: string, updates: Partial<FocusSession>): Promise<FocusSession> {
    const [session] = await db
      .update(focusSessions)
      .set(updates)
      .where(and(eq(focusSessions.id, sessionId), eq(focusSessions.userId, userId)))
      .returning();
    return session;
  }

  // Daily moods
  async getDailyMoods(userId: string): Promise<DailyMood[]> {
    return await db
      .select()
      .from(dailyMoods)
      .where(eq(dailyMoods.userId, userId))
      .orderBy(desc(dailyMoods.date));
  }

  async createDailyMood(mood: InsertDailyMood): Promise<DailyMood> {
    const [newMood] = await db
      .insert(dailyMoods)
      .values(mood)
      .returning();
    return newMood;
  }

  // Daily goals
  async getDailyGoals(userId: string): Promise<DailyGoal[]> {
    return await db
      .select()
      .from(dailyGoals)
      .where(eq(dailyGoals.userId, userId))
      .orderBy(desc(dailyGoals.date));
  }

  async createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal> {
    const [newGoal] = await db
      .insert(dailyGoals)
      .values(goal)
      .returning();
    return newGoal;
  }

  // Tasks
  async getTasks(userId: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(desc(tasks.createdAt));
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db
      .insert(tasks)
      .values(task)
      .returning();
    return newTask;
  }

  async updateTask(taskId: number, userId: string, updates: Partial<Task>): Promise<Task> {
    const [task] = await db
      .update(tasks)
      .set(updates)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .returning();
    return task;
  }

  async deleteTask(taskId: number, userId: string): Promise<void> {
    await db
      .delete(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)));
  }

  // Achievements
  async getAchievements(userId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.unlockedAt));
  }

  async checkAndUnlockAchievements(userId: string): Promise<Achievement[]> {
    const newAchievements: Achievement[] = [];
    
    // Get user's focus sessions
    const sessions = await this.getFocusSessions(userId);
    const completedSessions = sessions.filter(s => s.completed);
    
    // Check for streak achievements
    const currentStreak = await this.calculateCurrentStreak(userId);
    const existingAchievements = await this.getAchievements(userId);
    const achievementTypes = existingAchievements.map(a => a.type);
    
    // 3-day streak
    if (currentStreak >= 3 && !achievementTypes.includes('streak_3')) {
      const [achievement] = await db
        .insert(achievements)
        .values({ userId, type: 'streak_3' })
        .returning();
      newAchievements.push(achievement);
    }
    
    // 7-day streak
    if (currentStreak >= 7 && !achievementTypes.includes('streak_7')) {
      const [achievement] = await db
        .insert(achievements)
        .values({ userId, type: 'streak_7' })
        .returning();
      newAchievements.push(achievement);
    }
    
    // 30-day streak
    if (currentStreak >= 30 && !achievementTypes.includes('streak_30')) {
      const [achievement] = await db
        .insert(achievements)
        .values({ userId, type: 'streak_30' })
        .returning();
      newAchievements.push(achievement);
    }
    
    // Focus master (5 sessions in one day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const [todaySessionsResult] = await db
      .select({ count: count() })
      .from(focusSessions)
      .where(
        and(
          eq(focusSessions.userId, userId),
          eq(focusSessions.completed, true),
          gte(focusSessions.createdAt, today),
          sql`${focusSessions.createdAt} < ${tomorrow}`
        )
      );
    
    if (todaySessionsResult.count >= 5 && !achievementTypes.includes('focus_master')) {
      const [achievement] = await db
        .insert(achievements)
        .values({ userId, type: 'focus_master' })
        .returning();
      newAchievements.push(achievement);
    }
    
    return newAchievements;
  }

  // AI conversations
  async getAiConversations(userId: string): Promise<AiConversation[]> {
    return await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.userId, userId))
      .orderBy(desc(aiConversations.createdAt))
      .limit(10); // Last 10 conversations
  }

  async createAiConversation(conversation: InsertAiConversation): Promise<AiConversation> {
    const [newConversation] = await db
      .insert(aiConversations)
      .values(conversation)
      .returning();
    return newConversation;
  }

  // User stats
  async getUserStats(userId: string): Promise<{
    currentStreak: number;
    bestStreak: number;
    totalSessions: number;
    todayHours: number;
    completedToday: number;
  }> {
    // Calculate total sessions
    const [totalSessionsResult] = await db
      .select({ count: count() })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, userId), eq(focusSessions.completed, true)));
    
    // Calculate today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const [todaySessionsResult] = await db
      .select({ 
        count: count(),
        totalMinutes: sum(focusSessions.duration)
      })
      .from(focusSessions)
      .where(
        and(
          eq(focusSessions.userId, userId),
          eq(focusSessions.completed, true),
          gte(focusSessions.createdAt, today),
          sql`${focusSessions.createdAt} < ${tomorrow}`
        )
      );
    
    const currentStreak = await this.calculateCurrentStreak(userId);
    const bestStreak = await this.calculateBestStreak(userId);
    
    return {
      currentStreak,
      bestStreak,
      totalSessions: totalSessionsResult.count,
      todayHours: (todaySessionsResult.totalMinutes || 0) / 60,
      completedToday: todaySessionsResult.count,
    };
  }

  private async calculateCurrentStreak(userId: string): Promise<number> {
    // Get all completed sessions ordered by date
    const sessions = await db
      .select()
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, userId), eq(focusSessions.completed, true)))
      .orderBy(desc(focusSessions.createdAt));
    
    if (sessions.length === 0) return 0;
    
    // Group sessions by date
    const sessionsByDate = new Map<string, boolean>();
    sessions.forEach(session => {
      const date = new Date(session.createdAt).toDateString();
      sessionsByDate.set(date, true);
    });
    
    // Calculate current streak
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) { // Check up to a year
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateString = checkDate.toDateString();
      
      if (sessionsByDate.has(dateString)) {
        streak++;
      } else if (i > 0) { // Allow for today not having a session yet
        break;
      }
    }
    
    return streak;
  }

  private async calculateBestStreak(userId: string): Promise<number> {
    // This is a simplified calculation - in a real app you'd want more sophisticated logic
    const sessions = await db
      .select()
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, userId), eq(focusSessions.completed, true)))
      .orderBy(desc(focusSessions.createdAt));
    
    if (sessions.length === 0) return 0;
    
    // Group sessions by date
    const sessionsByDate = new Map<string, boolean>();
    sessions.forEach(session => {
      const date = new Date(session.createdAt).toDateString();
      sessionsByDate.set(date, true);
    });
    
    // Calculate longest streak
    const dates = Array.from(sessionsByDate.keys()).sort();
    let bestStreak = 0;
    let currentStreak = 0;
    
    for (let i = 0; i < dates.length; i++) {
      if (i === 0) {
        currentStreak = 1;
      } else {
        const prevDate = new Date(dates[i - 1]);
        const currDate = new Date(dates[i]);
        const dayDiff = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDiff === 1) {
          currentStreak++;
        } else {
          bestStreak = Math.max(bestStreak, currentStreak);
          currentStreak = 1;
        }
      }
    }
    
    return Math.max(bestStreak, currentStreak);
  }
}

export const storage = new DatabaseStorage();
