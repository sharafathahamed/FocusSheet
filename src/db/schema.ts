import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  real,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const categoryEnum = pgEnum("category", [
  "EXPLORED",
  "LEARNED",
  "DEVELOPED",
  "ON_REST",
]);

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  checkInAt: timestamp("check_in_at").notNull(),
  checkOutAt: timestamp("check_out_at"),
  isActive: boolean("is_active").default(true).notNull(),
  isCompleted: boolean("is_completed").default(false).notNull(),
  distractionWarnings: integer("distraction_warnings").default(0).notNull(),
  distractionMinutes: integer("distraction_minutes").default(0).notNull(),
  awayStreakMinutes: integer("away_streak_minutes").default(0).notNull(),
  lastHeartbeatAt: timestamp("last_heartbeat_at"),
});

export const timesheetEntries = pgTable("timesheet_entries", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: categoryEnum("category").notNull(),
  hours: real("hours").notNull(),
  description: text("description"),
  date: timestamp("date").notNull(),
});

export const milestones = pgTable("milestones", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: categoryEnum("category"),
  achievedAt: timestamp("achieved_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  milestones: many(milestones),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
  entries: many(timesheetEntries),
}));

export const timesheetEntriesRelations = relations(
  timesheetEntries,
  ({ one }) => ({
    session: one(sessions, {
      fields: [timesheetEntries.sessionId],
      references: [sessions.id],
    }),
  })
);

export const milestonesRelations = relations(milestones, ({ one }) => ({
  user: one(users, { fields: [milestones.userId], references: [users.id] }),
}));

export const friendships = pgTable("friendships", {
  id: text("id").primaryKey(),
  requestorId: text("requestor_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  receiverId: text("receiver_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull(), // 'PENDING' | 'ACCEPTED'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requestor: one(users, {
    fields: [friendships.requestorId],
    references: [users.id],
    relationName: "friendshipsRequestor",
  }),
  receiver: one(users, {
    fields: [friendships.receiverId],
    references: [users.id],
    relationName: "friendshipsReceiver",
  }),
}));
