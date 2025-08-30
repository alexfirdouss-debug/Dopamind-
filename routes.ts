import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertFocusSessionSchema, 
  insertDailyMoodSchema, 
  insertDailyGoalSchema,
  insertTaskSchema,
  insertAiConversationSchema
} from "@shared/schema";
import OpenAI from "openai";

// Initialize OpenAI
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
}) : null;

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Onboarding route
  app.post('/api/onboarding', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { focusGoal, dailyTargetHours, distractionTime } = req.body;
      
      const user = await storage.completeOnboarding(userId, {
        focusGoal,
        dailyTargetHours,
        distractionTime
      });
      
      res.json(user);
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Focus sessions
  app.get('/api/focus-sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessions = await storage.getFocusSessions(userId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching focus sessions:", error);
      res.status(500).json({ message: "Failed to fetch focus sessions" });
    }
  });

  app.post('/api/focus-sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionData = insertFocusSessionSchema.parse({
        ...req.body,
        userId
      });
      
      const session = await storage.createFocusSession(sessionData);
      
      // Check for achievements
      await storage.checkAndUnlockAchievements(userId);
      
      res.json(session);
    } catch (error) {
      console.error("Error creating focus session:", error);
      res.status(500).json({ message: "Failed to create focus session" });
    }
  });

  app.patch('/api/focus-sessions/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionId = parseInt(req.params.id);
      const updates = req.body;
      
      const session = await storage.updateFocusSession(sessionId, userId, updates);
      
      if (updates.completed) {
        await storage.checkAndUnlockAchievements(userId);
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error updating focus session:", error);
      res.status(500).json({ message: "Failed to update focus session" });
    }
  });

  // Daily moods
  app.get('/api/moods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const moods = await storage.getDailyMoods(userId);
      res.json(moods);
    } catch (error) {
      console.error("Error fetching moods:", error);
      res.status(500).json({ message: "Failed to fetch moods" });
    }
  });

  app.post('/api/moods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const moodData = insertDailyMoodSchema.parse({
        ...req.body,
        userId
      });
      
      const mood = await storage.createDailyMood(moodData);
      res.json(mood);
    } catch (error) {
      console.error("Error creating mood entry:", error);
      res.status(500).json({ message: "Failed to create mood entry" });
    }
  });

  // Daily goals
  app.get('/api/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goals = await storage.getDailyGoals(userId);
      res.json(goals);
    } catch (error) {
      console.error("Error fetching goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post('/api/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goalData = insertDailyGoalSchema.parse({
        ...req.body,
        userId
      });
      
      const goal = await storage.createDailyGoal(goalData);
      res.json(goal);
    } catch (error) {
      console.error("Error creating goal:", error);
      res.status(500).json({ message: "Failed to create goal" });
    }
  });

  // Tasks
  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tasks = await storage.getTasks(userId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskData = insertTaskSchema.parse({
        ...req.body,
        userId
      });
      
      const task = await storage.createTask(taskData);
      res.json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(500).json({ message: "Failed to create task" });
    }
  });

  app.patch('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = parseInt(req.params.id);
      const updates = req.body;
      
      const task = await storage.updateTask(taskId, userId, updates);
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(500).json({ message: "Failed to update task" });
    }
  });

  app.delete('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = parseInt(req.params.id);
      
      await storage.deleteTask(taskId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Achievements
  app.get('/api/achievements', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const achievements = await storage.getAchievements(userId);
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ message: "Failed to fetch achievements" });
    }
  });

  // AI Chat
  app.post('/api/ai/chat', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { message } = req.body;
      
      let response;
      
      if (openai) {
        // Use actual OpenAI API
        const completion = await openai.chat.completions.create({
          model: "gpt-4", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
          messages: [
            {
              role: "system",
              content: "You are an AI focus coach for Dopamind app. Help users with focus, productivity, and motivation. Be encouraging, practical, and concise. Provide actionable advice."
            },
            {
              role: "user",
              content: message
            }
          ],
          max_tokens: 200
        });
        
        response = completion.choices[0].message.content || "I'm here to help you focus! What's on your mind?";
      } else {
        // Mock AI responses for development
        const mockResponses = [
          "Great question! Try using the Pomodoro technique - 25 minutes of focused work followed by a 5-minute break.",
          "I notice you're struggling with distractions. Have you tried using our Focus Mode to block distracting apps?",
          "Consistency is key! Even 15 minutes of focused work daily can build a strong habit.",
          "Consider breaking large tasks into smaller, manageable chunks. This makes them less overwhelming.",
          "Remember to celebrate small wins! Each completed focus session is progress toward your goals."
        ];
        response = mockResponses[Math.floor(Math.random() * mockResponses.length)];
      }
      
      const conversationData = insertAiConversationSchema.parse({
        userId,
        message,
        response
      });
      
      const conversation = await storage.createAiConversation(conversationData);
      res.json({ response });
    } catch (error) {
      console.error("Error in AI chat:", error);
      res.status(500).json({ message: "Failed to process AI chat" });
    }
  });

  app.get('/api/ai/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getAiConversations(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching AI conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Stats
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
